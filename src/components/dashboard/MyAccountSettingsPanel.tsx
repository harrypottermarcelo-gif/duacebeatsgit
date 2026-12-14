"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Camera,
  Globe,
  KeyRound,
  Link2,
  MapPin,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { AuthUser, useAuth } from "@/lib/auth-context";
import { DUACE_BRAND } from "@/data/duace";
import { AnimatedWindowModal } from "@/components/dashboard/ui/AnimatedWindowModal";
import { ToastBanner } from "@/components/dashboard/ui/DashboardPrimitives";

export function MyAccountSettingsPanel({
  user,
  onUserUpdated,
}: {
  user: AuthUser;
  onUserUpdated?: (next: AuthUser) => void;
}) {
  const { refresh } = useAuth();
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [fullName, setFullName] = useState(user.fullName || "");
  const [artistName, setArtistName] = useState(user.artistName || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [bio, setBio] = useState(user.bio || "");

  const [address, setAddress] = useState(user.address || "");
  const [city, setCity] = useState(user.city || "Rio de Janeiro");
  const [country, setCountry] = useState(user.country || "Brasil");

  const [socials, setSocials] = useState({
    instagram:
      user.socialLinks?.instagram ?? (user.isOwner ? DUACE_BRAND.instagramUrl : ""),
    youtube:
      user.socialLinks?.youtube ?? (user.isOwner ? DUACE_BRAND.youtubeChannelUrl : ""),
    spotify:
      user.socialLinks?.spotify ?? (user.isOwner ? DUACE_BRAND.linktreeUrl : ""),
    appleMusic:
      user.socialLinks?.appleMusic ?? (user.isOwner ? DUACE_BRAND.appleMusicUrl : ""),
    tiktok: user.socialLinks?.tiktok ?? "",
    website: user.socialLinks?.website ?? (user.isOwner ? DUACE_BRAND.linktreeUrl : ""),
  });

  // Password Change Animated Window
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 4500);
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/account/avatar", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Erro ao enviar foto.");
        return;
      }
      setAvatarUrl(json.avatarUrl);
      if (json.user) onUserUpdated?.(json.user);
      await refresh();
      notify(true, "Foto de perfil atualizada.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          artistName,
          email,
          phone,
          avatarUrl: avatarUrl || null,
          bio,
          address,
          city,
          country,
          socialLinks: socials,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Verifique os campos preenchidos.");
        return;
      }
      if (json.user) onUserUpdated?.(json.user);
      await refresh();
      notify(true, "Suas configurações de perfil foram salvas.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(false, json.error || "Erro ao alterar senha.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwOpen(false);
      notify(true, "Senha atualizada com segurança.");
    } finally {
      setSavingPw(false);
    }
  };

  const initials = (fullName || email).slice(0, 2).toUpperCase();

  return (
    <form onSubmit={handleSaveProfile} className="space-y-5">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* Top Profile Photo & Quick Save Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#111113] p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1A1A1D] sm:h-20 sm:w-20">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={fullName || "Avatar"}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-mono text-lg font-bold text-[#FAFAFA]">
                {initials}
              </div>
            )}
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA]">
              {artistName || fullName}
            </h2>
            <p className="text-xs text-[#71717A]">{email}</p>
            <label className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#222226]">
              <Camera className="h-3.5 w-3.5 text-signal" />
              <span>{uploadingAvatar ? "Enviando..." : "Alterar Foto de Perfil"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleAvatarUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPwOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#222226]"
          >
            <KeyRound className="h-3.5 w-3.5" /> Alterar Senha
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAFAFA] px-5 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Salvando..." : "Salvar Alterações"}
          </button>
        </div>
      </div>

      {/* Bento 2-Column Settings Blocks */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Block 1: Dados Pessoais & Artísticos */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 space-y-4 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
              <User className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Dados da Conta</h3>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Nome Completo *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Nome Artístico</label>
              <input
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="DUACE"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">E-mail Principal *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">WhatsApp / Telefone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+55 21 99999-9999"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A1A1AA]">Bio / Assinatura</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Produtor Musical, DJ e Artista..."
              className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] p-3 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
            />
          </div>
        </div>

        {/* Block 2: Endereço & Localização */}
        <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 space-y-4 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
              <MapPin className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Endereço &amp; Estúdio</h3>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A1A1AA]">Endereço Completo</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Rua, número, bairro ou estúdio..."
              className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">Cidade / Estado</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Rio de Janeiro, RJ"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A1A1AA]">País</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Brasil"
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#0D0D0F] p-3.5 text-xs text-[#71717A]">
            <div className="flex items-center gap-2 font-medium text-[#A1A1AA]">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Privacidade Garantida</span>
            </div>
            <p className="mt-1">
              Seu endereço é usado apenas para faturamento, contratos PDF e agendamentos confirmados.
            </p>
          </div>
        </div>
      </div>

      {/* Block 3: Redes Sociais & Links Oficiais */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#111113] p-5 space-y-4 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1A1D] text-[#FAFAFA]">
            <Link2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Links das Redes Sociais</h3>
            <p className="text-xs text-[#71717A]">
              URLs oficiais vinculadas ao seu perfil artístico
            </p>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/..." },
              { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@..." },
              { key: "spotify", label: "Spotify", placeholder: "https://open.spotify.com/..." },
              { key: "appleMusic", label: "Apple Music", placeholder: "https://music.apple.com/..." },
              { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@..." },
              { key: "website", label: "Site / Linktree", placeholder: "https://..." },
            ] as const
          ).map((item) => (
            <div key={item.key}>
              <label className="mb-1 flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                <Globe className="h-3 w-3 text-[#52525B]" /> {item.label}
              </label>
              <input
                value={socials[item.key]}
                onChange={(e) =>
                  setSocials((prev) => ({ ...prev, [item.key]: e.target.value }))
                }
                placeholder={item.placeholder}
                className="w-full rounded-xl border border-white/[0.08] bg-[#0D0D0F] px-3.5 py-2.5 text-xs text-[#FAFAFA] outline-none focus:border-white/25"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Animated Modal: Change Password */}
      <AnimatedWindowModal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        eyebrow="SEGURANÇA DA CONTA"
        title="Alterar Senha de Acesso"
        subtitle="Use uma senha forte com no mínimo 8 caracteres."
        icon={<KeyRound className="h-5 w-5" />}
        size="md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-[#A1A1AA]">Senha Atual *</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A1A1AA]">Nova Senha (mín. 8 caracteres) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0D0D0F] px-3.5 py-2.5 text-sm text-[#FAFAFA]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="w-full rounded-xl bg-[#FAFAFA] py-3 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
          >
            {savingPw ? "Atualizando..." : "Confirmar Nova Senha"}
          </button>
        </form>
      </AnimatedWindowModal>
    </form>
  );
}

