"use client";

import React from "react";
import {
  LayoutDashboard,
  CalendarRange,
  Clapperboard,
  BarChart3,
  Palette,
  PlugZap,
  Globe,
  FolderKanban,
  Plus,
  ChevronRight,
  Cpu,
} from "lucide-react";
import {
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";

export function StudioSidebar({
  clients,
  selectedWorkspace,
  onSelectWorkspace,
  activePage,
  onSelectPage,
  onOpenNewClient,
  episodes,
  mode,
}: {
  clients: ClientRow[];
  selectedWorkspace: string; // "all" or client.id
  onSelectWorkspace: (id: string) => void;
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  onOpenNewClient: () => void;
  episodes: EpisodeRow[];
  mode: "demo" | "live";
}) {
  const draftCount = episodes.filter((e) => e.status === "draft" || e.status === "approved").length;
  const renderCount = episodes.filter((e) => e.status === "rendering").length;
  const readyCount = episodes.filter((e) => e.status === "ready").length;

  const navGroups: Array<{
    title: string;
    items: Array<{
      id: NavPage;
      label: string;
      sub: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
      badgeColor?: string;
    }>;
  }> = [
    {
      title: "OVERVIEW",
      items: [
        {
          id: "command",
          label: "Command Center",
          sub: selectedWorkspace === "all" ? "Agency bird's-eye view" : "Loop health & today's tasks",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "CLOSED GROWTH LOOP",
      items: [
        {
          id: "plan",
          label: "1. Content Plan",
          sub: "Research, AI ideas & scripts",
          icon: CalendarRange,
          badge: draftCount > 0 ? `${draftCount}` : undefined,
          badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
        },
        {
          id: "execute",
          label: "2. Execution Pipeline",
          sub: "Cloud render & publish queue",
          icon: Clapperboard,
          badge:
            renderCount > 0
              ? `${renderCount} live`
              : readyCount > 0
              ? `${readyCount} ready`
              : undefined,
          badgeColor:
            renderCount > 0
              ? "bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse"
              : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
        },
        {
          id: "results",
          label: "3. Data & Repeat",
          sub: "Retention, winners & AI memory",
          icon: BarChart3,
        },
      ],
    },
    {
      title: "WORKSPACE CONFIG",
      items: [
        {
          id: "brand",
          label: "Brand Kit & Style",
          sub: "9:16 preview, voice & 3D host",
          icon: Palette,
        },
        {
          id: "channels",
          label: "Channels & Bridge",
          sub: "IG, YT, TikTok & DigitalApps",
          icon: PlugZap,
        },
      ],
    },
  ];

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800/90 bg-[#090F1A]">
      {/* Brand Header */}
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-amber-400 font-black text-slate-950 shadow-lg shadow-emerald-500/20">
          ▲
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-extrabold tracking-tight text-white">
            Automation Cartoon Reels
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span
              className={`h-2 w-2 rounded-full ${
                mode === "live" ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-amber-400"
              }`}
            />
            {mode === "live" ? "Supabase Live" : "Preview Mode"}
          </div>
        </div>
      </div>

      {/* Workspace Switcher */}
      <div className="border-b border-slate-800/80 p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Workspaces ({clients.length})
          </span>
          <button
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <Plus className="h-3 w-3" /> New
          </button>
        </div>

        <div className="space-y-1">
          {/* All Workspaces Option */}
          <button
            onClick={() => onSelectWorkspace("all")}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
              selectedWorkspace === "all"
                ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : "border border-transparent text-slate-300 hover:bg-slate-800/70"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-emerald-400" />
              All Workspaces
            </span>
            <span className="rounded-md bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-slate-400">
              {clients.length}
            </span>
          </button>

          {/* Individual Client Workspaces */}
          {clients.map((c) => {
            const active = selectedWorkspace === c.id;
            const st = getEffectiveAutomationStatus(c);
            const statusDot =
              st === "active"
                ? "#34D399"
                : st === "suspended"
                ? "#F87171"
                : "#FBBF24";
            return (
              <button
                key={c.id}
                onClick={() => onSelectWorkspace(c.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                  active
                    ? "border border-amber-400/40 bg-slate-800/90 text-white shadow-sm"
                    : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: statusDot }}
                    title={`Status: ${st}`}
                  />
                  <span className="truncate text-xs font-semibold">{c.name}</span>
                </span>
                {active ? (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                ) : (
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((g) => (
          <div key={g.title}>
            <div className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              {g.title}
            </div>
            <div className="space-y-1">
              {g.items.map((item) => {
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectPage(item.id)}
                    className={`group flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                      active
                        ? "border border-emerald-500/35 bg-gradient-to-r from-emerald-500/15 to-transparent text-white"
                        : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <item.icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          active ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-300"
                        }`}
                      />
                      <div>
                        <div className="text-xs font-bold leading-tight">{item.label}</div>
                        <div className="mt-0.5 text-[10px] leading-tight text-slate-500">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    {item.badge && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Engine Status Footer */}
      <div className="border-t border-slate-800/80 bg-[#070C14] p-4">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-emerald-400" />
          Zero-PC Cloud Engine
        </div>
        <div className="mt-1.5 space-y-1 text-[10px] text-slate-500">
          <div className="flex justify-between">
            <span>Render Worker</span>
            <span className="text-emerald-400">GitHub Actions</span>
          </div>
          <div className="flex justify-between">
            <span>Auto-Publish Cron</span>
            <span className="text-slate-300">11:00 WIB</span>
          </div>
          <div className="flex justify-between">
            <span>Analytics Sync</span>
            <span className="text-slate-300">22:00 WIB</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
