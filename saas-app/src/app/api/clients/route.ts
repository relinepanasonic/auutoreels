import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const DEMO_CLIENTS = [
  {
    id: "demo-umkm-1",
    client_slug: "umkm-menuju-digital",
    name: "UMKM Menuju Digital",
    handle: "@UMKMmenujuDigital",
    niche: "Sejarah E-Commerce, Berita Marketplace & Kisah UMKM Indonesia",
    pillars: ["ARSIP DIGITAL", "RADAR UMKM", "DI BALIK KARYA"],
    auto_publish: false,
    posts_per_week: 5,
    created_at: new Date().toISOString(),
  },
];

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ clients: DEMO_CLIENTS, mode: "demo" });
  }
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("clients")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ clients: data, mode: "live" });
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Connect Supabase in .env.local to save clients." },
      { status: 400 }
    );
  }
  const body = await req.json();
  const slug = String(body.client_slug || body.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!slug || !body.name || !body.handle) {
    return NextResponse.json(
      { error: "name, handle, and client_slug are required." },
      { status: 400 }
    );
  }

  const brandKit = {
    clientId: slug,
    name: body.name,
    handle: body.handle,
    watermarkText: String(body.handle).replace(/^@/, "").toUpperCase(),
    colors: {
      bgDark: "#070C14",
      primary: body.primaryColor || "#10B981",
      primaryLight: "#34D399",
      gold: body.goldColor || "#F5B82E",
      goldLight: "#FDE047",
      accent: "#F97316",
      danger: "#EF4444",
      info: "#38BDF8",
    },
    hostVideo: body.hostVideo || "",
    audio: {
      ttsProvider: "edge",
      voice: body.voice || "id-ID-ArdiNeural",
      defaultRate: "+12%",
      bgmBpm: 122,
      bgmVolume: 0.24,
    },
    defaultCta: `FOLLOW ${String(body.handle).toUpperCase()}`,
  };

  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from("clients")
    .insert({
      client_slug: slug,
      name: body.name,
      handle: body.handle,
      niche: body.niche || "Business & Digital Education",
      brand_kit: brandKit,
      pillars: body.pillars || ["EDUCATION", "NEWS", "STORY"],
      auto_publish: Boolean(body.auto_publish),
      posts_per_week: Number(body.posts_per_week || 5),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ client: data }, { status: 201 });
}
