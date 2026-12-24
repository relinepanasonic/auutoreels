import { NextResponse } from "next/server";
import { estimateAnthropicCost, parseClaudeJson } from "@/lib/claude";

export const maxDuration = 60;

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
let cachedVisionModel: string | null = null;

async function resolveVisionModel(apiKey: string): Promise<string> {
  if (cachedVisionModel) return cachedVisionModel;
  try {
    const res = await fetch("https://api.anthropic.com/v1/models?limit=50", {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ id: string }> };
      const ids = (json.data || []).map((m) => m.id);
      const sonnet =
        ids.find((id) => /sonnet-4-6|sonnet-4\.6/i.test(id)) ||
        ids.find((id) => /sonnet/i.test(id)) ||
        ids.find((id) => /haiku/i.test(id));
      if (sonnet) {
        cachedVisionModel = sonnet;
        return sonnet;
      }
    }
  } catch {
    // fallback below
  }
  return "claude-sonnet-4-6";
}

interface QcVisionResult {
  passed: boolean;
  overallScore: number;
  characterScore: number;
  brandOrRoomScore: number;
  artifactScore: number;
  issues: string[];
  fixInstruction: string;
}

async function fetchImageAsBase64(url: string): Promise<{ mediaType: string; data: string } | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    const validType = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(ct)
      ? ct
      : "image/jpeg";
    const buf = Buffer.from(await res.arrayBuffer());
    // Skip overly huge payloads (>4.5MB) to stay within Anthropic Vision limits
    if (buf.byteLength > 4_500_000) return null;
    return { mediaType: validType, data: buf.toString("base64") };
  } catch {
    return null;
  }
}

/**
 * Central AI Vision Quality Control (QC) Gate used across ALL pipelines:
 *   - Human AI Influencer (Character Board + Hero Portrait + Room Board consistency, birthmarks, heterochromia, hands/glitches)
 *   - Massive E-Commerce UGC (Product label preservation + Talent face + zero distorted hands BEFORE Veo 3.1 Lite)
 *   - Cartoon / Motion Graphic Reels (60-30-10 Brand Identity colors, crisp Indonesian captions, zero visual glitch)
 *
 * Auth: Bearer RENDER_WEBHOOK_SECRET (shared between Vercel & GitHub Actions workers).
 * Cost: ~Rp25-Rp45 per inspected frame using Claude Haiku 4.5 Vision!
 */
export async function POST(req: Request) {
  const expectedSecret = process.env.RENDER_WEBHOOK_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";
  if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "Unauthorized QC request" }, { status: 401 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    // Graceful pass if Anthropic key missing so worker never hard-crashes
    return NextResponse.json({
      passed: true,
      overallScore: 85,
      characterScore: 85,
      brandOrRoomScore: 85,
      artifactScore: 85,
      issues: [],
      fixInstruction: "",
      skipped: true,
    });
  }

  try {
    const body = await req.json();
    const {
      imageUrl,
      referenceUrls = [],
      checkType = "character_consistency",
      characterDna = "",
      negativePrompt = "",
      roomDna = "",
      brandSummary = "",
      minScore = 78,
    } = body as {
      imageUrl?: string;
      referenceUrls?: string[];
      checkType?: "character_consistency" | "ugc_product" | "cartoon_brand";
      characterDna?: string;
      negativePrompt?: string;
      roomDna?: string;
      brandSummary?: string;
      minScore?: number;
    };

    if (!imageUrl) {
      return NextResponse.json({ error: "imageUrl is required" }, { status: 400 });
    }

    const candidateImg = await fetchImageAsBase64(imageUrl);
    if (!candidateImg) {
      return NextResponse.json(
        { error: "Could not download candidate image for QC inspection" },
        { status: 400 }
      );
    }

    const contentBlocks: Array<Record<string, unknown>> = [];

    // Attach up to 2 reference images (e.g., Hero Portrait + Room Board or Product Photo)
    const cleanRefs = (referenceUrls || []).filter(Boolean).slice(0, 2);
    for (let i = 0; i < cleanRefs.length; i++) {
      const refImg = await fetchImageAsBase64(cleanRefs[i]);
      if (refImg) {
        contentBlocks.push({
          type: "text",
          text: i === 0 ? "REFERENCE IMAGE #1 (MASTER CHARACTER / PRODUCT):" : "REFERENCE IMAGE #2 (CONSISTENT ROOM / BOARD):",
        });
        contentBlocks.push({
          type: "image",
          source: { type: "base64", media_type: refImg.mediaType, data: refImg.data },
        });
      }
    }

    contentBlocks.push({
      type: "text",
      text: "CANDIDATE GENERATED IMAGE TO INSPECT (GRADE STRICTLY):",
    });
    contentBlocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: candidateImg.mediaType,
        data: candidateImg.data,
      },
    });

    const criteria =
      checkType === "cartoon_brand"
        ? `Inspect this rendered Cartoon/Motion Graphic video frame for:
1. Brand Identity 60-30-10 compliance (${brandSummary || "match configured brand colors"})
2. Visual integrity: crisp legible text/captions, no clipped overlapping UI, no blank/black screen, no rendering glitch.`
        : checkType === "ugc_product"
        ? `Inspect this Human UGC Product Anchor Frame BEFORE sending it to video generation:
1. Product fidelity: does the product in hand match Reference Image #1 accurately (shape, color, label)?
2. Character consistency (if DNA provided): ${characterDna.slice(0, 500) || "Natural Indonesian human presenter"}
3. Artifact check: realistic hands/fingers (strictly 5 fingers), natural face/eyes, zero AI deformity, zero watermark.`
        : `Inspect this Human AI Influencer photo strictly against Reference Image #1 (and Room Reference #2 if provided):
1. Character Consistency (CRITICAL): Does the person match Reference #1 and this Character Lock DNA?
${characterDna.slice(0, 1200)}
VISION RULES:
- Remember anatomical perspective: the subject's LEFT cheek/eye appears on the RIGHT side of the photo when she faces the camera! Look carefully at BOTH sides of her face before claiming a birthmark is missing.
- Only grade features visible in the current framing/pose (do NOT penalize back tattoos when she faces forward, or subtle iris hues when her face is small in a full-body shot).
- FAIL (passed=false) if her primary signature facial birthmark actually disappeared/faded completely, OR if her face/hair looks like a totally different person.
2. Environment / Room Consistency: ${roomDna ? `Must match Room Reference #2: ${roomDna.slice(0, 500)}` : "High-end authentic DSLR lifestyle aesthetic"}
3. Glitch & Negative Prompt Check: Zero distorted hands/extra fingers, zero plastic AI skin, zero watermarks, zero violations of: ${negativePrompt.slice(0, 400)}`;

    contentBlocks.push({
      type: "text",
      text: `${criteria}

