import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { resolveVoiceProfile } from "@/lib/voice-profiles";

export const maxDuration = 30;
export const runtime = "nodejs";

function cleanIndonesianText(raw: string): string {
  return (raw || "")
    .replace(/→/g, " menjadi ")
    .replace(/—/g, ", ")
    .replace(/•/g, ", ")
    .replace(/\bUMKM\b/g, "U M K M")
    .replace(/\bCOD\b/g, "Ce O De")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

async function synthesizeViaFalGemini(
  text: string,
  geminiVoice: string,
  styleInstructions: string,
  falKey: string
): Promise<ArrayBuffer | null> {
  for (const endpoint of ["google/gemini-3.8-flash-tts", "fal-ai/gemini-tts"]) {
    try {
      const subRes = await fetch(`https://queue.fal.run/${endpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Key ${falKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: text,
          voice: geminiVoice,
          style_instructions: styleInstructions,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!subRes.ok) continue;
      const sub = (await subRes.json()) as {
        request_id?: string;
        status_url?: string;
        response_url?: string;
      };
      const reqId = sub.request_id || "";
      const statusUrl =
        sub.status_url || `https://queue.fal.run/${endpoint}/requests/${reqId}/status`;
      const responseUrl =
        sub.response_url || `https://queue.fal.run/${endpoint}/requests/${reqId}`;

      for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 1200));
        const stRes = await fetch(statusUrl, {
          headers: { Authorization: `Key ${falKey}` },
          signal: AbortSignal.timeout(8_000),
        });
        if (!stRes.ok) break;
        const st = (await stRes.json()) as { status?: string };
        if (st.status === "COMPLETED") {
          const outRes = await fetch(responseUrl, {
            headers: { Authorization: `Key ${falKey}` },
            signal: AbortSignal.timeout(10_000),
          });
          const out = (await outRes.json()) as {
            audio?: { url?: string };
            audio_url?: string;
          };
          const audioUrl = out.audio?.url || out.audio_url;
          if (audioUrl) {
            const dl = await fetch(audioUrl, { signal: AbortSignal.timeout(12_000) });
            if (dl.ok) return await dl.arrayBuffer();
          }
          break;
        }
        if (st.status === "FAILED") break;
      }
    } catch {
      // try next endpoint
    }
  }
  return null;
}

async function fetchPrebuiltGeminiSample(sampleKey: string): Promise<ArrayBuffer | null> {
  const sbUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  if (!sbUrl) return null;
  try {
    const cdnUrl = `${sbUrl}/storage/v1/object/public/reels-videos/voices/${sampleKey}.mp3`;
    const res = await fetch(cdnUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    });
    if (res.ok) {
      const buf = await res.arrayBuffer();
      if (buf.byteLength > 4000) return buf;
    }
  } catch {
    // fallback to live edge-tts
  }
  return null;
}

async function synthesizeViaEdgeIndonesian(
  text: string,
  edgeVoice: "id-ID-ArdiNeural" | "id-ID-GadisNeural",
  pitch: string,
  rate: string
): Promise<Buffer | null> {
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { pitch, rate });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const merged = Buffer.concat(chunks);
    return merged.byteLength > 1000 ? merged : null;
  } catch {
    return null;
  }
}

async function handleVoiceRequest(params: {
  text?: string;
  voice?: string;
  slug?: string;
  preferSample?: boolean;
}) {
  const profile = resolveVoiceProfile(params.voice);
  const text =
    cleanIndonesianText(params.text || "") ||
    profile.sampleLine ||
    "Halo, salam kenal! Aku siap bantu konten harianmu jadi makin viral.";
  const sampleKey =
    params.slug === "ruang-iman-mascot" && profile.geminiVoice === "Orus"
      ? "lumen"
      : profile.geminiVoice.toLowerCase();

  // 1. Live Google Gemini 3.8 Flash TTS (when FAL_KEY is available in Vercel env)
  const falKey = (process.env.FAL_KEY || "").trim();
  if (falKey && !params.preferSample) {
    const liveGemini = await synthesizeViaFalGemini(
      text,
      profile.geminiVoice,
      profile.geminiStylePrompt,
      falKey
    );
    if (liveGemini) {
      return new NextResponse(liveGemini, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
          "X-Voice-Engine": `google-gemini-live:${profile.geminiVoice}`,
        },
      });
    }
  }

  // 2. Authentic Pre-Built Google Gemini 3.8 Flash TTS Native Jakarta Indonesian Voice Sample (from Supabase CDN)
  const prebuiltGemini = await fetchPrebuiltGeminiSample(sampleKey);
  if (prebuiltGemini) {
    return new NextResponse(prebuiltGemini, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "X-Voice-Engine": `google-gemini-sample:${sampleKey}`,
      },
    });
  }

  // 3. Live Native Indonesian Neural Voice via Edge TTS (True Male id-ID-ArdiNeural / Female id-ID-GadisNeural)
  const edgeBuf = await synthesizeViaEdgeIndonesian(
    text,
    profile.edgeVoice,
    profile.edgePitch,
    profile.edgeRate
  );
  if (edgeBuf) {
    return new NextResponse(new Uint8Array(edgeBuf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "X-Voice-Engine": `edge-id-neural:${profile.edgeVoice}`,
      },
    });
  }

  return NextResponse.json(
    { error: "Voice synthesis temporarily unavailable. Please try again in a moment." },
    { status: 503 }
  );
}

/**
 * GET /api/planning/character-intro?text=...&voice=gemini:Puck&slug=...
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  return handleVoiceRequest({
    text: searchParams.get("text") || "",
    voice: searchParams.get("voice") || "gemini:Puck",
    slug: searchParams.get("slug") || "",
    preferSample: searchParams.get("mode") === "sample",
  });
}

/**
 * POST /api/planning/character-intro { text?, introLine?, voice, slug?, preferSample? }
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      introLine?: string;
      voice?: string;
      slug?: string;
      preferSample?: boolean;
    };
    return handleVoiceRequest({
      text: body.introLine || body.text || "",
      voice: body.voice || "gemini:Puck",
      slug: body.slug || "",
      preferSample: Boolean(body.preferSample),
    });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
