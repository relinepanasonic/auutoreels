import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Called by GitHub Actions once the 1080x1920 MP4 is uploaded to Supabase Storage.
 * If the client has DigitalApps (ProfessorOnline) Bridge enabled, forwards the finished MP4 automatically.
 */
export async function POST(req: Request) {
  const secret = process.env.RENDER_WEBHOOK_SECRET;
  const headerSecret = req.headers.get("x-render-secret");
  if (secret && headerSecret !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  const body = await req.json();
  const { job_id, video_url, duration_seconds, error_message } = body;

  if (!job_id) {
    return NextResponse.json({ error: "job_id is required" }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const update = error_message
    ? { status: "failed", error_message, updated_at: new Date().toISOString() }
    : {
        status: "ready",
        video_url,
        duration_seconds: duration_seconds ? Number(duration_seconds) : null,
        error_message: null,
        updated_at: new Date().toISOString(),
      };

  const { data: updated, error } = await sb
    .from("reels_queue")
    .update(update)
    .eq("id", job_id)
    .select("*, clients(client_slug, name, brand_kit)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Optional: Forward to DigitalApps (ProfessorOnline) Bridge if enabled for this workspace
  let bridgeForwarded = false;
  if (!error_message && video_url && updated?.clients) {
    const clientObj = updated.clients as {
      client_slug: string;
      name: string;
      brand_kit?: { digitalAppsEnabled?: boolean; digitalAppsWebhookUrl?: string };
    };
    const bk = clientObj.brand_kit;
    if (bk?.digitalAppsEnabled && bk.digitalAppsWebhookUrl) {
      try {
        await fetch(bk.digitalAppsWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: "automation-cartoon-reels",
            client_slug: clientObj.client_slug,
            client_name: clientObj.name,
            episode_id: updated.episode_id,
            title: updated.title,
            caption: updated.caption,
            video_url,
            duration_seconds: updated.duration_seconds,
          }),
        });
        bridgeForwarded = true;
      } catch {
        // Non-fatal: MP4 is still safely marked ready in Supabase
      }
    }
  }

  return NextResponse.json({ ok: true, job_id, status: update.status, bridgeForwarded });
}
