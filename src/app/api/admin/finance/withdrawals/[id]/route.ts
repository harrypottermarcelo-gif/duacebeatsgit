import { NextRequest, NextResponse } from "next/server";
import { getClientIp, requireSuperAdmin } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb } from "@/server/db";
import { computeWalletBalances } from "@/server/finance";

// STRICTLY SUPER_ADMIN (DUACE) ONLY — Mark withdrawal settled (with TX hash / PIX E2E ID) or cancel & restore balance
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = (await req.json().catch(() => null)) as {
    action?: "MARK_COMPLETED" | "CANCEL";
    txHashOrReceipt?: string;
    notes?: string;
  } | null;

  if (!body?.action || !["MARK_COMPLETED", "CANCEL"].includes(body.action)) {
    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  }

  const ip = getClientIp(req);

  const outcome = await mutateDb((db) => {
    const wd = db.withdrawals.find((w) => w.id === id);
    if (!wd) return { error: "Solicitação de saque não encontrada." as const, status: 404 };
    if (wd.status === "COMPLETED" || wd.status === "CANCELLED") {
      return {
        error: `Saque ${wd.referenceCode} já finalizado com status ${wd.status}.` as const,
        status: 409,
      };
    }

    const now = new Date().toISOString();

    if (body.action === "MARK_COMPLETED") {
      const receipt = (body.txHashOrReceipt || "").trim().slice(0, 140);
      if (receipt.length < 4) {
        return {
          error: "Informe o TX Hash da blockchain ou o ID/comprovante PIX/bancário para confirmar a liquidação." as const,
          status: 400,
        };
      }
      wd.status = "COMPLETED";
      wd.txHashOrReceipt = receipt;
      if (body.notes) wd.notes = body.notes.trim().slice(0, 240);
      wd.completedAt = now;
      wd.updatedAt = now;

      appendAudit(db, {
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "WITHDRAWAL_COMPLETED",
        entityType: "FINANCE",
        entityId: wd.id,
        details: `Saque ${wd.referenceCode} (${wd.currency} ${wd.amount.toFixed(2)}) liquidado. Comprovante/TX: ${receipt}.`,
        ip,
      });

      return { ok: true as const, withdrawal: wd, balances: computeWalletBalances(db) };
    }

    // CANCEL -> automatically restore deducted amount to Super Admin ledger
    wd.status = "CANCELLED";
    wd.updatedAt = now;
    if (body.notes) wd.notes = body.notes.trim().slice(0, 240);

    db.walletLedger.unshift({
      id: generateId("led"),
      type: "CREDIT_WITHDRAWAL_CANCELLED",
      currency: wd.currency,
      grossAmount: wd.amount,
      feeAmount: 0,
      netAmount: wd.amount,
      paymentMethod: wd.destinationType,
      referenceId: wd.id,
      referenceLabel: wd.referenceCode,
      description: `Estorno de saldo por cancelamento do saque ${wd.referenceCode}`,
      createdAt: now,
    });

    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "WITHDRAWAL_CANCELLED",
      entityType: "FINANCE",
      entityId: wd.id,
      details: `Saque ${wd.referenceCode} cancelado e saldo ${wd.currency} ${wd.amount.toFixed(2)} restaurado no ledger.`,
      ip,
    });

    return { ok: true as const, withdrawal: wd, balances: computeWalletBalances(db) };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json(outcome);
}

