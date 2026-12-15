"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  ImagePlus,
  Instagram,
  Link2,
  Loader2,
  Radio,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  Unlink,
  Upload,
  Youtube,
} from "lucide-react";
import type {
  DbAiBeatProject,
  DbProduct,
  DbPublicationJob,
  DbPublishingRules,
  SocialChannel,
} from "@/server/db";

interface SafeConnection {
  provider: "YOUTUBE" | "INSTAGRAM";
  connected: boolean;
  accountId: string | null;
  accountName: string | null;
  accountHandle: string | null;
  playlists: { id: string; title: string }[];
  connectedAt: string | null;
}

interface PublishingPayload {
  connections: SafeConnection[];
  rules: DbPublishingRules;
  jobs: DbPublicationJob[];
  envStatus: {
    youtubeOAuthConfigured: boolean;
    instagramOAuthConfigured: boolean;
    publicHttpsUrlConfigured: boolean;
    requiredEnvYoutube: string[];
    requiredEnvInstagram: string[];
  };
  distributionNotice: string;
}

type ContentSourceMode = "CUSTOM" | "STORE_PRODUCT" | "FAST_BEAT";

const CONTENT_TYPES = [
  "Vídeo / Clipe",
  "Bastidores / Estúdio",
  "Divulgação de Produto",
  "Show / Evento",
  "Dica / Tutorial",
  "Beat / Instrumental",
  "Trilha / Jingle",
];

