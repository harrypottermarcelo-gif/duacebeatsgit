import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, PayoutAccountType, readDb } from "@/server/db";
import {
  computeRevenueAnalytics,
  computeWalletBalances,
  validatePayoutAccountInput,
} from "@/server/finance";

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Wallet balances, real monthly analytics, payout accounts & ledger
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const month = req.nextUrl.searchParams.get("month");
  const db = await readDb();

  const balances = computeWalletBalances(db);
  const analytics = computeRevenueAnalytics(db, month);

  return NextResponse.json({
    balances,
    analytics,
    financeSettings: db.financeSettings,
    payoutAccounts: db.payoutAccounts,
    withdrawals: db.withdrawals.slice(0, 50),
    ledger: db.walletLedger.slice(0, 80),
  });
}

// Manage finance settings (FX rate, min withdrawal) and payout accounts (PIX, Bank, Crypto Wallet)
export async function PATCH(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | {
        action: "UPDATE_SETTINGS";
        usdToBrlRate?: number;
        usdtToBrlRate?: number;
        minWithdrawalBrl?: number;
        minWithdrawalUsd?: number;
      }
    | {
        action: "ADD_PAYOUT_ACCOUNT";
        type: PayoutAccountType;
        label?: string;
        holderName?: string;
        pixKeyType?: "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "RANDOM";
        pixKey?: string;
        bankName?: string;
        bankBranch?: string;
        bankAccount?: string;
        documentId?: string;
        cryptoAsset?: "USDT" | "USDC" | "BTC" | "ETH" | "SOL";
        cryptoNetwork?: "TRC-20" | "ERC-20" | "POLYGON" | "ARBITRUM" | "BASE" | "SOLANA" | "BITCOIN";
        walletAddress?: string;
        isDefault?: boolean;
      }
    | {
        action: "DELETE_PAYOUT_ACCOUNT";
        accountId: string;
      }
    | {
        action: "SET_DEFAULT_ACCOUNT";
        accountId: string;
      }
    | null;

  if (!body || !body.action) {
    return NextResponse.json({ error: "Ação financeira inválida." }, { status: 400 });
  }

  const ip = getClientIp(req);

  if (body.action === "UPDATE_SETTINGS") {
    const updated = await mutateDb((db) => {
      const now = new Date().toISOString();
      if (typeof body.usdToBrlRate === "number" && body.usdToBrlRate > 0.5 && body.usdToBrlRate < 100) {
        db.financeSettings.usdToBrlRate = Math.round(body.usdToBrlRate * 100) / 100;
      }
      if (typeof body.usdtToBrlRate === "number" && body.usdtToBrlRate > 0.5 && body.usdtToBrlRate < 100) {
        db.financeSettings.usdtToBrlRate = Math.round(body.usdtToBrlRate * 100) / 100;
      }
      if (typeof body.minWithdrawalBrl === "number" && body.minWithdrawalBrl >= 1) {
        db.financeSettings.minWithdrawalBrl = Math.round(body.minWithdrawalBrl * 100) / 100;
      }
      if (typeof body.minWithdrawalUsd === "number" && body.minWithdrawalUsd >= 1) {
        db.financeSettings.minWithdrawalUsd = Math.round(body.minWithdrawalUsd * 100) / 100;
      }
      db.financeSettings.updatedAt = now;

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "FINANCE_SETTINGS_UPDATED",
        entityType: "FINANCE",
        entityId: "finance_settings",
        details: `Taxas/limites atualizados: USD/BRL=${db.financeSettings.usdToBrlRate}, USDT/BRL=${db.financeSettings.usdtToBrlRate}.`,
        ip,
      });

      return db.financeSettings;
    });

    return NextResponse.json({ ok: true, financeSettings: updated });
  }

  if (body.action === "ADD_PAYOUT_ACCOUNT") {
    const validation = validatePayoutAccountInput(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const created = await mutateDb((db) => {
      const now = new Date().toISOString();
      const makeDefault = body.isDefault || db.payoutAccounts.length === 0;
      if (makeDefault) {
        for (const a of db.payoutAccounts) a.isDefault = false;
      }
      const account = {
        id: generateId("payacc"),
        ...validation.clean,
        isDefault: makeDefault,
        createdAt: now,
      };
      db.payoutAccounts.unshift(account);

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PAYOUT_ACCOUNT_ADDED",
        entityType: "FINANCE",
        entityId: account.id,
        details: `Conta de saque adicionada: ${account.type} (${account.label}).`,
        ip,
      });

      return account;
    });

    return NextResponse.json({ ok: true, account: created }, { status: 201 });
  }

  if (body.action === "DELETE_PAYOUT_ACCOUNT") {
    const outcome = await mutateDb((db) => {
      const idx = db.payoutAccounts.findIndex((a) => a.id === body.accountId);
      if (idx < 0) return { error: "Conta não encontrada." as const, status: 404 };
      const [removed] = db.payoutAccounts.splice(idx, 1);
      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "PAYOUT_ACCOUNT_DELETED",
        entityType: "FINANCE",
        entityId: removed.id,
        details: `Conta de saque removida: ${removed.type} (${removed.label}).`,
        ip,
      });
      return { ok: true as const };
    });
    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "SET_DEFAULT_ACCOUNT") {
    const outcome = await mutateDb((db) => {
      const target = db.payoutAccounts.find((a) => a.id === body.accountId);
      if (!target) return { error: "Conta não encontrada." as const, status: 404 };
      for (const a of db.payoutAccounts) a.isDefault = a.id === target.id;
      return { ok: true as const };
    });
    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação não suportada." }, { status: 400 });
}

