import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { generateEpisodeWithClaude } from "@/lib/script-generator";
import { dispatchCloudRender } from "@/lib/github-dispatch";
import { recordClientAiUsage } from "@/lib/claude";

export const maxDuration = 120;

/**
 * Daily AI Producer Cron (02:00 UTC / 09:00 WIB):
 * For every workspace with automation_status = 'active' (skips 'sample' & 'suspended'):
 *   1. Checks queue depth (< 3 upcoming episodes)
 *   2. Pulls Step 0 Goal + Step 1 Auto-Plan/First Plan + Step 3 Top Analytics
 *   3. Calls Claude to generate a 5-beat Dopamine-Loop EpisodeSpec
 *   4. Saves to reels_queue & dispatches GitHub Actions Cloud Render immediately!
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ skipped: true, reason: "Supabase not configured" });
  }

  const sb = getSupabaseAdmin();
  const { data: clients } = await sb.from("clients").select("*");
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://automation-cartoon-reels.vercel.app";
  const summary: Array<Record<string, unknown>> = [];

  for (const c of clients || []) {
    const status = c.automation_status || (c.auto_publish ? "active" : "sample");
    if (status !== "active") {
      summary.push({ client: c.client_slug, status, skipped: true });
      continue;
    }

    const { count } = await sb
      .from("reels_queue")
      .select("id", { count: "exact", head: true })
      .eq("client_id", c.id)
      .in("status", ["draft", "approved", "rendering", "ready"]);

    const queued = count ?? 0;
    if (queued >= 3) {
      summary.push({ client: c.client_slug, status, queued, action: "queue_full" });
      continue;
    }

    try {
      // Pull Step 1 Plan + Step 3 Analytics
      const { data: planRow } = await sb
        .from("content_plans")
        .select("first_plan, auto_plan, goal")
        .eq("client_id", c.id)
        .maybeSingle();

      const { data: topMetrics } = await sb
        .from("reels_metrics")
        .select("views, shares, saves, avg_watch_seconds, reels_queue(title, hook_text, pillar)")
        .eq("client_id", c.id)
        .order("views", { ascending: false })
        .limit(5);

      const analyticsContext =
        topMetrics && topMetrics.length > 0
          ? topMetrics
              .map((m: Record<string, unknown>, i: number) => {
                const rq = m.reels_queue as Record<string, string> | null;
                return `#${i + 1} [${rq?.pillar || ""}] "${rq?.hook_text || rq?.title}" -> ${m.views} views, ${m.shares} shares, ${m.saves} saves`;
              })
              .join("\n")
          : undefined;

      // Pick next Hook/Body/CTA from Auto-Plan (preferred) or First Plan
      const ap = planRow?.auto_plan as { hooks?: Array<{ text: string }>; bodies?: Array<{ title: string; format: string; outline: string }>; ctas?: Array<{ whatToDo: string }> } | undefined;
      const fp = planRow?.first_plan as { hooks?: Array<{ text: string }>; bodies?: Array<{ title: string; format: string; outline: string }>; ctas?: Array<{ whatToDo: string }> } | undefined;
      const sourceBlock = ap?.hooks && ap.hooks.length > 0 ? ap : fp;

      const dayIdx = new Date().getDate();
      const hook = sourceBlock?.hooks?.[dayIdx % Math.max(1, sourceBlock.hooks.length)];
      const body = sourceBlock?.bodies?.[dayIdx % Math.max(1, sourceBlock.bodies.length)];
      const cta = sourceBlock?.ctas?.[0];

      const pillars: string[] = Array.isArray(c.pillars) && c.pillars.length > 0 ? c.pillars : ["ARSIP DIGITAL"];
      const pillar = pillars[dayIdx % pillars.length];
      const topic = hook && body
        ? `[DAILY AUTOLOOP] HOOK: "${hook.text}" | BODY (${body.format}): ${body.title} — ${body.outline} | CTA: ${cta?.whatToDo || "Follow & Save"}`
        : `[DAILY AUTOLOOP] Topik viral terbaru untuk ${c.niche} (${pillar})`;

      const epSlug = `auto-${Date.now().toString().slice(-6)}`;
      const bk = (c.brand_kit || {}) as {
        stylePreset?: string;
        styleNotes?: string;
        growthGoal?: Record<string, unknown>;
      };

      const generated = await generateEpisodeWithClaude({
        clientSlug: c.client_slug,
        clientName: c.name,
        handle: c.handle,
        niche: c.niche,
        pillar,
        topic,
        episodeId: epSlug,
        stylePreset: bk.stylePreset,
        styleNotes: bk.styleNotes,
        growthGoal: bk.growthGoal,
        analyticsContext,
      });

      const { _aiMeta, ...episodePayload } = generated;
      if (_aiMeta) {
        await recordClientAiUsage(c.id, "daily_autoloop", _aiMeta.model, _aiMeta.usage);
      }

      const { data: saved, error: insErr } = await sb
        .from("reels_queue")
        .insert({
          client_id: c.id,
          episode_id: epSlug,
          pillar,
          title: episodePayload.title || topic.slice(0, 80),
          hook_text: episodePayload.hookText || hook?.text || topic.slice(0, 120),
          caption: episodePayload.socialCaption || "",
          episode_json: episodePayload,
          status: "rendering",
        })
        .select()
        .single();

      if (insErr || !saved) {
        throw new Error(insErr?.message || "Insert failed");
      }

      await dispatchCloudRender({
        job_id: saved.id,
        client_id: c.client_slug,
        episode_id: saved.episode_id,
        callback_url: `${appUrl}/api/webhooks/render-complete`,
      });

      summary.push({
        client: c.client_slug,
        status,
        action: "drafted_and_rendering",
        episode_id: saved.episode_id,
        title: saved.title,
      });
    } catch (err) {
      summary.push({
        client: c.client_slug,
        status,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json({ ok: true, clients: summary });
}
