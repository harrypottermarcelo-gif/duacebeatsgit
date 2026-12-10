// DUACE MUSIC STORE — Catalog Data Model & Blueprint Items (Phase 4)
// NOTE: Beats & Plugins listed below are clean architectural catalog slots ready for
// real master WAV uploads (Phase 7 AI Beat Manager) and real plugin installers (Phase 6/8).
// All pricing tiers in BRL and USD are fully configurable by the artist.

import { CURATED_PHOTOS } from "@/data/duace";

export type LicenseCode = "BASIC" | "PREMIUM" | "UNLIMITED" | "EXCLUSIVE";

export interface StoreLicenseTier {
  code: LicenseCode;
  namePt: string;
  nameEn: string;
  priceBrl: number;
  priceUsd: number;
  formats: string[];
  streamLimitPt: string;
  streamLimitEn: string;
  salesLimitPt: string;
  salesLimitEn: string;
  musicVideoLimitPt: string;
  musicVideoLimitEn: string;
  radioAllowed: boolean;
  isExclusive: boolean;
  recommended?: boolean;
  customClausePt?: string;
  customClauseEn?: string;
}

export interface StoreBeat {
  id: string;
  slug: string;
  title: string;
  bpm: number;
  musicalKey: string;
  scale: "Minor" | "Major";
  durationSec: number;
  genre: "Trap" | "Funk Automotivo" | "Phonk / Eletrônica" | "Afro / Urban" | "Rap / Boom Bap";
  subgenre: string;
  moods: string[];
  tags: string[];
  cover: string;
  descriptionPt: string;
  descriptionEn: string;
  previewAudioUrl: string | null; // null = uses honest Web Audio Synth Tempo Preview until WAV master upload
  synthProfile: {
    rootFreq: number;
    pattern: "trap" | "funk" | "phonk" | "afro";
  };
  waveform: number[];
  isExclusiveSold: boolean;
  priceOverrides?: Partial<Record<LicenseCode, { brl: number; usd: number }>>;
}

export interface PluginVersionInfo {
  version: string;
  releasedAt: string;
  changelogPt: string;
  changelogEn: string;
  platforms: ("macOS Universal (Apple Silicon + Intel)" | "Windows 10/11 64-bit")[];
}

export interface StorePlugin {
  id: string;
  slug: string;
  name: string;
  category: "Dynamics / Saturation" | "808 & Sub Engine" | "Vocal / FX Chain";
  taglinePt: string;
  taglineEn: string;
  descriptionPt: string;
  descriptionEn: string;
  priceBrl: number;
  priceUsd: number;
  formats: ("VST3" | "AU" | "AAX")[];
  osSupport: string[];
  maxActivations: number;
  latestVersion: string;
  requirementsPt: string[];
  requirementsEn: string[];
  featuresPt: string[];
  featuresEn: string[];
  installStepsPt: string[];
  installStepsEn: string[];
  versions: PluginVersionInfo[];
  accentColor: "signal" | "bronze";
  knobs: { label: string; value: number; unit: string }[];
  status: "CATALOG_READY" | "COMING_SOON";
}

