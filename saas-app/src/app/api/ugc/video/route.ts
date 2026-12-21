import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { UgcProjectData, UgcVideoModelId } from "@/lib/studio-types";

export const maxDuration = 240;

async function callFalVideo(
  model: UgcVideoModelId,
  imageUrl: string,
  prompt: string,
  falKey: string
): Promise<{ videoUrl: string; requestId: string }> {
  const isKling = model.includes("kling-video");
  const isVeo = model.includes("veo3.1");
  const payload: Record<string, unknown> = isKling
    ? {
        prompt,
        start_image_url: imageUrl,
        duration: "10",
        generate_audio: true,
        negative_prompt: "blur, distort, low quality, deformed hands, mutated fingers",
      }
    : isVeo
    ? {
        prompt,
        image_url: imageUrl,
        aspect_ratio: "9:16",
        duration: "8s",
        generate_audio: true,
      }
    : {
        prompt,
        image_url: imageUrl,
        aspect_ratio: "9:16",
        duration: "10",
        generate_audio: true,
      };

  const submitRes = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Key ${falKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const submitData = await submitRes.json();
  if (!submitRes.ok) {
    throw new Error(`Fal.ai Video (${model}) rejected: ${JSON.stringify(submitData).slice(0, 320)}`);
  }

  const requestId = String(submitData.request_id || "");
  const statusUrl: string =
    submitData.status_url || `https://queue.fal.run/${model}/requests/${requestId}/status`;
  const responseUrl: string =
    submitData.response_url || `https://queue.fal.run/${model}/requests/${requestId}`;

  // Poll up to ~200 seconds for 10s video rendering
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const stRes = await fetch(statusUrl, {
      headers: { Authorization: `Key ${falKey}` },
    });
    const stJson = await stRes.json();
    if (stJson.status === "COMPLETED") {
      const outRes = await fetch(responseUrl, {
        headers: { Authorization: `Key ${falKey}` },
      });
      const outJson = await outRes.json();
      const videoUrl =
        outJson?.video?.url || outJson?.output?.video?.url || outJson?.url;
      if (!videoUrl) {
        throw new Error(`No video URL in Fal.ai response: ${JSON.stringify(outJson).slice(0, 260)}`);
      }
      return { videoUrl: String(videoUrl), requestId };
    }
    if (stJson.status === "FAILED") {
      throw new Error(`Fal.ai Image-to-Video failed: ${JSON.stringify(stJson).slice(0, 320)}`);
    }
  }

  throw new Error("Fal.ai Image-to-Video still processing after 200s.");
}

