"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Home,
  SlidersHorizontal,
  Lightbulb,
  Users,
  FileSpreadsheet,
  Clapperboard,
  BarChart3,
  Globe,
  Plus,
  ChevronsUpDown,
  Check,
  Coins,
} from "lucide-react";
import {
  ClientRow,
  EpisodeRow,
  NavPage,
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
  const activeStatusDot = activeStatus === "active" ? "#10B981" : "#F97316";

  const renderCount = episodes.filter((e) => e.status === "rendering").length;
  const readyCount = episodes.filter((e) => e.status === "ready").length;
  const topicCount = activeClientObj?.brand_kit?.topicPool?.length || 0;
  const charCount = (activeClientObj?.brand_kit?.characterPool || []).filter(
    (c) => c.active || c.isMain
  ).length;
  const planCount = activeClientObj?.brand_kit?.contentPlanSheet?.length || 0;

  const scopedClients =
    selectedWorkspace === "all"
      ? clients
      : clients.filter((c) => c.id === selectedWorkspace);
  const totalAiCostIdr = scopedClients.reduce(
    (sum, c) => sum + (c.brand_kit?.aiUsage?.totalCostIdr || 0),
    0
  );

  const navItems: Array<{
    id: NavPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeCls?: string;
  }> = [
    {
      id: "command",
      label: "Beranda",
      icon: Home,
    },
    {
      id: "brand",
      label: "1. Setup Akun",
      icon: SlidersHorizontal,
    },
    {
      id: "ideas",
      label: "2. Ide & Berita",
      icon: Lightbulb,
      badge: topicCount > 0 ? String(topicCount) : undefined,
      badgeCls: "bg-slate-800 text-slate-300",
    },
    {
      id: "characters",
      label: "3. Karakter",
      icon: Users,
      badge: charCount > 0 ? String(charCount) : undefined,
      badgeCls: "bg-purple-500/20 text-purple-300",
    },
    {
      id: "plan",
      label: "4. Content Plan",
      icon: FileSpreadsheet,
      badge: planCount > 0 ? String(planCount) : undefined,
      badgeCls: "bg-sky-500/20 text-sky-300",
    },
    {
      id: "execute",
      label: "5. Produksi & Tayang",
      icon: Clapperboard,
      badge:
        renderCount > 0
          ? `${renderCount} proses`
          : readyCount > 0
          ? `${readyCount} siap`
          : undefined,
      badgeCls:
        renderCount > 0
          ? "bg-amber-500/20 text-amber-300 animate-pulse"
          : "bg-emerald-500/20 text-emerald-300",
    },
    {
      id: "results",
      label: "6. Hasil & Biaya",
      icon: BarChart3,
    },
  ];

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0B1120]">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-5 py-5">
        <img
          src="/logo.png"
          alt="Pabrik Sosmed"
          className="h-9 w-9 shrink-0 rounded-xl ring-1 ring-emerald-500/30"
        />
        <div className="min-w-0">
          <div className="truncate text-sm font-extrabold tracking-tight text-white">
            Pabrik Sosmed
          </div>
          <div className="truncate text-[11px] text-slate-400">
            profesoronline.id
          </div>
        </div>
      </div>

      {/* Workspace Switcher */}
      <div className="px-4 pb-4" ref={wsRef}>
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-slate-400">Akun Aktif</span>
          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-emerald-400 transition hover:bg-emerald-500/10"
          >
            <Plus className="h-3 w-3" /> Baru
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setWsOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2.5 text-left transition hover:border-slate-700"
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
                <span className="block truncate text-xs font-bold text-white">
                  {selectedWorkspace === "all"
                    ? `Semua Akun (${clients.length})`
                    : activeClientObj?.name || "Pilih Akun"}
                </span>
                {selectedWorkspace !== "all" && (
                  <span className="block truncate text-[11px] text-slate-400">
                    {activeClientObj?.handle}
                  </span>
                )}
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          {wsOpen && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0F172A] shadow-2xl">
              <div className="max-h-64 space-y-0.5 overflow-y-auto p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkspace("all");
                    setWsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition ${
                    selectedWorkspace === "all"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-emerald-400" />
                    Semua Akun ({clients.length})
                  </span>
                  {selectedWorkspace === "all" && <Check className="h-3.5 w-3.5" />}
                </button>

                <div className="my-1 border-t border-slate-800" />

                {clients.map((c) => {
                  const active = selectedWorkspace === c.id;
                  const st = getEffectiveAutomationStatus(c);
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
                          : "text-slate-300 hover:bg-slate-800/60"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: st === "active" ? "#10B981" : "#F97316",
                          }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold">{c.name}</span>
                          <span className="block truncate text-[10px] text-slate-400">
                            {c.handle}
                          </span>
                        </span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Clean 5-Room Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
                active
                  ? "bg-emerald-500/12 text-emerald-300"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    item.badgeCls || "bg-slate-800 text-slate-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Subtle Footer Cost Indicator */}
      <div className="border-t border-slate-800/80 px-4 py-3.5">
        <button
          type="button"
          onClick={() => onSelectPage("results")}
          className="flex w-full items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2 text-left transition hover:bg-slate-800/80"
        >
          <span className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            Total AI
          </span>
          <span className="text-xs font-bold text-white">
            {formatRupiah(totalAiCostIdr)}
          </span>
        </button>
      </div>
    </aside>
  );
}
