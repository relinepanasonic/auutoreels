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
import { PlanningPoolsPanel } from "@/components/PlanningPoolsPanel";
import { ContentPlanSheetView } from "@/components/ContentPlanSheetView";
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
    title: "Beranda",
    subtitle: "Ringkasan semua akun dan alur produksi",
  },
  brand: {
    title: "1. Setup Akun",
    subtitle: "Accounts & Platform, Goals, dan Paket Konten Bulanan",
  },
  ideas: {
    title: "2. Ide & Berita",
    subtitle: "Pool Niche Viral Dunia + Brief Akun + Riset Berita Indonesia ber-skor",
  },
  characters: {
    title: "3. Character & Style",
    subtitle: "1. Brand ID · 2. Video Style · 3. Character (Otomatis sesuai Style)",
  },
  plan: {
    title: "4. Content Plan",
    subtitle: "Gabungkan Ide + Karakter → Auto-Script, Prompt Image 4-Frame, Prompt Video & Export Excel",
  },
  execute: {
    title: "5. Produksi & Tayang",
    subtitle: "Antrian render & publish ke IG, atau buat konten manual",
  },
  results: {
    title: "6. Hasil & Biaya",
    subtitle: "Grafik views, followers, dan total biaya AI",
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
  const [planViewMode, setPlanViewMode] = useState<"sheet" | "matrix">("sheet");
  const [executeSubTab, setExecuteSubTab] = useState<"queue" | "manual">("queue");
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
    <div className="flex min-h-screen bg-[#070B14] text-slate-200">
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
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#070B14]/90 px-5 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-white/[0.1] p-1.5 text-slate-300 md:hidden"
            >
              <Menu className="h-3.5 w-3.5" />
            </button>
            <h1 className="truncate text-[13.5px] font-semibold tracking-tight text-white">
              {PAGE_META[activePage].title}
            </h1>
            {selectedWorkspace !== "all" && activeClient && (
              <>
                <span className="text-slate-700">/</span>
                <span className="truncate rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  {activeClient.name}
                </span>
              </>
            )}
            <span className="hidden truncate text-[11px] text-slate-500 lg:inline">
              — {PAGE_META[activePage].subtitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {selectedWorkspace !== "all" && activeClient && (() => {
              const isAuto = getEffectiveAutomationStatus(activeClient) === "active";
              return (
                <div
                  className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0C1220] p-0.5"
                  title={
                    isAuto
                      ? "Auto ON: Produksi 09:00 WIB & Publish 19:00 WIB setiap hari"
                      : "Manual: Autopilot mati, produksi & publish dilakukan manual"
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuto) handleChangeAutomationStatus(activeClient.id, "active");
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      isAuto
                        ? "bg-emerald-500 text-slate-950"
                        : "text-slate-400 hover:text-emerald-300"
                    }`}
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isAuto) handleChangeAutomationStatus(activeClient.id, "suspended");
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      !isAuto
                        ? "bg-orange-500 text-slate-950"
                        : "text-slate-400 hover:text-orange-300"
                    }`}
                  >
                    Manual
                  </button>
                </div>
              );
            })()}

            <button
              onClick={() => loadData(selectedWorkspace)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0C1220] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-white/[0.15] hover:text-white"
              title="Refresh data"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 space-y-4 px-5 py-4">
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

          {/* 1. SETUP AKUN: 1. Accounts & Platform -> 2. Goals -> 3. Package */}
          {activePage === "brand" && activeClient && (
            <div className="space-y-3">
              {/* 1. Accounts & Platform */}
              <SocialTab
                key={`social-${activeClient.id}`}
                client={activeClient}
                onClientUpdated={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />

              {/* 2. Goals -> 3. Package */}
              <BrandKitTab
                key={`setup-${activeClient.id}`}
                client={activeClient}
                sectionMode="setup"
                onNavigate={setActivePage}
                onSaved={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />
            </div>
          )}

          {/* 2. IDE & BERITA (UNIFIED: GLOBAL VIRAL NICHE POOL + BRIEF + LIVE NEWS + TOPIC POOL) */}
          {activePage === "ideas" && activeClient && (
            <PlanningPoolsPanel
              key={`ideas-${activeClient.id}`}
              client={activeClient}
              activeView="ideas"
              onNavigate={setActivePage}
              onClientUpdated={() => loadData(selectedWorkspace)}
              onWorkspaceCreated={(newId) => {
                setSelectedWorkspace(newId);
                loadData(newId);
              }}
              onToast={setToast}
              onEpisodesDrafted={() => {
                loadData(selectedWorkspace);
                setExecuteSubTab("queue");
                setActivePage("execute");
              }}
            />
          )}

          {/* 3. CHARACTER & STYLE: 1. Brand ID -> 2. Video Style -> 3. Character */}
          {activePage === "characters" && activeClient && (
            <BrandKitTab
              key={`charstyle-${activeClient.id}`}
              client={activeClient}
              sectionMode="character-style"
              onNavigate={setActivePage}
              onSaved={() => loadData(selectedWorkspace)}
              onToast={setToast}
              renderCharacterSlot={(liveStylePreset, liveStyleCategory) => (
                <PlanningPoolsPanel
                  key={`chars-${activeClient.id}`}
                  client={activeClient}
                  activeView="characters"
                  overrideStylePreset={liveStylePreset}
                  overrideStyleCategory={liveStyleCategory}
                  lockToActiveStyle
                  onNavigate={setActivePage}
                  onClientUpdated={() => loadData(selectedWorkspace)}
                  onWorkspaceCreated={(newId) => {
                    setSelectedWorkspace(newId);
                    loadData(newId);
                  }}
                  onToast={setToast}
                  onEpisodesDrafted={() => {
                    loadData(selectedWorkspace);
                    setExecuteSubTab("queue");
                    setActivePage("execute");
                  }}
                />
              )}
            />
          )}

          {/* 4. CONTENT PLAN (PULLS ALL POOLS -> 11-COL PRODUCTION SHEET + SCRIPT + PROMPTS) */}
          {activePage === "plan" && activeClient && (
            <div className="space-y-5">
              <div className="flex items-center gap-1 border-b border-slate-800/90">
                <button
                  type="button"
                  onClick={() => setPlanViewMode("sheet")}
                  className={`relative px-4 py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    planViewMode === "sheet" ? "text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  📋 Tabel Content Plan &amp; Prompt
                  {planViewMode === "sheet" && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-emerald-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPlanViewMode("matrix")}
                  className={`relative px-4 py-2.5 text-xs font-bold transition sm:text-[13px] ${
                    planViewMode === "matrix" ? "text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  🧠 Review Data AI (First Plan vs Auto-Plan)
                  {planViewMode === "matrix" && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-emerald-400" />
                  )}
                </button>
              </div>

              {planViewMode === "sheet" ? (
                <ContentPlanSheetView
                  key={`sheet-${activeClient.id}`}
                  client={activeClient}
                  onClientUpdated={() => loadData(selectedWorkspace)}
                  onNavigate={setActivePage}
                  onToast={setToast}
                  onSentToProduction={() => {
                    loadData(selectedWorkspace);
                    setExecuteSubTab("queue");
                    setActivePage("execute");
                  }}
                />
              ) : (
                <ModularPlanningView
                  key={`matrix-${activeClient.id}`}
                  client={activeClient}
                  onClientUpdated={() => loadData(selectedWorkspace)}
                  onWorkspaceCreated={(newId) => {
                    setSelectedWorkspace(newId);
                    loadData(newId);
                  }}
                  onToast={setToast}
                  onEpisodeDrafted={() => {
                    loadData(selectedWorkspace);
                    setExecuteSubTab("queue");
                    setActivePage("execute");
                  }}
                />
              )}
            </div>
          )}

          {/* 3. PRODUKSI & TAYANG — Clean 2-tab view: Antrian Konten vs Buat Manual */}
          {activePage === "execute" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExecuteSubTab("queue")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      executeSubTab === "queue"
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    📋 Antrian Konten ({episodes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecuteSubTab("manual")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      executeSubTab === "manual"
                        ? "bg-amber-400 text-slate-950"
                        : "bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    ✍️ Buat Konten Manual
                  </button>
                </div>

                {executeSubTab === "manual" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ["influencer", "🌟 AI Influencer"],
                        ["graphics", "🖼️ Feed & Carousel"],
                        ["reality", "🛍️ Video Produk 8s"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setManualFormat(id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          manualFormat === id
                            ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                            : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {executeSubTab === "queue" ? (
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
              ) : activeClient ? (
                manualFormat === "influencer" ? (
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
                )
              ) : null}
            </div>
          )}

          {/* STEP 3: DATA & ANALYTICS */}
          {activePage === "results" && (
            <AnalyticsTab
              clientId={selectedWorkspace}
              activeClient={activeClient}
              clients={clients}
              onSynced={() => loadData(selectedWorkspace, true)}
              onRepeatWinner={() => {
                setActivePage("plan");
                setToast("Dibuka di 2. Ide & Pool — klik tab Hook & CTA lalu Review Data AI.");
              }}
            />
          )}
          <footer className="mt-10 flex items-center justify-between border-t border-slate-800/70 pt-5 text-xs text-slate-500">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Pabrik Sosmed"
                className="h-6 w-6 rounded-md ring-1 ring-emerald-500/25"
              />
              <span className="font-semibold text-slate-400">Pabrik Sosmed</span>
            </div>
            <span>pabriksosmed.profesoronline.id</span>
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
