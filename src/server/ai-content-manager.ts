import type { AudioAnalysisResult } from "@/server/audio-analyzer";

export interface GeneratedContentPack {
  storeProductTitle: string;
  purchaseUrl: string;
  thumbnailUrl: string;
  youtubeTitlePt: string;
  youtubeTitleEn: string;
  youtubeDescriptionPt: string;
  youtubeDescriptionEn: string;
  youtubeTags: string[];
  instagramCaptionPt: string;
  instagramCaptionEn: string;
  hashtagsPt: string[];
  hashtagsEn: string[];
  promoTextPt: string;
  promoTextEn: string;
  generatedAt: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function generateAiContentPack(params: {
  title: string;
  analysis: AudioAnalysisResult;
  thumbnailUrl: string;
  storeBaseUrl?: string;
}): GeneratedContentPack {
  const { title, analysis, thumbnailUrl, storeBaseUrl = "https://duace.com.br" } = params;
  const slug = slugify(title) || "beat";
  const purchaseUrl = `${storeBaseUrl}/beats`;
  const keyStr = `${analysis.musicalKey} ${analysis.scale}`;
  const genreClean = analysis.probableGenre;
  const subClean = analysis.probableSubgenre;
  const moodsStr = analysis.moods.join(" • ");

  const youtubeTitlePt = `[BEAT] "${title}" — ${genreClean} / ${subClean} | ${analysis.bpm} BPM (${keyStr}) | Prod. DUACE`;
  const youtubeTitleEn = `[TYPE BEAT] "${title}" — ${subClean} Instrumental | ${analysis.bpm} BPM (${keyStr}) | Prod. DUACE`;

  const youtubeDescriptionPt = [
    `🔥 LICENCIE ESTE BEAT AGORA (WAV + Stems + Contrato PDF):`,
    `👉 ${purchaseUrl}`,
    ``,
    `🎵 Obra: "${title}"`,
    `🎚️ Produção: DUACE (Marcelo Favilla)`,
    `⚡ BPM: ${analysis.bpm} | Tonalidade: ${keyStr} | Estilo: ${genreClean} (${subClean})`,
    `🎯 Atmosfera: ${moodsStr}`,
    ``,
    `📌 LICENÇAS DISPONÍVEIS EM BRL (PIX/Cartão) & USD (Stripe):`,
    `• Basic Lease (MP3 320kbps + Contrato PDF)`,
    `• Premium Lease (WAV 24-bit + MP3 + Contrato PDF)`,
    `• Unlimited Lease (WAV + Trackout Stems ZIP + Contrato PDF)`,
    `• Exclusive Rights (Exclusividade total + Retirada da loja)`,
    ``,
    `⚠️ Uso comercial em plataformas digitais (Spotify, Apple Music, YouTube monetizado) exige aquisição de licença oficial. Crédito obrigatório: "Prod. DUACE".`,
    ``,
    `📲 Booking, Mix & Master e Contato Profissional:`,
    `Site Oficial: ${storeBaseUrl}`,
    `Instagram: https://instagram.com/duaceoficial`,
    `E-mail: contato@duace.com.br`,
  ].join("\n");

  const youtubeDescriptionEn = [
    `🔥 LICENSE THIS INSTRUMENTAL NOW (24-bit WAV + Stems + Instant PDF Contract):`,
    `👉 ${purchaseUrl}`,
    ``,
    `🎵 Track: "${title}"`,
    `🎚️ Produced by: DUACE (Marcelo Favilla)`,
    `⚡ Tempo: ${analysis.bpm} BPM | Key: ${keyStr} | Style: ${genreClean} (${subClean})`,
    `🎯 Mood: ${moodsStr}`,
    ``,
    `📌 AVAILABLE LICENSES (USD & BRL):`,
    `• Basic Lease (Untagged 320kbps MP3 + PDF License)`,
    `• Premium Lease (24-bit Master WAV + MP3 + PDF License)`,
    `• Unlimited Lease (WAV + Trackout Stems ZIP + Unlimited Streams)`,
    `• Exclusive Rights (Full Exclusive License + Removed from Store)`,
    ``,
    `⚠️ Commercial streaming release requires a valid license. Mandatory credit: "Prod. DUACE".`,
    ``,
    `🌐 Official Website & Store: ${storeBaseUrl}`,
    `📸 Instagram: https://instagram.com/duaceoficial`,
    `📩 Business / Mixing & Mastering: contato@duace.com.br`,
  ].join("\n");

  const youtubeTags = Array.from(
    new Set([
      "duace",
      "prod duace",
      title.toLowerCase(),
      `beat ${genreClean.toLowerCase()}`,
      `${subClean.toLowerCase()} beat`,
      `${analysis.bpm} bpm beat`,
      `${keyStr.toLowerCase()} instrumental`,
      "type beat 2026",
      "comprar beat",
      "buy beats online",
      "brazilian producer",
      ...analysis.moods.map((m) => `${m.toLowerCase()} beat`),
    ])
  ).slice(0, 15);

  const hashtagsPt = [
    "#DUACE",
    "#ProdDUACE",
    "#BeatsBR",
    `#${genreClean.replace(/[^a-zA-Z0-9]/g, "")}`,
    "#ProdutorMusical",
    "#BeatmakerBrasil",
    "#Instrumentais",
    "#MusicaUrbana",
    "#EstudioMusical",
  ];

  const hashtagsEn = [
    "#DUACE",
    "#ProdDUACE",
    "#TypeBeat",
    "#BeatsForSale",
    `#${subClean.split(" ")[0].replace(/[^a-zA-Z0-9]/g, "")}Beat`,
    "#MusicProducer",
    "#Beatmaker",
    "#StudioLife",
    "#NewBeat",
  ];

  const instagramCaptionPt = [
    `🔊 "${title}" — novo instrumental disponível na DUACE Music Store.`,
    ``,
    `⚡ ${analysis.bpm} BPM • ${keyStr} • ${subClean}`,
    `Quem você imagina rimando nesse beat? Comenta aqui 👇`,
    ``,
    `🔗 Licenciamento imediato em BRL (PIX) e USD com contrato PDF no link da bio: ${purchaseUrl}`,
    ``,
    hashtagsPt.join(" "),
  ].join("\n");

  const instagramCaptionEn = [
    `🔊 "${title}" — fresh instrumental now live on DUACE Music Store.`,
    ``,
    `⚡ ${analysis.bpm} BPM • ${keyStr} • ${subClean}`,
    `Who needs to jump on this one? Drop a comment 👇`,
    ``,
    `🔗 Instant WAV, Stems & PDF licensing via link in bio: ${purchaseUrl}`,
    ``,
    hashtagsEn.join(" "),
  ].join("\n");

  const promoTextPt = `Novo beat "${title}" (${analysis.bpm} BPM • ${keyStr}) liberado na loja oficial do DUACE! Ouça e garanta sua licença com contrato PDF imediato: ${purchaseUrl} (slug: ${slug})`;
  const promoTextEn = `New instrumental "${title}" (${analysis.bpm} BPM • ${keyStr}) is now live on DUACE Music Store! Stream & license instantly: ${purchaseUrl}`;

  return {
    storeProductTitle: `${title} (${analysis.bpm} BPM • ${keyStr})`,
    purchaseUrl,
    thumbnailUrl,
    youtubeTitlePt,
    youtubeTitleEn,
    youtubeDescriptionPt,
    youtubeDescriptionEn,
    youtubeTags,
    instagramCaptionPt,
    instagramCaptionEn,
    hashtagsPt,
    hashtagsEn,
    promoTextPt,
    promoTextEn,
    generatedAt: new Date().toISOString(),
  };
}

