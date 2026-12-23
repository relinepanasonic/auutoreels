"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Menu, X, PauseCircle, PlayCircle, CheckCircle2, Palette, Share2 } from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
  isRealityPreset,
} from "@/lib/studio-types";
import { StudioSidebar } from "@/components/StudioSidebar";
import { CommandCenterView } from "@/components/CommandCenterView";
import { ModularPlanningView } from "@/components/ModularPlanningView";
import { ExecutionPipelineView } from "@/components/ExecutionPipelineView";
import { MassiveEcommerceStudio } from "@/components/MassiveEcommerceStudio";
import { FeedCarouselStudio } from "@/components/FeedCarouselStudio";
import { AnalyticsTab } from "@/components/AnalyticsTab";
import { BrandKitTab } from "@/components/BrandKitTab";
import { SocialTab } from "@/components/SocialTab";
import { ScriptEditorModal } from "@/components/ScriptEditorModal";

const PAGE_META: Record<NavPage, { title: string; subtitle: string }> = {
  command: {
    title: "Command Center",
    subtitle: "Bird's-eye view across all workspaces & closed-loop status",
  },
  brand: {
    title: "0. Goals, Brand Kit & Channels",
    subtitle: "Set Target Followers/Views, Pilih Gaya Video & Connect IG, YT, TikTok, DigitalApps",
  },
  plan: {
    title: "1. Planning — First Plan & AI Auto-Plan",
    subtitle: "Modular HOOK × BODY × CTA Matrix reverse-engineered from your Step 0 Goal",
  },
  execute: {
    title: "2. Execution Pipeline",
    subtitle: "Script Review → Cloud Render (No PC) → 1080p MP4 → Live Publish",
  },
  results: {
    title: "3. Data & Analytics",
    subtitle: "Live Progress to Follower/View Goal + AI Bottleneck Diagnosis → Step 1 Auto-Plan",
  },
};

