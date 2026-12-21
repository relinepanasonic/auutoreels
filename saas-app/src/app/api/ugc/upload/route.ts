import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export const maxDuration = 60;

/**
 * Uploads a real product photo to Supabase Storage bucket `reels-videos`
 * under `ugc-products/<clientSlug>/<timestamp>-<filename>` so Fal.ai
 * Text-to-Image can preserve the exact real packaging & label.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const clientSlug = String(form.get("clientSlug") || "general")
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");

    if (!file) {
      return NextResponse.json({ error: "No product image file provided." }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Image max size is 10 MB." }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    // Ensure public bucket `reels-videos` exists
    await sb.storage.createBucket("reels-videos", { public: true }).catch(() => {});

    const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
    const safeExt = ["png", "jpg", "jpeg", "webp"].includes(ext) ? ext : "png";
    const storagePath = `ugc-products/${clientSlug}/${Date.now()}.${safeExt}`;

    const bytes = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await sb.storage
      .from("reels-videos")
      .upload(storagePath, bytes, {
        contentType: file.type || `image/${safeExt}`,
        upsert: true,
      });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: pub } = sb.storage.from("reels-videos").getPublicUrl(storagePath);
    return NextResponse.json({ imageUrl: pub.publicUrl, storagePath });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Product image upload failed." },
      { status: 500 }
    );
  }
}
