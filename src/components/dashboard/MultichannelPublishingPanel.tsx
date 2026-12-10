"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  Radio,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlink,
  Youtube,
} from "lucide-react";
import type {
  DbAiBeatProject,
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

export function MultichannelPublishingPanel() {
  const [data, setData] = useState<PublishingPayload | null>(null);
  const [projects, setProjects] = useState<DbAiBeatProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Rules editor
  const [rulesForm, setRulesForm] = useState<DbPublishingRules | null>(null);

  // Multichannel composer
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [channel, setChannel] = useState<SocialChannel>("YOUTUBE");
  const [visibility, setVisibility] = useState<"private" | "unlisted" | "public">("unlisted");
  const [playlistId, setPlaylistId] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [hashtagsText, setHashtagsText] = useState("");

  const flash = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 5500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [pubRes, aiRes] = await Promise.all([
        fetch("/api/admin/publishing", { cache: "no-store" }),
        fetch("/api/admin/ai-beats", { cache: "no-store" }),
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
          setSelectedProjectId((prev) => (prev && list.some((p) => p.id === prev) ? prev : list[0].id));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Autofill composer from selected AI Beat Manager project & channel
  useEffect(() => {
    const p = projects.find((x) => x.id === selectedProjectId);
    if (!p) return;
    const pack = p.contentPack;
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
  }, [selectedProjectId, channel, projects]);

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
    if (!selectedProjectId) {
      return flash(false, "Envie e analise um beat no AI Beat Manager antes de publicar.");
    }
    setBusy(executeNow ? "PUBLISH_NOW" : "SCHEDULE");
    try {
      const res = await fetch("/api/admin/publishing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          channel,
          visibility,
          categoryId: rulesForm?.defaultYouTubeCategoryId || "10",
          playlistId,
          title,
          description,
          tags: tagsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          hashtags: hashtagsText
            .split(/\s+/)
            .map((s) => s.trim())
            .filter(Boolean),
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
      <div className="rounded-2xl border border-white/10 bg-graphite p-10 text-center font-mono text-xs text-muted-dark">
        Carregando Central de Publicação Multicanal...
      </div>
    );
  }

  const ytConn = data.connections.find((c) => c.provider === "YOUTUBE");
  const igConn = data.connections.find((c) => c.provider === "INSTAGRAM");

  return (
    <div className="space-y-6">
      {/* Header + Clear Separation from Streaming Distribution */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5">
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.2em] text-signal uppercase">
          <Radio className="h-3.5 w-3.5" />
          <span>CENTRAL MULTICANAL // YOUTUBE • SHORTS • INSTAGRAM REELS</span>
        </div>
        <h2 className="mt-1 font-display text-xl font-bold text-alabaster">
          Publicação Oficial via OAuth, Agendamento &amp; Pacotes Manuais
        </h2>
        <p className="mt-1.5 text-xs text-muted-dark">{data.distributionNotice}</p>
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
      <div className="grid gap-5 lg:grid-cols-2">
        {/* YouTube Data API v3 Card */}
        <div className="rounded-2xl border border-white/10 bg-graphite p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <Youtube className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-alabaster">
                  YouTube Auto Publisher (Data API v3)
                </h3>
                <p className="font-mono text-[10px] text-muted-dark">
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-4 py-2 font-mono text-[10px] font-bold text-obsidian uppercase hover:bg-signal-hover"
              >
                <Link2 className="h-3.5 w-3.5" /> Conectar Canal YouTube (OAuth)
              </a>
            ) : (
              <div className="w-full rounded-lg border border-white/8 bg-obsidian p-3 font-mono text-[10px] text-muted-dark">
                Configure no `.env.local`:{" "}
                <span className="text-signal">{data.envStatus.requiredEnvYoutube.join(", ")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Instagram Reels Meta Graph API Card */}
        <div className="rounded-2xl border border-white/10 bg-graphite p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                <Instagram className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-alabaster">
                  Instagram Reels Publisher (Meta Graph API)
                </h3>
                <p className="font-mono text-[10px] text-muted-dark">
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-signal px-4 py-2 font-mono text-[10px] font-bold text-obsidian uppercase hover:bg-signal-hover"
              >
                <Link2 className="h-3.5 w-3.5" /> Conectar Conta Profissional (Meta OAuth)
              </a>
            ) : (
              <div className="w-full rounded-lg border border-white/8 bg-obsidian p-3 font-mono text-[10px] text-muted-dark">
                Sem Meta API ativa, o sistema gera automaticamente o{" "}
                <strong className="text-alabaster">Pacote Pronto para Publicação Manual</strong>.
                Env: <span className="text-signal">{data.envStatus.requiredEnvInstagram.join(", ")}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Consent & Publishing Governance Rules */}
      <form
        onSubmit={handleSaveRules}
        className="rounded-2xl border border-white/10 bg-graphite p-5 space-y-4"
      >
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-bronze-soft uppercase">
          <ShieldCheck className="h-4 w-4 text-signal" />
          <span>Consentimento Explícito &amp; Regras de Publicação (Obrigatório antes de publicar)</span>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-obsidian p-3.5 text-xs text-silver">
          <input
            type="checkbox"
            checked={rulesForm.explicitPublishingConsent}
            onChange={(e) =>
              setRulesForm({ ...rulesForm, explicitPublishingConsent: e.target.checked })
            }
            className="mt-0.5 accent-signal"
          />
          <span>
            <strong>Autorização explícita de publicação:</strong> autorizo o DUACE OS a enviar vídeos
            e metadados aprovados para os canais oficiais conectados (tokens protegidos com
            AES-256-GCM). Nenhuma publicação ocorre automaticamente sem esta autorização ativa.
          </span>
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
              Visibilidade Padrão YouTube
            </label>
            <select
              value={rulesForm.defaultYouTubeVisibility}
              onChange={(e) =>
                setRulesForm({
                  ...rulesForm,
                  defaultYouTubeVisibility: e.target.value as DbPublishingRules["defaultYouTubeVisibility"],
                })
              }
              className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
            >
              <option value="private">Privado (revisão final)</option>
              <option value="unlisted">Não listado (link direto)</option>
              <option value="public">Público</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
              Categoria YouTube ID
            </label>
            <input
              value={rulesForm.defaultYouTubeCategoryId}
              onChange={(e) =>
                setRulesForm({ ...rulesForm, defaultYouTubeCategoryId: e.target.value })
              }
              placeholder="10 (Music)"
              className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy === "RULES"}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-alabaster py-2 font-mono text-xs font-bold text-carbon uppercase hover:bg-white"
            >
              <Save className="h-3.5 w-3.5" /> Salvar Regras
            </button>
          </div>
        </div>
      </form>

      {/* Multichannel Composer & Scheduler */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5 space-y-4">
        <div className="font-display text-lg font-bold text-alabaster">
          Preparar, Agendar ou Publicar Beat nos Canais
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/12 bg-obsidian/50 p-6 text-center text-xs text-muted-dark">
            Envie ao menos um beat no <strong>AI Beat Manager</strong> para montar publicações aqui.
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Beat (AI Beat Manager)
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.chosenTitle || p.originalFileName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Canal de Publicação
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as SocialChannel)}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                >
                  <option value="YOUTUBE">YouTube (16:9)</option>
                  <option value="YOUTUBE_SHORTS">YouTube Shorts (9:16)</option>
                  <option value="INSTAGRAM_REELS">Instagram Reels (9:16)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Visibilidade
                </label>
                <select
                  value={visibility}
                  onChange={(e) =>
                    setVisibility(e.target.value as "private" | "unlisted" | "public")
                  }
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                >
                  <option value="private">Privado</option>
                  <option value="unlisted">Não listado</option>
                  <option value="public">Público</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Agendar (Opcional)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                Título da Publicação
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 text-xs text-alabaster"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                Descrição / Legenda
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-obsidian p-3 text-xs text-alabaster"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Tags YouTube (separadas por vírgula)
                </label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-muted-dark uppercase">
                  Hashtags Instagram / Shorts
                </label>
                <input
                  value={hashtagsText}
                  onChange={(e) => setHashtagsText(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-obsidian px-3 py-2 font-mono text-xs text-alabaster"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handlePublishOrSchedule(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 font-mono text-xs text-alabaster uppercase hover:border-signal hover:text-signal"
              >
                <Calendar className="h-3.5 w-3.5" />
                {scheduledFor ? "Agendar na Central" : "Salvar Rascunho"}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handlePublishOrSchedule(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-5 py-2.5 font-mono text-xs font-bold text-obsidian uppercase hover:bg-signal-hover disabled:opacity-50"
              >
                {busy === "PUBLISH_NOW" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Publicar Agora / Gerar Pacote Manual
              </button>
            </div>
          </>
        )}
      </div>

      {/* Multichannel Publication History */}
      <div className="rounded-2xl border border-white/10 bg-graphite p-5">
        <div className="font-display text-lg font-bold text-alabaster">
          Histórico de Publicações Multicanal ({data.jobs.length})
        </div>
        {data.jobs.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/12 bg-obsidian/50 p-6 text-center text-xs text-muted-dark">
            Nenhuma publicação registrada ainda.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {data.jobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-obsidian p-4"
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
                    <span className="rounded border border-white/12 px-2 py-0.5 text-alabaster">
                      {job.status}
                    </span>
                    <span className="text-muted-dark">{job.visibility}</span>
                  </div>
                  <div className="mt-1 truncate font-display text-sm font-bold text-alabaster">
                    {job.title}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-dark">{job.statusMessage}</p>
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
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-graphite px-3 py-1.5 font-mono text-[10px] text-alabaster uppercase hover:border-signal hover:text-signal"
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

