import fs from "node:fs/promises";
import path from "node:path";
import { generateId, generateOpaqueToken, hashPassword } from "@/server/crypto";
import {
  AccountStatus,
  ALL_PERMISSIONS,
  Permission,
  UserRole,
} from "@/server/rbac";
import {
  STORE_BEATS_CATALOG,
  STORE_LICENSE_TIERS,
  STORE_PLUGINS_CATALOG,
  StoreLicenseTier,
} from "@/data/store";
import type { AudioAnalysisResult } from "@/server/audio-analyzer";
import type {
  AiPricingRules,
  BeatCopyResult,
  SmartPricingRecommendation,
} from "@/server/ai-beat-engine";
import type { GeneratedCoverSet } from "@/server/ai-cover-generator";
import type { GeneratedContentPack } from "@/server/ai-content-manager";
import type { RenderedVideoAsset } from "@/server/ai-video-generator";

export type DigitalProductType =
  | "BEAT"
  | "INSTRUMENTAL"
  | "TRILHA"
  | "JINGLE"
  | "EBOOK"
  | "COURSE"
  | "PLUGIN"
  | "PRESET"
  | "SOUND_KIT"
  | "SAMPLE_PACK"
  | "OTHER";

export type BeatAudioKind = "INSTRUMENTAL" | "TRILHA" | "JINGLE";

export interface DbUserSocialLinks {
  instagram?: string;
  youtube?: string;
  spotify?: string;
  appleMusic?: string;
  tiktok?: string;
  website?: string;
}

export interface DbUser {
  id: string;
  username: string | null;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: AccountStatus;
  permissions: Permission[];
  fullName: string;
  artistName: string;
  phone: string;
  avatarUrl: string | null;
  address?: string;
  city?: string;
  country?: string;
  bio?: string;
  socialLinks?: DbUserSocialLinks;
  isOwner: boolean; // True ONLY for Super Admin DUACE — immutable protection
  createdAt: string;
  updatedAt: string;
}

export interface DbSession {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string;
  ip: string;
  expiresAt: string;
  createdAt: string;
}

