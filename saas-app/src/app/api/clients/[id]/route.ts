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

  const update: Record<string, unknown> = {};
  if (typeof body.name === "string") update.name = body.name;
  if (typeof body.handle === "string") update.handle = body.handle;
  if (typeof body.niche === "string") update.niche = body.niche;
  if (typeof body.auto_publish === "boolean") update.auto_publish = body.auto_publish;
  if (typeof body.posts_per_week === "number") update.posts_per_week = body.posts_per_week;
  if (Array.isArray(body.pillars)) update.pillars = body.pillars;
  if (body.brand_kit && typeof body.brand_kit === "object") update.brand_kit = body.brand_kit;
  if (typeof body.sample_approved === "boolean") update.sample_approved = body.sample_approved;

  if (
    body.automation_status === "sample" ||
    body.automation_status === "active" ||
    body.automation_status === "suspended"
  ) {
    update.automation_status = body.automation_status;
    // Automatically align auto_publish with lifecycle status
    update.auto_publish = body.automation_status === "active";
    if (body.automation_status === "active") {
      update.sample_approved = true;
    }
  }

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("clients")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    // Graceful fallback if 02.workspace_lifecycle.sql hasn't been executed yet
    if (error.message.includes("automation_status") || error.message.includes("sample_approved")) {
      delete update.automation_status;
      delete update.sample_approved;
      const retry = await sb
        .from("clients")
        .update(update)
        .eq("id", id)
        .select()
        .single();
      if (retry.error) {
        return NextResponse.json({ error: retry.error.message }, { status: 500 });
      }
      return NextResponse.json({
        client: retry.data,
        warning: "Run 02.workspace_lifecycle.sql in Supabase to persist Sample/Suspended states.",
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ client: data });
}
