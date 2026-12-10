import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { STORE_PLUGINS_CATALOG } from "@/data/store";
import { mutateDb } from "@/server/db";

const verifySchema = z.object({
  licenseKey: z
    .string()
    .trim()
    .regex(/^DUACE-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Formato esperado: DUACE-XXXX-XXXX-XXXX"),
  pluginSlug: z.string().trim().min(2),
  deviceHash: z.string().trim().min(8).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          valid: false,
          error: "Chave ou parâmetros de ativação inválidos.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const plugin = STORE_PLUGINS_CATALOG.find((p) => p.slug === parsed.data.pluginSlug);
    if (!plugin) {
      return NextResponse.json({ valid: false, error: "Plugin não encontrado." }, { status: 404 });
    }

    const keyUpper = parsed.data.licenseKey.toUpperCase();
    const res = await mutateDb((db) => {
      const lic = db.pluginLicenses.find(
        (l) => l.licenseKey === keyUpper && l.pluginSlug === plugin.slug
      );
      if (!lic) {
        return { found: false as const };
      }
      if (lic.status !== "ACTIVE") {
        return { found: true as const, revoked: true as const, lic };
      }

      const alreadyRegistered = lic.activatedDevices.some(
        (d) => d.deviceHash === parsed.data.deviceHash
      );
      if (!alreadyRegistered) {
        if (lic.activatedDevices.length >= lic.maxActivations) {
          return { found: true as const, limitReached: true as const, lic };
        }
        lic.activatedDevices.push({
          deviceHash: parsed.data.deviceHash,
          activatedAt: new Date().toISOString(),
        });
      }

      return { found: true as const, active: true as const, lic };
    });

    if (!res.found) {
      return NextResponse.json(
        {
          valid: false,
          status: "KEY_NOT_FOUND",
          plugin: plugin.name,
          latestVersion: plugin.latestVersion,
          maxActivations: plugin.maxActivations,
          note: "Nenhuma chave ativa encontrada. Chaves oficiais são emitidas automaticamente via webhook após confirmação do pagamento.",
        },
        { status: 404 }
      );
    }

    if ("revoked" in res) {
      return NextResponse.json(
        { valid: false, status: "REVOKED", note: "Esta chave foi revogada (pedido reembolsado ou cancelado)." },
        { status: 403 }
      );
    }

    if ("limitReached" in res) {
      return NextResponse.json(
        {
          valid: false,
          status: "ACTIVATION_LIMIT_REACHED",
          note: `Limite de ${res.lic.maxActivations} dispositivos atingido. Desative um dispositivo na Área do Cliente.`,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      valid: true,
      status: "ACTIVE",
      plugin: plugin.name,
      latestVersion: plugin.latestVersion,
      activationsUsed: res.lic.activatedDevices.length,
      maxActivations: res.lic.maxActivations,
      note: "Chave validada e dispositivo autorizado com sucesso.",
    });
  } catch {
    return NextResponse.json({ valid: false, error: "Erro ao validar chave." }, { status: 500 });
  }
}