export default function ReelsStudioApp() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<string>("all");
  const [activePage, setActivePage] = useState<NavPage>("command");
  const [brandSubTab, setBrandSubTab] = useState<"kit" | "channels">("kit");
  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [execStudioMode, setExecStudioMode] = useState<"cartoon" | "reality" | "graphics">("cartoon");

  // Modals
  const [editingEpisode, setEditingEpisode] = useState<EpisodeRow | null>(null);
  const [showNewClient, setShowNewClient] = useState(false);
  const [newName, setNewName] = useState("");
  const [newHandle, setNewHandle] = useState("");
  const [newNiche, setNewNiche] = useState("");

  const activeClient =
    selectedWorkspace === "all"
      ? clients[0]
      : clients.find((c) => c.id === selectedWorkspace) || clients[0];

  // Auto-align Step 2 studio mode whenever switching workspace
  useEffect(() => {
    if (!activeClient) return;
    if (activeClient.brand_kit?.contentPackage?.preset === "full-carousel") {
      setExecStudioMode("graphics");
    } else if (isRealityPreset(activeClient.brand_kit?.stylePreset)) {
      setExecStudioMode("reality");
    } else {
      setExecStudioMode("cartoon");
    }
  }, [
    activeClient?.id,
    activeClient?.brand_kit?.stylePreset,
    activeClient?.brand_kit?.contentPackage?.preset,
  ]);

  async function loadData(ws?: string, silent = false) {
    if (!silent) setLoading(true);
    try {
      const cRes = await fetch("/api/clients");
      const cJson = await cRes.json();
      const list: ClientRow[] = cJson.clients || [];
      setClients(list);
      setMode(cJson.mode === "live" ? "live" : "demo");

      const targetWs = ws ?? selectedWorkspace;
      const eUrl =
        targetWs === "all"
          ? "/api/episodes"
          : `/api/episodes?clientId=${encodeURIComponent(targetWs)}`;
      const eRes = await fetch(eUrl);
      const eJson = await eRes.json();
      setEpisodes(eJson.episodes || []);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadData("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-poll every 12s silently whenever any episode is Cloud Rendering
  const hasRendering = episodes.some((e) => e.status === "rendering");
  useEffect(() => {
    if (!hasRendering) return;
    const interval = setInterval(() => {
      loadData(selectedWorkspace, true);
    }, 12000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRendering, selectedWorkspace]);

  function handleSelectWorkspace(ws: string) {
    setSelectedWorkspace(ws);
    setMobileMenuOpen(false);
    loadData(ws);
  }

  async function handleCloudRender(epId: string) {
    setToast(null);
    const res = await fetch(`/api/episodes/${epId}/render`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setToast(`Render notice: ${data.error}`);
    } else {
      setToast("Dispatched to GitHub Actions Cloud Render Worker! (Zero PC needed)");
      await loadData(selectedWorkspace);
    }
  }

  async function handlePublishNow(epId: string) {
    setPublishingId(epId);
    setToast(null);
    try {
      const res = await fetch(`/api/episodes/${epId}/publish`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setToast(`Publish notice: ${data.error}`);
      } else {
        setToast("Published live to your connected social channel!");
        await loadData(selectedWorkspace);
      }
    } finally {
      setPublishingId(null);
    }
  }

  async function handleDeleteEpisode(epId: string) {
    await fetch(`/api/episodes/${epId}`, { method: "DELETE" });
    setToast("Removed episode from queue.");
    await loadData(selectedWorkspace);
  }

  async function handleChangeAutomationStatus(
    clientId: string,
    status: AutomationStatus
  ) {
    setToast(null);
    const res = await fetch(`/api/clients/${clientId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ automation_status: status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast(`Status error: ${data.error}`);
    } else {
      const label =
        status === "active"
          ? "🟢 Sample Approved & Automation ACTIVE (Daily Crons unlocked!)"
          : status === "suspended"
          ? "🔴 Workspace SUSPENDED (All automation & auto-publishing paused)"
          : "🟡 Workspace set to SAMPLE MODE";
      setToast(data.warning ? `${label} — ${data.warning}` : label);
      await loadData(selectedWorkspace);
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
      setToast(`Created workspace "${data.client.name}" in Sample Mode!`);
      setSelectedWorkspace(data.client.id);
      setActivePage("brand");
      await loadData(data.client.id);
    }
  }

  const workspaceLabel =
    selectedWorkspace === "all"
      ? "🌐 All Workspaces"
      : `📁 ${activeClient?.name || "Workspace"}`;

  return (
    <div className="flex min-h-screen bg-[#070C14] text-slate-100">
      {/* Desktop Left Sidebar */}
      <div className="hidden md:flex">
        <StudioSidebar
          clients={clients}
          selectedWorkspace={selectedWorkspace}
          onSelectWorkspace={handleSelectWorkspace}
          activePage={activePage}
          onSelectPage={setActivePage}
          onOpenNewClient={() => setShowNewClient(true)}
          episodes={episodes}
          mode={mode}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="relative flex">
            <StudioSidebar
              clients={clients}
              selectedWorkspace={selectedWorkspace}
              onSelectWorkspace={handleSelectWorkspace}
              activePage={activePage}
              onSelectPage={(p) => {
                setActivePage(p);
                setMobileMenuOpen(false);
              }}
              onOpenNewClient={() => {
                setMobileMenuOpen(false);
                setShowNewClient(true);
              }}
              episodes={episodes}
              mode={mode}
            />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3 rounded-lg bg-slate-800 p-1.5 text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#070C14]/90 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <img
              src="/logo.png"
              alt="Automation Cartoon Reels"
              className="h-9 w-9 shrink-0 rounded-xl shadow-md shadow-emerald-500/15 ring-1 ring-emerald-500/30 md:hidden"
            />
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-400">
                <span>{workspaceLabel}</span>
                <span className="text-slate-600">/</span>
                <span className="text-slate-400">{PAGE_META[activePage].title}</span>
              </div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                {PAGE_META[activePage].title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedWorkspace !== "all" && activeClient && (() => {
              const st = getEffectiveAutomationStatus(activeClient);
              if (st === "sample") {
                return (
                  <button
                    onClick={() => handleChangeAutomationStatus(activeClient.id, "active")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-emerald-500 hover:text-slate-950"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    🟡 Sample Mode → Approve &amp; Automate
                  </button>
                );
              }
              if (st === "active") {
                return (
                  <button
                    onClick={() => handleChangeAutomationStatus(activeClient.id, "suspended")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:border-red-500/50 hover:bg-red-500/20 hover:text-red-200"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    🟢 Automated (Click to Suspend)
                  </button>
                );
              }
              return (
                <button
                  onClick={() => handleChangeAutomationStatus(activeClient.id, "active")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-200 transition hover:bg-emerald-500 hover:text-slate-950"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  🔴 Suspended (Click to Resume)
                </button>
              );
            })()}

            <button
              onClick={() => loadData(selectedWorkspace)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1524] px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-6 py-6">
          {toast && (
            <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
              <span>{toast}</span>
              <button onClick={() => setToast(null)} className="text-amber-300 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activePage === "command" && (
            <CommandCenterView
              clients={clients}
              selectedWorkspace={selectedWorkspace}
              episodes={episodes}
              onSelectWorkspace={handleSelectWorkspace}
              onNavigate={setActivePage}
              onOpenNewClient={() => setShowNewClient(true)}
              onChangeAutomationStatus={handleChangeAutomationStatus}
            />
          )}

          {/* STEP 1: MERGED BRAND KIT + PLATFORM ACCOUNTS */}
          {activePage === "brand" && activeClient && (
            <div className="space-y-5">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Configuring Step 1 for <strong>{activeClient.name}</strong>. Pick another workspace in the left sidebar to switch.
                </div>
              )}

              <div className="inline-flex rounded-xl border border-slate-800 bg-[#0D1524] p-1">
                <button
                  onClick={() => setBrandSubTab("kit")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                    brandSubTab === "kit"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" /> 1A. Brand Identity &amp; 5 Video Concepts
                </button>
                <button
                  onClick={() => setBrandSubTab("channels")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                    brandSubTab === "channels"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" /> 1B. Platform Accounts &amp; DigitalApps Bridge
                </button>
              </div>

              {brandSubTab === "kit" ? (
                <BrandKitTab
                  key={activeClient.id}
                  client={activeClient}
                  onSaved={() => loadData(selectedWorkspace)}
                  onToast={setToast}
                />
              ) : (
                <SocialTab
                  key={activeClient.id}
                  client={activeClient}
                  onClientUpdated={() => loadData(selectedWorkspace)}
                  onToast={setToast}
                />
              )}
            </div>
          )}

          {/* STEP 2: MODULAR PLANNING (FIRST PLAN vs AUTO-PLAN) */}
          {activePage === "plan" && activeClient && (
            <div className="space-y-4">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Viewing Modular Planning for <strong>{activeClient.name}</strong>. Select any client in the sidebar to plan their matrix.
                </div>
              )}
              <ModularPlanningView
                key={activeClient.id}
                client={activeClient}
                onToast={setToast}
                onEpisodeDrafted={() => {
                  loadData(selectedWorkspace);
                  setActivePage("execute");
                }}
              />
            </div>
          )}

          {/* STEP 2: EXECUTION (1. Cartoon Reels | 2. Reality UGC | 3. Feed & Carousel 4:5) */}
          {activePage === "execute" && (
            <div className="space-y-4">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-800 bg-[#0D1524] p-1">
                <button
                  onClick={() => setExecStudioMode("cartoon")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                    execStudioMode === "cartoon"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  🎨 1. Cartoon Reels
                </button>
                <button
                  onClick={() => setExecStudioMode("reality")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                    execStudioMode === "reality"
                      ? "bg-amber-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  🎬 2. Reality — Massive E-Commerce (8s)
                </button>
                <button
                  onClick={() => setExecStudioMode("graphics")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                    execStudioMode === "graphics"
                      ? "bg-sky-400 text-slate-950"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  🖼️ 3. Feed &amp; Carousel (4:5)
                </button>
              </div>

              {execStudioMode === "graphics" && activeClient ? (
                <FeedCarouselStudio
                  key={activeClient.id}
                  client={activeClient}
                  episodes={episodes}
                  publishingId={publishingId}
                  onPublishNow={handlePublishNow}
                  onDelete={handleDeleteEpisode}
                  onReload={() => loadData(selectedWorkspace, true)}
                  onToast={setToast}
                />
              ) : execStudioMode === "reality" && activeClient ? (
                <MassiveEcommerceStudio
                  key={activeClient.id}
                  client={activeClient}
                  episodes={episodes}
                  publishingId={publishingId}
                  onPublishNow={handlePublishNow}
                  onReload={() => loadData(selectedWorkspace, true)}
                  onToast={setToast}
                />
              ) : (
                <ExecutionPipelineView
                  episodes={episodes}
                  clients={clients}
                  showClientBadge={selectedWorkspace === "all"}
                  publishingId={publishingId}
                  onEditScript={setEditingEpisode}
                  onCloudRender={handleCloudRender}
                  onPublishNow={handlePublishNow}
                  onDelete={handleDeleteEpisode}
                />
              )}
            </div>
          )}

          {/* STEP 3: DATA & ANALYTICS */}
          {activePage === "results" && (
            <AnalyticsTab
              clientId={selectedWorkspace}
              activeClient={activeClient}
              clients={clients}
              onRepeatWinner={() => {
                setActivePage("plan");
                setToast("Jumped to Step 1: Planning — click 'Review Data AI' in Auto-Plan!");
              }}
            />
          )}
          <footer className="mt-10 flex items-center justify-between border-t border-slate-800/70 pt-5 text-xs text-slate-500">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Automation Cartoon Reels"
                className="h-6 w-6 rounded-md ring-1 ring-emerald-500/25"
              />
              <span className="font-semibold text-slate-400">Automation Cartoon Reels</span>
            </div>
            <span>Multi-Client AI Video Factory</span>
          </footer>
        </main>
      </div>

      {editingEpisode && (
        <ScriptEditorModal
          episode={editingEpisode}
          onClose={() => setEditingEpisode(null)}
          onSaved={() => {
            setToast("Script & 3–4s scenes updated!");
            loadData(selectedWorkspace);
          }}
        />
      )}

      {showNewClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0D1524] p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Automation Cartoon Reels"
                className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-emerald-500/30"
              />
              <div>
                <h3 className="text-lg font-bold text-white">Create New Client Workspace</h3>
                <p className="text-xs text-slate-400">
                  Starts in 🟡 Sample Mode so you can approve samples first.
                </p>
              </div>
            </div>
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
                  Create Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
