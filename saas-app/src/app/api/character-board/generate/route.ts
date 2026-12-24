import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";

export const maxDuration = 60;

/**
 * Triggers 1-click AI generation of a 3-panel Character Board (Turnaround Sheet:
 * Front Close-Up | 3/4 Profile | Full Body Outfit) via GitHub Actions Cloud Worker (Fal.ai Nano Banana).
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const {
      clientId,
      charId,
      name,
      dnaPrompt,
      styleCategory,
      seedPhotoUrl,
    } = body as {
      clientId?: string;
      charId?: string;
      name?: string;
      dnaPrompt?: string;
      styleCategory?: string;
      seedPhotoUrl?: string;
    };

    if (!clientId || !charId || !dnaPrompt?.trim()) {
      return NextResponse.json(
        { error: "Isi Nama & Character DNA dulu sebelum generate Character Board." },
        { status: 400 }
      );
    }

    const ghToken = process.env.GITHUB_TOKEN?.trim();
    const owner = process.env.GITHUB_REPO_OWNER?.trim();
    const repo = process.env.GITHUB_REPO_NAME?.trim();

    if (!ghToken || !owner || !repo) {
      return NextResponse.json(
        { error: "GITHUB_TOKEN belum dikonfigurasi di Vercel." },
        { status: 400 }
      );
    }

    const dispRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "character-board-generate",
        client_payload: {
          client_id: clientId,
          char_id: charId,
          char_name: (name || "Karakter Utama").trim(),
          char_dna: dnaPrompt.trim(),
          style_category: styleCategory || "human-ai",
          seed_photo_url: (seedPhotoUrl || "").trim(),
        },
      }),
    });

    if (!dispRes.ok) {
      const txt = await dispRes.text();
      return NextResponse.json(
        { error: `GitHub dispatch failed: ${txt.slice(0, 200)}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      dispatched: true,
      message: "Generating Character Board 3-sudut (~25 detik)...",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to dispatch Character Board." },
      { status: 500 }
    );
  }
}
