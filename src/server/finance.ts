import { generateId } from "@/server/crypto";
import type {
  CryptoAsset,
  CryptoNetwork,
  DbOrder,
  DbPayoutAccount,
  DuaceDatabase,
  PayoutAccountType,
} from "@/server/db";
import { getIntegrationsStatus } from "@/server/payments";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round6(n: number): number {
  return Math.round(n * 1_000_000) / 1_000_000;
}

/**
 * Credits a verified PAID order into the Super Admin wallet ledger (idempotent per orderId).
 */
export function creditOrderToLedger(db: DuaceDatabase, order: DbOrder): void {
  const alreadyCredited = db.walletLedger.some(
    (e) => e.type === "CREDIT_SALE" && e.referenceId === order.id
  );
  if (alreadyCredited) return;

  const now = order.paidAt || new Date().toISOString();
  db.walletLedger.unshift({
    id: generateId("led"),
    type: "CREDIT_SALE",
    currency: order.currency,
    grossAmount: round2(order.totalAmount),
    feeAmount: 0, // Real gateway fee populated when reported by webhook; never guessed
    netAmount: round2(order.totalAmount),
    paymentMethod: order.paymentMethod || order.provider || "CARD",
    referenceId: order.id,
    referenceLabel: order.orderNumber,
    description: `Venda confirmada (${order.items.map((i) => i.title).join(", ").slice(0, 120)})`,
    createdAt: now,
  });
}

/**
 * Debits a refunded PAID order from the Super Admin wallet ledger (idempotent per orderId).
 */
export function debitRefundFromLedger(
  db: DuaceDatabase,
  order: DbOrder,
  reason: string
): void {
  const alreadyDebited = db.walletLedger.some(
    (e) => e.type === "DEBIT_REFUND" && e.referenceId === order.id
  );
  if (alreadyDebited) return;

  const now = order.refundedAt || new Date().toISOString();
  db.walletLedger.unshift({
    id: generateId("led"),
    type: "DEBIT_REFUND",
    currency: order.currency,
    grossAmount: round2(order.totalAmount),
    feeAmount: 0,
    netAmount: -round2(order.totalAmount),
    paymentMethod: order.paymentMethod || order.provider || "REFUND",
    referenceId: order.id,
    referenceLabel: order.orderNumber,
    description: `Estorno pedido ${order.orderNumber}: ${reason.slice(0, 120)}`,
    createdAt: now,
  });
}

export interface WalletBalancesSummary {
  availableBrl: number;
  availableUsd: number;
  consolidatedAvailableBrl: number;
  pendingWithdrawalBrl: number;
  pendingWithdrawalUsd: number;
  totalWithdrawnBrl: number;
  totalWithdrawnUsd: number;
  lifetimeNetBrl: number;
  lifetimeNetUsd: number;
  usdToBrlRate: number;
  usdtToBrlRate: number;
}

/**
 * Computes exact real Super Admin balances strictly from walletLedger + legacy PAID orders.
 * Never fabricates any revenue or balance.
 */
