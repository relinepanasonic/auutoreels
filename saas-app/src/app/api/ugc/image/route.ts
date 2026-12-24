import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { UgcProjectData } from "@/lib/studio-types";

export const maxDuration = 120;

async function callFalSync(endpoint: string, payload: Record<string, unknown>, falKey: string) {
  const submitRes = await fetch(`https://queue.fal.run/${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${falKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const submitData = await submitRes.json();
  if (!submitRes.ok) {
    throw new Error(`Fal.ai (${endpoint}) rejected: ${JSON.stringify(submitData).slice(0, 300)}`);
  }

  const statusUrl: string =
    submitData.status_url || `https://queue.fal.run/${endpoint}/requests/${submitData.request_id}/status`;
  const responseUrl: string =
    submitData.response_url || `https://queue.fal.run/${endpoint}/requests/${submitData.request_id}`;

  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const stRes = await fetch(statusUrl, {
      headers: { Authorization: `Key ${falKey}` },
    });
    const stJson = await stRes.json();
    if (stJson.status === "COMPLETED") {
      const outRes = await fetch(responseUrl, {
        headers: { Authorization: `Key ${falKey}` },
      });
      return outRes.json();
    }
    if (stJson.status === "FAILED") {
      throw new Error(`Fal.ai image job failed: ${JSON.stringify(stJson).slice(0, 300)}`);
    }
  }
  throw new Error("Fal.ai Text-to-Image timed out after 90s.");
}

