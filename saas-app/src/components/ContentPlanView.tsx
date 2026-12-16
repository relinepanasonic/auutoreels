"use client";

import React, { useState } from "react";
import { Sparkles, Brain, Lightbulb, Zap, CheckCircle2 } from "lucide-react";
import { ClientRow } from "@/lib/studio-types";

const IDEA_BANK = [
  {
    pillar: "ARSIP DIGITAL",
    topic: "Ep 03: Lahirnya Tokopedia & Bukalapak 2009 — Era Marketplace Escrow Otomatis",
    angle: "Curiosity Question",
  },
  {
    pillar: "ARSIP DIGITAL",
    topic: "Ep 04: 2012 Lazada Masuk Indonesia & Perang Iklan TV Marketplace Pertama",
    angle: "Curiosity Question",
  },
  {
    pillar: "ARSIP DIGITAL",
    topic: "Ep 05: 2015 Shopee Mengubah Indonesia dengan Gratis Ongkir & Mobile-First",
    angle: "Myth Buster",
  },
  {
    pillar: "RADAR UMKM",
    topic: "Update Biaya Admin & Komisi Marketplace 2026: Cara UMKM Jaga Margin Profit",
    angle: "Breaking Alert",
  },
  {
    pillar: "RADAR UMKM",
    topic: "Algoritma Live Shopping Terbaru: Kenapa Jam Tayang & Retensi 3 Detik Penentu Omzet",
    angle: "Breaking Alert",
  },
  {
    pillar: "DI BALIK KARYA",
    topic: "Dari Bengkel Kecil di Garut ke Ekspor: Kisah Pengrajin Tas Kulit Lokal Go Digital",
    angle: "UMKM Craft Story",
  },
];

export function ContentPlanView({
  clients,
  selectedWorkspace,
  initialPillar,
  initialTopic,
  onGenerated,
  onToast,
}: {
  clients: ClientRow[];
  selectedWorkspace: string;
  initialPillar?: string;
  initialTopic?: string;
  onGenerated: (clientId: string) => void;
  onToast: (msg: string) => void;
}) {
  const defaultClient =
    clients.find((c) => c.id === selectedWorkspace) || clients[0];

  const [targetClientId, setTargetClientId] = useState(defaultClient?.id || "");
  const activeClient =
    clients.find((c) => c.id === (selectedWorkspace === "all" ? targetClientId : selectedWorkspace)) ||
    defaultClient;

  const [pillar, setPillar] = useState(
    initialPillar || activeClient?.pillars?.[0] || "ARSIP DIGITAL"
  );
  const [hookAngle, setHookAngle] = useState("Curiosity Question");
  const [topic, setTopic] = useState(initialTopic || "");
  const [generating, setGenerating] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || !activeClient) return;
    setGenerating(true);
    try {
      const fullTopic = `[Hook Angle: ${hookAngle}] ${topic.trim()}`;
      const res = await fetch("/api/episodes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: activeClient.id,
          pillar,
          topic: fullTopic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Script error: ${data.error}`);
      } else {
        onToast(`Drafted "${data.episode.title}" — ready for review & Cloud Render!`);
        setTopic("");
        onGenerated(activeClient.id);
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* AI Strategy Memory Card (Shows the REPEAT loop clearly) */}
      <section className="rounded-2xl border border-purple-500/30 bg-gradient-to-r from-purple-950/40 via-[#0D1524] to-emerald-950/30 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-purple-500/20 p-2.5 text-purple-300">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-purple-300">
                Active AI Strategy Memory (Auto-Injected Into Claude)
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Every new script automatically applies your locked retention rules + top 5 winning hooks from{" "}
                <strong className="text-white">Data Results</strong>:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[
                  "0–3.5s Curiosity Question Hook (No Host)",
                  "Pattern-Interrupt Every 3–4s",
                  "Indonesian 'Ce O De' Pronunciation",
                  "Single-Pass +0Hz Podcast Voice",
                  "3D Prof Outro CTA Sign-Off",
                ].map((rule) => (
                  <span
                    key={rule}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200"
                  >
                    <CheckCircle2 className="h-3 w-3" /> {rule}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Script & Scene Blueprint Builder */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="flex items-center gap-2 text-base font-extrabold text-white">
          <Sparkles className="h-5 w-5 text-amber-400" />
          Step 1 — Draft Episode Script & 3–4s Motion Scenes
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Claude writes the narration, display captions, SFX cues, and 15–27 visual scene cards in one JSON spec.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {selectedWorkspace === "all" && (
              <div>
                <label className="text-xs font-semibold text-slate-400">Target Client Workspace</label>
                <select
                  value={activeClient?.id || ""}
                  onChange={(e) => setTargetClientId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.handle})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-400">Content Pillar</label>
              <select
                value={pillar}
                onChange={(e) => setPillar(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none"
              >
                {(activeClient?.pillars || ["ARSIP DIGITAL", "RADAR UMKM", "DI BALIK KARYA"]).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">3-Second Hook Formula</label>
              <select
                value={hookAngle}
                onChange={(e) => setHookAngle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none"
              >
                <option value="Curiosity Question">Curiosity Question (?)</option>
                <option value="Myth Buster">Myth Buster (&quot;Banyak yang salah tebak...&quot;)</option>
                <option value="Breaking Alert">Breaking News / Fee Alert</option>
                <option value="UMKM Craft Story">Behind-the-Scenes UMKM Story</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Episode Topic / Brief</label>
            <textarea
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Ep 03: Lahirnya Tokopedia & Bukalapak 2009 — bagaimana sistem escrow otomatis mengubah kepercayaan belanja online..."
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              Output: JSON EpisodeSpec saved to Supabase → Ready for 1-click Cloud Render
            </span>
            <button
              type="submit"
              disabled={generating || !topic.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:opacity-95 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {generating ? "Claude is Drafting Scenes..." : "Generate Script + 3–4s Scenes"}
            </button>
          </div>
        </form>
      </section>

      {/* Ready-to-Use Idea Bank */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
        <div className="flex items-center gap-2 text-base font-extrabold text-white">
          <Lightbulb className="h-5 w-5 text-amber-400" />
          Quick-Launch Content Roadmap (Click to Load)
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Pre-planned high-retention episodes across your 3 channel pillars. Click any card to load it into the generator.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {IDEA_BANK.map((idea) => (
            <button
              key={idea.topic}
              type="button"
              onClick={() => {
                setPillar(idea.pillar);
                setHookAngle(idea.angle);
                setTopic(idea.topic);
              }}
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-emerald-500/50 hover:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
                  {idea.pillar}
                </span>
                <span className="text-[10px] font-semibold text-amber-300">{idea.angle}</span>
              </div>
              <div className="mt-2 text-xs font-bold leading-relaxed text-slate-200 group-hover:text-white">
                {idea.topic}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
