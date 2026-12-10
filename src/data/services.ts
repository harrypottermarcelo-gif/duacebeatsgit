// DUACE OS — Phase 5 Professional Services Catalog
// Mix & Master packages, In-Person Studio Sessions, and Mentorships (BRL & USD)

export interface MixMasterPackage {
  id: string;
  slug: string;
  namePt: string;
  nameEn: string;
  taglinePt: string;
  taglineEn: string;
  priceBrl: number;
  priceUsd: number;
  turnaroundDays: number;
  revisionsIncluded: number;
  featuresPt: string[];
  featuresEn: string[];
  recommended?: boolean;
}

export interface StudioSessionOption {
  id: string;
  type: "PRODUCTION" | "VOCAL_RECORDING" | "FINISHING";
  namePt: string;
  nameEn: string;
  descriptionPt: string;
  descriptionEn: string;
  durationHours: 2 | 4 | 8;
  priceBrl: number;
  priceUsd: number;
  depositPercent: number; // e.g. 30% booking deposit
}

export interface MentorshipPackage {
  id: string;
  slug: string;
  namePt: string;
  nameEn: string;
  descriptionPt: string;
  descriptionEn: string;
  sessionsCount: number;
  durationHoursPerSession: number;
  modalities: ("ONLINE" | "IN_PERSON")[];
  priceBrl: number;
  priceUsd: number;
  highlightsPt: string[];
  highlightsEn: string[];
  recommended?: boolean;
}

export const MIX_MASTER_PACKAGES: MixMasterPackage[] = [
  {
    id: "svc_master_single",
    slug: "masterizacao-single",
    namePt: "Masterização Stereo",
    nameEn: "Stereo Mastering",
    taglinePt: "Loudness competitivo, clareza de graves e tradução de pista.",
    taglineEn: "Competitive loudness, tight low-end, and club-system translation.",
    priceBrl: 350,
    priceUsd: 79,
    turnaroundDays: 3,
    revisionsIncluded: 2,
    featuresPt: [
      "Masterização calibrada para Spotify, Apple Music, YouTube & Club",
      "Entrega em WAV 24-bit / 48kHz + MP3 320kbps",
      "Controle rigoroso de True Peak e fase nos sub-graves",
      "Até 2 rodadas de revisão inclusas",
    ],
    featuresEn: [
      "Calibrated mastering for Spotify, Apple Music, YouTube & Club",
      "Delivered in 24-bit / 48kHz WAV + 320kbps MP3",
      "Strict True Peak & sub-bass phase coherence",
      "Up to 2 revision rounds included",
    ],
  },
  {
    id: "svc_mix_master_full",
    slug: "mix-e-master-completo",
    namePt: "Mix & Master Completo",
    nameEn: "Full Mix & Master",
    taglinePt: "Cadeia completa de estúdio do DUACE em stems abertos (até 60 pistas).",
    taglineEn: "DUACE's full studio chain from multitrack stems (up to 60 tracks).",
    priceBrl: 1290,
    priceUsd: 269,
    turnaroundDays: 5,
    revisionsIncluded: 3,
    recommended: true,
    featuresPt: [
      "Mixagem completa de stems (voz, bateria, 808, synths, FX)",
      "Afinação/edição vocal cirúrgica e ambiências sob medida",
      "Masterização final pronta para distribuição global",
      "Entrega: Master Principal + Versão Show (Playback) + Acapella",
      "Até 3 rodadas de revisão com feedback direto",
    ],
    featuresEn: [
      "Full stem mixing (vocals, drums, 808s, synths, FX)",
      "Surgical vocal editing, tuning, and bespoke spatial FX",
      "Final release-ready mastering for global DSPs",
      "Includes Main Master + Show Playback + Acapella",
      "Up to 3 revision rounds with direct feedback",
    ],
  },
  {
    id: "svc_mix_only",
    slug: "mixagem-profissional",
    namePt: "Mixagem de Stems",
    nameEn: "Stem Mixing",
    taglinePt: "Equilíbrio, punch e profundidade mantendo headroom para sua master.",
    taglineEn: "Balance, punch, and depth with clean headroom for mastering.",
    priceBrl: 950,
    priceUsd: 199,
    turnaroundDays: 4,
    revisionsIncluded: 2,
    featuresPt: [
      "Mixagem detalhada em até 48 stems separados",
      "Processamento dinâmico, saturação harmônica e automações",
      "Entrega em WAV 24-bit com -6 dBFS de headroom",
      "Até 2 rodadas de revisão inclusas",
    ],
    featuresEn: [
      "Detailed mixing of up to 48 separated multitrack stems",
      "Dynamic shaping, analog-style saturation & automation",
      "24-bit WAV delivery with -6 dBFS mastering headroom",
      "Up to 2 revision rounds included",
    ],
  },
];