export const STORE_LICENSE_TIERS: StoreLicenseTier[] = [
  {
    code: "BASIC",
    namePt: "Basic Lease",
    nameEn: "Basic Lease",
    priceBrl: 149,
    priceUsd: 35,
    formats: ["MP3 320kbps (Sem Tag)", "Contrato de Licença PDF"],
    streamLimitPt: "Até 50.000 streams",
    streamLimitEn: "Up to 50,000 streams",
    salesLimitPt: "Até 2.500 cópias / downloads",
    salesLimitEn: "Up to 2,500 commercial units",
    musicVideoLimitPt: "1 videoclipe não monetizado",
    musicVideoLimitEn: "1 non-monetized music video",
    radioAllowed: false,
    isExclusive: false,
  },
  {
    code: "PREMIUM",
    namePt: "Premium Lease",
    nameEn: "Premium Lease",
    priceBrl: 299,
    priceUsd: 69,
    formats: ["WAV 24-bit Master", "MP3 320kbps", "Contrato de Licença PDF"],
    streamLimitPt: "Até 500.000 streams",
    streamLimitEn: "Up to 500,000 streams",
    salesLimitPt: "Até 10.000 cópias / downloads",
    salesLimitEn: "Up to 10,000 commercial units",
    musicVideoLimitPt: "1 videoclipe monetizado",
    musicVideoLimitEn: "1 monetized music video",
    radioAllowed: true,
    isExclusive: false,
    recommended: true,
  },
  {
    code: "UNLIMITED",
    namePt: "Unlimited Lease",
    nameEn: "Unlimited Lease",
    priceBrl: 599,
    priceUsd: 139,
    formats: ["WAV 24-bit Master", "Trackout Stems (ZIP)", "MP3 320kbps", "Contrato PDF"],
    streamLimitPt: "Streams ilimitados",
    streamLimitEn: "Unlimited audio streams",
    salesLimitPt: "Cópias ilimitadas",
    salesLimitEn: "Unlimited commercial sales",
    musicVideoLimitPt: "Videoclipes ilimitados",
    musicVideoLimitEn: "Unlimited music videos",
    radioAllowed: true,
    isExclusive: false,
  },
  {
    code: "EXCLUSIVE",
    namePt: "Exclusive Rights",
    nameEn: "Exclusive Rights",
    priceBrl: 2490,
    priceUsd: 590,
    formats: [
      "WAV 24-bit Master",
      "Full Trackout Stems (ZIP)",
      "MP3 320kbps",
      "Contrato Exclusivo PDF + Retirada da Loja",
    ],
    streamLimitPt: "Uso comercial ilimitado e exclusivo",
    streamLimitEn: "Unlimited exclusive commercial use",
    salesLimitPt: "Ilimitado (exclusividade de mercado)",
    salesLimitEn: "Unlimited (removed from store)",
    musicVideoLimitPt: "Ilimitado (TV, Cinema, Sync)",
    musicVideoLimitEn: "Unlimited (TV, Film, Sync)",
    radioAllowed: true,
    isExclusive: true,
  },
];