/**
 * Massive E-Commerce Video — Stage 3 (Text-to-Image Anchor Frame via Fal.ai)
 * Preserves the exact uploaded product photo when present (Nano Banana Edit / FLUX Kontext),
 * or generates a 9:16 photorealistic anchor frame via FLUX Schnell.
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const falKey = process.env.FAL_KEY?.trim();

  try {
    const body = await req.json();
    const { episodeId, prompt, productImageUrl } = body as {
      episodeId?: string;
      prompt?: string;
      productImageUrl?: string;
    };

    if (!episodeId) {
      return NextResponse.json({ error: "episodeId is required." }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: ep, error: epErr } = await sb
      .from("reels_queue")
      .select("*, clients(client_slug, brand_kit)")
      .eq("id", episodeId)
      .single();

    if (epErr || !ep) {
      return NextResponse.json({ error: "Episode not found." }, { status: 404 });
    }

    const epJson = (ep.episode_json || {}) as { ugc?: UgcProjectData };
    const ugc: UgcProjectData = epJson.ugc || {
      mode: "massive-ecommerce",
      productName: ep.title,
      productBenefit: "",
      productImageUrl: productImageUrl || "",
      talentStyle: "",
      adAngle: "talking-demo",
      ctaText: "",
      durationSeconds: 10,
      videoModel: "fal-ai/veo3.1/lite/image-to-video",
      regenCount: 0,
      maxRegens: 1,
    };

    const clientBk = (ep.clients as {
      brand_kit?: {
        consistentCharacter?: {
          enabled?: boolean;
          name?: string;
          dnaPrompt?: string;
          referenceImageUrl?: string;
          characters?: Array<{ name?: string; dnaPrompt?: string; boardImageUrl?: string }>;
        };
      };
    } | null)?.brand_kit;
    const charLock = clientBk?.consistentCharacter?.enabled ? clientBk.consistentCharacter : null;
    const primaryChar = charLock?.characters?.[0];
    const charName = primaryChar?.name || charLock?.name || "Main Talent";
    const charDna = primaryChar?.dnaPrompt || charLock?.dnaPrompt || "";
    const charPrefix = charLock
      ? `CRITICAL CHARACTER CONSISTENCY: Keep the EXACT same person/character face, hair, proportions, and outfit from the 3-panel Character Board reference (${charName}: ${charDna}). `
      : "";
    const finalPrompt = `${charPrefix}${(prompt || ugc.storyboard?.textToImagePrompt || ep.title).trim()}`;
    const prodImg = (productImageUrl || ugc.productImageUrl || "").trim();
    const charImg = (primaryChar?.boardImageUrl || charLock?.referenceImageUrl || "").trim();
    const refImages = [charImg, prodImg].filter(Boolean);

    // If FAL_KEY is not in Vercel env, dispatch seamlessly to GitHub Actions (which has FAL_KEY secret)
    if (!falKey) {
      const ghToken = process.env.GITHUB_TOKEN?.trim();
      const owner = process.env.GITHUB_REPO_OWNER?.trim();
      const repo = process.env.GITHUB_REPO_NAME?.trim();
      if (!ghToken || !owner || !repo) {
        return NextResponse.json(
          { error: "FAL_KEY atau GITHUB_TOKEN belum terkonfigurasi di Vercel." },
          { status: 400 }
        );
      }
      // Persist edited prompt first
      const prepUgc: UgcProjectData = {
        ...ugc,
        productImageUrl: prodImg,
        storyboard: ugc.storyboard
          ? { ...ugc.storyboard, textToImagePrompt: finalPrompt }
          : undefined,
      };
      await sb
        .from("reels_queue")
        .update({ episode_json: { ...epJson, ugc: prepUgc }, updated_at: new Date().toISOString() })
        .eq("id", ep.id);

      const dispRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ghToken}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event_type: "ugc-massive-video",
          client_payload: { episode_row_id: ep.id, stage: "image" },
        }),
      });
      if (!dispRes.ok) {
        const txt = await dispRes.text();
        return NextResponse.json({ error: `GitHub dispatch failed: ${txt.slice(0, 200)}` }, { status: 500 });
      }
      return NextResponse.json({ dispatched: true, message: "Stage 3 dikirim ke GitHub Cloud Worker (Fal.ai). Tunggu ~30 detik lalu klik Sync." });
    }

    let result: Record<string, unknown>;
    if (refImages.length > 0) {
      // Multi-Reference Image Edit (Google Flow-style Character Lock + Product Preservation)
      try {
        result = await callFalSync(
          "fal-ai/nano-banana/edit",
          {
            prompt: finalPrompt,
            image_urls: refImages,
            aspect_ratio: "9:16",
            num_images: 1,
          },
          falKey
        );
      } catch {
        result = await callFalSync(
          "fal-ai/flux-pro/kontext",
          {
            prompt: finalPrompt,
            image_url: refImages[0],
            aspect_ratio: "9:16",
          },
          falKey
        );
      }
    } else {
      result = await callFalSync(
        "fal-ai/flux/schnell",
        {
          prompt: finalPrompt,
          image_size: "portrait_16_9",
          num_images: 1,
        },
        falKey
      );
    }

    const images = (result.images as Array<{ url?: string }> | undefined) || [];
    const falImageUrl = images[0]?.url || (result.image as { url?: string } | undefined)?.url;
    if (!falImageUrl) {
      return NextResponse.json(
        { error: `No image URL returned from Fal.ai: ${JSON.stringify(result).slice(0, 260)}` },
        { status: 500 }
      );
    }

    // Persist anchor image to Supabase Storage so URL never expires
    let permanentUrl = falImageUrl;
    try {
      const imgResp = await fetch(falImageUrl);
      if (imgResp.ok) {
        const buf = Buffer.from(await imgResp.arrayBuffer());
        const clientSlug = (ep.clients as { client_slug?: string } | null)?.client_slug || "ugc";
        const path = `ugc-anchors/${clientSlug}/${ep.episode_id}-${Date.now()}.png`;
        await sb.storage.createBucket("reels-videos", { public: true }).catch(() => {});
        const { error: upErr } = await sb.storage
          .from("reels-videos")
          .upload(path, buf, { contentType: "image/png", upsert: true });
        if (!upErr) {
          permanentUrl = sb.storage.from("reels-videos").getPublicUrl(path).data.publicUrl;
        }
      }
    } catch {
      // Fall back to Fal CDN URL if storage mirror fails
    }

    const nextUgc: UgcProjectData = {
      ...ugc,
      productImageUrl: prodImg,
      anchorImageUrl: permanentUrl,
      storyboard: ugc.storyboard
        ? { ...ugc.storyboard, textToImagePrompt: finalPrompt }
        : undefined,
    };

    const { data: updated, error: uErr } = await sb
      .from("reels_queue")
      .update({
        thumbnail_url: permanentUrl,
        episode_json: { ...epJson, ugc: nextUgc },
        updated_at: new Date().toISOString(),
      })
      .eq("id", ep.id)
      .select()
      .single();

    if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
    return NextResponse.json({ anchorImageUrl: permanentUrl, episode: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Text-to-Image generation failed." },
      { status: 500 }
    );
  }
}
