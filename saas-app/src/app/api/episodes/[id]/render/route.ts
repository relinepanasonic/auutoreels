import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { dispatchCloudRender } from "@/lib/github-dispatch";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Configure Supabase & GITHUB_TOKEN in .env.local first." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const sb = getSupabaseAdmin();

  const { data: ep, error } = await sb
    .from("reels_queue")
    .select("*, clients(client_slug)")
    .eq("id", id)
    .single();

  if (error || !ep) {
    return NextResponse.json({ error: "Episode not found." }, { status: 404 });
  }

  const clientSlug = (ep.clients as { client_slug: string } | null)?.client_slug;
  if (!clientSlug) {
    return NextResponse.json({ error: "Client slug missing." }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://your-app.vercel.app";

  try {
    await dispatchCloudRender({
      job_id: ep.id,
      client_id: clientSlug,
      episode_id: ep.episode_id,
      callback_url: `${appUrl}/api/webhooks/render-complete`,
    });

    await sb
      .from("reels_queue")
      .update({
        status: "rendering",
        platform_post_ids: {},
        error_message: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ep.id);

    return NextResponse.json({ ok: true, status: "rendering", job_id: ep.id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Dispatch failed";
    await sb
      .from("reels_queue")
      .update({ status: "failed", error_message: msg, updated_at: new Date().toISOString() })
      .eq("id", ep.id);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