export const STORE_BEATS_CATALOG: StoreBeat[] = [
  {
    id: "beat_obsidian_pulse",
    slug: "obsidian-pulse",
    title: "Obsidian Pulse",
    bpm: 132,
    musicalKey: "F#",
    scale: "Minor",
    durationSec: 194,
    genre: "Phonk / Eletrônica",
    subgenre: "Electronic Funk Phonk",
    moods: ["Dark", "High-Energy", "Club"],
    tags: ["phonk", "eletronica", "funk", "club", "festival", "alok-style"],
    cover: CURATED_PHOTOS.heroLedMono,
    descriptionPt:
      "Instrumental híbrido de alta tensão unindo baixo eletrônico saturado, percussão de pista e cowbells estilizados — calibrado para grandes festivais e vocais agressivos.",
    descriptionEn:
      "High-voltage hybrid instrumental fusing saturated electronic bass, club percussion, and razor-sharp groove — built for main-stage vocals and crossover singles.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 92.5, pattern: "phonk" },
    waveform: [22, 34, 58, 72, 90, 64, 82, 95, 76, 52, 68, 88, 92, 60, 78, 84, 96, 70, 58, 86, 94, 66, 48, 74, 90, 82, 60, 44, 72, 88, 78, 54],
    isExclusiveSold: false,
  },
  {
    id: "beat_marmore_nocturne",
    slug: "marmore-nocturne",
    title: "Mármore Nocturne",
    bpm: 140,
    musicalKey: "C",
    scale: "Minor",
    durationSec: 186,
    genre: "Trap",
    subgenre: "Luxury Dark Trap",
    moods: ["Cinematic", "Dark", "Confident"],
    tags: ["trap", "dark-trap", "808", "cinematic", "rap-br"],
    cover: CURATED_PHOTOS.editorialStairs,
    descriptionPt:
      "Trap cinematográfico com texturas orquestrais sutis, 808 profundo em C menor e hi-hats cirúrgicos — pensado para versos de impacto e estética editorial.",
    descriptionEn:
      "Cinematic dark trap with lush minor-key textures, deep C-minor 808s, and surgical hi-hat architecture tailored for commanding vocal delivery.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 65.41, pattern: "trap" },
    waveform: [18, 28, 44, 62, 86, 74, 60, 92, 84, 68, 50, 78, 96, 82, 64, 72, 90, 86, 54, 68, 88, 76, 62, 94, 80, 58, 70, 84, 66, 46, 36, 24],
    isExclusiveSold: false,
  },
  {
    id: "beat_baile_voltagem",
    slug: "baile-voltagem",
    title: "Baile Voltagem",
    bpm: 130,
    musicalKey: "A",
    scale: "Minor",
    durationSec: 168,
    genre: "Funk Automotivo",
    subgenre: "Automotivo / Mandelão Moderno",
    moods: ["Explosive", "Hypnotic", "Dancefloor"],
    tags: ["funk", "automotivo", "baile", "sub-bass", "brasil"],
    cover: CURATED_PHOTOS.festivalCrowd,
    descriptionPt:
      "Batida automotiva com sub-grave de paredão, transientes limpos e espaço dedicado para voz principal — mixagem pronta para dominar pistas e playlists.",
    descriptionEn:
      "High-impact Brazilian automotivo funk driven by club-ready sub-bass, clean transients, and carved vocal pocket built to dominate sound systems.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 110.0, pattern: "funk" },
    waveform: [30, 66, 88, 52, 94, 78, 46, 92, 84, 58, 96, 72, 50, 90, 86, 62, 94, 76, 48, 88, 92, 64, 82, 96, 70, 54, 86, 78, 60, 84, 52, 34],
    isExclusiveSold: false,
  },
  {
    id: "beat_rio_paris_express",
    slug: "rio-paris-express",
    title: "Rio–Paris Express",
    bpm: 114,
    musicalKey: "G",
    scale: "Minor",
    durationSec: 202,
    genre: "Afro / Urban",
    subgenre: "Afro-Trap Internacional",
    moods: ["Smooth", "Global", "Late Night"],
    tags: ["afrotrap", "international", "groove", "melodic", "crossover"],
    cover: CURATED_PHOTOS.boothCyan,
    descriptionPt:
      "Groove afro-urbano melódico conectando percussão brasileira, synths quentes e cadência internacional — ideal para parcerias bilíngues Brasil × Europa/Latam.",
    descriptionEn:
      "Melodic afro-urban groove connecting Brazilian percussion, warm analog synths, and international bounce tailored for bilingual global crossovers.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 98.0, pattern: "afro" },
    waveform: [24, 42, 58, 70, 64, 80, 74, 56, 82, 88, 66, 72, 86, 78, 60, 74, 90, 82, 68, 76, 84, 70, 58, 78, 86, 72, 64, 70, 56, 46, 36, 22],
    isExclusiveSold: false,
  },
  {
    id: "beat_led_protocol",
    slug: "led-protocol",
    title: "LED Protocol",
    bpm: 146,
    musicalKey: "D",
    scale: "Minor",
    durationSec: 179,
    genre: "Trap",
    subgenre: "Rage / Festival Trap",
    moods: ["Aggressive", "Futuristic", "Stadium"],
    tags: ["rage", "trap", "festival", "synth", "heavy-808"],
    cover: CURATED_PHOTOS.stageLedSteel,
    descriptionPt:
      "Sintetizadores futuristas, distorção controlada de hardware e drops construídos para abrir shows de festival com máxima energia.",
    descriptionEn:
      "Futuristic lead synths, controlled hardware saturation, and stadium-sized drops engineered to open festival sets at peak intensity.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 73.42, pattern: "trap" },
    waveform: [28, 46, 74, 92, 86, 98, 72, 60, 88, 96, 82, 90, 68, 84, 94, 76, 92, 98, 80, 64, 90, 94, 78, 86, 72, 92, 88, 66, 54, 42, 34, 20],
    isExclusiveSold: false,
  },
  {
    id: "beat_zona_sul_gold",
    slug: "zona-sul-gold",
    title: "Zona Sul Gold",
    bpm: 94,
    musicalKey: "E",
    scale: "Minor",
    durationSec: 210,
    genre: "Rap / Boom Bap",
    subgenre: "Modern Executive Hip-Hop",
    moods: ["Soulful", "Classic", "Executive"],
    tags: ["rap", "boombap", "hiphop", "classic", "analog"],
    cover: CURATED_PHOTOS.clubPioneer,
    descriptionPt:
      "Bateria orgânica com swing clássico de estúdio analógico, acordes sofisticados e graves redondos honrando a escola do rap nacional com acabamento moderno.",
    descriptionEn:
      "Organic analog-swung drums, lush chords, and warm low-end honoring classic hip-hop heritage with modern mastering-grade polish.",
    previewAudioUrl: null,
    synthProfile: { rootFreq: 82.41, pattern: "afro" },
    waveform: [20, 38, 62, 54, 76, 68, 48, 80, 72, 58, 84, 66, 52, 78, 70, 60, 82, 74, 54, 76, 68, 56, 80, 72, 60, 74, 64, 50, 44, 34, 28, 18],
    isExclusiveSold: false,
  },
];

