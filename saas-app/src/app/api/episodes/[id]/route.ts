import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const { id } = await context.params;
  const body = await req.json();

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.title === "string") update.title = body.title;
  if (typeof body.hook_text === "string") update.hook_text = body.hook_text;
  if (typeof body.caption === "string") update.caption = body.caption;
  if (typeof body.status === "string") update.status = body.status;
  if (body.episode_json && typeof body.episode_json === "object") {
    update.episode_json = body.episode_json;
  }
  if (body.reset_to_draft === true) {
    update.status = "draft";
    update.video_url = null;
    update.duration_seconds = null;
    update.platform_post_ids = {};
    update.published_at = null;
    update.error_message = null;
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("reels_queue")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ episode: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const { id } = await context.params;
  const sb = getSupabaseAdmin();
  const { error } = await sb.from("reels_queue").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
