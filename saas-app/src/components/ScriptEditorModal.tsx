"use client";

import React, { useState } from "react";
import { X, Save, Code2, FileText } from "lucide-react";

export interface EditableEpisode {
  id: string;
  episode_id: string;
  pillar: string;
  title: string;
  hook_text: string;
  caption?: string;
  episode_json?: Record<string, unknown>;
  status: string;
}

export function ScriptEditorModal({
  episode,
  onClose,
  onSaved,
}: {
  episode: EditableEpisode;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(episode.title || "");
  const [hookText, setHookText] = useState(episode.hook_text || "");
  const [caption, setCaption] = useState(episode.caption || "");
  const [rawJson, setRawJson] = useState(
    JSON.stringify(episode.episode_json || {}, null, 2)
  );
  const [showJson, setShowJson] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const beats = Array.isArray((episode.episode_json as { beats?: unknown[] })?.beats)
    ? ((episode.episode_json as { beats: Array<{ id: string; label: string; sentences?: Array<{ display: string }>; scenes?: Array<{ type: string; headline?: string }> }> }).beats)
    : [];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    let parsedJson = episode.episode_json;
    if (showJson) {
      try {
        parsedJson = JSON.parse(rawJson);
      } catch {
        setError("Invalid JSON syntax — please fix before saving.");
        return;
      }
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/episodes/${episode.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          hook_text: hookText,
          caption,
          episode_json: parsedJson,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Save failed");
      } else {
        onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-700 bg-[#0D1524] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-white">Preview & Edit Script</h3>
            <p className="text-xs text-slate-400">
              {episode.pillar} • {episode.episode_id}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowJson(!showJson)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              {showJson ? <FileText className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
              {showJson ? "Visual Storyboard" : "Edit Raw JSON"}
            </button>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-400">Episode Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">3-Second Curiosity Hook</label>
              <input
                value={hookText}
                onChange={(e) => setHookText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-amber-200 outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Social Caption (IG / TikTok / YT Shorts)</label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          {showJson ? (
            <div>
              <label className="text-xs font-semibold text-slate-400">
                Full EpisodeSpec JSON (Beats, Sentences, 3–4s Scenes)
              </label>
              <textarea
                rows={14}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-emerald-300 outline-none focus:border-emerald-500"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Storyboard Breakdown ({beats.length} Beats)
              </div>
              {beats.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
                  No beat breakdown found — switch to Edit Raw JSON to inspect.
                </div>
              ) : (
                beats.map((b, idx) => (
                  <div key={b.id || idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400">
                        BEAT {idx + 1} • {b.label}
                      </span>
                      <span className="text-[11px] text-amber-300">
                        {(b.scenes || []).length} rapid scenes (3–4s each)
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-200">
                      {(b.sentences || []).map((s) => s.display).join(" ")}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(b.scenes || []).map((sc, sIdx) => (
                        <span
                          key={sIdx}
                          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          {sc.type}{sc.headline ? `: ${sc.headline.slice(0, 26)}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
