import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DUACE_BRAND,
  FEATURED_RELEASES,
  MAIN_SHOWS,
  VERIFIED_COLLABORATORS,
  VERIFIED_PRESS,
} from "@/data/duace";

export const runtime = "nodejs";

function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/\u00D7/g, "x")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const words = sanitizeWinAnsi(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawParagraph(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  font: PDFFont,
  fontSize: number,
  lineHeight: number,
  color: ReturnType<typeof rgb>
): number {
  const lines = wrapText(text, font, fontSize, maxWidth);
  let cursorY = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursorY, size: fontSize, font, color });
    cursorY -= lineHeight;
  }
  return cursorY;
}

export async function GET(req: NextRequest) {
  try {
    const langParam = req.nextUrl.searchParams.get("lang");
    const isEn = langParam === "en";

    const pdf = await PDFDocument.create();
    pdf.setTitle(
      isEn
        ? "DUACE (Marcelo Favilla) — Official Press Kit & EPK"
        : "DUACE (Marcelo Favilla) — Press Kit & Mídia Kit Oficial"
    );
    pdf.setAuthor("DUACE (duace.com.br)");
    pdf.setSubject("Official Artist Press Kit / Electronic Press Kit");

    const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdf.embedFont(StandardFonts.Courier);

    // Brand Colors (Dual-Surface)
    const obsidian = rgb(14 / 255, 14 / 255, 13 / 255);
    const graphite = rgb(23 / 255, 23 / 255, 22 / 255);
    const alabaster = rgb(242 / 255, 238 / 255, 230 / 255);
    const travertine = rgb(229 / 255, 223 / 215 > 1 ? 223 / 255 : 223 / 255, 211 / 255);
    const carbon = rgb(20 / 255, 20 / 255, 19 / 255);
    const mutedDark = rgb(156 / 255, 152 / 255, 144 / 255);
    const mutedLight = rgb(92 / 255, 88 / 255, 80 / 255);
    const signal = rgb(255 / 255, 107 / 255, 0 / 255);
    const bronze = rgb(184 / 255, 139 / 255, 74 / 255);

    // Load local official media
    const mediaRoot = path.join(process.cwd(), "public", "media", "duace");
    const [wordmarkLightBytes, wordmarkDarkBytes, portraitBytes, stageBytes] =
      await Promise.all([
        fs.readFile(path.join(mediaRoot, "logos", "wordmark-2026-light.png")),
        fs.readFile(path.join(mediaRoot, "logos", "wordmark-2026-dark.png")),
        fs.readFile(path.join(mediaRoot, "photos", "editorial-tuxedo-stairs.jpg")),
        fs.readFile(path.join(mediaRoot, "photos", "stage-mclan-collab.jpg")),
      ]);

    const wordmarkLight = await pdf.embedPng(wordmarkLightBytes);
    const wordmarkDark = await pdf.embedPng(wordmarkDarkBytes);
    const portraitImg = await pdf.embedJpg(portraitBytes);
    const stageImg = await pdf.embedJpg(stageBytes);

    // A4 Portrait (595.28 x 841.89)
    const W = 595.28;
    const H = 841.89;

    // =====================================================
    // PAGE 1 — COVER (STAGE OBSIDIAN)
    // =====================================================
    const p1 = pdf.addPage([W, H]);
    p1.drawRectangle({ x: 0, y: 0, width: W, height: H, color: obsidian });

    // Top orange accent rule
    p1.drawRectangle({ x: 42, y: H - 46, width: W - 84, height: 2, color: signal });

    p1.drawText(
      sanitizeWinAnsi(
        isEn
          ? "OFFICIAL ELECTRONIC PRESS KIT  //  BRAZIL & INTERNATIONAL"
          : "PRESS KIT & MÍDIA KIT OFICIAL  //  BRASIL & INTERNACIONAL"
      ),
      { x: 42, y: H - 64, size: 8.5, font: fontMono, color: signal }
    );

    // Official Wordmark
    const wm1W = 245;
    const wm1H = (wordmarkLight.height / wordmarkLight.width) * wm1W;
    p1.drawImage(wordmarkLight, { x: 42, y: H - 130, width: wm1W, height: wm1H });

    p1.drawText(
      sanitizeWinAnsi(
        isEn
          ? "MARCELO FAVILLA  *  MUSIC PRODUCER  *  DJ  *  RECORDING ARTIST"
          : "MARCELO FAVILLA  *  PRODUTOR MUSICAL  *  DJ  *  ARTISTA"
      ),
      { x: 42, y: H - 154, size: 10, font: fontBold, color: alabaster }
    );

    // Editorial Portrait on right/center-right
    const photoW = 270;
    const photoH = 405;
    p1.drawRectangle({
      x: W - 42 - photoW - 3,
      y: H - 185 - photoH - 3,
      width: photoW + 6,
      height: photoH + 6,
      color: bronze,
    });
    p1.drawImage(portraitImg, {
      x: W - 42 - photoW,
      y: H - 185 - photoH,
      width: photoW,
      height: photoH,
    });

    // Left Column Editorial Pitch + Verified Highlights
    const leftX = 42;
    const leftW = W - 84 - photoW - 26;
    let curY = H - 205;

    p1.drawText(isEn ? "PROFILE" : "POSICIONAMENTO", {
      x: leftX,
      y: curY,
      size: 8.5,
      font: fontMono,
      color: bronze,
    });
    curY -= 18;

    curY = drawParagraph(
      p1,
      isEn ? DUACE_BRAND.shortBioEn : DUACE_BRAND.shortBioPt,
      leftX,
      curY,
      leftW,
      fontRegular,
      10,
      15,
      alabaster
    );

    // Telemetry boxes on left column
    curY -= 18;
    const stats = [
      {
        val: "320k+",
        lbl: isEn ? "Combined main-stage crowds" : "Público nos principais palcos",
      },
      {
        val: "80k",
        lbl: isEn ? "Peak event: Deixa em Off" : "Recorde: Deixa em Off",
      },
      {
        val: "Gramado + Netflix",
        lbl: isEn ? "Film: Noites Alienígenas" : "Longa: Noites Alienígenas",
      },
      {
        val: "DJ Cia & MC Lan",
        lbl: isEn ? "Official DJ & Studio Partner" : "Braço direito & DJ Oficial",
      },
    ];

    for (const st of stats) {
      p1.drawRectangle({
        x: leftX,
        y: curY - 40,
        width: leftW,
        height: 44,
        color: graphite,
      });
      p1.drawRectangle({
        x: leftX,
        y: curY - 40,
        width: 3,
        height: 44,
        color: signal,
      });
      p1.drawText(sanitizeWinAnsi(st.val), {
        x: leftX + 12,
        y: curY - 17,
        size: 12,
        font: fontBold,
        color: alabaster,
      });
      p1.drawText(sanitizeWinAnsi(st.lbl), {
        x: leftX + 12,
        y: curY - 32,
        size: 8,
        font: fontMono,
        color: mutedDark,
      });
      curY -= 54;
    }

    // Bottom Booking Strip on Page 1
    p1.drawRectangle({ x: 42, y: 120, width: W - 84, height: 1, color: bronze });
    p1.drawText(
      sanitizeWinAnsi(isEn ? "BOOKING, SHOWS & PRESS" : "BOOKING, SHOWS & IMPRENSA"),
      { x: 42, y: 98, size: 8.5, font: fontMono, color: signal }
    );
    p1.drawText(
      sanitizeWinAnsi(
        `${DUACE_BRAND.bookingEmail}   |   WhatsApp: ${DUACE_BRAND.bookingWhatsappDisplay}   |   Instagram: ${DUACE_BRAND.instagramHandle}`
      ),
      { x: 42, y: 78, size: 9.5, font: fontBold, color: alabaster }
    );
    p1.drawText(
      sanitizeWinAnsi(
        `${DUACE_BRAND.domain}   |   YouTube: music.youtube.com/@Duace   |   linktr.ee/duaceoficial`
      ),
      { x: 42, y: 60, size: 8, font: fontMono, color: mutedDark }
    );

    // =====================================================
    // PAGE 2 — OFFICIAL RELEASE & MAIN SHOWS (MARBLE ALABASTER)
    // =====================================================
    const p2 = pdf.addPage([W, H]);
    p2.drawRectangle({ x: 0, y: 0, width: W, height: H, color: alabaster });

    const wm2W = 120;
    const wm2H = (wordmarkDark.height / wordmarkDark.width) * wm2W;
    p2.drawImage(wordmarkDark, { x: 42, y: H - 64, width: wm2W, height: wm2H });
    p2.drawText(isEn ? "01 // OFFICIAL PRESS RELEASE" : "01 // RELEASE OFICIAL", {
      x: W - 210,
      y: H - 56,
      size: 8.5,
      font: fontMono,
      color: signal,
    });
    p2.drawRectangle({ x: 42, y: H - 76, width: W - 84, height: 1, color: bronze });

    let y2 = H - 108;
    p2.drawText(
      sanitizeWinAnsi(
        isEn
          ? "From Precision Studio Craft to Brazil's Largest Stages."
          : "Do Estúdio de Alta Precisão aos Maiores Palcos do País."
      ),
      { x: 42, y: y2, size: 17, font: fontBold, color: carbon }
    );
    y2 -= 28;

    const fullBio = isEn ? DUACE_BRAND.fullBioEn : DUACE_BRAND.fullBioPt;
    for (const para of fullBio) {
      y2 = drawParagraph(p2, para, 42, y2, W - 84, fontRegular, 10, 15.5, carbon);
      y2 -= 10;
    }

    // Collaborators Box
    y2 -= 6;
    p2.drawRectangle({
      x: 42,
      y: y2 - 74,
      width: W - 84,
      height: 82,
      color: travertine,
    });
    p2.drawText(
      sanitizeWinAnsi(
        isEn
          ? "COLLABORATIONS, SAME STAGES & SHARED EVENTS"
          : "COLABORAÇÕES, MESMO PALCO & GRANDES EVENTOS"
      ),
      { x: 54, y: y2 - 10, size: 8.5, font: fontMono, color: signal }
    );
    drawParagraph(
      p2,
      VERIFIED_COLLABORATORS.join("  *  "),
      54,
      y2 - 28,
      W - 108,
      fontBold,
      9.5,
      14,
      carbon
    );
    y2 -= 96;

    // Main Shows Table
    p2.drawText(
      sanitizeWinAnsi(isEn ? "02 // MAIN SHOWS & FESTIVALS" : "02 // PRINCIPAIS PALCOS & FESTIVAIS"),
      { x: 42, y: y2, size: 9, font: fontMono, color: signal }
    );
    y2 -= 20;

    const colW = (W - 96) / 2;
    MAIN_SHOWS.forEach((show, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 42 + col * (colW + 12);
      const by = y2 - row * 42;
      p2.drawRectangle({ x: bx, y: by - 28, width: colW, height: 34, color: travertine });
      p2.drawText(sanitizeWinAnsi(`${show.name}${show.year ? ` (${show.year})` : ""}`), {
        x: bx + 10,
        y: by - 14,
        size: 10,
        font: fontBold,
        color: carbon,
      });
      p2.drawText(
        sanitizeWinAnsi(`${show.crowd} ${isEn ? "attendees" : "pessoas"}`),
        {
          x: bx + colW - 88,
          y: by - 14,
          size: 8.5,
          font: fontMono,
          color: signal,
        }
      );
    });

    y2 -= Math.ceil(MAIN_SHOWS.length / 2) * 42 + 18;

    // Cinema & Press Box
    p2.drawText(
      sanitizeWinAnsi(isEn ? "03 // CINEMA & PRESS HIGHLIGHTS" : "03 // CINEMA & IMPRENSA"),
      { x: 42, y: y2, size: 9, font: fontMono, color: signal }
    );
    y2 -= 18;
    for (const pr of VERIFIED_PRESS) {
      const line = `${pr.outlet.toUpperCase()} — ${pr.headline}`;
      y2 = drawParagraph(p2, line, 42, y2, W - 84, fontRegular, 9, 13.5, mutedLight);
      y2 -= 4;
    }

    p2.drawText(
      sanitizeWinAnsi(`DUACE OFFICIAL PRESS KIT  *  ${DUACE_BRAND.domain}  *  PAGE 02 / 03`),
      { x: 42, y: 28, size: 7.5, font: fontMono, color: mutedLight }
    );

    // =====================================================
    // PAGE 3 — FEATURED RELEASES & YOUTUBE LINKS (OBSIDIAN)
    // =====================================================
    const p3 = pdf.addPage([W, H]);
    p3.drawRectangle({ x: 0, y: 0, width: W, height: H, color: obsidian });

    p3.drawImage(wordmarkLight, { x: 42, y: H - 64, width: wm2W, height: wm2H });
    p3.drawText(
      isEn ? "04 // FEATURED RELEASES & YOUTUBE" : "04 // LANÇAMENTOS & YOUTUBE",
      { x: W - 240, y: H - 56, size: 8.5, font: fontMono, color: signal }
    );
    p3.drawRectangle({ x: 42, y: H - 76, width: W - 84, height: 1, color: bronze });

    // Wide Live Stage Banner
    const bannerW = W - 84;
    const bannerH = 155;
    p3.drawImage(stageImg, {
      x: 42,
      y: H - 94 - bannerH,
      width: bannerW,
      height: bannerH,
    });
    p3.drawRectangle({
      x: 42,
      y: H - 94 - bannerH,
      width: 195,
      height: 18,
      color: obsidian,
    });
    p3.drawText("DUACE x MC LAN // LIVE FESTIVAL STAGE", {
      x: 48,
      y: H - 94 - bannerH + 5,
      size: 7.5,
      font: fontMono,
      color: alabaster,
    });

    let y3 = H - 274;
    p3.drawText(
      sanitizeWinAnsi(
        isEn
          ? "MAJOR RELEASES, CREDITS & VERIFIED YOUTUBE LINKS"
          : "PRINCIPAIS LANÇAMENTOS, CRÉDITOS & LINKS DO YOUTUBE"
      ),
      { x: 42, y: y3, size: 9, font: fontMono, color: signal }
    );
    y3 -= 20;

    for (const rel of FEATURED_RELEASES) {
      p3.drawRectangle({ x: 42, y: y3 - 26, width: W - 84, height: 32, color: graphite });
      p3.drawText(sanitizeWinAnsi(`${rel.title} (${rel.year}) — ${rel.artists}`), {
        x: 52,
        y: y3 - 10,
        size: 9,
        font: fontBold,
        color: alabaster,
      });
      p3.drawText(
        sanitizeWinAnsi(`${isEn ? rel.roleEn : rel.rolePt}  |  ${rel.youtubeUrl}`),
        {
          x: 52,
          y: y3 - 22,
          size: 7.5,
          font: fontMono,
          color: bronze,
        }
      );
      y3 -= 36;
      if (y3 < 95) break;
    }

    p3.drawRectangle({ x: 42, y: 66, width: W - 84, height: 1, color: signal });
    p3.drawText(
      sanitizeWinAnsi(
        `BOOKING: ${DUACE_BRAND.bookingEmail}  *  WHATSAPP: ${DUACE_BRAND.bookingWhatsappDisplay}  *  ${DUACE_BRAND.instagramHandle}`
      ),
      { x: 42, y: 46, size: 8.5, font: fontBold, color: alabaster }
    );
    p3.drawText(
      sanitizeWinAnsi(`DUACE OFFICIAL PRESS KIT  *  ${DUACE_BRAND.domain}  *  PAGE 03 / 03`),
      { x: 42, y: 28, size: 7.5, font: fontMono, color: mutedDark }
    );

    const pdfBytes = await pdf.save();
    const filename = isEn ? "DUACE-Official-Press-Kit-EN.pdf" : "DUACE-Press-Kit-Oficial-PT.pdf";

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    console.error("[PressKit PDF Error]", err);
    return NextResponse.json(
      { error: "Failed to generate Press Kit PDF" },
      { status: 500 }
    );
  }
}
