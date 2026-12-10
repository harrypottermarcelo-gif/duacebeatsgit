"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Locale = "pt" | "en";
export type Currency = "BRL" | "USD";

interface AppPreferencesContextValue {
  locale: Locale;
  currency: Currency;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: Currency) => void;
  formatPrice: (priceBrl: number, priceUsd: number) => string;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

const LOCALE_STORAGE_KEY = "duace_locale";
const CURRENCY_STORAGE_KEY = "duace_currency";

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt");
  const [currency, setCurrencyState] = useState<Currency>("BRL");

  useEffect(() => {
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      const savedCurrency = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (savedLocale === "pt" || savedLocale === "en") {
        setLocaleState(savedLocale);
      }
      if (savedCurrency === "BRL" || savedCurrency === "USD") {
        setCurrencyState(savedCurrency);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale === "pt" ? "pt-BR" : "en";
    }
  }, [locale]);

  const setCurrency = (next: Currency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    const defaultCurrency: Currency = next === "pt" ? "BRL" : "USD";
    setCurrencyState(defaultCurrency);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, defaultCurrency);
    } catch {
      // Ignore
    }
  };

  const formatPrice = (priceBrl: number, priceUsd: number) => {
    if (currency === "BRL") {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0,
      }).format(priceBrl);
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(priceUsd);
  };

  return (
    <AppPreferencesContext.Provider
      value={{ locale, currency, setLocale, setCurrency, formatPrice }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error("useAppPreferences must be used inside AppPreferencesProvider");
  }
  return ctx;
}

