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
  PanelLeftClose,
  PanelLeftOpen,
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
  const [collapsed, setCollapsed] = useState(false);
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
    { id: "command", label: "Beranda", icon: Home },
    { id: "brand", label: "1. Setup Akun", icon: SlidersHorizontal },
    {
      id: "ideas",
      label: "2. Ide & Berita",
      icon: Lightbulb,
      badge: topicCount > 0 ? String(topicCount) : undefined,
      badgeCls: "bg-white/[0.06] text-slate-400",
    },
    {
      id: "characters",
      label: "3. Character & Style",
      icon: Users,
      badge: charCount > 0 ? String(charCount) : undefined,
      badgeCls: "bg-purple-500/15 text-purple-300",
    },
    {
      id: "plan",
      label: "4. Content Plan",
      icon: FileSpreadsheet,
      badge: planCount > 0 ? String(planCount) : undefined,
      badgeCls: "bg-sky-500/15 text-sky-300",
    },
    {
      id: "execute",
      label: "5. Produksi",
      icon: Clapperboard,
      badge:
        renderCount > 0
          ? `${renderCount}`
          : readyCount > 0
          ? `${readyCount}`
          : undefined,
      badgeCls:
        renderCount > 0
          ? "bg-amber-500/20 text-amber-300 animate-pulse"
          : "bg-emerald-500/15 text-emerald-300",
    },
    { id: "results", label: "6. Hasil & Biaya", icon: BarChart3 },
  ];

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-white/[0.07] bg-[#090E1A] transition-all duration-200 ${
        collapsed ? "w-14" : "w-52"
      }`}
    >
      {/* Compact Brand Header */}
      <div
        className={`flex h-12 items-center border-b border-white/[0.06] ${
          collapsed ? "justify-center px-2" : "justify-between px-3.5"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <img
            src="/logo.png"
            alt="Pabrik Sosmed"
            className="h-6 w-6 shrink-0 rounded-md ring-1 ring-emerald-500/30"
          />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[12px] font-bold tracking-tight text-white">
                Pabrik Sosmed
              </div>
              <div className="truncate text-[9.5px] text-slate-500">
                profesoronline.id
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="hidden rounded-md p-1 text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200 md:inline-flex"
            title="Perkecil sidebar"
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-white"
            title="Perlebar sidebar"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Compact Workspace Switcher */}
      {!collapsed && (
        <div className="border-b border-white/[0.06] px-2.5 py-2.5" ref={wsRef}>
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </span>
            <button
              type="button"
              onClick={onOpenNewClient}
              className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold text-emerald-400 transition hover:bg-emerald-500/10"
            >
              <Plus className="h-2.5 w-2.5" /> Baru
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setWsOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-left transition hover:border-white/[0.15] hover:bg-white/[0.05]"
            >
              <span className="flex min-w-0 items-center gap-2">
                {selectedWorkspace === "all" ? (
                  <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: activeStatusDot }}
                  />
                )}
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[11.5px] font-semibold text-white">
                    {selectedWorkspace === "all"
                      ? `Semua Akun (${clients.length})`
                      : activeClientObj?.name || "Pilih Akun"}
                  </span>
                  {selectedWorkspace !== "all" && (
                    <span className="block truncate text-[9.5px] text-slate-500">
                      {activeClientObj?.handle}
                    </span>
                  )}
                </span>
              </span>
              <ChevronsUpDown className="h-3 w-3 shrink-0 text-slate-500" />
            </button>

            {wsOpen && (
              <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-white/[0.1] bg-[#0F172A] shadow-2xl">
                <div className="max-h-60 space-y-0.5 overflow-y-auto p-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWorkspace("all");
                      setWsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                      selectedWorkspace === "all"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "text-slate-300 hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Globe className="h-3 w-3 text-emerald-400" />
                      Semua Akun ({clients.length})
                    </span>
                    {selectedWorkspace === "all" && <Check className="h-3 w-3" />}
                  </button>

                  <div className="my-1 border-t border-white/[0.06]" />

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
                        className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition ${
                          active
                            ? "bg-white/[0.08] text-white"
                            : "text-slate-300 hover:bg-white/[0.04]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: st === "active" ? "#10B981" : "#F97316",
                            }}
                          />
                          <span className="min-w-0 leading-tight">
                            <span className="block truncate text-[11px] font-semibold">
                              {c.name}
                            </span>
                            <span className="block truncate text-[9.5px] text-slate-500">
                              {c.handle}
                            </span>
                          </span>
                        </span>
                        {active && <Check className="h-3 w-3 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sleek Compact Navigation */}
      <nav className="flex-1 space-y-0.5 px-2 py-2.5">
        {!collapsed && (
          <div className="px-2 pb-1 text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
            Workflow
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group relative flex w-full items-center rounded-lg text-left text-[12px] font-medium transition ${
                collapsed
                  ? "justify-center p-2"
                  : "justify-between gap-2 px-2.5 py-1.5"
              } ${
                active
                  ? "bg-white/[0.07] font-semibold text-white"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
              }`}
            >
              {active && !collapsed && (
                <span className="absolute bottom-1.5 left-0 top-1.5 w-0.5 rounded-r bg-emerald-400" />
              )}
              <span className="flex min-w-0 items-center gap-2">
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${
                    item.badgeCls || "bg-white/[0.06] text-slate-400"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Ultra-Clean Footer */}
      <div className="border-t border-white/[0.06] p-2">
        <button
          type="button"
          onClick={() => onSelectPage("results")}
          title={`Total AI: ${formatRupiah(totalAiCostIdr)}`}
          className={`flex w-full items-center rounded-lg bg-white/[0.025] text-left transition hover:bg-white/[0.06] ${
            collapsed ? "justify-center p-2" : "justify-between px-2.5 py-1.5"
          }`}
        >
          <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-400">
            <Coins className="h-3 w-3 text-amber-400" />
            {!collapsed && "Biaya AI"}
          </span>
          {!collapsed && (
            <span className="text-[11px] font-semibold tabular-nums text-slate-200">
              {formatRupiah(totalAiCostIdr)}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
