"use client";

import React, { useEffect, useState } from "react";
import {
  Film,
  Pencil,
  Play,
  Send,
  Trash2,
  LayoutGrid,
  List,
  CheckCircle2,
  Clock,
  AlertTriangle,
  X,
  ShieldCheck,
} from "lucide-react";
import {
  ClientRow,
  ContentCostBreakdown,
  EpisodeRow,
  GraphicProjectData,
  InfluencerPostData,
  QcReportData,
  formatDateID,
  formatRupiah,
} from "@/lib/studio-types";

export function ExecutionPipelineView({
  episodes,
  clients,
  showClientBadge,
  publishingId,
  onEditScript,
  onCloudRender,
  onPublishNow,
  onDelete,
}: {
  episodes: EpisodeRow[];
  clients: ClientRow[];
  showClientBadge: boolean;
  publishingId: string | null;
  onEditScript: (ep: EpisodeRow) => void;
  onCloudRender: (epId: string) => void;
  onPublishNow: (epId: string) => void;
  onDelete: (epId: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [previewVideo, setPreviewVideo] = useState<EpisodeRow | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [publishStartMs, setPublishStartMs] = useState<number | null>(null);

  const renderingCount = episodes.filter((e) => e.status === "rendering").length;

  useEffect(() => {
    if (publishingId) {
      setPublishStartMs(Date.now());
    } else {
      setPublishStartMs(null);
    }
  }, [publishingId]);

  useEffect(() => {
    if (renderingCount === 0 && !publishingId) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [renderingCount, publishingId]);

  const clientName = (cid?: string) =>
    clients.find((c) => c.id === cid)?.name || "Client";

  const countScenes = (ep: EpisodeRow) => {
    const beats = (ep.episode_json as { beats?: Array<{ scenes?: unknown[] }> } | undefined)?.beats;
    if (!Array.isArray(beats)) return null;
    const total = beats.reduce((acc, b) => acc + (Array.isArray(b.scenes) ? b.scenes.length : 0), 0);
    return { beats: beats.length, scenes: total };
  };

  const columns: Array<{
    key: string;
    title: string;
    dot: string;
    items: EpisodeRow[];
  }> = [
    {
      key: "draft",
      title: "Draft & Script Review",
      dot: "bg-slate-400",
      items: episodes.filter((e) => e.status === "draft" || e.status === "approved" || e.status === "failed"),
    },
    {
      key: "rendering",
      title: "Cloud Rendering",
      dot: "bg-amber-400 animate-pulse",
      items: episodes.filter((e) => e.status === "rendering"),
    },
    {
      key: "ready",
      title: "Ready 1080p MP4",
      dot: "bg-emerald-400",
      items: episodes.filter((e) => e.status === "ready"),
    },
    {
      key: "published",
      title: "Published Live",
      dot: "bg-purple-400",
      items: episodes.filter((e) => e.status === "published"),
    },
  ];

  const renderCard = (ep: EpisodeRow) => {
    const meta = countScenes(ep);
    const epJson = (ep.episode_json || {}) as {
      qcReport?: QcReportData;
      costBreakdown?: ContentCostBreakdown;
      graphic?: GraphicProjectData;
      influencer?: InfluencerPostData;
    };
    const qc = epJson.qcReport;
    const cost = epJson.costBreakdown;
    const isPhotoReady =
      (epJson.graphic?.mode === "ig-graphic" && (epJson.graphic.slideUrls?.length || 0) > 0) ||
      (epJson.influencer?.mode === "human-ai-influencer" &&
        (epJson.influencer.imageUrls?.length || 0) > 0);
    const canPublish = ep.status === "ready" && (Boolean(ep.video_url) || isPhotoReady);
    const stepLevel =
      ep.status === "published"
        ? 5
        : ep.status === "ready"
        ? 4
        : ep.status === "rendering"
        ? 2
        : 1;

    return (
      <div
        key={ep.id}
        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-4 transition hover:border-slate-700"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
              {ep.pillar}
            </span>
            {showClientBadge && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {clientName(ep.client_id)}
              </span>
            )}
          </div>

          <div className="text-sm font-bold leading-snug text-white">{ep.title}</div>
          <div className="text-[11px] leading-relaxed text-amber-300/90">
            Hook: “{ep.hook_text}”
          </div>

          {/* Live Cloud Render Progress Meter when rendering */}
          {ep.status === "rendering" && (() => {
            const started = ep.updated_at
              ? new Date(ep.updated_at).getTime()
              : ep.created_at
              ? new Date(ep.created_at).getTime()
              : nowMs;
            const elapsedSec = Math.max(1, Math.min(300, Math.floor((nowMs - started) / 1000)));
            const pct = Math.min(95, Math.max(8, Math.round((elapsedSec / 210) * 95)));
            const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
            const ss = String(elapsedSec % 60).padStart(2, "0");
            return (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-amber-300">
                  <span>☁️ Rendering di Cloud...</span>
                  <span className="font-mono">{mm}:{ss} • {pct}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1 text-[9px] text-amber-200/80">
                  Estimasi ~3.5 menit • Auto-update tiap 12 detik (tanpa klik Sync)
                </div>
              </div>
            );
          })()}

          {/* Live Instagram Publish Progress Meter when publishing */}
          {publishingId === ep.id && (() => {
            const started = publishStartMs || nowMs;
            const elapsedSec = Math.max(1, Math.floor((nowMs - started) / 1000));
            const pct = Math.min(95, Math.max(10, Math.round((elapsedSec / 75) * 95)));
            const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
            const ss = String(elapsedSec % 60).padStart(2, "0");
            return (
              <div className="rounded-xl border border-purple-500/40 bg-purple-500/10 p-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-purple-300">
                  <span>📤 Uploading & Posting ke Instagram...</span>
                  <span className="font-mono">{mm}:{ss} • {pct}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-400 to-pink-400 transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1 text-[9px] text-purple-200/80">
                  Meta sedang memproses 1080p MP4 (~60–90 detik). Jangan tutup halaman.
                </div>
              </div>
            );
          })()}

          {/* Live AI Quality Control (QC) Scorecard Badge */}
          {qc && (
            <div
              className={`flex flex-wrap items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${
                qc.passed
                  ? qc.totalRetries > 0
                    ? "border-sky-500/35 bg-sky-500/10 text-sky-200"
                    : "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-200"
              }`}
              title={
                qc.shots
                  ?.map(
                    (s) =>
                      `Shot ${s.shotIndex}: ${s.score}/100 (retries: ${s.retriesUsed})${
                        s.issues?.length ? ` — ${s.issues.join(", ")}` : ""
                      }`
                  )
                  .join("\n") || qc.summary
              }
            >
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {qc.summary}
              </span>
              {qc.totalRetries > 0 && (
                <span className="rounded bg-slate-900/70 px-1.5 py-0.5 text-[9px] text-sky-300">
                  Auto-Fix {qc.totalRetries}×
                </span>
              )}
            </div>
          )}

          {/* Per-Content Real AI Cost Breakdown (Claude + Image + QC + Regen + Video/TTS) */}
          {cost && cost.totalIdr > 0 && (
            <div
              className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[10px]"
              title={cost.detailLine || `Total biaya AI: ${formatRupiah(cost.totalIdr)}`}
            >
              <div className="flex items-center justify-between font-extrabold text-amber-200">
                <span>💰 Total Biaya AI</span>
                <span>{formatRupiah(cost.totalIdr)}</span>
              </div>
              {cost.detailLine && (
                <div className="mt-0.5 truncate text-[9px] text-amber-200/75">
                  {cost.detailLine}
                </div>
              )}
            </div>
          )}

          {/* Micro 5-step unified pipeline indicator (with built-in QC gate!) */}
          <div className="grid grid-cols-5 gap-1 pt-1">
            {["Script", "Render", "QC", "Ready", "Live"].map((lbl, idx) => (
              <div key={lbl} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full ${
                    idx < stepLevel
                      ? "bg-emerald-400"
                      : ep.status === "rendering" && (idx === 1 || idx === 2)
                      ? "bg-amber-400 animate-pulse"
                      : "bg-slate-800"
                  }`}
                />
                <div className="text-center text-[9px] font-semibold text-slate-500">{lbl}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
            {meta && (
              <span>
                {meta.beats} beats • {meta.scenes} scenes
              </span>
            )}
            {ep.duration_seconds && <span>• {Number(ep.duration_seconds).toFixed(1)}s</span>}
            {ep.created_at && <span>• {formatDateID(ep.created_at)}</span>}
            {ep.status === "failed" && (
              <span className="inline-flex items-center gap-1 text-red-400">
                <AlertTriangle className="h-3 w-3" /> {ep.error_message || "Render failed"}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3">
          <button
            onClick={() => onEditScript(ep)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Pencil className="h-3 w-3" /> Script
          </button>

          {ep.video_url && (
            <button
              onClick={() => setPreviewVideo(ep)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
            >
              <Play className="h-3 w-3" /> Play 9:16
            </button>
          )}

          {canPublish && (
            <button
              onClick={() => onPublishNow(ep.id)}
              disabled={publishingId === ep.id}
              className="inline-flex items-center gap-1 rounded-lg bg-purple-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-purple-400 disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              {publishingId === ep.id ? "Posting..." : "Publish"}
            </button>
          )}

          <button
            onClick={() => onCloudRender(ep.id)}
            disabled={ep.status === "rendering" || publishingId === ep.id}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Film className="h-3 w-3 text-amber-400" />
            {ep.status === "rendering"
              ? "Rendering..."
              : ep.status === "published" || ep.video_url
              ? "Re-Render"
              : "Render"}
          </button>

          <button
            onClick={() => onDelete(ep.id)}
            className="ml-auto rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Step 2 — Execution Pipeline ({episodes.length} Episodes)
          </h2>
          <p className="text-xs text-slate-400">
            Track every Reel from AI script → GitHub Actions Cloud Render → 1080×1920 MP4 → Live Social Upload.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-800 bg-[#0D1524] p-1">
          <button
            onClick={() => setViewMode("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              viewMode === "kanban" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
              viewMode === "list" ? "bg-slate-800 text-white" : "text-slate-400"
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
        </div>
      </div>

      {viewMode === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => (
            <div
              key={col.key}
              className="flex min-h-[380px] flex-col rounded-2xl border border-slate-800 bg-[#0D1524] p-3.5"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-200">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  {col.title}
                </div>
                <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-slate-400">
                  {col.items.length}
                </span>
              </div>
              <div className="flex-1 space-y-3">
                {col.items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-[11px] text-slate-600">
                    Empty stage
                  </div>
                ) : (
                  col.items.map(renderCard)
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {episodes.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-800 bg-[#0D1524] py-12 text-center text-sm text-slate-400">
              No episodes in this workspace yet.
            </div>
          ) : (
            episodes.map(renderCard)
          )}
        </div>
      )}

      {/* Inline 9:16 Vertical Video Player Modal */}
      {previewVideo && previewVideo.video_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl border border-slate-700 bg-[#090F1A] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{previewVideo.title}</div>
                <div className="text-[11px] text-emerald-400">1080×1920 • Ready MP4</div>
              </div>
              <button
                onClick={() => setPreviewVideo(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <video
              src={previewVideo.video_url}
              controls
              autoPlay
              className="aspect-[9/16] w-full rounded-2xl bg-black object-contain"
            />
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> Hosted on Supabase Storage
              </span>
              <a
                href={previewVideo.video_url}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-amber-300 hover:underline"
              >
                Open Raw MP4
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