export const STUDIO_SESSION_OPTIONS: StudioSessionOption[] = [
  {
    id: "ses_vocal_2h",
    type: "VOCAL_RECORDING",
    namePt: "Sessão Vocal & Direção (2h)",
    nameEn: "Vocal Recording & Direction (2h)",
    descriptionPt: "Captação vocal de alta definição com direção artística do DUACE e pré-mix instantânea.",
    descriptionEn: "High-definition vocal tracking with artistic direction by DUACE and rough mix.",
    durationHours: 2,
    priceBrl: 650,
    priceUsd: 139,
    depositPercent: 30,
  },
  {
    id: "ses_prod_4h",
    type: "PRODUCTION",
    namePt: "Sessão de Produção Musical (4h)",
    nameEn: "Custom Production Session (4h)",
    descriptionPt: "Criação de instrumental exclusivo do zero, arranjo e guia vocal ao vivo no estúdio.",
    descriptionEn: "Bespoke beat/instrumental creation from scratch, arrangement, and live vocal guide.",
    durationHours: 4,
    priceBrl: 1450,
    priceUsd: 299,
    depositPercent: 30,
  },
  {
    id: "ses_fullday_8h",
    type: "FINISHING",
    namePt: "Diária Executiva de Estúdio (8h)",
    nameEn: "Executive Full Studio Day (8h)",
    descriptionPt: "Imersão completa para fechamento de single/EP: produção, gravação, edição e direção sonora.",
    descriptionEn: "Full-day single/EP immersion: production, vocal tracking, editing, and sonic direction.",
    durationHours: 8,
    priceBrl: 2690,
    priceUsd: 549,
    depositPercent: 30,
  },
];

export const MENTORSHIP_PACKAGES: MentorshipPackage[] = [
  {
    id: "mnt_single_90",
    slug: "mentoria-individual",
    namePt: "Mentoria Individual 1:1",
    nameEn: "1-on-1 Private Mentorship",
    descriptionPt: "Sessão focada em análise de projetos na DAW, mixagem, sound design ou estratégia de lançamento.",
    descriptionEn: "Deep-dive session covering DAW project review, mixing, sound design, or release strategy.",
    sessionsCount: 1,
    durationHoursPerSession: 2,
    modalities: ["ONLINE", "IN_PERSON"],
    priceBrl: 490,
    priceUsd: 99,
    highlightsPt: [
      "Feedback prático ao vivo sobre suas tracks e beats",
      "Revisão de mixagem, graves, timbre e dinâmica",
      "Plano de ação objetivo pós-sessão",
    ],
    highlightsEn: [
      "Live actionable feedback on your tracks and beats",
      "Low-end, vocal chain, and mix dynamics review",
      "Clear post-session execution roadmap",
    ],
  },
  {
    id: "mnt_pack_4",
    slug: "programa-evolucao-4-sessoes",
    namePt: "Programa Evolução (4 Sessões)",
    nameEn: "Pro Producer Program (4 Sessions)",
    descriptionPt: "Acompanhamento mensal estruturado para elevar sua assinatura sonora e posicionamento no mercado.",
    descriptionEn: "Structured 4-session program to level up your sonic signature and commercial positioning.",
    sessionsCount: 4,
    durationHoursPerSession: 2,
    modalities: ["ONLINE", "IN_PERSON"],
    priceBrl: 1690,
    priceUsd: 349,
    recommended: true,
    highlightsPt: [
      "4 encontros individuais (online ou presenciais)",
      "Construção completa de um lançamento do zero à master",
      "Estratégia de catálogo, networking e mercado nacional/global",
      "Prioridade na agenda do estúdio",
    ],
    highlightsEn: [
      "4 private sessions (online or in-person)",
      "End-to-end record build from idea to final master",
      "Catalog strategy, networking, and Brazil/global positioning",
      "Priority studio calendar slots",
    ],
  },
  {
    id: "mnt_exec_consult",
    slug: "consultoria-carreira-lancamento",
    namePt: "Consultoria Artística & A&R",
    nameEn: "Artist & A&R Strategy Consulting",
    descriptionPt: "Direção estratégica para artistas, selos e produtores planejando lançamentos, press kit e shows.",
    descriptionEn: "Strategic direction for artists, labels, and producers planning releases, EPKs, and live shows.",
    sessionsCount: 1,
    durationHoursPerSession: 2,
    modalities: ["ONLINE", "IN_PERSON"],
    priceBrl: 690,
    priceUsd: 149,
    highlightsPt: [
      "Diagnóstico de repertório, identidade visual e posicionamento",
      "Diretrizes de distribuição, créditos e negociação",
      "Roteiro personalizado de lançamento",
    ],
    highlightsEn: [
      "Repertoire, brand identity, and positioning audit",
      "Distribution, credits, and commercial negotiation guidelines",
      "Custom release rollout blueprint",
    ],
  },
];

// Business hours for studio bookings (America/Sao_Paulo, Mon-Sat 10:00-20:00)
export const BOOKING_START_HOUR = 10;
export const BOOKING_END_HOUR = 20;
export const BOOKING_TIMEZONE = "America/Sao_Paulo";

