import { NextResponse } from "next/server";
import { createClaudeText, parseClaudeJson } from "@/lib/claude";

export const maxDuration = 60;

export async function GET() {
  const t0 = Date.now();
  try {
    const { text, model, durationMs } = await createClaudeText({
      userPrompt: 'Return ONLY valid JSON: {"ok": true, "greeting": "Halo UMKM!"}',
      maxTokens: 128,
      timeoutMs: 15_000,
    });
    const parsed = parseClaudeJson(text);
    return NextResponse.json({
      ok: true,
      model,
      durationMs,
      totalMs: Date.now() - t0,
      parsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        totalMs: Date.now() - t0,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
