"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Menu, X } from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";
import { StudioSidebar } from "@/components/StudioSidebar";
import { CommandCenterView } from "@/components/CommandCenterView";
import { ModularPlanningView } from "@/components/ModularPlanningView";
import { ExecutionPipelineView } from "@/components/ExecutionPipelineView";
import { MassiveEcommerceStudio } from "@/components/MassiveEcommerceStudio";
import { FeedCarouselStudio } from "@/components/FeedCarouselStudio";
import { InfluencerLifestyleStudio } from "@/components/InfluencerLifestyleStudio";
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
    title: "1. Content — Auto & Manual",
    subtitle: "Auto Plan (First Plan & AI Auto-Plan) atau buat konten Manual (Feed, Carousel, Product Reality)",
  },
  execute: {
    title: "2. Execution Pipeline",
    subtitle: "Semua antrean konten (Auto & Manual): Draft → Rendering → Ready → Published",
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
  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [planSubTab, setPlanSubTab] = useState<"auto" | "manual">("auto");
  const [manualFormat, setManualFormat] = useState<"influencer" | "graphics" | "reality">("influencer");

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
          ? "🟢 Mode Auto AKTIF — Produksi 09:00 WIB & Publish 11:00 WIB jalan otomatis setiap hari!"
          : "🟠 Mode Manual — Autopilot dimatikan; Anda kontrol produksi & publish manual.";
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
              const isAuto = getEffectiveAutomationStatus(activeClient) === "active";
              return (
                <div
                  className="inline-flex items-center rounded-xl border border-slate-700/80 bg-[#0D1524] p-1"
                  title={
                    isAuto
                      ? "Auto ON: Produksi 09:00 WIB & Publish 11:00 WIB setiap hari"
                      : "Manual: Autopilot mati, produksi & publish dilakukan manual"
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuto) handleChangeAutomationStatus(activeClient.id, "active");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                      isAuto
                        ? "bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30"
                        : "text-slate-400 hover:text-emerald-300"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isAuto ? "bg-slate-950" : "bg-emerald-400/60"
                      }`}
                    />
                    Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isAuto) handleChangeAutomationStatus(activeClient.id, "suspended");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                      !isAuto
                        ? "bg-orange-500 text-slate-950 shadow-sm shadow-orange-500/30"
                        : "text-slate-400 hover:text-orange-300"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        !isAuto ? "bg-slate-950" : "bg-orange-400/60"
                      }`}
                    />
                    Manual
                  </button>
                </div>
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

          {/* STEP 0: UNIFIED FLOW — 1. PLATFORM ACCOUNTS -> 2. TARGET GOAL -> 3. CONTENT PACKAGE -> 4. VIDEO STYLE -> 5. BRAND KIT */}
          {activePage === "brand" && activeClient && (
            <div className="space-y-6">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Configuring Step 0 for <strong>{activeClient.name}</strong>. Pick another workspace in the left sidebar to switch.
                </div>
              )}

              {/* 1. Platform Accounts FIRST (before Target, Package, Style & Brand Kit) */}
              <SocialTab
                key={`social-${activeClient.id}`}
                client={activeClient}
                onClientUpdated={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />

              {/* 2. Target Goal -> 3. Monthly Content Package -> 4. Video Style -> 5. Brand Identity */}
              <BrandKitTab
                key={`brand-${activeClient.id}`}
                client={activeClient}
                onSaved={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />
            </div>
          )}

          {/* STEP 1: CONTENT — AUTO PLAN vs MANUAL (Feed / Carousel / Product Reality) */}
          {activePage === "plan" && activeClient && (
            <div className="space-y-4">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Mengatur Step 1 untuk <strong>{activeClient.name}</strong>. Pilih workspace lain di sidebar kiri untuk berpindah.
                </div>
              )}

              {/* Sub-page Switcher: Auto Content vs Manual */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0D1524] p-1">
                  <button
                    type="button"
                    onClick={() => setPlanSubTab("auto")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                      planSubTab === "auto"
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    🤖 Auto Content (Plan)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanSubTab("manual")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
                      planSubTab === "manual"
                        ? "bg-orange-500 text-slate-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    ✍️ Manual (Influencer / Feed / Carousel / Reality)
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">
                  {planSubTab === "auto"
                    ? "Rencana konten yang diproduksi otomatis setiap hari oleh AI."
                    : "Buat konten Feed, Carousel, atau Video Produk 8s secara manual kapan saja."}
                </span>
              </div>

              {planSubTab === "auto" ? (
                <ModularPlanningView
                  key={activeClient.id}
                  client={activeClient}
                  onClientUpdated={() => loadData(selectedWorkspace)}
                  onWorkspaceCreated={(newId) => {
                    setSelectedWorkspace(newId);
                    loadData(newId);
                  }}
                  onToast={setToast}
                  onEpisodeDrafted={() => {
                    loadData(selectedWorkspace);
                    setActivePage("execute");
                  }}
                />
              ) : (
                <div className="space-y-4">
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-[#0D1524] p-1">
                    <button
                      type="button"
                      onClick={() => setManualFormat("influencer")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                        manualFormat === "influencer"
                          ? "bg-purple-500 text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🌟 AI Influencer (Story / Feed / Carousel / Reel)
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualFormat("graphics")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                        manualFormat === "graphics"
                          ? "bg-sky-400 text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🖼️ Feed &amp; Carousel Grafis (4:5)
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualFormat("reality")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                        manualFormat === "reality"
                          ? "bg-amber-400 text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🎬 Product Reality (8s)
                    </button>
                  </div>

                  {manualFormat === "influencer" ? (
                    <InfluencerLifestyleStudio
                      key={`inf-${activeClient.id}`}
                      client={activeClient}
                      episodes={episodes}
                      publishingId={publishingId}
                      onPublishNow={handlePublishNow}
                      onDelete={handleDeleteEpisode}
                      onReload={() => loadData(selectedWorkspace, true)}
                      onToast={setToast}
                    />
                  ) : manualFormat === "graphics" ? (
                    <FeedCarouselStudio
                      key={`gfx-${activeClient.id}`}
                      client={activeClient}
                      episodes={episodes}
                      publishingId={publishingId}
                      onPublishNow={handlePublishNow}
                      onDelete={handleDeleteEpisode}
                      onReload={() => loadData(selectedWorkspace, true)}
                      onToast={setToast}
                    />
                  ) : (
                    <MassiveEcommerceStudio
                      key={`ugc-${activeClient.id}`}
                      client={activeClient}
                      episodes={episodes}
                      publishingId={publishingId}
                      onPublishNow={handlePublishNow}
                      onReload={() => loadData(selectedWorkspace, true)}
                      onToast={setToast}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: EXECUTION — Pure Unified Queue for ALL Content (Auto & Manual) */}
          {activePage === "execute" && (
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

          {/* STEP 3: DATA & ANALYTICS */}
          {activePage === "results" && (
            <AnalyticsTab
              clientId={selectedWorkspace}
              activeClient={activeClient}
              clients={clients}
              onSynced={() => loadData(selectedWorkspace, true)}
              onRepeatWinner={() => {
                setPlanSubTab("auto");
                setActivePage("plan");
                setToast("Jumped to Step 1: Auto Content — click 'Review Data AI' in Auto-Plan!");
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
