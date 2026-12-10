import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  getBeatPriceForTier,
  LicenseCode,
  STORE_BEATS_CATALOG,
  STORE_LICENSE_TIERS,
} from "@/data/store";
import { DUACE_BRAND } from "@/data/duace";
import { readDb } from "@/server/db";

export const runtime = "nodejs";

function sanitize(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const words = sanitize(text).split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= maxW) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawBlock(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  maxW: number,
  font: PDFFont,
  size: number,
  lh: number,
  color: ReturnType<typeof rgb>
): number {
  const lines = wrap(text, font, size, maxW);
  let curY = y;
  for (const line of lines) {
    page.drawText(line, { x, y: curY, size, font, color });
    curY -= lh;
  }
  return curY;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const beatSlug = sp.get("beatSlug") || STORE_BEATS_CATALOG[0].slug;
    const tierParam = (sp.get("tier") || "PREMIUM").toUpperCase() as LicenseCode;
    const isEn = sp.get("lang") === "en";
    const currency = sp.get("currency") === "USD" ? "USD" : "BRL";
    const buyer = (sp.get("buyer") || (isEn ? "[BUYER LEGAL NAME]" : "[NOME LEGAL DO COMPRADOR]")).slice(0, 90);

    const db = await readDb();
    const activeTiers = db.licenseTiers?.length ? db.licenseTiers : STORE_LICENSE_TIERS;

    const beat = STORE_BEATS_CATALOG.find((b) => b.slug === beatSlug);
    const tier = activeTiers.find((t) => t.code === tierParam);

    if (!beat || !tier) {
      return NextResponse.json({ error: "Beat or license tier not found" }, { status: 404 });
    }

    const price = getBeatPriceForTier(beat, tier.code, activeTiers);
    const priceFormatted =
      currency === "BRL" ? `R$ ${price.brl.toFixed(2).replace(".", ",")}` : `USD $${price.usd.toFixed(2)}`;

    const issuedDate = new Date().toISOString().slice(0, 10);
    const contractRef = `DUACE-${tier.code}-${beat.slug.toUpperCase().slice(0, 8)}-PREVIEW`;
    const fingerprint = crypto
      .createHash("sha256")
      .update(`${contractRef}|${beat.id}|${tier.code}|${buyer}|${issuedDate}`)
      .digest("hex")
      .slice(0, 24)
      .toUpperCase();

    const pdf = await PDFDocument.create();
    pdf.setTitle(`DUACE License Agreement — ${beat.title} (${tier.code})`);
    pdf.setAuthor("DUACE (Marcelo Favilla)");

    const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdf.embedFont(StandardFonts.Courier);

    const alabaster = rgb(242 / 255, 238 / 255, 230 / 255);
    const travertine = rgb(229 / 255, 223 / 255, 211 / 255);
    const carbon = rgb(20 / 255, 20 / 255, 19 / 255);
    const muted = rgb(92 / 255, 88 / 255, 80 / 255);
    const signal = rgb(255 / 255, 107 / 255, 0 / 255);
    const bronze = rgb(184 / 255, 139 / 255, 74 / 255);

    const wmBytes = await fs.readFile(
      path.join(process.cwd(), "public", "media", "duace", "logos", "wordmark-2026-dark.png")
    );
    const wordmark = await pdf.embedPng(wmBytes);

    const W = 595.28;
    const H = 841.89;
    const page = pdf.addPage([W, H]);

    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: alabaster });

    // Top preview banner (strict compliance: never valid without confirmed webhook payment)
    page.drawRectangle({ x: 0, y: H - 28, width: W, height: 28, color: carbon });
    page.drawText(
      sanitize(
        isEn
          ? "CONTRACT PREVIEW ONLY — NOT VALID FOR COMMERCIAL RELEASE UNTIL PAYMENT WEBHOOK CONFIRMATION"
          : "MODELO DE PRÉ-VISUALIZAÇÃO — SEM VALIDADE COMERCIAL ATÉ CONFIRMAÇÃO DE PAGAMENTO VIA WEBHOOK"
      ),
      { x: 42, y: H - 18, size: 7.4, font: fontMono, color: signal }
    );

    // Header
    const wmW = 128;
    const wmH = (wordmark.height / wordmark.width) * wmW;
    page.drawImage(wordmark, { x: 42, y: H - 76, width: wmW, height: wmH });
    page.drawText(
      sanitize(isEn ? "MUSIC LICENSE AGREEMENT" : "CONTRATO DE LICENCIAMENTO MUSICAL"),
      { x: W - 245, y: H - 64, size: 10.5, font: fontBold, color: carbon }
    );
    page.drawText(sanitize(`REF: ${contractRef}`), {
      x: W - 245,
      y: H - 78,
      size: 7.5,
      font: fontMono,
      color: signal,
    });
    page.drawRectangle({ x: 42, y: H - 90, width: W - 84, height: 1.5, color: bronze });

    // Metadata grid
    let y = H - 115;
    page.drawRectangle({ x: 42, y: y - 82, width: W - 84, height: 92, color: travertine });
    page.drawRectangle({ x: 42, y: y - 82, width: 3, height: 92, color: signal });

    const leftCol = 54;
    const rightCol = 315;
    page.drawText(isEn ? "LICENSOR (PRODUCER)" : "LICENCIANTE (PRODUTOR)", {
      x: leftCol,
      y: y - 8,
      size: 7.5,
      font: fontMono,
      color: muted,
    });
    page.drawText(sanitize(`${DUACE_BRAND.legalName} ("DUACE")`), {
      x: leftCol,
      y: y - 22,
      size: 10,
      font: fontBold,
      color: carbon,
    });

    page.drawText(isEn ? "LICENSEE (BUYER)" : "LICENCIADO (COMPRADOR)", {
      x: rightCol,
      y: y - 8,
      size: 7.5,
      font: fontMono,
      color: muted,
    });
    page.drawText(sanitize(buyer), {
      x: rightCol,
      y: y - 22,
      size: 10,
      font: fontBold,
      color: carbon,
    });

    page.drawText(isEn ? "INSTRUMENTAL / WORK" : "OBRA INSTRUMENTAL (BEAT)", {
      x: leftCol,
      y: y - 46,
      size: 7.5,
      font: fontMono,
      color: muted,
    });
    page.drawText(
      sanitize(`${beat.title}  (${beat.bpm} BPM | ${beat.musicalKey} ${beat.scale})`),
      { x: leftCol, y: y - 60, size: 9.5, font: fontBold, color: carbon }
    );

    page.drawText(isEn ? "LICENSE TIER & FEE" : "MODALIDADE & VALOR", {
      x: rightCol,
      y: y - 46,
      size: 7.5,
      font: fontMono,
      color: muted,
    });
    page.drawText(
      sanitize(`${isEn ? tier.nameEn : tier.namePt}  —  ${priceFormatted}`),
      { x: rightCol, y: y - 60, size: 9.5, font: fontBold, color: signal }
    );

    page.drawText(sanitize(`${isEn ? "DATE" : "DATA"}: ${issuedDate}   |   SHA-256: ${fingerprint}`), {
      x: leftCol,
      y: y - 76,
      size: 7.5,
      font: fontMono,
      color: muted,
    });

    // Clauses
    y -= 110;
    const clauses = isEn
      ? [
          {
            title: "1. GRANT OF RIGHTS",
            body: tier.isExclusive
              ? `Upon confirmed payment, Licensor grants Licensee EXCLUSIVE commercial rights to record, release, and monetize a new vocal master using the instrumental "${beat.title}". Following confirmation, the instrumental will be permanently removed from sale on duace.com.br, while preserving previously issued non-exclusive leases.`
              : `Upon confirmed payment, Licensor grants Licensee a NON-EXCLUSIVE, worldwide license to record vocals over "${beat.title}" and distribute the resulting New Song within the usage caps specified below.`,
          },
          {
            title: "2. DELIVERED MASTER FILES",
            body: `Included formats for ${tier.nameEn}: ${tier.formats.join(", ")}. Downloads are delivered via temporary encrypted signed URLs inside the Buyer's Client Area strictly after payment confirmation.`,
          },
          {
            title: "3. COMMERCIAL USAGE LIMITS",
            body: `Audio Streams: ${tier.streamLimitEn}. Commercial Sales/Downloads: ${tier.salesLimitEn}. Music Videos: ${tier.musicVideoLimitEn}. Radio Broadcasting: ${tier.radioAllowed ? "Permitted" : "Not included in this tier"}.`,
          },
          {
            title: "4. MANDATORY PRODUCER CREDIT & PUBLISHING",
            body: `Licensee agrees to credit Licensor on all digital platforms, metadata, and visual materials as "Prod. DUACE" (Marcelo Favilla). Publishing/composition splits remain 50% Licensor / 50% Licensee unless otherwise amended in writing.`,
          },
          {
            title: "5. RESTRICTIONS & INTELLECTUAL PROPERTY",
            body: `Licensee may not resell, redistribute, register Content ID claims over the raw instrumental, or upload the untagged beat standalone to streaming services or AI training datasets.`,
          },
        ]
      : [
          {
            title: "1. CONCESSÃO DE DIREITOS",
            body: tier.isExclusive
              ? `Mediante pagamento confirmado, o Licenciante concede ao Licenciado direitos comerciais EXCLUSIVOS para gravar, lançar e monetizar uma nova obra vocal sobre o instrumental "${beat.title}". Após confirmação, o beat é retirado permanentemente de venda em duace.com.br, preservando eventuais licenças não-exclusivas emitidas anteriormente.`
              : `Mediante pagamento confirmado, o Licenciante concede ao Licenciado licença NÃO-EXCLUSIVA, de alcance mundial, para gravação vocal sobre "${beat.title}" e exploração comercial da Nova Obra dentro dos limites definidos abaixo.`,
          },
          {
            title: "2. ARQUIVOS ENTREGUES",
            body: `Formatos incluídos na modalidade ${tier.namePt}: ${tier.formats.join(", ")}. Os arquivos originais são disponibilizados exclusivamente via URLs assinadas temporárias na Área do Cliente após confirmação do pagamento.`,
          },
          {
            title: "3. LIMITES DE USO COMERCIAL",
            body: `Streams em plataformas digitais: ${tier.streamLimitPt}. Vendas/Downloads: ${tier.salesLimitPt}. Videoclipes: ${tier.musicVideoLimitPt}. Execução em Rádio: ${tier.radioAllowed ? "Permitida" : "Não incluída nesta modalidade"}.`,
          },
          {
            title: "4. CRÉDITO OBRIGATÓRIO & DIREITOS AUTORAIS",
            body: `O Licenciado compromete-se a creditar o Produtor em todas as plataformas de streaming, metadados e materiais promocionais como "Prod. DUACE" (Marcelo Favilla). A divisão autoral (publishing) segue o padrão 50% Produtor / 50% Artista, salvo aditivo formal em contrário.`,
          },
          {
            title: "5. RESTRIÇÕES & PROPRIEDADE INTELECTUAL",
            body: `É vedado revender, redistribuir, sublicenciar o instrumental isolado, reivindicar Content ID sobre o beat puro ou submeter os arquivos recebidos a bases externas de treinamento de IA.`,
          },
        ];

    const extraClause = isEn ? tier.customClauseEn?.trim() : tier.customClausePt?.trim();
    if (extraClause) {
      clauses.push({
        title: isEn ? "6. SPECIAL LICENSE TERMS" : "6. CONDIÇÕES ESPECIAIS DO PRODUTOR",
        body: extraClause,
      });
    }

    for (const c of clauses) {
      page.drawText(sanitize(c.title), {
        x: 42,
        y,
        size: 9.5,
        font: fontBold,
        color: carbon,
      });
      y -= 15;
      y = drawBlock(page, c.body, 42, y, W - 84, fontRegular, 9, 13.5, muted);
      y -= 14;
    }

    // Signature block
    y = Math.min(y - 8, 135);
    page.drawRectangle({ x: 42, y: y + 18, width: 220, height: 1, color: carbon });
    page.drawRectangle({ x: 330, y: y + 18, width: 220, height: 1, color: carbon });
    page.drawText(sanitize("Marcelo Favilla (DUACE) — Licenciante"), {
      x: 42,
      y: y + 4,
      size: 8,
      font: fontMono,
      color: carbon,
    });
    page.drawText(sanitize(`${buyer} — Licenciado`), {
      x: 330,
      y: y + 4,
      size: 8,
      font: fontMono,
      color: carbon,
    });

    page.drawText(
      sanitize(
        `DUACE MUSIC STORE  *  ${DUACE_BRAND.domain}  *  ${DUACE_BRAND.bookingEmail}  *  HASH ${fingerprint}`
      ),
      { x: 42, y: 28, size: 7.2, font: fontMono, color: muted }
    );

    const bytes = await pdf.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="DUACE-License-${beat.slug}-${tier.code}.pdf"`,
      },
    });
  } catch (err) {
    console.error("[Contract Preview PDF Error]", err);
    return NextResponse.json({ error: "Failed to generate contract preview" }, { status: 500 });
  }
}