export function computeWalletBalances(db: DuaceDatabase): WalletBalancesSummary {
  const rate = db.financeSettings?.usdToBrlRate || 5.8;
  const usdtRate = db.financeSettings?.usdtToBrlRate || rate;

  // Include any historical PAID orders not yet present in walletLedger (seamless upgrade)
  const creditedOrderIds = new Set(
    db.walletLedger.filter((e) => e.type === "CREDIT_SALE").map((e) => e.referenceId)
  );

  let availableBrl = 0;
  let availableUsd = 0;
  let lifetimeNetBrl = 0;
  let lifetimeNetUsd = 0;

  for (const entry of db.walletLedger) {
    if (entry.currency === "BRL") {
      availableBrl += entry.netAmount;
      if (entry.type === "CREDIT_SALE" || entry.type === "DEBIT_REFUND") {
        lifetimeNetBrl += entry.netAmount;
      }
    } else {
      availableUsd += entry.netAmount;
      if (entry.type === "CREDIT_SALE" || entry.type === "DEBIT_REFUND") {
        lifetimeNetUsd += entry.netAmount;
      }
    }
  }

  for (const o of db.orders) {
    if (o.status === "PAID" && !creditedOrderIds.has(o.id)) {
      if (o.currency === "BRL") {
        availableBrl += o.totalAmount;
        lifetimeNetBrl += o.totalAmount;
      } else {
        availableUsd += o.totalAmount;
        lifetimeNetUsd += o.totalAmount;
      }
    }
  }

  let pendingWithdrawalBrl = 0;
  let pendingWithdrawalUsd = 0;
  let totalWithdrawnBrl = 0;
  let totalWithdrawnUsd = 0;

  for (const w of db.withdrawals) {
    if (w.status === "PENDING_EXECUTION" || w.status === "PROCESSING") {
      if (w.currency === "BRL") pendingWithdrawalBrl += w.amount;
      else pendingWithdrawalUsd += w.amount;
    } else if (w.status === "COMPLETED") {
      if (w.currency === "BRL") totalWithdrawnBrl += w.amount;
      else totalWithdrawnUsd += w.amount;
    }
  }

  availableBrl = round2(Math.max(0, availableBrl));
  availableUsd = round2(Math.max(0, availableUsd));

  return {
    availableBrl,
    availableUsd,
    consolidatedAvailableBrl: round2(availableBrl + availableUsd * rate),
    pendingWithdrawalBrl: round2(pendingWithdrawalBrl),
    pendingWithdrawalUsd: round2(pendingWithdrawalUsd),
    totalWithdrawnBrl: round2(totalWithdrawnBrl),
    totalWithdrawnUsd: round2(totalWithdrawnUsd),
    lifetimeNetBrl: round2(Math.max(0, lifetimeNetBrl)),
    lifetimeNetUsd: round2(Math.max(0, lifetimeNetUsd)),
    usdToBrlRate: rate,
    usdtToBrlRate: usdtRate,
  };
}

export interface RevenueInsight {
  id: string;
  tone: "positive" | "opportunity" | "info";
  title: string;
  detail: string;
}

export function normalizePaymentBucket(order: DbOrder): {
  key: "PIX" | "CARD_BR" | "INTERNATIONAL" | "OTHER";
  label: string;
} {
  const m = (order.paymentMethod || "").toUpperCase();
  if (m.includes("PIX")) return { key: "PIX", label: "PIX (Brasil)" };
  if (order.provider === "STRIPE" || order.currency === "USD" || m.includes("STRIPE")) {
    return { key: "INTERNATIONAL", label: "Internacional (Stripe / USD)" };
  }
  if (m.includes("CARD") || m.includes("CART") || m.includes("CREDIT") || order.provider === "MERCADO_PAGO") {
    return { key: "CARD_BR", label: "Cartão de Crédito (BR)" };
  }
  return { key: "OTHER", label: "Outros Métodos" };
}

function getMonthKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const names = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${names[(m - 1) % 12]}/${String(y).slice(-2)}`;
}

export function computeRevenueAnalytics(db: DuaceDatabase, monthParam?: string | null) {
  const now = new Date();
  const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const selectedMonth =
    monthParam && (monthParam === "ALL" || /^\d{4}-\d{2}$/.test(monthParam))
      ? monthParam
      : currentMonthKey;

  const rate = db.financeSettings?.usdToBrlRate || 5.8;

  const inSelectedPeriod = (iso: string) =>
    selectedMonth === "ALL" ? true : getMonthKey(iso) === selectedMonth;

  const periodOrders = db.orders.filter((o) => inSelectedPeriod(o.paidAt || o.createdAt));
  const paidOrders = periodOrders.filter((o) => o.status === "PAID");
  const pendingOrders = periodOrders.filter((o) => o.status === "PENDING");
  const refundedOrders = periodOrders.filter((o) => o.status === "REFUNDED");

  const revenueBrl = round2(
    paidOrders.filter((o) => o.currency === "BRL").reduce((s, o) => s + o.totalAmount, 0)
  );
  const revenueUsd = round2(
    paidOrders.filter((o) => o.currency === "USD").reduce((s, o) => s + o.totalAmount, 0)
  );
  const consolidatedRevenueBrl = round2(revenueBrl + revenueUsd * rate);

  const avgTicketConsolidatedBrl =
    paidOrders.length > 0 ? round2(consolidatedRevenueBrl / paidOrders.length) : 0;

  const conversionRatePercent =
    periodOrders.length > 0 ? round2((paidOrders.length / periodOrders.length) * 100) : 0;

  // Month-over-Month comparison (only when specific month selected)
  let previousConsolidatedBrl = 0;
  let growthPercent: number | null = null;
  if (selectedMonth !== "ALL") {
    const prevKey = getPreviousMonthKey(selectedMonth);
    const prevPaid = db.orders.filter(
      (o) => o.status === "PAID" && getMonthKey(o.paidAt || o.createdAt) === prevKey
    );
    const prevBrl = prevPaid
      .filter((o) => o.currency === "BRL")
      .reduce((s, o) => s + o.totalAmount, 0);
    const prevUsd = prevPaid
      .filter((o) => o.currency === "USD")
      .reduce((s, o) => s + o.totalAmount, 0);
    previousConsolidatedBrl = round2(prevBrl + prevUsd * rate);
    if (previousConsolidatedBrl > 0) {
      growthPercent = round2(
        ((consolidatedRevenueBrl - previousConsolidatedBrl) / previousConsolidatedBrl) * 100
      );
    }
  }

  // Last 6 months series
  const monthlySeries: {
    month: string;
    label: string;
    brl: number;
    usd: number;
    consolidatedBrl: number;
    paidOrders: number;
  }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const mk = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const mPaid = db.orders.filter(
      (o) => o.status === "PAID" && getMonthKey(o.paidAt || o.createdAt) === mk
    );
    const mBrl = round2(
      mPaid.filter((o) => o.currency === "BRL").reduce((s, o) => s + o.totalAmount, 0)
    );
    const mUsd = round2(
      mPaid.filter((o) => o.currency === "USD").reduce((s, o) => s + o.totalAmount, 0)
    );
    monthlySeries.push({
      month: mk,
      label: formatMonthLabel(mk),
      brl: mBrl,
      usd: mUsd,
      consolidatedBrl: round2(mBrl + mUsd * rate),
      paidOrders: mPaid.length,
    });
  }

  // Payment methods breakdown
  const methodMap = new Map<
    string,
    { key: string; label: string; orders: number; consolidatedBrl: number; sharePercent: number }
  >();
  for (const o of paidOrders) {
    const bucket = normalizePaymentBucket(o);
    const amountBrl = o.currency === "BRL" ? o.totalAmount : o.totalAmount * rate;
    const prev = methodMap.get(bucket.key) || {
      key: bucket.key,
      label: bucket.label,
      orders: 0,
      consolidatedBrl: 0,
      sharePercent: 0,
    };
    prev.orders += 1;
    prev.consolidatedBrl = round2(prev.consolidatedBrl + amountBrl);
    methodMap.set(bucket.key, prev);
  }
  const paymentMethods = Array.from(methodMap.values())
    .map((m) => ({
      ...m,
      sharePercent:
        consolidatedRevenueBrl > 0 ? round2((m.consolidatedBrl / consolidatedRevenueBrl) * 100) : 0,
    }))
    .sort((a, b) => b.consolidatedBrl - a.consolidatedBrl);

  // Top products & categories & licenses
  const productMap = new Map<
    string,
    {
      productId: string;
      title: string;
      type: string;
      units: number;
      consolidatedBrl: number;
      sharePercent: number;
    }
  >();
  const categoryMap = new Map<
    string,
    { type: string; label: string; units: number; consolidatedBrl: number; sharePercent: number }
  >();
  const licenseMap = new Map<string, { license: string; units: number; consolidatedBrl: number }>();

  const TYPE_LABELS: Record<string, string> = {
    BEAT: "Beats",
    INSTRUMENTAL: "Instrumentais",
    PLUGIN: "Plugins VST/AU",
    PRESET: "Presets",
    SOUND_KIT: "Sound Kits",
    SAMPLE_PACK: "Sample Packs",
    SERVICE: "Mix & Master",
    BOOKING: "Estúdio & Mentorias",
    OTHER: "Outros Digitais",
  };

  for (const o of paidOrders) {
    const mult = o.currency === "USD" ? rate : 1;
    for (const item of o.items) {
      const valBrl = round2(item.price * mult);
      const p = productMap.get(item.productId) || {
        productId: item.productId,
        title: item.title,
        type: item.type,
        units: 0,
        consolidatedBrl: 0,
        sharePercent: 0,
      };
      p.units += 1;
      p.consolidatedBrl = round2(p.consolidatedBrl + valBrl);
      productMap.set(item.productId, p);

      const cat = categoryMap.get(item.type) || {
        type: item.type,
        label: TYPE_LABELS[item.type] || item.type,
        units: 0,
        consolidatedBrl: 0,
        sharePercent: 0,
      };
      cat.units += 1;
      cat.consolidatedBrl = round2(cat.consolidatedBrl + valBrl);
      categoryMap.set(item.type, cat);

      if (item.license) {
        const lic = licenseMap.get(item.license) || {
          license: item.license,
          units: 0,
          consolidatedBrl: 0,
        };
        lic.units += 1;
        lic.consolidatedBrl = round2(lic.consolidatedBrl + valBrl);
        licenseMap.set(item.license, lic);
      }
    }
  }

  const topProducts = Array.from(productMap.values())
    .map((p) => ({
      ...p,
      sharePercent:
        consolidatedRevenueBrl > 0 ? round2((p.consolidatedBrl / consolidatedRevenueBrl) * 100) : 0,
    }))
    .sort((a, b) => b.consolidatedBrl - a.consolidatedBrl)
    .slice(0, 8);

  const categoryBreakdown = Array.from(categoryMap.values())
    .map((c) => ({
      ...c,
      sharePercent:
        consolidatedRevenueBrl > 0 ? round2((c.consolidatedBrl / consolidatedRevenueBrl) * 100) : 0,
    }))
    .sort((a, b) => b.consolidatedBrl - a.consolidatedBrl);

  const topLicenses = Array.from(licenseMap.values())
    .sort((a, b) => b.consolidatedBrl - a.consolidatedBrl)
    .slice(0, 6);

  // Real deterministic insights ("O que está dando certo")
  const insights: RevenueInsight[] = [];
  const gateways = getIntegrationsStatus();

  if (paidOrders.length === 0) {
    insights.push({
      id: "ins-zero-sales",
      tone: "info",
      title: "Período sem vendas liquidadas ainda",
      detail:
        pendingOrders.length > 0
          ? `Você possui ${pendingOrders.length} pedido(s) aguardando pagamento. Assim que um webhook confirmado do Mercado Pago ou Stripe aprovar a transação, o saldo e o ranking serão atualizados automaticamente.`
          : "Nenhuma venda liquidada neste período. Todos os números exibidos são 100% reais (zero dados fictícios).",
    });
  } else {
    if (topProducts[0]) {
      insights.push({
        id: "ins-top-product",
        tone: "positive",
        title: `Campeão de vendas: ${topProducts[0].title}`,
        detail: `Gerou R$ ${topProducts[0].consolidatedBrl.toFixed(2)} em ${topProducts[0].units} venda(s), representando ${topProducts[0].sharePercent}% do faturamento do período.`,
      });
    }
    if (paymentMethods[0]) {
      insights.push({
        id: "ins-top-method",
        tone: "positive",
        title: `Método preferido: ${paymentMethods[0].label}`,
        detail: `${paymentMethods[0].sharePercent}% da receita veio via ${paymentMethods[0].label} (${paymentMethods[0].orders} pedido(s)).`,
      });
    }
    if (topLicenses[0]) {
      insights.push({
        id: "ins-top-license",
        tone: "positive",
        title: `Licença mais rentável: ${topLicenses[0].license}`,
        detail: `${topLicenses[0].units} licença(s) vendida(s), somando R$ ${topLicenses[0].consolidatedBrl.toFixed(2)}.`,
      });
    }
    if (pendingOrders.length > 0 && conversionRatePercent < 60) {
      insights.push({
        id: "ins-conversion",
        tone: "opportunity",
        title: `Oportunidade de recuperação (${pendingOrders.length} pendentes)`,
        detail: `Taxa de conversão atual de ${conversionRatePercent}%. Criar um cupom temporário ou revisar o fluxo de checkout PIX/Cartão pode destravar pedidos pendentes.`,
      });
    }
    if (revenueUsd > 0 && revenueBrl > 0) {
      const intlShare = round2(((revenueUsd * rate) / consolidatedRevenueBrl) * 100);
      insights.push({
        id: "ins-global",
        tone: "info",
        title: `Mercado Internacional ativo (${intlShare}% da receita)`,
        detail: `Você faturou US$ ${revenueUsd.toFixed(2)} no exterior + R$ ${revenueBrl.toFixed(2)} no Brasil.`,
      });
    }
  }

  const mpActive =
    gateways.mercadoPagoConfigured ||
    Boolean(db.paymentGateways?.mercadoPago.enabled && db.paymentGateways?.mercadoPago.encryptedAccessToken);
  const stripeActive =
    gateways.stripeConfigured ||
    Boolean(db.paymentGateways?.stripe.enabled && db.paymentGateways?.stripe.encryptedSecretKey);
  const cryptoPayoutConfigured = Boolean(
    process.env.CRYPTO_PAYOUT_API_KEY ||
      process.env.NOWPAYMENTS_API_KEY ||
      process.env.COINBASE_COMMERCE_API_KEY ||
      (db.paymentGateways?.crypto.enabled &&
        (db.paymentGateways?.crypto.encryptedApiKey || db.paymentGateways?.crypto.walletAddress))
  );

  if (!mpActive || !stripeActive) {
    insights.push({
      id: "ins-gateways",
      tone: "opportunity",
      title: "Conecte seus gateways de recebimento direto",
      detail: `Mercado Pago (PIX/Cartão BR): ${mpActive ? "Conectado" : "Pendente"} • Stripe (Internacional/USD): ${stripeActive ? "Conectado" : "Pendente"}.`,
    });
  }

  return {
    selectedMonth,
    availableMonths: Array.from(
      new Set([currentMonthKey, ...monthlySeries.map((m) => m.month)])
    ).sort((a, b) => b.localeCompare(a)),
    periodMetrics: {
      revenueBrl,
      revenueUsd,
      consolidatedRevenueBrl,
      previousConsolidatedBrl,
      growthPercent,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      refundedOrdersCount: refundedOrders.length,
      avgTicketConsolidatedBrl,
      conversionRatePercent,
    },
    monthlySeries,
    paymentMethods,
    topProducts,
    categoryBreakdown,
    topLicenses,
    insights,
    integrations: {
      mercadoPagoConfigured: mpActive,
      stripeConfigured: stripeActive,
      cryptoPayoutConfigured,
      requiredEnvForLivePayouts: [
        "MERCADO_PAGO_ACCESS_TOKEN",
        "STRIPE_SECRET_KEY",
        "CRYPTO_PAYOUT_API_KEY",
      ],
    },
  };
}

/**
 * Validates destination account (PIX, Bank Transfer, or Crypto Wallet address per network).
 */
export function validatePayoutAccountInput(input: {
  type: PayoutAccountType;
  label?: string;
  holderName?: string;
  pixKeyType?: DbPayoutAccount["pixKeyType"];
  pixKey?: string;
  bankName?: string;
  bankBranch?: string;
  bankAccount?: string;
  documentId?: string;
  cryptoAsset?: CryptoAsset;
  cryptoNetwork?: CryptoNetwork;
  walletAddress?: string;
}): { ok: true; clean: Omit<DbPayoutAccount, "id" | "isDefault" | "createdAt"> } | { ok: false; error: string } {
  const label = (input.label || "").trim().slice(0, 60);
  const holderName = (input.holderName || "Marcelo Favilla (DUACE)").trim().slice(0, 90);
  if (!label) return { ok: false, error: "Informe um apelido para identificar a conta/carteira." };

  if (input.type === "PIX") {
    const pixKey = (input.pixKey || "").trim();
    const pixKeyType = input.pixKeyType || "RANDOM";
    if (pixKey.length < 5) return { ok: false, error: "Informe uma chave PIX válida." };
    return {
      ok: true,
      clean: { type: "PIX", label, holderName, pixKeyType, pixKey },
    };
  }

  if (input.type === "BANK_TRANSFER") {
    const bankName = (input.bankName || "").trim();
    const bankBranch = (input.bankBranch || "").trim();
    const bankAccount = (input.bankAccount || "").trim();
    const documentId = (input.documentId || "").trim();
    if (!bankName || !bankBranch || !bankAccount) {
      return { ok: false, error: "Informe Banco, Agência e Conta para transferência bancária." };
    }
    return {
      ok: true,
      clean: {
        type: "BANK_TRANSFER",
        label,
        holderName,
        bankName,
        bankBranch,
        bankAccount,
        documentId,
      },
    };
  }

  if (input.type === "CRYPTO_WALLET") {
    const cryptoAsset = input.cryptoAsset || "USDT";
    const cryptoNetwork = input.cryptoNetwork || "TRC-20";
    const walletAddress = (input.walletAddress || "").trim();

    // Strict format validation by network to prevent user typo loss of funds
    if (["ERC-20", "POLYGON", "ARBITRUM", "BASE"].includes(cryptoNetwork)) {
      if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
        return {
          ok: false,
          error: `Endereço EVM inválido para rede ${cryptoNetwork}. Deve iniciar com 0x e conter 42 caracteres hexadecimais.`,
        };
      }
    } else if (cryptoNetwork === "TRC-20") {
      if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(walletAddress)) {
        return {
          ok: false,
          error: "Endereço TRON (TRC-20) inválido. Deve iniciar com 'T' e ter 34 caracteres Base58.",
        };
      }
    } else if (cryptoNetwork === "SOLANA") {
      if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(walletAddress)) {
        return {
          ok: false,
          error: "Endereço Solana inválido (esperado 32 a 44 caracteres Base58).",
        };
      }
    } else if (cryptoNetwork === "BITCOIN") {
      if (!/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(walletAddress)) {
        return {
          ok: false,
          error: "Endereço Bitcoin inválido (deve iniciar com bc1, 1 ou 3).",
        };
      }
    }

    return {
      ok: true,
      clean: {
        type: "CRYPTO_WALLET",
        label,
        holderName,
        cryptoAsset,
        cryptoNetwork,
        walletAddress,
      },
    };
  }

  return { ok: false, error: "Tipo de conta inválido." };
}

export function estimateCryptoTransferAmount(
  amount: number,
  currency: "BRL" | "USD",
  asset: CryptoAsset,
  usdtToBrlRate: number
): { estimatedCryptoAmount: number | null; conversionRateUsed: number | null } {
  // Stablecoins (USDT/USDC) have an exact configurable USD/BRL peg without guessing volatile BTC/ETH spot prices
  if (asset === "USDT" || asset === "USDC") {
    if (currency === "USD") {
      return { estimatedCryptoAmount: round6(amount), conversionRateUsed: 1 };
    }
    const rate = usdtToBrlRate > 0 ? usdtToBrlRate : 5.8;
    return { estimatedCryptoAmount: round6(amount / rate), conversionRateUsed: rate };
  }
  // For volatile assets (BTC/ETH/SOL), never invent a fake spot quote — settled at live execution rate
  return { estimatedCryptoAmount: null, conversionRateUsed: null };
}

export function formatPayoutDestinationDetails(acc: DbPayoutAccount): string {
  if (acc.type === "PIX") {
    return `PIX (${acc.pixKeyType || "CHAVE"}): ${acc.pixKey}`;
  }
  if (acc.type === "BANK_TRANSFER") {
    return `${acc.bankName} • Ag ${acc.bankBranch} • Conta ${acc.bankAccount}`;
  }
  const addr = acc.walletAddress || "";
  const masked = addr.length > 16 ? `${addr.slice(0, 8)}...${addr.slice(-6)}` : addr;
  return `${acc.cryptoAsset} (${acc.cryptoNetwork}) • ${masked}`;
}

