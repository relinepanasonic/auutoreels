import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase";
import { syncInstagramMetrics } from "@/lib/analytics-sync";

export const maxDuration = 120;

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const clientId = typeof body?.clientId === "string" ? body.clientId : undefined;
    const result = await syncInstagramMetrics(clientId);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "IG sync failed" },
      { status: 500 }
    );
  }
}