/**
 * Massive E-Commerce Video — Stage 4 (Image-to-Video 10s via Fal.ai)
 * Enforces HARD guardrail: MAX 1 REGENERATE per video (`regenCount <= 1`).
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 400 });
  }
  const falKey = process.env.FAL_KEY?.trim();

  try {
    const body = await req.json();
    const { episodeId, prompt, videoModel } = body as {
      episodeId?: string;
      prompt?: string;
      videoModel?: UgcVideoModelId;
    };

    if (!episodeId) {
      return NextResponse.json({ error: "episodeId is required." }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: ep, error: epErr } = await sb
      .from("reels_queue")
      .select("*, clients(client_slug)")
      .eq("id", episodeId)
      .single();

    if (epErr || !ep) {
      return NextResponse.json({ error: "Episode not found." }, { status: 404 });
    }

    const epJson = (ep.episode_json || {}) as { ugc?: UgcProjectData };
    const ugc = epJson.ugc;
    if (!ugc || !ugc.anchorImageUrl) {
      return NextResponse.json(
        { error: "Generate Stage 3 (Text-to-Image Anchor Frame) dulu sebelum Image-to-Video." },
        { status: 400 }
      );
    }

    const maxRegens = typeof ugc.maxRegens === "number" ? ugc.maxRegens : 1;
    const alreadyGenerated = Boolean(ugc.videoGenerated || ep.video_url);
    const currentRegenCount = Number(ugc.regenCount || 0);

    // HARD GUARDRAIL: Max 1 Regenerate per video
    if (alreadyGenerated && currentRegenCount >= maxRegens) {
      return NextResponse.json(
        {
          error: `Batas Max ${maxRegens} Regenerate per video sudah tercapai (${currentRegenCount}/${maxRegens}). Buat video baru jika ingin konsep berbeda.`,
        },
        { status: 403 }
      );
    }

    const nextRegenCount = alreadyGenerated ? currentRegenCount + 1 : 0;
    const chosenModel: UgcVideoModelId =
      videoModel || ugc.videoModel || "fal-ai/kling-video/v2.6/pro/image-to-video";
    const finalPrompt = (prompt || ugc.storyboard?.imageToVideoPrompt || ep.title).trim();

    // Mark rendering immediately
    await sb
      .from("reels_queue")
      .update({
        status: "rendering",
        error_message: null,
        episode_json: {
          ...epJson,
          ugc: {
            ...ugc,
            videoModel: chosenModel,
            storyboard: ugc.storyboard
              ? { ...ugc.storyboard, imageToVideoPrompt: finalPrompt }
              : undefined,
          },
        },
        updated_at: new Date().toISOString(),
      })
      .eq("id", ep.id);

    // If FAL_KEY is not in Vercel env, dispatch seamlessly to GitHub Actions (which already has FAL_KEY!)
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
      const dispRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ghToken}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event_type: "ugc-massive-video",
          client_payload: {
            episode_row_id: ep.id,
            stage: "video",
            video_model: chosenModel,
          },
        }),
      });
      if (!dispRes.ok) {
        const txt = await dispRes.text();
        return NextResponse.json({ error: `GitHub dispatch failed: ${txt.slice(0, 200)}` }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        dispatched: true,
        regenCount: nextRegenCount,
        maxRegens,
        message: "Stage 4 dikirim ke GitHub Cloud Worker (Fal.ai). Video 10s akan otomatis muncul dalam ~2 menit!",
      });
    }

    const { videoUrl: falVideoUrl, requestId } = await callFalVideo(
      chosenModel,
      ugc.anchorImageUrl,
      finalPrompt,
      falKey
    );

    // Mirror finished 10s MP4 into permanent Supabase Storage so IG Reels can always fetch it
    let permanentVideoUrl = falVideoUrl;
    try {
      const vidResp = await fetch(falVideoUrl);
      if (vidResp.ok) {
        const buf = Buffer.from(await vidResp.arrayBuffer());
        const clientSlug = (ep.clients as { client_slug?: string } | null)?.client_slug || "ugc";
        const path = `${clientSlug}/${ep.episode_id}-v${nextRegenCount + 1}.mp4`;
        await sb.storage.createBucket("reels-videos", { public: true }).catch(() => {});
        const { error: upErr } = await sb.storage
          .from("reels-videos")
          .upload(path, buf, { contentType: "video/mp4", upsert: true });
        if (!upErr) {
          permanentVideoUrl = `${sb.storage.from("reels-videos").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
        }
      }
    } catch {
      // Keep Fal CDN URL as fallback
    }

    const nextUgc: UgcProjectData = {
      ...ugc,
      videoModel: chosenModel,
      videoGenerated: true,
      regenCount: nextRegenCount,
      maxRegens,
      lastFalRequestId: requestId,
      storyboard: ugc.storyboard
        ? { ...ugc.storyboard, imageToVideoPrompt: finalPrompt }
        : undefined,
    };

    const { data: updated, error: uErr } = await sb
      .from("reels_queue")
      .update({
        status: "ready",
        video_url: permanentVideoUrl,
        duration_seconds: chosenModel.includes("veo3.1") ? 8 : 10,
        platform_post_ids: {},
        error_message: null,
        episode_json: { ...epJson, ugc: nextUgc },
        updated_at: new Date().toISOString(),
      })
      .eq("id", ep.id)
      .select()
      .single();

    if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
    return NextResponse.json({
      ok: true,
      videoUrl: permanentVideoUrl,
      regenCount: nextRegenCount,
      maxRegens,
      episode: updated,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Image-to-Video generation failed.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
