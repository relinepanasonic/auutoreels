"use client";

import React from "react";
import {
  SlidersHorizontal,
  Lightbulb,
  Users,
  FileSpreadsheet,
  Clapperboard,
  ArrowRight,
  Plus,
} from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";

export function CommandCenterView({
  clients,
  selectedWorkspace,
  episodes,
  onSelectWorkspace,
  onNavigate,
  onOpenNewClient,
  onChangeAutomationStatus,
}: {
  clients: ClientRow[];
  selectedWorkspace: string;
  episodes: EpisodeRow[];
  onSelectWorkspace: (id: string) => void;
  onNavigate: (page: NavPage) => void;
  onOpenNewClient: () => void;
  onChangeAutomationStatus: (clientId: string, status: AutomationStatus) => void;
}) {
  const isAll = selectedWorkspace === "all";
  const activeClient = clients.find((c) => c.id === selectedWorkspace);

  const readyCount = episodes.filter((e) => e.status === "ready").length;
  const renderingCount = episodes.filter((e) => e.status === "rendering").length;
  const publishedCount = episodes.filter((e) => e.status === "published").length;

  const quickSteps = [
    {
      step: "1",
      title: "Setup Akun",
      desc: "IG, target, paket bulanan & gaya video.",
      icon: SlidersHorizontal,
      accent: "text-sky-400 bg-sky-500/10",
      target: "brand" as NavPage,
    },
    {
      step: "2",
      title: "Ide & Berita",
      desc: "Niche viral dunia + riset berita ID ber-skor.",
      icon: Lightbulb,
      accent: "text-amber-400 bg-amber-500/10",
      target: "ideas" as NavPage,
    },
    {
      step: "3",
      title: "Karakter",
      desc: "Karakter utama, multi-cast, figuran & intro 5s.",
      icon: Users,
      accent: "text-purple-400 bg-purple-500/10",
      target: "characters" as NavPage,
    },
    {
      step: "4",
      title: "Content Plan",
      desc: "Auto-buat script + Prompt Image & Video.",
      icon: FileSpreadsheet,
      accent: "text-emerald-400 bg-emerald-500/10",
      target: "plan" as NavPage,
    },
    {
      step: "5",
      title: "Produksi & Tayang",
      desc: "Render video, buat manual & publish ke IG.",
      icon: Clapperboard,
      accent: "text-rose-400 bg-rose-500/10",
      target: "execute" as NavPage,
    },
  ];

  const listToShow = isAll ? clients : activeClient ? [activeClient] : clients;

  return (
    <div className="space-y-8">
      {/* Simple 4-Step Guide Strip */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-300">Alur Kerja Cepat</h2>
          <span className="text-xs text-slate-500">Klik langkah mana saja untuk langsung mulai</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickSteps.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => onNavigate(s.target)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A]/80 p-4 text-left transition hover:border-slate-700 hover:bg-[#131D33]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${s.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-slate-300" />
                </div>
                <div className="mt-3">
                  <div className="text-sm font-bold text-white">
                    {s.step}. {s.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clean Summary Numbers */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/80 p-4">
          <div className="text-xs font-medium text-slate-400">Siap Tayang</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-400">{readyCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/80 p-4">
          <div className="text-xs font-medium text-slate-400">Sedang Render</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-400">{renderingCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-800/80 bg-[#0F172A]/80 p-4">
          <div className="text-xs font-medium text-slate-400">Sudah Live</div>
          <div className="mt-1 text-2xl font-extrabold text-white">{publishedCount}</div>
        </div>
      </section>

      {/* Accounts List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {isAll ? `Daftar Akun (${clients.length})` : activeClient?.name}
            </h2>
            <p className="text-xs text-slate-400">
              Pilih akun untuk atur ide konten, karakter, atau aktifkan mode Auto harian.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" /> Tambah Akun
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {listToShow.map((c) => {
            const cEps = episodes.filter((e) => e.client_id === c.id);
            const cReady = cEps.filter((e) => e.status === "ready").length;
            const cPub = cEps.filter((e) => e.status === "published").length;
            const cTopics = c.brand_kit?.topicPool?.length || 0;
            const isAuto = getEffectiveAutomationStatus(c) === "active";

            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0F172A]/80 p-5 transition hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-base font-bold text-white">{c.name}</div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {c.handle} · {c.niche}
                    </div>
                  </div>

                  {/* Clean Auto / Manual Toggle */}
                  <div className="inline-flex shrink-0 rounded-lg border border-slate-800 bg-slate-950/70 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => !isAuto && onChangeAutomationStatus(c.id, "active")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        isAuto ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Auto
                    </button>
                    <button
                      type="button"
                      onClick={() => isAuto && onChangeAutomationStatus(c.id, "suspended")}
                      className={`rounded-md px-2.5 py-1 transition ${
                        !isAuto ? "bg-orange-500 text-slate-950" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Manual
                    </button>
                  </div>
                </div>

                {/* 3 Simple Numbers */}
                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-950/50 p-3 text-center">
                  <div>
                    <div className="text-base font-bold text-white">{cTopics}</div>
                    <div className="text-[11px] text-slate-400">Ide Pool</div>
                  </div>
                  <div>
                    <div className="text-base font-bold text-emerald-400">{cReady}</div>
                    <div className="text-[11px] text-slate-400">Siap Tayang</div>
                  </div>
                  <div>
                    <div className="text-base font-bold text-sky-400">{cPub}</div>
                    <div className="text-[11px] text-slate-400">Sudah Live</div>
                  </div>
                </div>

                {/* 2 Clean Actions */}
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(c.id);
                      onNavigate("ideas");
                    }}
                    className="flex-1 rounded-xl bg-emerald-500/15 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                  >
                    Buka Ide &amp; Berita
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(c.id);
                      onNavigate("plan");
                    }}
                    className="rounded-xl border border-slate-700/80 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                  >
                    Content Plan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