export interface DbPasswordReset {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface DbProduct {
  id: string;
  slug: string;
  type: DigitalProductType;
  title: string;
  category: string;
  tags: string[];
  descriptionPt: string;
  descriptionEn: string;
  priceBrl: number;
  priceUsd: number;
  promoPriceBrl: number | null;
  promoPriceUsd: number | null;
  bpm: number | null;
  musicalKey: string | null;
  coverUrl: string | null;
  privateFileKey: string | null;
  licenseSummary: string;
  published: boolean;
  featured: boolean;
  salesCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbOrder {
  id: string;
  orderNumber: string;
  userId: string | null;
  buyerName: string;
  buyerEmail: string;
  currency: "BRL" | "USD";
  subtotalAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  totalAmount: number;
  status: "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";
  paymentMethod: string;
  provider?: "MERCADO_PAGO" | "STRIPE" | "DIRECT_PENDING";
  providerPaymentId?: string | null;
  providerCheckoutUrl?: string | null;
  relatedServiceId?: string | null;
  relatedBookingId?: string | null;
  items: {
    productId: string;
    title: string;
    type: DigitalProductType | "SERVICE" | "BOOKING";
    license: string;
    price: number;
  }[];
  createdAt: string;
  paidAt: string | null;
  refundedAt?: string | null;
}

export interface DbServiceRequest {
  id: string;
  userId: string | null;
  orderId: string | null;
  packageId: string;
  packageName: string;
  clientName: string;
  clientEmail: string;
  clientWhatsapp: string;
  projectTitle: string;
  genre: string;
  bpm: string;
  referenceLinks: string;
  notes: string;
  uploadedFileKey: string | null;
  uploadedFileName: string | null;
  currency: "BRL" | "USD";
  amount: number;
  status: "AWAITING_PAYMENT" | "IN_PROGRESS" | "IN_REVIEW" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

export interface DbBooking {
  id: string;
  userId: string | null;
  orderId: string | null;
  category: "STUDIO_SESSION" | "MENTORSHIP";
  optionId: string;
  optionName: string;
  modality: "IN_PERSON" | "ONLINE";
  date: string; // YYYY-MM-DD
  startHour: number; // 10..19
  endHour: number; // startHour + durationHours
  durationHours: number;
  timezone: string;
  clientName: string;
  clientEmail: string;
  clientWhatsapp: string;
  notes: string;
  currency: "BRL" | "USD";
  totalAmount: number;
  depositAmount: number;
  payDepositOnly: boolean;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  googleCalendarEventId: string | null;
  googleCalendarHtmlLink: string | null;
  calendarSyncStatus: "SYNCED" | "LOCAL_ONLY_NO_GOOGLE_CREDS" | "SYNC_ERROR";
  createdAt: string;
  updatedAt: string;
}

export interface DbPluginLicense {
  id: string;
  licenseKey: string;
  orderId: string;
  userId: string | null;
  buyerEmail: string;
  pluginId: string;
  pluginSlug: string;
  pluginName: string;
  maxActivations: number;
  activatedDevices: { deviceHash: string; activatedAt: string }[];
  status: "ACTIVE" | "REVOKED";
  createdAt: string;
}

export interface DbCoupon {
  id: string;
  code: string;
  discountType: "PERCENT" | "FIXED_BRL";
  discountValue: number;
  active: boolean;
  usageCount: number;
  maxUses: number | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface DbBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  active: boolean;
  createdAt: string;
}

export interface DbAuditLog {
  id: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  ip: string;
  createdAt: string;
}

export type WorkflowStepKey =
  | "UPLOAD"
  | "AUDIO_ANALYSIS"
  | "NAMING"
  | "DESCRIPTIONS"
  | "PRICING"
  | "COVER_ART"
  | "VIDEO_YOUTUBE"
  | "VIDEO_REELS"
  | "CONTENT_PACK"
  | "STORE_DRAFT"
  | "PUBLISHED";

export type WorkflowStepStatus = "WAITING" | "PROCESSING" | "DONE" | "NEEDS_REVIEW" | "ERROR";

export interface DbAiBeatStep {
  key: WorkflowStepKey;
  labelPt: string;
  status: WorkflowStepStatus;
  detail: string;
  updatedAt: string;
}

export interface DbAiBeatProject {
  id: string;
  originalFileName: string;
  fileSizeBytes: number;
  fileFormat: "WAV" | "MP3";
  privateMasterKey: string; // Stored strictly inside data/private-uploads/ai-beats/
  watermarkPreviewEnabled: boolean;
  chosenTitle: string;
  nameSuggestions: string[];
  namingProvider: "LOCAL_CONCEPTUAL" | "GEMINI" | "OPENAI";
  analysis: AudioAnalysisResult | null;
  copy: BeatCopyResult | null;
  pricing: SmartPricingRecommendation[];
  selectedCategory: string;
  audioKind?: BeatAudioKind;
  selectedBpm: number | null;
  selectedKey: string | null;
  coverUrl: string;
  coverSet?: GeneratedCoverSet | null;
  youtubeVideo?: RenderedVideoAsset | null;
  reelsVideo?: RenderedVideoAsset | null;
  highlightWindow?: { startSec: number; durationSec: number; reasonPt: string } | null;
  contentPack?: GeneratedContentPack | null;
  publishedProductId: string | null;
  overallStatus: "PROCESSING" | "NEEDS_REVIEW" | "PUBLISHED" | "ERROR";
  steps: DbAiBeatStep[];
  totalCostUsd: number;
  lastError: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbAiCostLog {
  id: string;
  projectId: string | null;
  beatTitle: string;
  category: "AUDIO_ANALYSIS" | "NAMING" | "COPY" | "IMAGE_COVER" | "VIDEO_VISUALIZER";
  provider: string;
  costUsd: number;
  createdAt: string;
}

export interface DbAiSettings {
  monthlyBudgetUsd: number;
  alertThresholdPercent: number;
  preferredLlmProvider: "LOCAL_ONLY" | "GEMINI" | "OPENAI";
  allowExternalLlmMetadata: boolean; // Privacy gate: never sends raw audio; gates even metadata!
  watermarkPreviewDefault: boolean;
  pricingRules: AiPricingRules;
}

export type SocialChannel = "YOUTUBE" | "YOUTUBE_SHORTS" | "INSTAGRAM_REELS";

export interface DbSocialConnection {
  provider: "YOUTUBE" | "INSTAGRAM";
  connected: boolean;
  accountId: string | null;
  accountName: string | null;
  accountHandle: string | null;
  playlists?: { id: string; title: string }[];
  encryptedAccessToken: string | null;
  encryptedRefreshToken: string | null;
  tokenExpiresAt: string | null;
  scopes: string[];
  connectedAt: string | null;
  updatedAt: string;
}

export interface DbPublishingRules {
  explicitPublishingConsent: boolean; // MUST be true before any external API publish!
  defaultYouTubeVisibility: "private" | "unlisted" | "public";
  defaultYouTubeCategoryId: string; // "10" = Music
  defaultYouTubePlaylistId: string;
  allowScheduledPublishing: boolean;
}

export interface DbPublicationJob {
  id: string;
  projectId: string;
  beatTitle: string;
  contentType?: string;
  channel: SocialChannel;
  status:
    | "DRAFT"
    | "SCHEDULED"
    | "PUBLISHING"
    | "PUBLISHED"
    | "MANUAL_PACKAGE_READY"
    | "FAILED";
  visibility: "private" | "unlisted" | "public";
  categoryId: string;
  playlistId: string;
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  videoUrl: string | null;
  thumbnailUrl: string | null;
  scheduledFor: string | null;
  publishedUrl: string | null;
  externalMediaId: string | null;
  statusMessage: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export type PayoutAccountType = "PIX" | "BANK_TRANSFER" | "CRYPTO_WALLET";
export type CryptoAsset = "USDT" | "USDC" | "BTC" | "ETH" | "SOL";
export type CryptoNetwork =
  | "TRC-20"
  | "ERC-20"
  | "POLYGON"
  | "ARBITRUM"
  | "BASE"
  | "SOLANA"
  | "BITCOIN";

export interface DbWalletLedgerEntry {
  id: string;
  type:
    | "CREDIT_SALE"
    | "DEBIT_REFUND"
    | "DEBIT_WITHDRAWAL"
    | "CREDIT_WITHDRAWAL_CANCELLED";
  currency: "BRL" | "USD";
  grossAmount: number;
  feeAmount: number;
  netAmount: number; // positive for credit, negative for debit
  paymentMethod: string;
  referenceId: string; // orderId or withdrawalId
  referenceLabel: string;
  description: string;
  createdAt: string;
}

export interface DbPayoutAccount {
  id: string;
  type: PayoutAccountType;
  label: string;
  holderName: string;
  // PIX fields
  pixKeyType?: "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "RANDOM";
  pixKey?: string;
  // Bank transfer fields
  bankName?: string;
  bankBranch?: string;
  bankAccount?: string;
  documentId?: string;
  // Crypto wallet fields
  cryptoAsset?: CryptoAsset;
  cryptoNetwork?: CryptoNetwork;
  walletAddress?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface DbWithdrawalRequest {
  id: string;
  referenceCode: string;
  currency: "BRL" | "USD";
  amount: number;
  destinationType: PayoutAccountType;
  payoutAccountId: string;
  destinationLabel: string;
  destinationDetails: string;
  cryptoAsset?: CryptoAsset | null;
  cryptoNetwork?: CryptoNetwork | null;
  estimatedCryptoAmount?: number | null;
  conversionRateUsed?: number | null;
  status: "PENDING_EXECUTION" | "PROCESSING" | "COMPLETED" | "CANCELLED";
  executionMode: "MANUAL_SETTLEMENT_REQUIRED" | "GATEWAY_API";
  txHashOrReceipt: string | null;
  notes: string;
  requestedById: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface DbPaymentGatewaysConfig {
  mercadoPago: {
    enabled: boolean;
    encryptedAccessToken: string | null;
    encryptedWebhookSecret: string | null;
    accountLabel: string;
    updatedAt: string | null;
  };
  stripe: {
    enabled: boolean;
    encryptedSecretKey: string | null;
    encryptedWebhookSecret: string | null;
    accountLabel: string;
    updatedAt: string | null;
  };
  crypto: {
    enabled: boolean;
    provider: "NOWPAYMENTS" | "COINBASE_COMMERCE" | "DIRECT_WALLET";
    encryptedApiKey: string | null;
    payoutAsset: CryptoAsset;
    payoutNetwork: CryptoNetwork;
    walletAddress: string;
    accountLabel: string;
    updatedAt: string | null;
  };
}

export interface DbFinanceSettings {
  usdToBrlRate: number;
  usdtToBrlRate: number;
  minWithdrawalBrl: number;
  minWithdrawalUsd: number;
  updatedAt: string;
}

export interface CourseLessonEditSpec {
  cutBreathsAndSilences: boolean;
  silenceThresholdDb: number; // default -34 dB
  minSilenceSec: number; // default 0.45 s
  normalizeAudioLoudness: boolean;
  colorGrade: "STUDIO_CLEAN" | "CINEMATIC_DARK" | "HIGH_CONTRAST" | "NONE";
  highlightZoom: boolean;
  burnSubtitles: boolean;
  subtitleStyle: "CLEAN_BOTTOM" | "BOLD_YELLOW" | "SIGNAL_DUACE";
  playbackSpeed: number; // 0.85..1.5
  trimStartSec: number;
  trimEndSec: number | null;
}

export interface CourseSubtitleCue {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface CourseAgentMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  changesSummary?: string;
  createdAt: string;
}

export interface DbCourseLesson {
  id: string;
  order: number;
  originalFileName: string;
  title: string;
  mode: "RAW_TO_EDIT" | "READY_UPLOAD";
  status: "QUEUED" | "ANALYZING" | "EDITING" | "READY" | "ERROR";
  currentStepLabel: string;
  progressPct: number;
  rawFileKey: string;
  rawPreviewUrl: string;
  editedFileKey: string | null;
  editedPreviewUrl: string | null;
  subtitleSrtUrl: string | null;
  subtitleVttUrl: string | null;
  subtitleEngine: "WHISPER_API" | "LOCAL_SPEECH_SEGMENTS";
  subtitles: CourseSubtitleCue[];
  durationSec: number;
  editedDurationSec: number | null;
  silencesRemovedCount: number;
  timeSavedSec: number;
  width: number;
  height: number;
  fileSizeBytes: number;
  highlights: { startSec: number; endSec: number; label: string }[];
  editSpec: CourseLessonEditSpec;
  agentHistory: CourseAgentMessage[];
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DbCourseDraft {
  id: string;
  title: string;
  category: string;
  descriptionPt: string;
  descriptionEn: string;
  tags: string[];
  priceBrl: number;
  priceUsd: number;
  promoPriceBrl: number | null;
  coverUrl: string | null;
  needsAiEditing: boolean;
  lessons: DbCourseLesson[];
  publishedProductId: string | null;
  status: "DRAFT" | "PROCESSING" | "READY_TO_CONFIRM" | "PUBLISHED";
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface DuaceDatabase {
  version: number;
  users: DbUser[];
  sessions: DbSession[];
  passwordResets: DbPasswordReset[];
  products: DbProduct[];
  licenseTiers: StoreLicenseTier[];
  orders: DbOrder[];
  serviceRequests: DbServiceRequest[];
  bookings: DbBooking[];
  pluginLicenses: DbPluginLicense[];
  aiBeatProjects: DbAiBeatProject[];
  courseDrafts: DbCourseDraft[];
  aiCostLogs: DbAiCostLog[];
  aiSettings: DbAiSettings;
  socialConnections: DbSocialConnection[];
  publishingRules: DbPublishingRules;
  publicationJobs: DbPublicationJob[];
  walletLedger: DbWalletLedgerEntry[];
  payoutAccounts: DbPayoutAccount[];
  withdrawals: DbWithdrawalRequest[];
  financeSettings: DbFinanceSettings;
  paymentGateways: DbPaymentGatewaysConfig;
  coupons: DbCoupon[];
  banners: DbBanner[];
  auditLogs: DbAuditLog[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "duace-os-db.json");

// In-process serialized write queue to prevent concurrent JSON race conditions
let writeQueue: Promise<void> = Promise.resolve();

const DEFAULT_AI_SETTINGS: DbAiSettings = {
  monthlyBudgetUsd: 25,
  alertThresholdPercent: 80,
  preferredLlmProvider: "LOCAL_ONLY",
  allowExternalLlmMetadata: false,
  watermarkPreviewDefault: true,
  pricingRules: {
    highEnergyMultiplier: 1.0,
    wavMasterBonusBrl: 0,
    exclusiveMultiplier: 1.0,
    requireApprovalBeforePublish: true,
  },
};

const DEFAULT_PUBLISHING_RULES: DbPublishingRules = {
  explicitPublishingConsent: false, // STRICT: never auto-publish without initial explicit authorization!
  defaultYouTubeVisibility: "unlisted",
  defaultYouTubeCategoryId: "10", // YouTube Music category
  defaultYouTubePlaylistId: "",
  allowScheduledPublishing: true,
};

const DEFAULT_FINANCE_SETTINGS: DbFinanceSettings = {
  usdToBrlRate: 5.8,
  usdtToBrlRate: 5.8,
  minWithdrawalBrl: 50,
  minWithdrawalUsd: 20,
  updatedAt: new Date().toISOString(),
};

function buildDefaultPaymentGateways(): DbPaymentGatewaysConfig {
  return {
    mercadoPago: {
      enabled: false,
      encryptedAccessToken: null,
      encryptedWebhookSecret: null,
      accountLabel: "",
      updatedAt: null,
    },
    stripe: {
      enabled: false,
      encryptedSecretKey: null,
      encryptedWebhookSecret: null,
      accountLabel: "",
      updatedAt: null,
    },
    crypto: {
      enabled: false,
      provider: "NOWPAYMENTS",
      encryptedApiKey: null,
      payoutAsset: "USDT",
      payoutNetwork: "TRC-20",
      walletAddress: "",
      accountLabel: "",
      updatedAt: null,
    },
  };
}

function buildDefaultSocialConnections(now: string): DbSocialConnection[] {
  return [
    {
      provider: "YOUTUBE",
      connected: false,
      accountId: null,
      accountName: null,
      accountHandle: null,
      playlists: [],
      encryptedAccessToken: null,
      encryptedRefreshToken: null,
      tokenExpiresAt: null,
      scopes: [],
      connectedAt: null,
      updatedAt: now,
    },
    {
      provider: "INSTAGRAM",
      connected: false,
      accountId: null,
      accountName: null,
      accountHandle: null,
      encryptedAccessToken: null,
      encryptedRefreshToken: null,
      tokenExpiresAt: null,
      scopes: [],
      connectedAt: null,
      updatedAt: now,
    },
  ];
}

function getSuperAdminSeedConfig() {
  const configuredPassword = process.env.SUPER_ADMIN_PASSWORD?.trim();
  const bootstrapPassword = configuredPassword || generateOpaqueToken(18);
  if (!configuredPassword) {
    console.warn(
      "[DUACE OS] SUPER_ADMIN_PASSWORD não definida no .env — senha temporária gerada aleatoriamente para o seed inicial. Defina SUPER_ADMIN_PASSWORD no .env.local em produção."
    );
  }
  return {
    email: (process.env.SUPER_ADMIN_EMAIL || "contato@duace.com.br").trim().toLowerCase(),
    password: bootstrapPassword,
    fullName: "Marcelo Favilla (DUACE)",
    username: "DUACE",
  };
}

function buildInitialDatabase(): DuaceDatabase {
  const now = new Date().toISOString();
  const ownerCfg = getSuperAdminSeedConfig();
  const ownerId = "usr_duace_owner";

  const owner: DbUser = {
    id: ownerId,
    username: ownerCfg.username,
    email: ownerCfg.email,
    passwordHash: hashPassword(ownerCfg.password),
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    permissions: [...ALL_PERMISSIONS],
    fullName: ownerCfg.fullName,
    artistName: "DUACE",
    phone: "+55 21 96934-4291",
    avatarUrl: "/media/duace/photos/editorial-tuxedo-stairs.jpg",
    isOwner: true,
    createdAt: now,
    updatedAt: now,
  };

  // Seed existing store catalog into unified Marketplace products (zero fake sales!)
  const seededBeats: DbProduct[] = STORE_BEATS_CATALOG.map((b) => ({
    id: b.id,
    slug: b.slug,
    type: "BEAT",
    title: b.title,
    category: b.genre,
    tags: b.tags,
    descriptionPt: b.descriptionPt,
    descriptionEn: b.descriptionEn,
    priceBrl: 149,
    priceUsd: 35,
    promoPriceBrl: null,
    promoPriceUsd: null,
    bpm: b.bpm,
    musicalKey: `${b.musicalKey} ${b.scale}`,
    coverUrl: b.cover,
    privateFileKey: null,
    licenseSummary: "Basic / Premium / Unlimited / Exclusive",
    published: true,
    featured: b.slug === "obsidian-pulse" || b.slug === "baile-voltagem",
    salesCount: 0,
    createdById: ownerId,
    createdAt: now,
    updatedAt: now,
  }));

  const seededPlugins: DbProduct[] = STORE_PLUGINS_CATALOG.map((p) => ({
    id: p.id,
    slug: p.slug,
    type: "PLUGIN",
    title: p.name,
    category: p.category,
    tags: p.formats,
    descriptionPt: p.descriptionPt,
    descriptionEn: p.descriptionEn,
    priceBrl: p.priceBrl,
    priceUsd: p.priceUsd,
    promoPriceBrl: null,
    promoPriceUsd: null,
    bpm: null,
    musicalKey: null,
    coverUrl: "/media/duace/photos/booth-cyan-closeup.jpg",
    privateFileKey: null,
    licenseSummary: `${p.formats.join(" / ")} • ${p.maxActivations} dispositivos`,
    published: true,
    featured: true,
    salesCount: 0,
    createdById: ownerId,
    createdAt: now,
    updatedAt: now,
  }));

  return {
    version: 1,
    users: [owner],
    sessions: [],
    passwordResets: [],
    products: [...seededBeats, ...seededPlugins],
    licenseTiers: STORE_LICENSE_TIERS.map((t) => ({ ...t, formats: [...t.formats] })),
    orders: [], // Zero fake orders — real metrics only!
    serviceRequests: [],
    bookings: [],
    pluginLicenses: [],
    aiBeatProjects: [],
    courseDrafts: [],
    aiCostLogs: [],
    aiSettings: {
      ...DEFAULT_AI_SETTINGS,
      pricingRules: { ...DEFAULT_AI_SETTINGS.pricingRules },
    },
    socialConnections: buildDefaultSocialConnections(now),
    publishingRules: { ...DEFAULT_PUBLISHING_RULES },
    publicationJobs: [],
    walletLedger: [],
    payoutAccounts: [],
    withdrawals: [],
    financeSettings: { ...DEFAULT_FINANCE_SETTINGS, updatedAt: now },
    paymentGateways: buildDefaultPaymentGateways(),
    coupons: [],
    banners: [
      {
        id: "bnr_launch",
        title: "DUACE MUSIC STORE — BEATS, PLUGINS & SOUND KITS",
        subtitle: "Licenciamento profissional em BRL e USD com contrato PDF automático.",
        ctaText: "Explorar Catálogo",
        ctaHref: "/beats",
        active: true,
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: generateId("aud"),
        actorId: ownerId,
        actorEmail: owner.email,
        actorRole: "SUPER_ADMIN",
        action: "SYSTEM_BOOTSTRAP",
        entityType: "USER",
        entityId: ownerId,
        details: "Conta proprietária SUPER_ADMIN (DUACE) inicializada com proteção imutável.",
        ip: "system",
        createdAt: now,
      },
    ],
  };
}

export async function readDb(): Promise<DuaceDatabase> {
  await writeQueue;
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as DuaceDatabase;
    let dirty = false;
    // Guarantee DUACE owner exists and remains SUPER_ADMIN
    if (!parsed.users.some((u) => u.isOwner && u.role === "SUPER_ADMIN")) {
      const fresh = buildInitialDatabase();
      parsed.users.unshift(fresh.users[0]);
      dirty = true;
    }
    // Backwards-compatible hydration of configurable license tiers & Phase 5 tables
    if (!Array.isArray(parsed.licenseTiers) || parsed.licenseTiers.length === 0) {
      parsed.licenseTiers = STORE_LICENSE_TIERS.map((t) => ({ ...t, formats: [...t.formats] }));
      dirty = true;
    }
    if (!Array.isArray(parsed.serviceRequests)) {
      parsed.serviceRequests = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.bookings)) {
      parsed.bookings = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.pluginLicenses)) {
      parsed.pluginLicenses = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.aiBeatProjects)) {
      parsed.aiBeatProjects = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.aiCostLogs)) {
      parsed.aiCostLogs = [];
      dirty = true;
    }
    if (!parsed.aiSettings) {
      parsed.aiSettings = {
        ...DEFAULT_AI_SETTINGS,
        pricingRules: { ...DEFAULT_AI_SETTINGS.pricingRules },
      };
      dirty = true;
    }
    if (!Array.isArray(parsed.socialConnections) || parsed.socialConnections.length === 0) {
      parsed.socialConnections = buildDefaultSocialConnections(new Date().toISOString());
      dirty = true;
    }
    if (!parsed.publishingRules) {
      parsed.publishingRules = { ...DEFAULT_PUBLISHING_RULES };
      dirty = true;
    }
    if (!Array.isArray(parsed.publicationJobs)) {
      parsed.publicationJobs = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.walletLedger)) {
      parsed.walletLedger = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.payoutAccounts)) {
      parsed.payoutAccounts = [];
      dirty = true;
    }
    if (!Array.isArray(parsed.withdrawals)) {
      parsed.withdrawals = [];
      dirty = true;
    }
    if (!parsed.financeSettings) {
      parsed.financeSettings = { ...DEFAULT_FINANCE_SETTINGS, updatedAt: new Date().toISOString() };
      dirty = true;
    }
    if (!parsed.paymentGateways) {
      parsed.paymentGateways = buildDefaultPaymentGateways();
      dirty = true;
    }
    if (!Array.isArray(parsed.courseDrafts)) {
      parsed.courseDrafts = [];
      dirty = true;
    }
    if (dirty) {
      await persistDbUnlocked(parsed);
    }
    return parsed;
  } catch {
    const initial = buildInitialDatabase();
    await persistDbUnlocked(initial);
    return initial;
  }
}

async function persistDbUnlocked(db: DuaceDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpPath, DB_PATH);
}

export async function mutateDb<T>(fn: (db: DuaceDatabase) => Promise<T> | T): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = await readDbNoWait();
    result = await fn(db);
    await persistDbUnlocked(db);
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

async function readDbNoWait(): Promise<DuaceDatabase> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as DuaceDatabase;
    if (!Array.isArray(parsed.licenseTiers) || parsed.licenseTiers.length === 0) {
      parsed.licenseTiers = STORE_LICENSE_TIERS.map((t) => ({ ...t, formats: [...t.formats] }));
    }
    if (!Array.isArray(parsed.serviceRequests)) parsed.serviceRequests = [];
    if (!Array.isArray(parsed.bookings)) parsed.bookings = [];
    if (!Array.isArray(parsed.pluginLicenses)) parsed.pluginLicenses = [];
    if (!Array.isArray(parsed.aiBeatProjects)) parsed.aiBeatProjects = [];
    if (!Array.isArray(parsed.aiCostLogs)) parsed.aiCostLogs = [];
    if (!parsed.aiSettings) {
      parsed.aiSettings = {
        ...DEFAULT_AI_SETTINGS,
        pricingRules: { ...DEFAULT_AI_SETTINGS.pricingRules },
      };
    }
    if (!Array.isArray(parsed.socialConnections) || parsed.socialConnections.length === 0) {
      parsed.socialConnections = buildDefaultSocialConnections(new Date().toISOString());
    }
    if (!parsed.publishingRules) {
      parsed.publishingRules = { ...DEFAULT_PUBLISHING_RULES };
    }
    if (!Array.isArray(parsed.publicationJobs)) {
      parsed.publicationJobs = [];
    }
    if (!Array.isArray(parsed.walletLedger)) {
      parsed.walletLedger = [];
    }
    if (!Array.isArray(parsed.payoutAccounts)) {
      parsed.payoutAccounts = [];
    }
    if (!Array.isArray(parsed.withdrawals)) {
      parsed.withdrawals = [];
    }
    if (!parsed.financeSettings) {
      parsed.financeSettings = { ...DEFAULT_FINANCE_SETTINGS, updatedAt: new Date().toISOString() };
    }
    if (!parsed.paymentGateways) {
      parsed.paymentGateways = buildDefaultPaymentGateways();
    }
    if (!Array.isArray(parsed.courseDrafts)) {
      parsed.courseDrafts = [];
    }
    return parsed;
  } catch {
    const initial = buildInitialDatabase();
    await persistDbUnlocked(initial);
    return initial;
  }
}

export function appendAudit(
  db: DuaceDatabase,
  entry: Omit<DbAuditLog, "id" | "createdAt">
) {
  db.auditLogs.unshift({
    id: generateId("aud"),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs.length = 500;
  }
}

export function toPublicUser(u: DbUser) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    status: u.status,
    permissions: u.permissions,
    fullName: u.fullName,
    artistName: u.artistName,
    phone: u.phone,
    avatarUrl: u.avatarUrl,
    address: u.address || "",
    city: u.city || "",
    country: u.country || "Brasil",
    bio: u.bio || "",
    socialLinks: u.socialLinks || {},
    isOwner: u.isOwner,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

