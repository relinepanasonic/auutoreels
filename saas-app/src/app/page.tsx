"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  CloudUpload,
  BarChart3,
  Film,
  Plus,
  Play,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
} from "lucide-react";

interface ClientRow {
  id: string;
  client_slug: string;
  name: string;
  handle: string;
  niche: string;
  pillars: string[];
  auto_publish: boolean;
  posts_per_week: number;
}

interface EpisodeRow {
  id: string;
  episode_id: string;
  pillar: string;
  title: string;
  hook_text: string;
  status: "draft" | "approved" | "rendering" | "ready" | "published" | "failed";
  video_url?: string | null;
  duration_seconds?: number | null;
  error_message?: string | null;
  created_at: string;
}

export default function ReelsStudioDashboard() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [loading, setLoading] = useState(true);

  // New Episode Generator form
  const [pillar, setPillar] = useState("ARSIP DIGITAL");
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // New Client Modal
  const [showNewClient, setShowNewClient] = useState(false);
  const [newName, setNewName] = useState("");
  const [newHandle, setNewHandle] = useState("");
  const [newNiche, setNewNiche] = useState("");

  const activeClient = clients.find((c) => c.id === selectedClientId) || clients[0];

  async function loadData(cid?: string) {
    setLoading(true);
    try {
      const cRes = await fetch("/api/clients");
      const cJson = await cRes.json();
      const list: ClientRow[] = cJson.clients || [];
      setClients(list);
      setMode(cJson.mode === "live" ? "live" : "demo");

      const targetId = cid || selectedClientId || list[0]?.id || "";
      if (targetId && targetId !== selectedClientId) {
        setSelectedClientId(targetId);
      }

      const eRes = await fetch(
        targetId ? `/api/episodes?clientId=${encodeURIComponent(targetId)}` : "/api/episodes"
      );
      const eJson = await eRes.json();
      setEpisodes(eJson.episodes || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleGenerateEpisode(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || !activeClient) return;
    setGenerating(true);
    setToast(null);
    try {
      const res = await fetch("/api/episodes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: activeClient.id,
          pillar,
          topic: topic.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(`Notice: ${data.error}`);
      } else {
        setToast(`Drafted "${data.episode.title}" with 3–4s rapid scenes!`);
        setTopic("");
        await loadData(activeClient.id);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleCloudRender(epId: string) {
    setToast(null);
    const res = await fetch(`/api/episodes/${epId}/render`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setToast(`Render notice: ${data.error}`);
    } else {
      setToast("Dispatched to GitHub Actions Cloud Render Worker! (No PC needed)");
      await loadData(activeClient?.id);
    }
  }

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        handle: newHandle.startsWith("@") ? newHandle : `@${newHandle}`,
        niche: newNiche,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(`Client notice: ${data.error}`);
    } else {
      setShowNewClient(false);
      setNewName("");
      setNewHandle("");
      setNewNiche("");
      setToast(`Onboarded client "${data.client.name}"!`);
      await loadData(data.client.id);
    }
  }

  const statusBadge = (status: EpisodeRow["status"]) => {
    const styles: Record<EpisodeRow["status"], string> = {
      draft: "bg-slate-800 text-slate-300 border-slate-600",
      approved: "bg-sky-950 text-sky-300 border-sky-700",
      rendering: "bg-amber-950 text-amber-300 border-amber-600 animate-pulse",
      ready: "bg-emerald-950 text-emerald-300 border-emerald-600",
      published: "bg-purple-950 text-purple-300 border-purple-600",
      failed: "bg-red-950 text-red-300 border-red-600",
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${styles[status]}`}
      >
        {status === "ready" || status === "published" ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : status === "failed" ? (
          <AlertTriangle className="h-3.5 w-3.5" />
        ) : (
          <Clock className="h-3.5 w-3.5" />
        )}
        {status}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#070C14] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070C14]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-amber-400 text-slate-950 font-black">
              ▲
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Automation Cartoon Reels
              </h1>
              <p className="text-xs text-slate-400">
                Multi-Client Closed-Loop Video Factory •{" "}
                <span className={mode === "live" ? "text-emerald-400" : "text-amber-400"}>
                  {mode === "live" ? "Supabase Live" : "Preview Mode (Add .env.local to go live)"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0D1524] px-3 py-1.5">
              <Users className="h-4 w-4 text-emerald-400" />
              <select
                value={selectedClientId}
                onChange={(e) => {
                  setSelectedClientId(e.target.value);
                  loadData(e.target.value);
                }}
                className="bg-transparent text-sm font-semibold text-white outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900">
                    {c.name} ({c.handle})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowNewClient(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" /> New Client
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {toast && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            {toast}
          </div>
        )}

        {/* Closed-Loop Status Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              step: "01 • RESEARCH & SCRIPT",
              title: "Claude + Analytics Loop",
              desc: "Reads top 3s hooks & drafts 3–4s scene JSON",
              color: "text-amber-400",
            },
            {
              icon: Film,
              step: "02 • CLOUD RENDER",
              title: "GitHub Actions Worker",
              desc: "TTS + Remotion + 1080p FFmpeg (Zero PC)",
              color: "text-emerald-400",
            },
            {
              icon: CloudUpload,
              step: "03 • AUTO-UPLOAD",
              title: "Vercel Daily Cron",
              desc: "IG Reels, FB Reels, YT Shorts & TikTok",
              color: "text-sky-400",
            },
            {
              icon: BarChart3,
              step: "04 • ANALYTICS SYNC",
              title: "Self-Improving Hooks",
              desc: "Pulls views, saves & watch-time every night",
              color: "text-purple-400",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-800 bg-[#0D1524] p-4 shadow-lg"
            >
              <div className={`flex items-center gap-2 text-xs font-bold tracking-wider ${item.color}`}>
                <item.icon className="h-4 w-4" />
                {item.step}
              </div>
              <div className="mt-2 text-base font-bold text-white">{item.title}</div>
              <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
            </div>
          ))}
        </section>

        {/* AI Script & 3-4s Scene Generator */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white">
                Generate New Episode for {activeClient?.name || "Client"}
              </h2>
              <p className="text-xs text-slate-400">
                Automatically applies your 3–4s visual change rule, Question Hook, and past winning hook analytics.
              </p>
            </div>
            <button
              onClick={() => loadData(activeClient?.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          <form onSubmit={handleGenerateEpisode} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none md:col-span-3"
            >
              {(activeClient?.pillars || ["ARSIP DIGITAL", "RADAR UMKM", "DI BALIK KARYA"]).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic, e.g. Ep 03: Lahirnya Tokopedia & Bukalapak 2009..."
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500 md:col-span-6"
            />
            <button
              type="submit"
              disabled={generating || !topic.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:opacity-90 disabled:opacity-50 md:col-span-3"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? "Generating..." : "Draft Script + Scenes"}
            </button>
          </form>
        </section>

        {/* Production Queue */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <h2 className="text-lg font-bold text-white">Production Queue</h2>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="py-8 text-center text-sm text-slate-400">Loading queue...</div>
            ) : episodes.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-400">
                No episodes yet — generate your first episode above!
              </div>
            ) : (
              episodes.map((ep) => (
                <div
                  key={ep.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-emerald-300">
                        {ep.pillar}
                      </span>
                      {statusBadge(ep.status)}
                      {ep.duration_seconds && (
                        <span className="text-xs text-slate-400">
                          {ep.duration_seconds.toFixed(1)}s • 1080×1920
                        </span>
                      )}
                    </div>
                    <div className="text-base font-bold text-white">{ep.title}</div>
                    <div className="text-xs text-amber-300/90">Hook: “{ep.hook_text}”</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {ep.video_url && (
                      <a
                        href={ep.video_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Play className="h-3.5 w-3.5" /> Watch MP4
                      </a>
                    )}
                    <button
                      onClick={() => handleCloudRender(ep.id)}
                      disabled={ep.status === "rendering"}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
                    >
                      <Film className="h-3.5 w-3.5 text-amber-400" />
                      {ep.status === "rendering" ? "Rendering in Cloud..." : "Cloud Render"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Onboard New Client Modal */}
      {showNewClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0D1524] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Onboard New Client</h3>
            <p className="mt-1 text-xs text-slate-400">
              Creates a dedicated Brand Kit, content pillars, and automated Reels queue.
            </p>
            <form onSubmit={handleCreateClient} className="mt-4 space-y-3">
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Client Brand Name (e.g. Kopi Nusantara)"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                required
                value={newHandle}
                onChange={(e) => setNewHandle(e.target.value)}
                placeholder="Social Handle (e.g. @KopiNusantaraID)"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                value={newNiche}
                onChange={(e) => setNewNiche(e.target.value)}
                placeholder="Niche (e.g. Specialty Coffee & UMKM)"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewClient(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Create Brand Kit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