export function MultichannelPublishingPanel() {
  const [data, setData] = useState<PublishingPayload | null>(null);
  const [projects, setProjects] = useState<DbAiBeatProject[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Rules editor
  const [rulesForm, setRulesForm] = useState<DbPublishingRules | null>(null);

  // Multichannel Content Composer
  const [sourceMode, setSourceMode] = useState<ContentSourceMode>("CUSTOM");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [contentType, setContentType] = useState<string>(CONTENT_TYPES[0]);
  const [channel, setChannel] = useState<SocialChannel>("YOUTUBE");
  const [visibility, setVisibility] = useState<"private" | "unlisted" | "public">("unlisted");
  const [playlistId, setPlaylistId] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("duace, produtor musical, musica, studio");
  const [hashtagsText, setHashtagsText] = useState("#duace #musicproducer #studio #lancamento");
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState<string>("");
  const [uploadedThumbUrl, setUploadedThumbUrl] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const flash = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 5500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [pubRes, aiRes, prdRes] = await Promise.all([
        fetch("/api/admin/publishing", { cache: "no-store" }),
        fetch("/api/admin/ai-beats", { cache: "no-store" }),
        fetch("/api/admin/products", { cache: "no-store" }),
      ]);
      if (pubRes.ok) {
        const pub = (await pubRes.json()) as PublishingPayload;
        setData(pub);
        setRulesForm(pub.rules);
        setVisibility(pub.rules.defaultYouTubeVisibility);
        setPlaylistId(pub.rules.defaultYouTubePlaylistId);
      }
      if (aiRes.ok) {
        const ai = await aiRes.json();
        const list: DbAiBeatProject[] = ai.projects || [];
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId((prev) =>
            prev && list.some((p) => p.id === prev) ? prev : list[0].id
          );
        }
      }
      if (prdRes.ok) {
        const pr = await prdRes.json();
        const list: DbProduct[] = pr.products || [];
        setProducts(list);
        if (list.length > 0) {
          setSelectedProductId((prev) =>
            prev && list.some((p) => p.id === prev) ? prev : list[0].id
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Autofill from FastBeatPublishing when FAST_BEAT source is selected
  useEffect(() => {
    if (sourceMode !== "FAST_BEAT") return;
    const p = projects.find((x) => x.id === selectedProjectId);
    if (!p) return;
    const pack = p.contentPack;
    setContentType("Beat / Instrumental");
    if (channel === "INSTAGRAM_REELS") {
      setTitle(p.chosenTitle || p.originalFileName);
      setDescription(pack?.instagramCaptionPt || p.copy?.commercialDescPt || "");
      setTagsText((pack?.youtubeTags || []).join(", "));
      setHashtagsText((pack?.hashtagsPt || []).join(" "));
    } else {
      setTitle(pack?.youtubeTitlePt || `${p.chosenTitle || p.originalFileName} | Prod. DUACE`);
      setDescription(pack?.youtubeDescriptionPt || p.copy?.commercialDescPt || "");
      setTagsText((pack?.youtubeTags || []).join(", "));
      setHashtagsText((pack?.hashtagsPt || []).join(" "));
    }
  }, [sourceMode, selectedProjectId, channel, projects]);

  // Autofill from Store Product when STORE_PRODUCT source is selected
  useEffect(() => {
    if (sourceMode !== "STORE_PRODUCT") return;
    const pr = products.find((x) => x.id === selectedProductId);
    if (!pr) return;
    setContentType("Divulgação de Produto");
    setTitle(`${pr.title} — Disponível na Loja Oficial DUACE`);
    setDescription(
      `${pr.descriptionPt}\n\nAcesse a loja oficial DUACE para conferir detalhes e garantir o seu: https://duace.com.br`
    );
    setTagsText([...(pr.tags || []), pr.category, "duace", "loja"].filter(Boolean).join(", "));
    setHashtagsText(`#duace #${pr.type.toLowerCase()} #producaomusical #loja`);
    if (pr.coverUrl) setUploadedThumbUrl(pr.coverUrl);
  }, [sourceMode, selectedProductId, products]);

  const handleUploadMedia = async (file: File, kind: "social-video" | "cover") => {
    if (kind === "social-video") setUploadingVideo(true);
    else setUploadingThumb(true);

    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        return flash(false, d.error || "Falha ao enviar mídia.");
      }
      if (kind === "social-video") {
        setUploadedVideoUrl(d.url);
        setUploadedVideoName(file.name);
        flash(true, `Vídeo "${file.name}" carregado e pronto para agendamento/publicação.`);
      } else {
        setUploadedThumbUrl(d.url);
        flash(true, "Thumbnail / capa do conteúdo atualizada.");
      }
    } catch {
      flash(false, "Erro de rede ao enviar arquivo.");
    } finally {
      setUploadingVideo(false);
      setUploadingThumb(false);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rulesForm) return;
    setBusy("RULES");
    try {
      const res = await fetch("/api/admin/publishing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_RULES", ...rulesForm }),
      });
      const d = await res.json();
      if (!res.ok) return flash(false, d.error || "Erro ao salvar regras.");
      flash(true, "Regras de consentimento e publicação atualizadas.");
      await loadAll();
    } finally {
      setBusy(null);
    }
  };

  const handleDisconnect = async (provider: "YOUTUBE" | "INSTAGRAM") => {
    setBusy(`DISCONNECT_${provider}`);
    try {
      const res = await fetch("/api/admin/publishing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DISCONNECT_CHANNEL", provider }),
      });
      if (res.ok) {
        flash(true, `Canal ${provider} desconectado e tokens removidos.`);
        await loadAll();
      }
    } finally {
      setBusy(null);
    }
  };

  const handlePublishOrSchedule = async (executeNow: boolean) => {
    if (title.trim().length < 2) {
      return flash(false, "Informe o título do conteúdo antes de agendar ou publicar.");
    }
    if (description.trim().length < 2) {
      return flash(false, "Escreva a descrição ou legenda do conteúdo.");
    }

    setBusy(executeNow ? "PUBLISH_NOW" : "SCHEDULE");
    try {
      const res = await fetch("/api/admin/publishing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: sourceMode === "FAST_BEAT" ? selectedProjectId || null : null,
          contentType,
          channel,
          visibility,
          categoryId: rulesForm?.defaultYouTubeCategoryId || "10",
          playlistId,
          title: title.trim(),
          description: description.trim(),
          tags: tagsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          hashtags: hashtagsText
            .split(/\s+/)
            .map((s) => s.trim())
            .filter(Boolean),
          videoUrl: uploadedVideoUrl,
          thumbnailUrl: uploadedThumbUrl,
          scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : null,
          executeNow,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        return flash(false, d.error || "Não foi possível criar publicação.");
      }
      flash(true, `${d.job.channel}: ${d.job.statusMessage}`);
      await loadAll();
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteJob = async (id: string) => {
    const res = await fetch(`/api/admin/publishing/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash(true, "Registro removido do histórico.");
      await loadAll();
    }
  };

  if (loading || !data || !rulesForm) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111113] p-10 text-center font-mono text-xs text-[#71717A]">
        Carregando Social Publisher...
      </div>
    );
  }

  const ytConn = data.connections.find((c) => c.provider === "YOUTUBE");
  const igConn = data.connections.find((c) => c.provider === "INSTAGRAM");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5">
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-signal uppercase">
          <Radio className="h-3.5 w-3.5" />
          <span>SOCIAL PUBLISHER // YOUTUBE • SHORTS • INSTAGRAM REELS</span>
        </div>
        <h2 className="mt-1 font-sans text-xl font-semibold text-[#FAFAFA]">
          Publicação e Agendamento de Conteúdos no YouTube, Shorts e Instagram Reels
        </h2>
        <p className="mt-1.5 text-xs text-[#71717A]">
          Agende ou publique qualquer conteúdo audiovisual — vídeos, bastidores, lançamentos, divulgações de produtos da loja, clips ou beats — via API oficial (OAuth) ou pacote manual pronto.
        </p>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.ok
              ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
              : "border-red-500/35 bg-red-500/15 text-red-200"
          }`}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* OAuth Connections Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* YouTube Data API v3 Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <Youtube className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-sans text-sm font-semibold text-[#FAFAFA]">
                  YouTube &amp; Shorts (Data API v3)
                </h3>
                <p className="font-mono text-[10px] text-[#71717A]">
                  {ytConn?.connected
                    ? `Conectado: ${ytConn.accountName} ${ytConn.accountHandle || ""}`
                    : data.envStatus.youtubeOAuthConfigured
                      ? "Credenciais OAuth configuradas — pronto para conectar"
                      : "Aguardando YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET"}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                ytConn?.connected
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {ytConn?.connected ? "Conectado" : "Desconectado"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {ytConn?.connected ? (
              <button
                type="button"
                onClick={() => handleDisconnect("YOUTUBE")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-1.5 font-mono text-[10px] text-red-300 uppercase"
              >
                <Unlink className="h-3.5 w-3.5" /> Desconectar Canal
              </button>
            ) : data.envStatus.youtubeOAuthConfigured ? (
              <a
                href="/api/admin/publishing/oauth/youtube/start"
                className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-4 py-2 font-mono text-[10px] font-bold text-[#09090B] uppercase hover:bg-signal-hover"
              >
                <Link2 className="h-3.5 w-3.5" /> Conectar Canal YouTube (OAuth)
              </a>
            ) : (
              <div className="w-full rounded-lg border border-white/[0.06] bg-[#0B0B0D] p-3 font-mono text-[10px] text-[#71717A]">
                Configure no `.env.local`:{" "}
                <span className="text-signal">{data.envStatus.requiredEnvYoutube.join(", ")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Instagram Reels Meta Graph API Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                <Instagram className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-sans text-sm font-semibold text-[#FAFAFA]">
                  Instagram Reels (Meta Graph API)
                </h3>
                <p className="font-mono text-[10px] text-[#71717A]">
                  {igConn?.connected
                    ? `Conta Profissional: ${igConn.accountHandle || igConn.accountName}`
                    : data.envStatus.instagramOAuthConfigured
                      ? "Meta App configurado — requer conta Instagram Profissional"
                      : "Aguardando META_APP_ID, META_APP_SECRET e PUBLIC_APP_URL"}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                igConn?.connected
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {igConn?.connected ? "Conectado" : "Pacote Manual Ativo"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {igConn?.connected ? (
              <button
                type="button"
                onClick={() => handleDisconnect("INSTAGRAM")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-1.5 font-mono text-[10px] text-red-300 uppercase"
              >
                <Unlink className="h-3.5 w-3.5" /> Desconectar Instagram
              </button>
            ) : data.envStatus.instagramOAuthConfigured ? (
              <a
                href="/api/admin/publishing/oauth/instagram/start"
                className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-4 py-2 font-mono text-[10px] font-bold text-[#09090B] uppercase hover:bg-signal-hover"
              >
                <Link2 className="h-3.5 w-3.5" /> Conectar Conta Profissional (Meta OAuth)
              </a>
            ) : (
              <div className="w-full rounded-lg border border-white/[0.06] bg-[#0B0B0D] p-3 font-mono text-[10px] text-[#71717A]">
                Sem Meta API ativa, o sistema gera automaticamente o{" "}
                <strong className="text-[#FAFAFA]">Pacote Pronto para Publicação Manual</strong>.
                Env: <span className="text-signal">{data.envStatus.requiredEnvInstagram.join(", ")}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Multichannel Content Composer & Scheduler */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-sans text-base font-semibold text-[#FAFAFA]">
              Agendar ou Publicar Conteúdo nos Canais
            </h3>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Crie um conteúdo do zero com upload de vídeo ou importe os dados de um produto da loja ou beat.
            </p>
          </div>

          {/* Content Source Mode Switcher */}
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-1">
            <button
              type="button"
              onClick={() => setSourceMode("CUSTOM")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                sourceMode === "CUSTOM"
                  ? "bg-signal text-[#09090B]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <Film className="h-3.5 w-3.5" /> Conteúdo Livre
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("STORE_PRODUCT")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                sourceMode === "STORE_PRODUCT"
                  ? "bg-[#FAFAFA] text-[#09090B]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <Store className="h-3.5 w-3.5" /> Produto da Loja ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("FAST_BEAT")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                sourceMode === "FAST_BEAT"
                  ? "bg-[#FAFAFA] text-[#09090B]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> FastBeatPublishing ({projects.length})
            </button>
          </div>
        </div>

        {/* Optional Autofill Selector when importing from Store Product or FastBeatPublishing */}
        {sourceMode === "STORE_PRODUCT" && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3.5">
            <label className="mb-1.5 block font-mono text-[10px] text-[#A1A1AA] uppercase">
              Importar informações de um produto da Minha Loja
            </label>
            {products.length === 0 ? (
              <p className="text-xs text-[#71717A]">Nenhum produto cadastrado na loja ainda.</p>
            ) : (
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#141417] px-3 py-2 text-xs text-[#FAFAFA]"
              >
                {products.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    [{pr.type}] {pr.title} — R$ {pr.priceBrl}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {sourceMode === "FAST_BEAT" && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3.5">
            <label className="mb-1.5 block font-mono text-[10px] text-[#A1A1AA] uppercase">
              Importar vídeo e metadados do FastBeatPublishing
            </label>
            {projects.length === 0 ? (
              <p className="text-xs text-[#71717A]">
                Nenhum áudio analisado no FastBeatPublishing ainda. Você pode usar a opção &ldquo;Conteúdo Livre&rdquo; acima para subir qualquer vídeo normalmente.
              </p>
            ) : (
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#141417] px-3 py-2 text-xs text-[#FAFAFA]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.chosenTitle || p.originalFileName}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Channel, Content Type, Visibility & Schedule */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Canal de Publicação
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as SocialChannel)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            >
              <option value="YOUTUBE">YouTube (16:9)</option>
              <option value="YOUTUBE_SHORTS">YouTube Shorts (9:16)</option>
              <option value="INSTAGRAM_REELS">Instagram Reels (9:16)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Tipo de Conteúdo
            </label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 text-xs text-[#FAFAFA]"
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Visibilidade
            </label>
            <select
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as "private" | "unlisted" | "public")
              }
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            >
              <option value="private">Privado</option>
              <option value="unlisted">Não listado</option>
              <option value="public">Público</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Agendar Data &amp; Hora
            </label>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            />
          </div>
        </div>

        {/* Direct Video & Thumbnail Upload Row */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-white/[0.12] bg-[#0B0B0D] p-3.5">
            <input
              ref={videoInputRef}
              type="file"
              accept=".mp4,.mov,.webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadMedia(f, "social-video");
                e.target.value = "";
              }}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#FAFAFA]">
                Vídeo do Conteúdo (.MP4 / .MOV / .WebM)
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#71717A]">
                {uploadedVideoUrl ? (
                  <span className="font-mono text-emerald-400">
                    ✓ {uploadedVideoName || uploadedVideoUrl}
                  </span>
                ) : (
                  "Suba o vídeo horizontal (YouTube) ou vertical (Shorts / Reels)"
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={uploadingVideo}
              onClick={() => videoInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FAFAFA] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white disabled:opacity-50"
            >
              {uploadingVideo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Subir Vídeo
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3.5">
            <input
              ref={thumbInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadMedia(f, "cover");
                e.target.value = "";
              }}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#FAFAFA]">
                Thumbnail / Capa (Opcional)
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#71717A]">
                {uploadedThumbUrl ? (
                  <span className="font-mono text-emerald-400">✓ Capa vinculada</span>
                ) : (
                  "JPG, PNG ou WebP para YouTube ou capa do Reel"
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={uploadingThumb}
              onClick={() => thumbInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-white/25 disabled:opacity-50"
            >
              {uploadingThumb ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              Enviar Capa
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
            Título do Conteúdo *
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Bastidores da Produção no Estúdio DUACE — Novo Lançamento"
            className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3.5 py-2.5 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
            Descrição / Legenda *
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Escreva a descrição para YouTube ou legenda completa para Instagram Reels / Shorts..."
            className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] p-3 text-xs text-[#FAFAFA] placeholder-[#52525B] outline-none focus:border-signal/60"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Tags YouTube (separadas por vírgula)
            </label>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Hashtags Instagram / Shorts
            </label>
            <input
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy !== null || uploadingVideo || uploadingThumb}
            onClick={() => handlePublishOrSchedule(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-[#0B0B0D] px-4 py-2.5 text-xs font-semibold text-[#FAFAFA] hover:border-signal/60 hover:text-signal"
          >
            <Calendar className="h-3.5 w-3.5" />
            {scheduledFor ? "Agendar Conteúdo" : "Salvar Rascunho"}
          </button>
          <button
            type="button"
            disabled={busy !== null || uploadingVideo || uploadingThumb}
            onClick={() => handlePublishOrSchedule(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-5 py-2.5 text-xs font-bold text-[#09090B] hover:bg-signal-hover disabled:opacity-50"
          >
            {busy === "PUBLISH_NOW" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Publicar Agora / Gerar Pacote Manual
          </button>
        </div>
      </div>

      {/* Consent & Publishing Governance Rules */}
      <form
        onSubmit={handleSaveRules}
        className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-bronze-soft uppercase">
          <ShieldCheck className="h-4 w-4 text-signal" />
          <span>Consentimento Explícito &amp; Regras de Publicação</span>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-3.5 text-xs text-[#D4D4D8]">
          <input
            type="checkbox"
            checked={rulesForm.explicitPublishingConsent}
            onChange={(e) =>
              setRulesForm({ ...rulesForm, explicitPublishingConsent: e.target.checked })
            }
            className="mt-0.5 accent-signal"
          />
          <span>
            <strong>Autorização explícita de publicação:</strong> autorizo o DUACE OS a enviar
            conteúdos e metadados aprovados para os canais oficiais conectados (tokens protegidos
            com AES-256-GCM). Nenhuma publicação ocorre automaticamente sem esta autorização ativa.
          </span>
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Visibilidade Padrão YouTube
            </label>
            <select
              value={rulesForm.defaultYouTubeVisibility}
              onChange={(e) =>
                setRulesForm({
                  ...rulesForm,
                  defaultYouTubeVisibility: e.target
                    .value as DbPublishingRules["defaultYouTubeVisibility"],
                })
              }
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            >
              <option value="private">Privado (revisão final)</option>
              <option value="unlisted">Não listado (link direto)</option>
              <option value="public">Público</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] text-[#71717A] uppercase">
              Categoria YouTube ID
            </label>
            <input
              value={rulesForm.defaultYouTubeCategoryId}
              onChange={(e) =>
                setRulesForm({ ...rulesForm, defaultYouTubeCategoryId: e.target.value })
              }
              placeholder="10 (Music)"
              className="w-full rounded-xl border border-white/[0.1] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy === "RULES"}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FAFAFA] py-2 text-xs font-semibold text-[#09090B] hover:bg-white"
            >
              <Save className="h-3.5 w-3.5" /> Salvar Regras
            </button>
          </div>
        </div>
      </form>

      {/* Multichannel Publication History */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111113] p-5">
        <div className="font-sans text-base font-semibold text-[#FAFAFA]">
          Histórico &amp; Agenda de Conteúdos ({data.jobs.length})
        </div>
        {data.jobs.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/[0.1] bg-[#0B0B0D] p-6 text-center text-xs text-[#71717A]">
            Nenhum conteúdo agendado ou publicado ainda.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {data.jobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#0B0B0D] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                    <span className="inline-flex items-center gap-1 rounded bg-signal/15 px-2 py-0.5 font-bold text-signal">
                      {job.channel === "YOUTUBE" ? (
                        <Youtube className="h-3 w-3" />
                      ) : job.channel === "YOUTUBE_SHORTS" ? (
                        <Smartphone className="h-3 w-3" />
                      ) : (
                        <Instagram className="h-3 w-3" />
                      )}
                      {job.channel}
                    </span>
                    {job.contentType && (
                      <span className="rounded bg-white/[0.06] px-2 py-0.5 text-[#D4D4D8]">
                        {job.contentType}
                      </span>
                    )}
                    <span className="rounded border border-white/[0.1] px-2 py-0.5 text-[#FAFAFA]">
                      {job.status}
                    </span>
                    <span className="text-[#71717A]">{job.visibility}</span>
                  </div>
                  <div className="mt-1 truncate font-sans text-sm font-semibold text-[#FAFAFA]">
                    {job.title}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#71717A]">{job.statusMessage}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {job.publishedUrl && (
                    <a
                      href={job.publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 font-mono text-[10px] font-bold text-emerald-300 uppercase"
                    >
                      <ExternalLink className="h-3 w-3" /> Ver Publicado
                    </a>
                  )}
                  <a
                    href={`/api/admin/publishing/${job.id}/package`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#18181B] px-3 py-1.5 font-mono text-[10px] text-[#FAFAFA] uppercase hover:border-signal hover:text-signal"
                  >
                    <Download className="h-3 w-3" /> Pacote Manual (.TXT)
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job.id)}
                    className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                    title="Remover registro"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
