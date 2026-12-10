"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { CURATED_LOGOS } from "@/data/duace";
import { useAuth } from "@/lib/auth-context";
import { useAppPreferences } from "@/lib/i18n";

type AuthMode = "login" | "register" | "recover";

export function MinhaContaAuthView() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { locale } = useAppPreferences();

  const [mode, setMode] = useState<AuthMode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Login state
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register state
  const [fullName, setFullName] = useState("");
  const [artistName, setArtistName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Recover / Reset state
  const [recEmail, setRecEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");

  const clearFeedback = () => {
    setError(null);
    setNotice(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha no login.");
      } else {
        await refresh();
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Erro de conexão ao autenticar.");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          artistName,
          email: regEmail,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao criar conta.");
      } else {
        await refresh();
        router.push(data.redirectTo || "/dashboard/client");
        router.refresh();
      }
    } catch {
      setError("Erro de conexão ao cadastrar.");
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: recEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao solicitar recuperação.");
      } else {
        setResetStep("confirm");
        if (data.devResetToken) {
          setResetToken(data.devResetToken);
          setNotice(
            "Modo desenvolvimento (sem RESEND_API_KEY): token de redefinição preenchido automaticamente abaixo para teste real."
          );
        } else {
          setNotice(data.message);
        }
      }
    } catch {
      setError("Erro de conexão.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Token inválido ou expirado.");
      } else {
        setNotice("Senha redefinida com sucesso! Faça login com sua nova senha.");
        setMode("login");
        setResetStep("request");
        setResetToken("");
        setNewPassword("");
      }
    } catch {
      setError("Erro de conexão.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-obsidian px-4 pb-20 pt-28 text-silver">
      <div className="bg-led-matrix pointer-events-none absolute inset-0 opacity-35" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,107,0,0.12),transparent_62%)]" />

      <div className="hardware-panel relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Image
            src={CURATED_LOGOS.wordmarkLight}
            alt="DUACE"
            width={136}
            height={25}
            className="h-5 w-auto object-contain"
          />
          <h1 className="mt-4 font-display text-2xl font-bold text-alabaster">
            {locale === "pt" ? "Minha Conta" : "My Account"}
          </h1>
          <p className="mt-1 text-xs text-muted-dark">
            {locale === "pt"
              ? "Acesso seguro ao Marketplace, Downloads e Painéis DUACE"
              : "Secure access to Marketplace, Downloads & DUACE Dashboards"}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-obsidian p-1 font-mono text-[10px] uppercase">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              clearFeedback();
            }}
            className={`rounded-lg py-2 transition-colors ${
              mode === "login"
                ? "bg-signal font-bold text-obsidian"
                : "text-muted-dark hover:text-alabaster"
            }`}
          >
            {locale === "pt" ? "Entrar" : "Sign In"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              clearFeedback();
            }}
            className={`rounded-lg py-2 transition-colors ${
              mode === "register"
                ? "bg-signal font-bold text-obsidian"
                : "text-muted-dark hover:text-alabaster"
            }`}
          >
            {locale === "pt" ? "Cadastrar" : "Sign Up"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("recover");
              clearFeedback();
            }}
            className={`rounded-lg py-2 transition-colors ${
              mode === "recover"
                ? "bg-signal font-bold text-obsidian"
                : "text-muted-dark hover:text-alabaster"
            }`}
          >
            {locale === "pt" ? "Recuperar" : "Reset"}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === "login" && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                {locale === "pt" ? "E-mail ou Identificador" : "Email or Username"}
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="voce@email.com ou DUACE"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                {locale === "pt" ? "Senha" : "Password"}
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-signal py-3 font-mono text-xs font-bold tracking-wider text-obsidian uppercase transition-colors hover:bg-signal-hover disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {busy ? "Autenticando..." : locale === "pt" ? "Entrar na Conta" : "Sign In"}
            </button>
          </form>
        )}

        {/* REGISTER FORM (Strictly CLIENT) */}
        {mode === "register" && (
          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                {locale === "pt" ? "Nome Completo *" : "Full Name *"}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={locale === "pt" ? "Seu nome completo" : "Your full name"}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                {locale === "pt" ? "Nome Artístico (opcional)" : "Artist Name (optional)"}
              </label>
              <input
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="Ex.: MC / Produtor"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                E-mail *
              </label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="voce@email.com"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                {locale === "pt" ? "Senha (mín. 8 caracteres) *" : "Password (min 8 chars) *"}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-obsidian/70 px-3 py-2 font-mono text-[10px] text-muted-dark">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-bronze-soft" />
              <span>
                {locale === "pt"
                  ? "Novos cadastros recebem automaticamente perfil Cliente (acesso a compras e downloads)."
                  : "New accounts automatically receive the Client role (purchases & downloads)."}
              </span>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-signal py-3 font-mono text-xs font-bold tracking-wider text-obsidian uppercase transition-colors hover:bg-signal-hover disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {busy ? "Criando conta..." : locale === "pt" ? "Criar Conta Cliente" : "Create Client Account"}
            </button>
          </form>
        )}

        {/* PASSWORD RECOVERY & RESET */}
        {mode === "recover" && (
          <div className="mt-6 space-y-4">
            {resetStep === "request" ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                    {locale === "pt" ? "E-mail cadastrado" : "Registered Email"}
                  </label>
                  <input
                    type="email"
                    required
                    value={recEmail}
                    onChange={(e) => setRecEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-alabaster py-3 font-mono text-xs font-bold tracking-wider text-carbon uppercase hover:bg-white disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                  {busy ? "Gerando..." : locale === "pt" ? "Solicitar Redefinição" : "Request Reset Token"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                    Token de Redefinição
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 font-mono text-xs text-alabaster outline-none focus:border-signal"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.16em] text-muted-dark uppercase">
                    Nova Senha (mín. 8 caracteres)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/12 bg-obsidian px-3.5 py-2.5 text-sm text-alabaster outline-none focus:border-signal"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-signal py-3 font-mono text-xs font-bold tracking-wider text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" />
                  {busy ? "Atualizando..." : "Confirmar Nova Senha"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

