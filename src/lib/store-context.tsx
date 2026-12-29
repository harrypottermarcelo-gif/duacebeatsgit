"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  getBeatPriceForTier,
  LicenseCode,
  STORE_LICENSE_TIERS,
  StoreBeat,
  StoreLicenseTier,
  StorePlugin,
} from "@/data/store";
import { StudioPreviewEngine } from "@/lib/audio-preview-engine";
import { IS_STATIC_EXPORT } from "@/lib/demo-mode";

export interface PublicMarketplaceProduct {
  id: string;
  slug: string;
  type: "BEAT" | "INSTRUMENTAL" | "PLUGIN" | "PRESET" | "SOUND_KIT" | "SAMPLE_PACK" | "OTHER";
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
  licenseSummary: string;
  featured: boolean;
}

export interface PublicPromoBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
}

export interface CartItem {
  key: string; // unique composite key e.g. beat:id or plugin:id or digital:id
  type: "BEAT" | "PLUGIN" | "DIGITAL";
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  cover?: string;
  licenseCode?: LicenseCode;
  priceBrl: number;
  priceUsd: number;
}

interface StoreContextValue {
  // Dynamic Catalog & Configurable Licenses
  licenseTiers: StoreLicenseTier[];
  marketplaceProducts: PublicMarketplaceProduct[];
  activeBanners: PublicPromoBanner[];
  refreshCatalog: () => Promise<void>;

  // Global Persistent Player
  currentBeat: StoreBeat | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playBeat: (beat: StoreBeat) => void;
  togglePlay: (beat?: StoreBeat) => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  closePlayer: () => void;

  // Cart Drawer
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addBeatToCart: (beat: StoreBeat, tierCode: LicenseCode) => void;
  addPluginToCart: (plugin: StorePlugin) => void;
  addDigitalProductToCart: (product: PublicMarketplaceProduct) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  cartTotalBrl: number;
  cartTotalUsd: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const engineRef = useRef<StudioPreviewEngine | null>(null);

  const [licenseTiers, setLicenseTiers] = useState<StoreLicenseTier[]>(STORE_LICENSE_TIERS);
  const [marketplaceProducts, setMarketplaceProducts] = useState<PublicMarketplaceProduct[]>([]);
  const [activeBanners, setActiveBanners] = useState<PublicPromoBanner[]>([]);

  const [currentBeat, setCurrentBeat] = useState<StoreBeat | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.72);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const refreshCatalog = useCallback(async () => {
    if (IS_STATIC_EXPORT) return;
    try {
      const res = await fetch("/api/store/catalog", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.licenseTiers) && data.licenseTiers.length > 0) {
        setLicenseTiers(data.licenseTiers);
      }
      if (Array.isArray(data.marketplaceProducts)) {
        setMarketplaceProducts(data.marketplaceProducts);
      }
      if (Array.isArray(data.activeBanners)) {
        setActiveBanners(data.activeBanners);
      }
    } catch {
      // Keep fallback static tiers cleanly
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const engine = new StudioPreviewEngine();
    engine.setCallbacks(
      (t, d) => {
        setCurrentTime(t);
        setDuration(d);
      },
      () => {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    );
    engineRef.current = engine;
    return () => {
      engine.pause();
    };
  }, []);

  const playBeat = (beat: StoreBeat) => {
    setCurrentBeat(beat);
    setDuration(beat.durationSec);
    setIsPlaying(true);
    engineRef.current?.play(beat);
  };

  const togglePlay = (beat?: StoreBeat) => {
    const target = beat ?? currentBeat;
    if (!target) return;
    if (currentBeat?.id === target.id && isPlaying) {
      engineRef.current?.pause();
      setIsPlaying(false);
    } else {
      playBeat(target);
    }
  };

  const seekTo = (seconds: number) => {
    engineRef.current?.seek(seconds);
  };

  const setVolume = (vol: number) => {
    setVolumeState(vol);
    engineRef.current?.setVolume(vol);
  };

  const closePlayer = () => {
    engineRef.current?.pause();
    setIsPlaying(false);
    setCurrentBeat(null);
    setCurrentTime(0);
  };

  const addBeatToCart = (beat: StoreBeat, tierCode: LicenseCode) => {
    if (beat.isExclusiveSold) return;
    const tier =
      licenseTiers.find((t) => t.code === tierCode) ??
      STORE_LICENSE_TIERS.find((t) => t.code === tierCode)!;
    const price = getBeatPriceForTier(beat, tierCode, licenseTiers);
    const key = `beat:${beat.id}`;
    const item: CartItem = {
      key,
      type: "BEAT",
      id: beat.id,
      slug: beat.slug,
      title: beat.title,
      subtitle: `${tier.namePt} • ${beat.bpm} BPM (${beat.musicalKey} ${beat.scale})`,
      cover: beat.cover,
      licenseCode: tierCode,
      priceBrl: price.brl,
      priceUsd: price.usd,
    };
    setCart((prev) => {
      const exists = prev.findIndex((i) => i.key === key);
      if (exists >= 0) {
        const next = [...prev];
        next[exists] = item;
        return next;
      }
      return [...prev, item];
    });
    setCartOpen(true);
  };

  const addPluginToCart = (plugin: StorePlugin) => {
    const key = `plugin:${plugin.id}`;
    const item: CartItem = {
      key,
      type: "PLUGIN",
      id: plugin.id,
      slug: plugin.slug,
      title: plugin.name,
      subtitle: `${plugin.formats.join(" / ")} • v${plugin.latestVersion} (${plugin.maxActivations} devices)`,
      priceBrl: plugin.priceBrl,
      priceUsd: plugin.priceUsd,
    };
    setCart((prev) => (prev.some((i) => i.key === key) ? prev : [...prev, item]));
    setCartOpen(true);
  };

  const addDigitalProductToCart = (product: PublicMarketplaceProduct) => {
    const key = `digital:${product.id}`;
    const item: CartItem = {
      key,
      type: "DIGITAL",
      id: product.id,
      slug: product.slug,
      title: product.title,
      subtitle: `${product.type.replace("_", " ")} • ${product.category}`,
      cover: product.coverUrl || undefined,
      priceBrl: product.promoPriceBrl ?? product.priceBrl,
      priceUsd: product.promoPriceUsd ?? product.priceUsd,
    };
    setCart((prev) => (prev.some((i) => i.key === key) ? prev : [...prev, item]));
    setCartOpen(true);
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setCart([]);

  const cartTotalBrl = cart.reduce((acc, i) => acc + i.priceBrl, 0);
  const cartTotalUsd = cart.reduce((acc, i) => acc + i.priceUsd, 0);

  return (
    <StoreContext.Provider
      value={{
        licenseTiers,
        marketplaceProducts,
        activeBanners,
        refreshCatalog,
        currentBeat,
        isPlaying,
        currentTime,
        duration,
        volume,
        playBeat,
        togglePlay,
        seekTo,
        setVolume,
        closePlayer,
        cart,
        cartOpen,
        setCartOpen,
        addBeatToCart,
        addPluginToCart,
        addDigitalProductToCart,
        removeFromCart,
        clearCart,
        cartTotalBrl,
        cartTotalUsd,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

