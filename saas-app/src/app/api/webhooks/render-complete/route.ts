import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Called by GitHub Actions once the 1080x1920 MP4 is uploaded to Supabase Storage.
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

  const { error } = await sb.from("reels_queue").update(update).eq("id", job_id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, job_id, status: update.status });
}
