"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Menu, X, PauseCircle, PlayCircle, CheckCircle2 } from "lucide-react";
import {
  AutomationStatus,
  ClientRow,
  EpisodeRow,
  NavPage,
  getEffectiveAutomationStatus,
} from "@/lib/studio-types";
import { StudioSidebar } from "@/components/StudioSidebar";
import { CommandCenterView } from "@/components/CommandCenterView";
import { ContentPlanView } from "@/components/ContentPlanView";
import { ExecutionPipelineView } from "@/components/ExecutionPipelineView";
import { AnalyticsTab } from "@/components/AnalyticsTab";
import { BrandKitTab } from "@/components/BrandKitTab";
import { SocialTab } from "@/components/SocialTab";
import { ScriptEditorModal } from "@/components/ScriptEditorModal";

const PAGE_META: Record<NavPage, { title: string; subtitle: string }> = {
  command: {
    title: "Command Center",
    subtitle: "Bird's-eye overview of your closed-loop video factory",
  },
  plan: {
    title: "1. Content Plan & AI Research",
    subtitle: "Draft 3–4s pattern-interrupt scripts powered by winning hook analytics",
  },
  execute: {
    title: "2. Execution Pipeline",
    subtitle: "Kanban board for Script Review → Cloud Render → 1080p MP4 → Live Publish",
  },
  results: {
    title: "3. Data Results & Repeat Loop",
    subtitle: "Track views, saves, shares & feed winning hooks back into Claude",
  },
  brand: {
    title: "Brand Kit & Visual Style",
    subtitle: "Customize colors, watermark, voice, BPM, and 3D Prof Outro per client",
  },
  channels: {
    title: "Channels & DigitalApps Bridge",
    subtitle: "Connect IG/YT/TikTok directly or sync into ProfessorOnline DigitalApps",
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

  // Repeat-winner prefill for Content Plan
  const [planPrefill, setPlanPrefill] = useState<{ pillar?: string; topic?: string }>({});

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

  async function loadData(ws?: string) {
    setLoading(true);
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
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          : "🟡 Workspace set to SAMPLE MODE (Review samples before automating)";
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
      setToast(`Onboarded workspace "${data.client.name}"!`);
      setSelectedWorkspace(data.client.id);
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
        {/* Top Context Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070C14]/90 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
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
            {/* Master Automation / Suspend / Sample Approval Pill (for single workspace) */}
            {selectedWorkspace !== "all" && activeClient && (() => {
              const st = getEffectiveAutomationStatus(activeClient);
              if (st === "sample") {
                return (
                  <button
                    onClick={() => handleChangeAutomationStatus(activeClient.id, "active")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-emerald-500 hover:text-slate-950"
                    title="Currently in Sample Mode — click once client approves sample Reels"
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
                    title="Automation is LIVE — click to suspend"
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
                  title="Workspace is suspended — click to resume automation"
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

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-6">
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

          {activePage === "plan" && (
            <ContentPlanView
              key={`${selectedWorkspace}-${planPrefill.topic || ""}`}
              clients={clients}
              selectedWorkspace={selectedWorkspace}
              initialPillar={planPrefill.pillar}
              initialTopic={planPrefill.topic}
              onGenerated={(cid) => {
                setPlanPrefill({});
                loadData(selectedWorkspace === "all" ? "all" : cid);
                setActivePage("execute");
              }}
              onToast={setToast}
            />
          )}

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

          {activePage === "results" && (
            <AnalyticsTab
              clientId={selectedWorkspace}
              onRepeatWinner={(pillar, topic) => {
                setPlanPrefill({ pillar, topic });
                setActivePage("plan");
                setToast(`Loaded winning ${pillar} formula into Content Plan!`);
              }}
            />
          )}

          {activePage === "brand" && activeClient && (
            <div className="space-y-4">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Editing Brand Kit for <strong>{activeClient.name}</strong>. Select another workspace in the left sidebar to edit its Brand Kit.
                </div>
              )}
              <BrandKitTab
                key={activeClient.id}
                client={activeClient}
                onSaved={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />
            </div>
          )}

          {activePage === "channels" && activeClient && (
            <div className="space-y-4">
              {selectedWorkspace === "all" && (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
                  Managing Channels &amp; DigitalApps Bridge for <strong>{activeClient.name}</strong>. Pick any client in the sidebar to switch.
                </div>
              )}
              <SocialTab
                key={activeClient.id}
                client={activeClient}
                onClientUpdated={() => loadData(selectedWorkspace)}
                onToast={setToast}
              />
            </div>
          )}
        </main>
      </div>

      {/* Script Preview / Edit Modal */}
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

      {/* Onboard New Client Workspace Modal */}
      {showNewClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0D1524] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Create New Client Workspace</h3>
            <p className="mt-1 text-xs text-slate-400">
              Isolates Brand Kit, content pillars, social channels, and analytics for a new brand or paying client.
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
