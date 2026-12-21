"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Palette,
  CalendarRange,
  Clapperboard,
  BarChart3,
  Globe,
  Plus,
  ChevronsUpDown,
  Check,
  Cpu,
} from "lucide-react";
import {
  ClientRow,
  EpisodeRow,
  NavPage,
  formatNum,
  formatRupiah,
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
  selectedWorkspace: string;
  onSelectWorkspace: (id: string) => void;
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  onOpenNewClient: () => void;
  episodes: EpisodeRow[];
  mode: "demo" | "live";
}) {
  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsOpen(false);
      }
    }
    if (wsOpen) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [wsOpen]);

  const activeClientObj = clients.find((c) => c.id === selectedWorkspace);
  const activeStatus = activeClientObj ? getEffectiveAutomationStatus(activeClientObj) : null;
  const activeStatusDot =
    activeStatus === "active"
      ? "#34D399"
      : activeStatus === "suspended"
      ? "#F87171"
      : "#FBBF24";

  const renderCount = episodes.filter((e) => e.status === "rendering").length;
  const readyCount = episodes.filter((e) => e.status === "ready").length;

  const scopedClients =
    selectedWorkspace === "all"
      ? clients
      : clients.filter((c) => c.id === selectedWorkspace);
  const totalAiTokens = scopedClients.reduce(
    (sum, c) => sum + (c.brand_kit?.aiUsage?.totalTokens || 0),
    0
  );
  const totalAiCostIdr = scopedClients.reduce(
    (sum, c) => sum + (c.brand_kit?.aiUsage?.totalCostIdr || 0),
    0
  );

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
          sub: selectedWorkspace === "all" ? "All workspaces health" : "Workspace overview",
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: "GROWTH WORKFLOW (STEP 0 → 3)",
      items: [
        {
          id: "brand",
          label: "0. Goals, Brand & Channels",
          sub: "Target Follower/View, Gaya & IG/YT",
          icon: Palette,
        },
        {
          id: "plan",
          label: "1. Planning",
          sub: "First Plan | AI Auto-Plan Matrix",
          icon: CalendarRange,
        },
        {
          id: "execute",
          label: "2. Execution",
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
          label: "3. Data & Analytics",
          sub: "Goal progress & AI review ↺",
          icon: BarChart3,
        },
      ],
    },
  ];

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800/90 bg-[#090F1A]">
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
        <img
          src="/logo.png"
          alt="Automation Cartoon Reels"
          className="h-10 w-10 shrink-0 rounded-xl shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-500/30"
        />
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

      {/* Workspace Dropdown Switcher Board */}
      <div className="border-b border-slate-800/80 p-4" ref={wsRef}>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Workspace ({clients.length})
          </span>
          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <Plus className="h-3 w-3" /> New
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setWsOpen((v) => !v)}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
              wsOpen
                ? "border-emerald-400 bg-slate-900 ring-1 ring-emerald-400/40"
                : selectedWorkspace === "all"
                ? "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15"
                : "border-amber-400/40 bg-slate-900/90 hover:border-amber-400/70"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {selectedWorkspace === "all" ? (
                <Globe className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeStatusDot }}
                />
              )}
              <span className="min-w-0">
                <span className="block truncate text-xs font-extrabold text-white">
                  {selectedWorkspace === "all"
                    ? "All Workspaces"
                    : activeClientObj?.name || "Workspace"}
                </span>
                <span className="block truncate text-[10px] text-slate-400">
                  {selectedWorkspace === "all"
                    ? `${clients.length} client workspaces`
                    : activeStatus === "active"
                    ? "🟢 Automated"
                    : activeStatus === "suspended"
                    ? "🔴 Suspended"
                    : "🟡 Sample Mode"}
                </span>
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          {wsOpen && (
            <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-700 bg-[#0D1524] shadow-2xl">
              <div className="max-h-64 space-y-1 overflow-y-auto p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkspace("all");
                    setWsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-bold transition ${
                    selectedWorkspace === "all"
                      ? "bg-emerald-500/15 text-emerald-200"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-emerald-400" />
                    All Workspaces ({clients.length})
                  </span>
                  {selectedWorkspace === "all" && (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                </button>

                <div className="my-1 border-t border-slate-800" />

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
                      type="button"
                      onClick={() => {
                        onSelectWorkspace(c.id);
                        setWsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                        active
                          ? "bg-slate-800 text-white"
                          : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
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
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-slate-800 bg-slate-950/60 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setWsOpen(false);
                    onOpenNewClient();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/15"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create New Workspace
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main 4-Step Workflow Nav */}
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

      <div className="border-t border-slate-800/80 bg-[#070C14] p-4">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-emerald-400" />
          Zero-PC Cloud Engine
        </div>
        <div className="mt-1.5 space-y-1 text-[10px] text-slate-500">
          <div className="flex justify-between">
            <span>Anthropic Tokens</span>
            <span className="font-mono font-bold text-sky-300">
              {formatNum(totalAiTokens)} tok
            </span>
          </div>
          <div className="flex justify-between">
            <span>Est. Biaya AI</span>
            <span className="font-mono font-bold text-emerald-300">
              {formatRupiah(totalAiCostIdr)}
            </span>
          </div>
          <div className="my-1 border-t border-slate-800/80" />
          <div className="flex justify-between">
            <span>Render Video</span>
            <span className="text-emerald-400">GitHub (Rp0)</span>
          </div>
          <div className="flex justify-between">
            <span>AI Produce + Render</span>
            <span className="text-amber-300">09:00 WIB</span>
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
