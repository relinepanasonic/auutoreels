import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const DEMO_EPISODES = [
  {
    id: "demo-ep-01",
    episode_id: "ep01-kaskus",
    pillar: "ARSIP DIGITAL",
    title: "Dari Forum Kaskus ke E-Commerce Indonesia (Ep 01)",
    hook_text: "Gimana orang belanja online sebelum Shopee & Tokopedia?",
    status: "ready",
    duration_seconds: 105.6,
    created_at: new Date().toISOString(),
  },
  {
    id: "demo-ep-02",
    episode_id: "ep02-bhinneka",
    pillar: "ARSIP DIGITAL",
    title: "Bhinneka.com (1999): Toko Online Pertama di Indonesia (Ep 02)",
    hook_text: "Bukan Tokopedia, bukan Shopee — siapa toko online pertama?",
    status: "ready",
    duration_seconds: 69.2,
    created_at: new Date().toISOString(),
  },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ episodes: DEMO_EPISODES, mode: "demo" });
  }

  const sb = getSupabaseAdmin();
  let query = sb
    .from("reels_queue")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (clientId) {
    query = query.eq("client_id", clientId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ episodes: data, mode: "live" });
}
