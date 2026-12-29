import { NextResponse } from "next/server";

export const maxDuration = 30;

/**
 * GET /api/planning/character-intro?text=...&voice=...
 * Streams a crisp ~5-second Indonesian MP3 introduction audio for any Character Pool member.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawText = (searchParams.get("text") || "").trim();
  const text = rawText.slice(0, 190) || "Halo, salam kenal! Aku siap bantu konten harianmu jadi makin viral.";

  try {
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=id&q=${encodeURIComponent(
      text
    )}`;
    const res = await fetch(ttsUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: `TTS upstream ${res.status}` }, { status: 502 });
    }

    const audioBuf = await res.arrayBuffer();
    return new NextResponse(audioBuf, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Audio intro error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
