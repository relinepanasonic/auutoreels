"use client";

import React, { useEffect, useState } from "react";
import { Share2, Trash2, Plus, CheckCircle2, ShieldCheck } from "lucide-react";

interface SocialAccount {
  id: string;
  platform: string;
  account_id: string;
  account_name: string;
  is_active: boolean;
}

export function SocialTab({
  client,
  onClientUpdated,
  onToast,
}: {
  client: { id: string; name: string; auto_publish: boolean; posts_per_week: number };
  onClientUpdated: () => void;
  onToast: (msg: string) => void;
}) {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [platform, setPlatform] = useState("instagram");
  const [accountId, setAccountId] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadAccounts() {
    const res = await fetch(`/api/social-accounts?clientId=${encodeURIComponent(client.id)}`);
    const data = await res.json();
    setAccounts(data.accounts || []);
  }

  useEffect(() => {
    loadAccounts();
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
        onToast(`Connected ${platform.toUpperCase()} account for ${client.name}!`);
        await loadAccounts();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/social-accounts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onToast("Disconnected social account.");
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
          ? "Auto-Publish ENABLED! Daily Vercel Cron (11:00 WIB) will post ready Reels automatically."
          : "Auto-Publish paused (manual Publish Now still works)."
      );
      onClientUpdated();
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Auto-Publish Controls & Connected Accounts */}
      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Daily Auto-Publish Schedule</h3>
              <p className="mt-1 text-xs text-slate-400">
                Vercel Cron runs daily at <strong>11:00 WIB</strong> (auto-publish) & <strong>22:00 WIB</strong> (analytics sync).
              </p>
            </div>
            <button
              onClick={toggleAutoPublish}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                client.auto_publish
                  ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                  : "border border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              {client.auto_publish ? "Auto-Publish: ON" : "Auto-Publish: OFF"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6">
          <h3 className="text-base font-bold text-white">Connected Channels ({accounts.length})</h3>
          <div className="mt-4 space-y-3">
            {accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
                No channels connected yet for {client.name}. Connect Instagram Reels, Facebook Reels, YouTube Shorts, or TikTok on the right.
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
      </div>

      {/* Right: Connect New Platform Form */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1524] p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-base font-bold text-white">
          <Share2 className="h-4 w-4 text-emerald-400" />
          Connect Social Channel
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Tokens are stored securely server-side in Supabase and never exposed to the browser.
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
              <option value="facebook">Facebook Reels (Meta Graph API)</option>
              <option value="youtube">YouTube Shorts (Data API v3)</option>
              <option value="tiktok">TikTok (Content Posting API)</option>
            </select>
          </div>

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
              placeholder="e.g. @UMKMmenujuDigital"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Long-Lived Access Token</label>
            <input
              required
              type="password"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              placeholder="EAAG..."
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : "Save Channel Connection"}
          </button>

          <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            Same Meta Graph API token you already use in Meta Ads Engine works for IG Reels!
          </div>
        </form>
      </div>
    </div>
  );
}
