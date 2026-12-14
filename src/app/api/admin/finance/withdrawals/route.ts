import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, DbWithdrawalRequest, mutateDb } from "@/server/db";
import {
  computeWalletBalances,
  estimateCryptoTransferAmount,
  formatPayoutDestinationDetails,
} from "@/server/finance";

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Create real audited withdrawal / crypto transfer request
export async function POST(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    payoutAccountId?: string;
    currency?: "BRL" | "USD";
    amount?: number;
    notes?: string;
  } | null;

  const payoutAccountId = (body?.payoutAccountId || "").trim();
  const currency = body?.currency === "USD" ? "USD" : "BRL";
  const amount = Math.round(Number(body?.amount || 0) * 100) / 100;
  const notes = (body?.notes || "").trim().slice(0, 240);

  if (!payoutAccountId) {
    return NextResponse.json(
      { error: "Selecione uma conta PIX, bancária ou carteira Crypto cadastrada." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Informe um valor válido para saque." }, { status: 400 });
  }

  const ip = getClientIp(req);

  const outcome = await mutateDb((db) => {
    const account = db.payoutAccounts.find((a) => a.id === payoutAccountId);
    if (!account) {
      return { error: "Conta de destino não encontrada." as const, status: 404 };
    }

    const minAllowed =
      currency === "BRL"
        ? db.financeSettings.minWithdrawalBrl
        : db.financeSettings.minWithdrawalUsd;
    if (amount < minAllowed) {
      return {
        error: `Valor mínimo para saque em ${currency} é ${currency === "BRL" ? "R$" : "US$"} ${minAllowed.toFixed(2)}.` as const,
        status: 400,
      };
    }

    const balances = computeWalletBalances(db);
    const available = currency === "BRL" ? balances.availableBrl : balances.availableUsd;
    if (amount > available) {
      return {
        error: `Saldo insuficiente em ${currency}. Disponível real: ${currency === "BRL" ? "R$" : "US$"} ${available.toFixed(2)}.` as const,
        status: 409,
      };
    }

    const now = new Date().toISOString();
    const refCode = `WD-${now.slice(0, 10).replace(/-/g, "")}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const cryptoCalc =
      account.type === "CRYPTO_WALLET" && account.cryptoAsset
        ? estimateCryptoTransferAmount(
            amount,
            currency,
            account.cryptoAsset,
            db.financeSettings.usdtToBrlRate
          )
        : { estimatedCryptoAmount: null, conversionRateUsed: null };

    const gatewayApiReady =
      account.type === "CRYPTO_WALLET"
        ? Boolean(process.env.CRYPTO_PAYOUT_API_KEY)
        : currency === "BRL"
          ? Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN)
          : Boolean(process.env.STRIPE_SECRET_KEY);

    const withdrawal: DbWithdrawalRequest = {
      id: generateId("wd"),
      referenceCode: refCode,
      currency,
      amount,
      destinationType: account.type,
      payoutAccountId: account.id,
      destinationLabel: account.label,
      destinationDetails: formatPayoutDestinationDetails(account),
      cryptoAsset: account.cryptoAsset || null,
      cryptoNetwork: account.cryptoNetwork || null,
      estimatedCryptoAmount: cryptoCalc.estimatedCryptoAmount,
      conversionRateUsed: cryptoCalc.conversionRateUsed,
      status: "PENDING_EXECUTION",
      executionMode: gatewayApiReady ? "GATEWAY_API" : "MANUAL_SETTLEMENT_REQUIRED",
      txHashOrReceipt: null,
      notes,
      requestedById: auth.user.id,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    db.withdrawals.unshift(withdrawal);

    // Deduct immediately from available balance via ledger entry (atomic reservation)
    db.walletLedger.unshift({
      id: generateId("led"),
      type: "DEBIT_WITHDRAWAL",
      currency,
      grossAmount: amount,
      feeAmount: 0,
      netAmount: -amount,
      paymentMethod: account.type,
      referenceId: withdrawal.id,
      referenceLabel: withdrawal.referenceCode,
      description: `Solicitação de saque para ${account.label} (${withdrawal.destinationDetails})`,
      createdAt: now,
    });

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "WITHDRAWAL_REQUESTED",
      entityType: "FINANCE",
      entityId: withdrawal.id,
      details: `Saque ${withdrawal.referenceCode} de ${currency} ${amount.toFixed(2)} solicitado para ${withdrawal.destinationDetails} (${withdrawal.executionMode}).`,
      ip,
    });

    return { ok: true as const, withdrawal, balances: computeWalletBalances(db) };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json(outcome, { status: 201 });
}