export const STORE_PLUGINS_CATALOG: StorePlugin[] = [
  {
    id: "plugin_duace_sub_forge",
    slug: "duace-sub-forge",
    name: "DUACE SUB FORGE",
    category: "808 & Sub Engine",
    taglinePt: "Motor proprietário de 808, sub-grave de paredão e saturação harmônica cirúrgica.",
    taglineEn: "Proprietary 808, club sub-bass shaper, and surgical harmonic saturation engine.",
    descriptionPt:
      "Desenvolvido a partir da cadeia de mixagem utilizada por DUACE em palcos de 80 mil pessoas e produções de funk, trap e eletrônica. Garante graves traduzíveis tanto em celulares quanto em sistemas line-array de festival.",
    descriptionEn:
      "Engineered from DUACE's real stage and studio low-end chain across funk, trap, and electronic records. Delivers mono-tight sub weight that translates effortlessly from mobile speakers to festival line arrays.",
    priceBrl: 249,
    priceUsd: 49,
    formats: ["VST3", "AU", "AAX"],
    osSupport: ["macOS 12+ (Apple Silicon & Intel)", "Windows 10 / 11 (64-bit)"],
    maxActivations: 3,
    latestVersion: "1.0.0",
    requirementsPt: [
      "macOS 12 Monterey ou superior (Universal Binary M1/M2/M3/M4 & Intel)",
      "Windows 10 ou 11 (64-bit)",
      "DAW compatível com VST3, AU ou AAX (Ableton Live, FL Studio, Logic Pro, Pro Tools, Cubase)",
      "Conexão à internet apenas na ativação inicial da licença (suporte offline pós-ativação)",
    ],
    requirementsEn: [
      "macOS 12 Monterey or newer (Universal Binary Apple Silicon & Intel)",
      "Windows 10 or 11 (64-bit)",
      "VST3, AU, or AAX host DAW (Ableton Live, FL Studio, Logic Pro, Pro Tools, Cubase)",
      "Internet required only for initial license activation (offline capable afterward)",
    ],
    featuresPt: [
      "Controle Mono-Lock abaixo de 120 Hz com filtro phase-coherent",
      "3 algoritmos de saturação analógica: Tape, Tube e Baile Drive",
      "Transient Punch dedicado para cortar a mix sem perder headroom",
      "Oversampling selecionável até 8x com latência zero no modo Live",
      "45+ presets calibrados por DUACE para Trap, Funk Automotivo e Phonk",
    ],
    featuresEn: [
      "Phase-coherent Mono-Lock below 120 Hz for club-ready translation",
      "3 analog-modeled drive circuits: Tape, Tube, and Baile Drive",
      "Dedicated Transient Punch shaper preserving master headroom",
      "Selectable up to 8x oversampling with zero-latency Live Mode",
      "45+ signature DUACE presets for Trap, Automotivo Funk & Phonk",
    ],
    installStepsPt: [
      "Após confirmação do pagamento, acesse a Área do Cliente e baixe o instalador para macOS ou Windows.",
      "Execute o instalador e selecione os formatos desejados (VST3 / AU / AAX).",
      "Abra o plugin na sua DAW e insira sua chave de licença única (até 3 dispositivos simultâneos).",
      "Gerencie ou revogue máquinas ativadas a qualquer momento no seu painel.",
    ],
    installStepsEn: [
      "After payment confirmation, open your Client Area and download the macOS or Windows installer.",
      "Run the installer and select your preferred plugin formats (VST3 / AU / AAX).",
      "Load the plugin inside your DAW and enter your unique license key (up to 3 devices).",
      "Manage or deactivate machines anytime directly from your Client Area.",
    ],
    versions: [
      {
        version: "1.0.0",
        releasedAt: "2026-Q1",
        changelogPt: "Arquitetura inicial preparada para distribuição com licenciamento por chave/dispositivo.",
        changelogEn: "Initial release architecture prepared with device-bound licensing.",
        platforms: ["macOS Universal (Apple Silicon + Intel)", "Windows 10/11 64-bit"],
      },
    ],
    accentColor: "signal",
    knobs: [
      { label: "SUB WEIGHT", value: 78, unit: "%" },
      { label: "BAILE DRIVE", value: 64, unit: "dB" },
      { label: "MONO LOCK", value: 110, unit: "Hz" },
      { label: "PUNCH", value: 52, unit: "%" },
    ],
    status: "CATALOG_READY",
  },
  {
    id: "plugin_duace_vox_architect",
    slug: "duace-vox-architect",
    name: "DUACE VOX ARCHITECT",
    category: "Vocal / FX Chain",
    taglinePt: "Cadeia vocal de estúdio em um painel: compressão paralela, ar editorial e ambiência rítmica.",
    taglineEn: "All-in-one studio vocal chain: parallel compression, sheen, and rhythmic space.",
    descriptionPt:
      "Projetado para encaixar vocais de rap, trap e funk na frente do beat em segundos — combinando de-esser inteligente, compressão estilo hardware 1176/LA-2A e delay sincronizado ao BPM.",
    descriptionEn:
      "Designed to seat rap, trap, and funk vocals dead-center on top of dense beats in seconds — combining smart de-essing, optical/FET compression, and tempo-synced throw delays.",
    priceBrl: 299,
    priceUsd: 59,
    formats: ["VST3", "AU", "AAX"],
    osSupport: ["macOS 12+ (Apple Silicon & Intel)", "Windows 10 / 11 (64-bit)"],
    maxActivations: 3,
    latestVersion: "1.0.0",
    requirementsPt: [
      "macOS 12 Monterey ou superior (Apple Silicon & Intel)",
      "Windows 10 ou 11 (64-bit)",
      "DAW compatível com VST3, AU ou AAX",
    ],
    requirementsEn: [
      "macOS 12 Monterey or newer (Apple Silicon & Intel)",
      "Windows 10 or 11 (64-bit)",
      "VST3, AU, or AAX host DAW",
    ],
    featuresPt: [
      "Compressor Dual-Stage (FET rápido + Optical suave) com medidor GR em tempo real",
      "Dynamic Presence EQ para brilho sem sibilância",
      "Throw Delay sincronizado ao BPM com ducking automático na voz principal",
      "Preservação de CPU para uso direto durante gravação de voz",
    ],
    featuresEn: [
      "Dual-Stage Compressor (fast FET + smooth Optical) with live GR metering",
      "Dynamic Presence EQ for glossy air without harsh sibilance",
      "BPM-synced Throw Delay with built-in vocal ducking",
      "Ultra-low CPU footprint ready for real-time tracking",
    ],
    installStepsPt: [
      "Baixe o instalador oficial na Área do Cliente pós-confirmação de pagamento.",
      "Instale os formatos VST3 / AU / AAX e reinicie sua DAW.",
      "Ative com sua chave pessoal DUACE (válida em até 3 computadores).",
    ],
    installStepsEn: [
      "Download the official installer inside your Client Area after payment confirmation.",
      "Install VST3 / AU / AAX binaries and rescan plugins in your DAW.",
      "Activate using your personal DUACE key (valid across up to 3 computers).",
    ],
    versions: [
      {
        version: "1.0.0",
        releasedAt: "2026-Q1",
        changelogPt: "Estrutura de catálogo, requisitos, changelog e ativação pronta para binários finais.",
        changelogEn: "Catalog, requirements, changelog, and licensing pipeline ready for final binaries.",
        platforms: ["macOS Universal (Apple Silicon + Intel)", "Windows 10/11 64-bit"],
      },
    ],
    accentColor: "bronze",
    knobs: [
      { label: "COMP GR", value: 68, unit: "%" },
      { label: "AIR SHEEN", value: 46, unit: "kHz" },
      { label: "DE-ESS", value: 38, unit: "%" },
      { label: "THROW", value: 32, unit: "1/8" },
    ],
    status: "CATALOG_READY",
  },
];

export function getBeatPriceForTier(
  beat: StoreBeat,
  tierCode: LicenseCode,
  tiers: StoreLicenseTier[] = STORE_LICENSE_TIERS
): { brl: number; usd: number } {
  const override = beat.priceOverrides?.[tierCode];
  if (override) return override;
  const tier = tiers.find((t) => t.code === tierCode) ?? STORE_LICENSE_TIERS.find((t) => t.code === tierCode)!;
  return { brl: tier.priceBrl, usd: tier.priceUsd };
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

