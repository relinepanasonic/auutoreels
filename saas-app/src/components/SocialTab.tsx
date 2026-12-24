"use client";

import React, { useEffect, useState } from "react";
import { Share2, Trash2, Plus, CheckCircle2, ShieldCheck, Link2, Save, RefreshCw, ChevronDown } from "lucide-react";
import { ClientRow } from "@/lib/studio-types";

interface SocialAccount {
  id: string;
  platform: string;
  account_id: string;
  account_name: string;
  is_active: boolean;
}

interface DiscoveredMetaAccount {
  igId: string;
  username: string;
  pageName: string;
  pageId: string;
}

export function SocialTab({
  client,
  onClientUpdated,
  onToast,
}: {
  client: ClientRow;
  onClientUpdated: () => void;
  onToast: (msg: string) => void;
}) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [hasMasterMetaToken, setHasMasterMetaToken] = useState(true);
  const [metaPortfolio, setMetaPortfolio] = useState<DiscoveredMetaAccount[]>([]);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  const [platform, setPlatform] = useState("instagram");
  const [accountId, setAccountId] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [initializedExpand, setInitializedExpand] = useState(false);

  const isMetaPlatform = platform === "instagram" || platform === "facebook";
  const usesSharedMetaSuite = isMetaPlatform && hasMasterMetaToken;

  // DigitalApps (ProfessorOnline) Bridge settings stored inside brand_kit
  const [bridgeEnabled, setBridgeEnabled] = useState(
    Boolean(client.brand_kit?.digitalAppsEnabled)
  );
  const [bridgeUrl, setBridgeUrl] = useState(
    client.brand_kit?.digitalAppsWebhookUrl || ""
  );
  const [savingBridge, setSavingBridge] = useState(false);

  async function loadAccounts() {
    const res = await fetch(`/api/social-accounts?clientId=${encodeURIComponent(client.id)}`);
    const data = await res.json();
    const list: SocialAccount[] = data.accounts || [];
    setAccounts(list);
    if (!initializedExpand) {
      setExpanded(list.length === 0);
      setInitializedExpand(true);
    }
    if (typeof data.hasMasterMetaToken === "boolean") {
      setHasMasterMetaToken(data.hasMasterMetaToken);
    }
  }

  async function loadMetaPortfolio() {
    setLoadingPortfolio(true);
    try {
      const res = await fetch("/api/social-accounts/meta-discovery");
      const data = await res.json();
      if (typeof data.hasMasterToken === "boolean") {
        setHasMasterMetaToken(data.hasMasterToken);
      }
      setMetaPortfolio(data.accounts || []);
    } finally {
      setLoadingPortfolio(false);
    }
  }

  useEffect(() => {
    loadAccounts();
    loadMetaPortfolio();
    setBridgeEnabled(Boolean(client.brand_kit?.digitalAppsEnabled));
    setBridgeUrl(client.brand_kit?.digitalAppsWebhookUrl || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.id]);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/social-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: client.id,
          platform,
          account_id: accountId,
          account_name: accountName || accountId,
          access_token: accessToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(`Social error: ${data.error}`);
      } else {
        setAccountId("");
        setAccountName("");
        setAccessToken("");
        onToast(`Connected ${platform.toUpperCase()} for ${client.name}!`);
        await loadAccounts();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/social-accounts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onToast("Disconnected channel.");
    await loadAccounts();
  }

  async function toggleAutoPublish() {
    const res = await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto_publish: !client.auto_publish }),
    });
    if (res.ok) {
      onToast(
        !client.auto_publish
          ? "Auto-Publish ENABLED! Daily Vercel Cron (11:00 WIB) will post ready Reels."
          : "Auto-Publish paused (manual Publish Now still works)."
      );
      onClientUpdated();
    }
  }

  async function handleSaveBridge(e: React.FormEvent) {
    e.preventDefault();
    setSavingBridge(true);
    try {
      const nextKit = {
        ...(client.brand_kit || {}),
        digitalAppsEnabled: bridgeEnabled,
        digitalAppsWebhookUrl: bridgeUrl.trim(),
      };
      const res = await fetch(`/api/clients/${client.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand_kit: nextKit }),
      });
      if (res.ok) {
        onToast("Saved DigitalApps (ProfessorOnline) Bridge configuration!");
        onClientUpdated();
      }
    } finally {
      setSavingBridge(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-[#0D1524] overflow-hidden">
      {/* Collapsible Card Header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-6 py-4 text-left transition hover:bg-slate-900/50"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <Share2 className="h-4 w-4 text-sky-400" />
            1. Platform Accounts &amp; Channels
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Hubungkan Instagram Business (Prof Business Meta Suite), YouTube, TikTok &amp; Auto-Publish.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
              accounts.length > 0
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/35 bg-amber-500/10 text-amber-300"
            }`}
          >
            {accounts.length > 0
              ? `✅ ${accounts.length} Akun Aktif`
              : "Belum Terhubung"}
          </span>
          <span
            className={`hidden rounded-full border px-2.5 py-1 text-[10px] font-bold sm:inline-block ${
              client.auto_publish
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-slate-700 bg-slate-900 text-slate-400"
            }`}
          >
            {client.auto_publish ? "Auto-Publish ON" : "Auto-Publish OFF"}
          </span>
          <ChevronDown
            className={`h-5 w-5 text-slate-400 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {expanded && (
        <div className="space-y-6 border-t border-slate-800 p-6">
          {/* Top Banner: Direct vs DigitalApps Bridge */}
          <div className="rounded-2xl border border-sky-500/30 bg-gradient-to-r from-sky-950/40 via-[#0D1524] to-emerald-950/20 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Dual-Mode Publishing Architecture
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Connect <strong className="text-white">IG / YouTube / TikTok directly</strong> for standalone SaaS clients, OR enable the{" "}
                  <strong className="text-emerald-300">DigitalApps (ProfessorOnline) Bridge</strong> below to push rendered MP4s straight into your existing publisher.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAutoPublish}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              client.auto_publish
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "border border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {client.auto_publish ? "Daily Auto-Publish: ON (11:00 WIB)" : "Daily Auto-Publish: OFF"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Connected Channels + DigitalApps Bridge */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
            <h3 className="text-base font-bold text-white">
              Direct Channels for {client.name} ({accounts.length})
            </h3>
            <div className="mt-4 space-y-3">
              {accounts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
                  No direct channels connected yet. Add IG Reels, YouTube Shorts, TikTok, or Facebook Reels on the right.
                </div>
              ) : (
                accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold uppercase text-emerald-300">
                        {acc.platform}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-white">{acc.account_name}</div>
                        <div className="text-xs text-slate-400">ID: {acc.account_id}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </span>
                      <button
                        onClick={() => handleDelete(acc.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* DigitalApps (ProfessorOnline) Bridge */}
          <form onSubmit={handleSaveBridge} className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Link2 className="h-4 w-4 text-amber-400" />
              DigitalApps (ProfessorOnline) Publisher Bridge
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Automatically forward rendered 1080×1920 MP4s + captions to your existing <code>digitalapps</code> / <code>publisher-web</code> endpoint so you don&apos;t need duplicate social OAuth tokens.
            </p>

            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <input
                  type="checkbox"
                  checked={bridgeEnabled}
                  onChange={(e) => setBridgeEnabled(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span className="text-xs font-bold text-white">
                  Enable auto-sync to DigitalApps when Cloud Render completes
                </span>
              </label>

              <div>
                <label className="text-xs font-semibold text-slate-400">
                  DigitalApps Ingest Webhook URL
                </label>
                <input
                  type="url"
                  value={bridgeUrl}
                  onChange={(e) => setBridgeUrl(e.target.value)}
                  placeholder="https://your-digitalapps.vercel.app/api/reels/ingest"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={savingBridge}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingBridge ? "Saving..." : "Save DigitalApps Bridge"}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Direct Channel Connector */}
        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-base font-bold text-white">
            <Share2 className="h-4 w-4 text-emerald-400" />
            Connect Direct Channel
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Best for standalone paying clients who want direct posting from this app.
          </p>

          <form onSubmit={handleConnect} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-400">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none"
              >
                <option value="instagram">Instagram Reels (Meta Graph API — Live)</option>
                <option value="youtube">YouTube Shorts (Data API v3)</option>
                <option value="tiktok">TikTok (Content Posting API)</option>
                <option value="facebook">Facebook Reels (Meta Graph API)</option>
              </select>
            </div>

            {usesSharedMetaSuite && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-300">
                    ✅ Prof Business Meta Suite Aktif
                  </span>
                  <button
                    type="button"
                    onClick={loadMetaPortfolio}
                    disabled={loadingPortfolio}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-white"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingPortfolio ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-300">
                  Token System User dipakai otomatis — cukup pilih akun IG di bawah atau isi IG Business ID tanpa perlu paste token lagi.
                </p>

                {metaPortfolio.length > 0 && (
                  <div className="mt-2.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                      Pilih Cepat dari Prof Meta Business Suite ({metaPortfolio.length} akun)
                    </label>
                    <select
                      value={accountId}
                      onChange={(e) => {
                        const chosen = metaPortfolio.find((m) => m.igId === e.target.value);
                        if (chosen) {
                          setAccountId(chosen.igId);
                          setAccountName(chosen.username || chosen.pageName);
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-emerald-500/30 bg-slate-950 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-emerald-400"
                    >
                      <option value="">-- Pilih akun Instagram dari Business Suite --</option>
                      {metaPortfolio.map((m) => (
                        <option key={m.igId} value={m.igId}>
                          {m.username} ({m.pageName}) — {m.igId}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-400">
                Account / IG Business User ID
              </label>
              <input
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                placeholder="e.g. 17841400123456789"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">Display Label</label>
              <input
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder={`e.g. ${client.handle}`}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            {!usesSharedMetaSuite && (
              <div>
                <label className="text-xs font-semibold text-slate-400">Access Token</label>
                <input
                  required
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="EAAG..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Saving..." : "Save Channel Connection"}
            </button>

            <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              Tokens are stored server-side in Supabase and never sent back to the browser.
            </div>
          </form>
        </div>
      </div>
        </div>
      )}
    </section>
  );
}
