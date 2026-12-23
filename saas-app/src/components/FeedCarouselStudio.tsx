"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Send,
  Download,
  Trash2,
  Loader2,
  Layers,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";
import {
  ClientRow,
  EpisodeRow,
  GraphicProjectData,
  formatDateID,
  formatNum,
  normalizeContentPackage,
} from "@/lib/studio-types";

function getGraphicData(ep?: EpisodeRow | null): GraphicProjectData | null {
  if (!ep?.episode_json) return null;
  const g = (ep.episode_json as { graphic?: GraphicProjectData }).graphic;
  return g?.mode === "ig-graphic" ? g : null;
}

export function FeedCarouselStudio({
  client,
  episodes,
  publishingId,
  onPublishNow,
  onDelete,
  onReload,
  onToast,
}: {
  client: ClientRow;
  episodes: EpisodeRow[];
  publishingId: string | null;
  onPublishNow: (epId: string) => void;
  onDelete: (epId: string) => void;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const pkg = normalizeContentPackage(client.brand_kit?.contentPackage);
  const graphicPosts = episodes.filter((e) => Boolean(getGraphicData(e)));
  const feedsCount = graphicPosts.filter((e) => getGraphicData(e)?.format === "feed").length;
  const carouselsCount = graphicPosts.filter((e) => getGraphicData(e)?.format === "carousel").length;

  const [format, setFormat] = useState<"carousel" | "feed">(
    pkg.carouselsPerMonth > 0 ? "carousel" : "feed"
  );
  const [slideCount, setSlideCount] = useState<number>(Math.max(5, pkg.minSlidesPerCarousel || 5));
  const [topic, setTopic] = useState("");
  const [pillar, setPillar] = useState(client.pillars?.[0] || "EDUKASI");
  const [generating, setGenerating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(graphicPosts[0]?.id || null);
  const [slideIdx, setSlideIdx] = useState(0);

  const activePost = graphicPosts.find((e) => e.id === selectedId) || graphicPosts[0] || null;
  const activeGraphic = getGraphicData(activePost);

  useEffect(() => {
    setSlideIdx(0);
  }, [activePost?.id]);

  useEffect(() => {
    if (!generating) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const t = setInterval(() => {
      setElapsedSec(Math.max(1, Math.floor((Date.now() - start) / 1000)));
    }, 1000);
    return () => clearInterval(t);
  }, [generating]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/graphics/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: client.id,
          format,
          slideCount: format === "feed" ? 1 : slideCount,
          topic: topic.trim(),
          pillar,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Generate error: ${data.error}`);
      } else {
        setTopic("");
        setSelectedId(data.episode.id);
        setSlideIdx(0);
        onToast(
          format === "carousel"
            ? `Carousel ${slideCount} slide (1080×1350) selesai dibuat! Siap preview & Publish ke Instagram.`
            : `Single Feed (1080×1350) selesai dibuat! Siap preview & Publish ke Instagram.`
        );
        await onReload();
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Banner + Monthly Package Quota Tracker */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-gradient-to-r from-sky-500/10 via-[#0D1524] to-emerald-500/5 p-5">
        <div>
          <div className="flex items-center gap-2 text-base font-black text-white">
            <Layers className="h-5 w-5 text-sky-400" />
            Auto Feed &amp; Carousel Generator (1080×1350 • 60-30-10 Brand Identity)
          </div>
          <p className="mt-0.5 text-xs text-slate-300">
            Claude tulis copywriting tiap slide → render PNG 4:5 otomatis (<strong className="text-emerald-300">Rp0</strong>) → langsung <strong className="text-white">Publish ke Instagram</strong>!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-bold text-slate-200">
            🖼️ Feed: {formatNum(feedsCount)} / {formatNum(pkg.feedsPerMonth)}
          </span>
          <span className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 font-bold text-sky-300">
            📑 Carousel: {formatNum(carouselsCount)} / {formatNum(pkg.carouselsPerMonth)} (min {pkg.minSlidesPerCarousel} slide)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_400px]">
        {/* Left: 1-Click Generator Form + Saved Gallery */}
        <div className="space-y-5">
          <form
            onSubmit={handleGenerate}
            className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-5"
          >
            <div className="text-sm font-extrabold text-white">
              ✨ Buat Feed / Carousel Otomatis Baru
            </div>

            {/* Format Picker */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFormat("carousel")}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  format === "carousel"
                    ? "border-sky-400 bg-sky-500/12 ring-1 ring-sky-400/50"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white">📑 Carousel (Min. 5 Slide)</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Cover Hook → Insight/Data/Checklist → CTA Save
                  </div>
                </div>
                {format === "carousel" && <CheckCircle2 className="h-4 w-4 text-sky-400" />}
              </button>

              <button
                type="button"
                onClick={() => setFormat("feed")}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  format === "feed"
                    ? "border-emerald-400 bg-emerald-500/12 ring-1 ring-emerald-400/50"
                    : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white">🖼️ Single Feed (1 Gambar 4:5)</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    1 visual poster punchy siap posting ke IG Feed
                  </div>
                </div>
                {format === "feed" && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-400">
                  Topik (Opsional — kosongkan agar AI pilih topik terbaik otomatis!)
                </label>
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={`cth: 5 Kesalahan UMKM saat mulai jualan di marketplace`}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400">Content Pillar</label>
                <select
                  value={pillar}
                  onChange={(e) => setPillar(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
                >
                  {(client.pillars && client.pillars.length > 0
                    ? client.pillars
                    : ["EDUKASI", "STORY", "PROMO"]
                  ).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {format === "carousel" && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs font-semibold text-slate-400">Jumlah Slide Carousel:</label>
                {[5, 6, 7, 8, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSlideCount(n)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      slideCount === n
                        ? "bg-sky-400 text-slate-950"
                        : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {n} Slide
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-sky-300 disabled:opacity-50"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {generating
                  ? `Menulis & Merender PNG (${elapsedSec}s)...`
                  : format === "carousel"
                  ? `Generate Carousel ${slideCount} Slide Otomatis`
                  : "Generate Single Feed Otomatis"}
              </button>
              <span className="text-[11px] text-slate-400">
                Est. biaya: ~Rp150 (Claude) + Rp0 Render PNG • Selesai ~10 detik
              </span>
            </div>
          </form>

          {/* Saved Feed & Carousel Gallery */}
          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-extrabold text-white">
                Daftar Feed &amp; Carousel ({graphicPosts.length})
              </div>
            </div>

            {graphicPosts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-xs text-slate-500">
                Belum ada Feed atau Carousel. Klik tombol Generate di atas untuk membuat dalam ~10 detik!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {graphicPosts.map((ep) => {
                  const g = getGraphicData(ep);
                  const selected = ep.id === activePost?.id;
                  return (
                    <div
                      key={ep.id}
                      onClick={() => setSelectedId(ep.id)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                        selected
                          ? "border-sky-400 bg-sky-500/10"
                          : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                      }`}
                    >
                      {g?.slideUrls[0] ? (
                        <img
                          src={g.slideUrls[0]}
                          alt={ep.title}
                          className="h-16 w-14 shrink-0 rounded-lg border border-slate-700 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-800">
                          <ImageIcon className="h-5 w-5 text-slate-500" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                            {g?.format === "carousel" ? `${g.slideCount} SLIDE` : "FEED"}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              ep.status === "published"
                                ? "bg-purple-500/20 text-purple-300"
                                : "bg-emerald-500/20 text-emerald-300"
                            }`}
                          >
                            {ep.status === "published" ? "LIVE IG" : "READY"}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-xs font-bold text-white">{ep.title}</div>
                        <div className="text-[10px] text-slate-400">{formatDateID(ep.created_at)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onDelete(ep.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Column: Interactive 4:5 Instagram Swipe Preview + 1-Click Publish */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1524] p-5 xl:sticky xl:top-24">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Preview 4:5 Instagram (1080×1350)
            </span>
            {activeGraphic && (
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                Slide {slideIdx + 1} / {activeGraphic.slideUrls.length}
              </span>
            )}
          </div>

          {activePost && activeGraphic && activeGraphic.slideUrls.length > 0 ? (
            <>
              {/* 4:5 Image Frame with Swipe Controls */}
              <div className="relative overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950">
                <img
                  src={activeGraphic.slideUrls[slideIdx]}
                  alt={`Slide ${slideIdx + 1}`}
                  className="aspect-[4/5] w-full object-cover"
                />
                {activeGraphic.slideUrls.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((i) => (i > 0 ? i - 1 : activeGraphic.slideUrls.length - 1))
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white hover:bg-black"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((i) => (i + 1) % activeGraphic.slideUrls.length)
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white hover:bg-black"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnail Strip */}
              {activeGraphic.slideUrls.length > 1 && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {activeGraphic.slideUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      className={`shrink-0 overflow-hidden rounded-lg border-2 transition ${
                        idx === slideIdx ? "border-sky-400" : "border-slate-800 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img src={url} alt={`Thumb ${idx + 1}`} className="h-14 w-11 object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Caption Box */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] leading-relaxed text-slate-300">
                <div className="mb-1 text-[10px] font-bold uppercase text-slate-500">
                  Caption Instagram
                </div>
                {activePost.caption || activeGraphic.caption}
              </div>

              {/* Actions: Publish to IG + Download Current Slide */}
              <div className="flex flex-wrap gap-2">
                {activePost.status !== "published" ? (
                  <button
                    type="button"
                    onClick={() => onPublishNow(activePost.id)}
                    disabled={publishingId === activePost.id}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {publishingId === activePost.id
                      ? "Posting ke Instagram..."
                      : activeGraphic.format === "carousel"
                      ? `Publish Carousel (${activeGraphic.slideUrls.length} Slide)`
                      : "Publish Feed ke IG"}
                  </button>
                ) : (
                  <div className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-2.5 text-xs font-bold text-purple-300">
                    <CheckCircle2 className="h-4 w-4" /> Sudah Tayang Live di IG
                  </div>
                )}

                <a
                  href={activeGraphic.slideUrls[slideIdx]}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" /> PNG
                </a>
              </div>
            </>
          ) : (
            <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center">
              <Layers className="h-10 w-10 text-slate-700" />
              <div className="mt-3 text-xs font-bold text-slate-400">
                Preview 4:5 Muncul di Sini
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Klik Generate di kiri untuk langsung membuat Feed / Carousel 5+ slide sesuai warna Brand Identity Anda.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
