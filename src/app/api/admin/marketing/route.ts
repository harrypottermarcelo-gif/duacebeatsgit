import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, requireUserPermission } from "@/server/auth";
import { generateId } from "@/server/crypto";
import { appendAudit, mutateDb, readDb } from "@/server/db";

const couponSchema = z.object({
  resource: z.literal("COUPON"),
  code: z.string().trim().min(3).max(32),
  discountType: z.enum(["PERCENT", "FIXED_BRL"]),
  discountValue: z.number().min(1).max(10000),
  maxUses: z.number().int().min(1).nullable().optional().default(null),
  expiresAt: z.string().nullable().optional().default(null),
});

const bannerSchema = z.object({
  resource: z.literal("BANNER"),
  title: z.string().trim().min(3).max(120),
  subtitle: z.string().trim().max(240).optional().default(""),
  ctaText: z.string().trim().max(40).optional().default("Explorar"),
  ctaHref: z.string().trim().max(160).optional().default("/beats"),
});

const toggleSchema = z.object({
  resource: z.enum(["COUPON", "BANNER"]),
  id: z.string().min(2),
  active: z.boolean(),
});

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, ["marketing.view", "marketing.manage"]);
  if (!auth.ok) return auth.response;

  const db = await readDb();
  return NextResponse.json({ coupons: db.coupons, banners: db.banners });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketing.manage");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    if (body?.resource === "COUPON") {
      const parsed = couponSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Dados inválidos para cupom." }, { status: 400 });
      }
      const codeUpper = parsed.data.code.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      const res = await mutateDb((db) => {
        if (db.coupons.some((c) => c.code === codeUpper)) {
          return { error: "Já existe um cupom com este código." as const };
        }
        const created = {
          id: generateId("cpn"),
          code: codeUpper,
          discountType: parsed.data.discountType,
          discountValue: parsed.data.discountValue,
          active: true,
          usageCount: 0,
          maxUses: parsed.data.maxUses,
          expiresAt: parsed.data.expiresAt,
          createdAt: new Date().toISOString(),
        };
        db.coupons.unshift(created);
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "COUPON_CREATED",
          entityType: "COUPON",
          entityId: created.id,
          details: `Cupom ${created.code} criado (${created.discountType}: ${created.discountValue}).`,
          ip: getClientIp(req),
        });
        return { coupon: created };
      });
      if ("error" in res) return NextResponse.json({ error: res.error }, { status: 409 });
      return NextResponse.json({ ok: true, coupon: res.coupon }, { status: 201 });
    }

    if (body?.resource === "BANNER") {
      const parsed = bannerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Dados inválidos para banner." }, { status: 400 });
      }
      const created = await mutateDb((db) => {
        const b = {
          id: generateId("bnr"),
          title: parsed.data.title,
          subtitle: parsed.data.subtitle,
          ctaText: parsed.data.ctaText,
          ctaHref: parsed.data.ctaHref,
          active: true,
          createdAt: new Date().toISOString(),
        };
        db.banners.unshift(b);
        appendAudit(db, {
          actorId: auth.user.id,
          actorEmail: auth.user.email,
          actorRole: auth.user.role,
          action: "BANNER_CREATED",
          entityType: "BANNER",
          entityId: b.id,
          details: `Banner "${b.title}" criado.`,
          ip: getClientIp(req),
        });
        return b;
      });
      return NextResponse.json({ ok: true, banner: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Recurso de marketing inválido." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar campanha." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketing.manage");
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const ok = await mutateDb((db) => {
    const list = parsed.data.resource === "COUPON" ? db.coupons : db.banners;
    const item = list.find((i) => i.id === parsed.data.id);
    if (!item) return false;
    item.active = parsed.data.active;
    appendAudit(db, {
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: `${parsed.data.resource}_TOGGLED`,
      entityType: parsed.data.resource,
      entityId: item.id,
      details: `Status alterado para active=${parsed.data.active}.`,
      ip: getClientIp(req),
    });
    return true;
  });

  if (!ok) return NextResponse.json({ error: "Item não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