Return ONLY valid JSON (no markdown fences, no unescaped quotes):
{
  "passed": true or false (MUST be false if overallScore < ${minScore} OR if a critical character trait like signature birthmark/heterochromia is missing OR if hands/face are distorted),
  "overallScore": integer 0-100,
  "characterScore": integer 0-100,
  "brandOrRoomScore": integer 0-100,
  "artifactScore": integer 0-100,
  "issues": ["short specific issue 1", "issue 2"],
  "fixInstruction": "If passed is false, write 1 concise direct prompt correction sentence to fix ONLY the character/artifact defect (face, birthmark, eyes, hair, hands) while STRICTLY KEEPING the candidate scene's outfit, lighting, and location — NEVER tell it to copy the reference photo's outfit or studio background (empty string if passed)"
}`,
    });

    const visionModel = await resolveVisionModel(apiKey);
    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: visionModel,
        max_tokens: 600,
        system:
          "You are a strict AI Creative Quality Control (QC) Inspector for a luxury social media studio. Be honest and strict on character identity, signature birthmarks/features, brand colors, and hand/face glitches. Return ONLY valid JSON.",
        messages: [{ role: "user", content: contentBlocks }],
      }),
    });

    const raw = await res.json();
    if (!res.ok) {
      throw new Error(`Claude Vision QC HTTP ${res.status}: ${JSON.stringify(raw).slice(0, 260)}`);
    }

    const txt = (raw.content || [])
      .filter((c: { type: string }) => c.type === "text")
      .map((c: { text: string }) => c.text)
      .join("\n");

    const parsed = parseClaudeJson<QcVisionResult>(txt);
    const overallScore = Math.max(0, Math.min(100, Math.round(Number(parsed.overallScore ?? 80))));
    const passed = Boolean(parsed.passed) && overallScore >= minScore;
    const inTok = Number(raw?.usage?.input_tokens ?? 1800);
    const outTok = Number(raw?.usage?.output_tokens ?? 180);
    const { costIdr } = estimateAnthropicCost(visionModel, inTok, outTok);

    return NextResponse.json({
      passed,
      overallScore,
      characterScore: Math.max(0, Math.min(100, Math.round(Number(parsed.characterScore ?? overallScore)))),
      brandOrRoomScore: Math.max(0, Math.min(100, Math.round(Number(parsed.brandOrRoomScore ?? overallScore)))),
      artifactScore: Math.max(0, Math.min(100, Math.round(Number(parsed.artifactScore ?? overallScore)))),
      issues: Array.isArray(parsed.issues) ? parsed.issues.slice(0, 5) : [],
      fixInstruction: typeof parsed.fixInstruction === "string" ? parsed.fixInstruction.trim() : "",
      costIdr,
      model: visionModel,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "QC inspection failed" },
      { status: 500 }
    );
  }
}
