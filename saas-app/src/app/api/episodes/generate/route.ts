import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { generateEpisodeWithClaude } from "@/lib/script-generator";
import { recordClientAiUsage } from "@/lib/claude";

export const maxDuration = 120;

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Configure Supabase & ANTHROPIC_API_KEY in .env.local first." },
      { status: 400 }
    );
  }

  const body = await req.json();
  const clientId = body.clientId || body.client_id;
  const { pillar, topic, episodeId } = body;
  if (!clientId || !pillar || !topic) {
    return NextResponse.json(
      { error: "clientId, pillar, and topic are required." },
      { status: 400 }
    );
  }

  const sb = getSupabaseAdmin();
  const { data: client, error: cErr } = await sb
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  if (cErr || !client) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }

  // Pull top-performing past Reels for this client to close the analytics loop!
  const { data: topMetrics } = await sb
    .from("reels_metrics")
    .select("views, shares, saves, avg_watch_seconds, reels_queue(title, hook_text, pillar)")
    .eq("client_id", clientId)
    .order("views", { ascending: false })
    .limit(5);

  const analyticsContext =
    topMetrics && topMetrics.length > 0
      ? topMetrics
          .map((m: Record<string, unknown>, i: number) => {
            const rq = m.reels_queue as Record<string, string> | null;
            return `#${i + 1} [${rq?.pillar || ""}] "${rq?.hook_text || rq?.title}" -> ${m.views} views, ${m.shares} shares, ${m.saves} saves, avg watch ${m.avg_watch_seconds ?? "?"}s`;
          })
          .join("\n")
      : undefined;

  const epSlug =
    episodeId ||
    `ep-${Date.now().toString().slice(-6)}-${String(topic)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 24)}`;

  try {
    const bk = (client.brand_kit || {}) as {
      videoFormatMode?: string;
      stylePreset?: string;
      styleNotes?: string;
      accountBrief?: { brief?: string };
      characterPool?: Array<{
        id: string;
        name: string;
        role: "host" | "icon" | "co-host" | "customer" | "antagonist";
        emoji: string;
        voice: "id-ID-ArdiNeural" | "id-ID-GadisNeural";
        visualSignature: string;
        personality: string;
        active: boolean;
      }>;
      growthGoal?: Record<string, unknown>;
    };
    const generated = await generateEpisodeWithClaude({
      clientSlug: client.client_slug,
      clientName: client.name,
      handle: client.handle,
      niche: client.niche,
      pillar,
      topic,
      episodeId: epSlug,
      videoFormatMode: bk.videoFormatMode,
      stylePreset: bk.stylePreset,
      styleNotes: bk.styleNotes,
      accountBrief: bk.accountBrief?.brief,
      characterPool: bk.characterPool,
      growthGoal: bk.growthGoal,
      analyticsContext,
    });

    const { _aiMeta, ...episodePayload } = generated;
    if (_aiMeta) {
      await recordClientAiUsage(client.id, "episode_script", _aiMeta.model, _aiMeta.usage);
    }

    const { data: saved, error: insErr } = await sb
      .from("reels_queue")
      .insert({
        client_id: client.id,
        episode_id: epSlug,
        pillar,
        title: episodePayload.title || topic,
        hook_text: episodePayload.hookText || topic,
        caption: episodePayload.socialCaption || "",
        episode_json: episodePayload,
        status: "draft",
      })
      .select()
      .single();

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ episode: saved, usage: _aiMeta?.usage, model: _aiMeta?.model }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Script generation failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
