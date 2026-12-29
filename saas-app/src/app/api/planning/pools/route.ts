import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { createClaudeText, parseClaudeJson, recordClientAiUsage } from "@/lib/claude";
import { generateEpisodeWithClaude } from "@/lib/script-generator";
import {
  AccountBriefConfig,
  BrandKitJson,
  PlanningCharacter,
  TopicPoolItem,
  TopicScoreBreakdown,
  computeGrowthBlueprint,
  formatDateID,
} from "@/lib/studio-types";

export const maxDuration = 120;

interface LiveNewsHeadline {
  title: string;
  source: string;
  url: string;
  dateId: string; // DD/MM/YYYY
}

function decodeXml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchIndonesiaGoogleNews(keywords: string[]): Promise<LiveNewsHeadline[]> {
  const queries = keywords
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (queries.length === 0) return [];

  const results = await Promise.all(
    queries.map(async (q): Promise<LiveNewsHeadline[]> => {
      try {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
          q
        )}&hl=id&gl=ID&ceid=ID:id`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4000);
        const res = await fetch(url, {
          signal: ctrl.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; AutomationCartoonReels/1.0)" },
        });
        clearTimeout(timer);
        if (!res.ok) return [];
        const xml = await res.text();
        const items: LiveNewsHeadline[] = [];
        const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
        let m: RegExpExecArray | null;
        while ((m = itemRegex.exec(xml)) !== null && items.length < 6) {
          const block = m[1];
          const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
          const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || "";
          const pubRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || "";
          const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] || "";
          const cleanTitle = decodeXml(titleRaw).replace(/\s+-\s+[^-]+$/, "").trim();
          if (!cleanTitle) continue;
          items.push({
            title: cleanTitle,
            source: decodeXml(sourceRaw) || "Berita Indonesia",
            url: decodeXml(linkRaw),
            dateId: pubRaw ? formatDateID(new Date(pubRaw)) : formatDateID(new Date()),
          });
        }
        return items;
      } catch {
        return [];
      }
    })
  );

  const seen = new Set<string>();
  const merged: LiveNewsHeadline[] = [];
  for (const list of results) {
    for (const h of list) {
      const key = h.title.toLowerCase().slice(0, 50);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(h);
    }
  }
  return merged.slice(0, 15);
}

function normalizeScore(raw: Partial<TopicScoreBreakdown> | undefined): TopicScoreBreakdown {
  const clamp = (n: unknown, fallback = 78) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return fallback;
    return Math.max(0, Math.min(100, Math.round(v)));
  };
  const hookPower = clamp(raw?.hookPower, 80);
  const trendFreshness = clamp(raw?.trendFreshness, 78);
  const dopaminePotential = clamp(raw?.dopaminePotential, 80);
  const brandFit = clamp(raw?.brandFit, 82);
  const computedTotal = Math.round(
    hookPower * 0.3 + trendFreshness * 0.25 + dopaminePotential * 0.25 + brandFit * 0.2
  );
  const total = raw?.total != null ? clamp(raw.total, computedTotal) : computedTotal;
  const tier: "S" | "A" | "B" | "C" =
    total >= 90 ? "S" : total >= 80 ? "A" : total >= 70 ? "B" : "C";

  return {
    total,
    hookPower,
    trendFreshness,
    dopaminePotential,
    brandFit,
    tier,
    rationale: String(raw?.rationale || "Potensi retensi & relevansi tinggi untuk audiens akun ini.").slice(0, 180),
  };
}

/**
 * POST /api/planning/pools
 * Unified AI Planning Pool backend:
 *  - action: "research_topics" -> Live Indonesia News RSS + History/Evergreen synthesis + 4-axis Viral Scoring
 *  - action: "score_manual_topic" -> AI scores & polishes a manual title idea into the Topic Pool
 *  - action: "suggest_characters" -> AI proposes consistent Character Pool members tailored to account brief/mode
 *  - action: "bulk_generate" -> Turns 1..5 selected Topic Pool titles into Step 2 scripts using active Character Pool!
 */
export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase belum dikonfigurasi." }, { status: 400 });
  }
  const body = await req.json();
  const { clientId, action } = body as { clientId?: string; action?: string };
  if (!clientId || !action) {
    return NextResponse.json({ error: "clientId dan action wajib diisi." }, { status: 400 });
  }

  const sb = getSupabaseAdmin();
  const { data: client, error: cErr } = await sb
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();
  if (cErr || !client) {
    return NextResponse.json({ error: "Workspace tidak ditemukan." }, { status: 404 });
  }

  const bk: BrandKitJson = (client.brand_kit || {}) as BrandKitJson;
  const bp = computeGrowthBlueprint(bk.growthGoal || {});
  const briefCfg: AccountBriefConfig = {
    brief: body.accountBrief?.brief ?? bk.accountBrief?.brief ?? client.niche ?? "",
    newsKeywords:
      body.accountBrief?.newsKeywords ??
      bk.accountBrief?.newsKeywords ??
      `${client.niche || client.name} Indonesia`,
    includeIndonesiaNews:
      body.accountBrief?.includeIndonesiaNews ?? bk.accountBrief?.includeIndonesiaNews ?? true,
    includeHistoryEvergreen:
      body.accountBrief?.includeHistoryEvergreen ?? bk.accountBrief?.includeHistoryEvergreen ?? true,
    regionFocus: body.accountBrief?.regionFocus ?? bk.accountBrief?.regionFocus ?? "Indonesia",
    tone:
      body.accountBrief?.tone ??
      bk.accountBrief?.tone ??
      "Edukatif, cepat, plot twist kuat, mudah dipahami audiens Indonesia",
  };

  // === 1. RESEARCH TOPICS (LIVE INDONESIA NEWS + HISTORY / EVERGREEN + SCORING) ===
  if (action === "research_topics") {
    const keywordList = briefCfg.newsKeywords
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const liveNews = briefCfg.includeIndonesiaNews
      ? await fetchIndonesiaGoogleNews(
          keywordList.length > 0 ? keywordList : [client.niche || client.name]
        )
      : [];

    const todayStr = formatDateID(new Date());
    const newsBlock =
      liveNews.length > 0
        ? liveNews
            .map((h, i) => `${i + 1}. [${h.dateId} | ${h.source}] ${h.title}`)
            .join("\n")
        : "Tidak ada headline RSS spesifik — gunakan isu aktual terkini & sejarah nyata yang terverifikasi.";

    const existingTitles = (bk.topicPool || [])
      .slice(0, 15)
      .map((t) => `- ${t.title}`)
      .join("\n");

    const system = `You are a Chief Indonesian Viral Content Strategist & News Researcher.
Return ONLY valid compact JSON (no markdown fences, no commentary, never use unescaped double quotes inside string values).
Write strictly in natural Indonesian. Use Rp + comma thousands (e.g. Rp500,000) for money, and DD/MM/YYYY for dates.`;

    const userPrompt = `Today (WIB): ${todayStr}
Workspace: ${client.name} (${client.handle}) | Niche: ${client.niche}
Account Brief: ${briefCfg.brief}
Pillars: ${(client.pillars || []).join(", ") || "EDUKASI, BERITA, CERITA"}
Target Goal (Step 0): ${bp.goal.targetValue.toLocaleString("en-US")} ${bp.meta.label} (${bp.strategyMode})
Format Mode: ${bk.videoFormatMode || "motion-graphic"} | Tone: ${briefCfg.tone}

LIVE INDONESIA NEWS HEADLINES FETCHED RIGHT NOW (${liveNews.length} articles):
${newsBlock}

${existingTitles ? `ALREADY IN POOL (DO NOT DUPLICATE):\n${existingTitles}\n` : ""}
TASK:
Create 8 crisp, high-retention content title ideas for this account's Topic Pool:
${briefCfg.includeIndonesiaNews && liveNews.length > 0 ? "- 4 topics based directly on the LIVE INDONESIA NEWS headlines above (set sourceType=\"indonesia-news\" and newsIndex=1..N matching the headline number above!)" : "- 4 topics on current trending Indonesian issues (sourceType=\"indonesia-news\")"}
${briefCfg.includeHistoryEvergreen ? "- 4 topics on iconic Indonesian history / behind-the-scenes archive / evergreen viral angles matching the Account Brief (set sourceType=\"history-archive\" or \"evergreen-viral\")" : "- 4 high-leverage evergreen viral angles (sourceType=\"evergreen-viral\")"}

Score EVERY topic honestly & critically (0-100) across 4 dimensions (differentiate S-tier 90-96, A-tier 80-89, B-tier 72-79):
- hookPower, trendFreshness, dopaminePotential, brandFit
Keep factSummary and rationale concise (max 18 words each).

Return ONLY JSON:
{"topics":[{"title":"...","hookIdea":"...","pillar":"...","sourceType":"indonesia-news","newsIndex":1,"sourceName":"...","sourceDate":"${todayStr}","factSummary":"...","score":{"hookPower":92,"trendFreshness":95,"dopaminePotential":88,"brandFit":94,"rationale":"..."}}]}`;

    try {
      const { text, model, usage } = await createClaudeText({
        system,
        userPrompt,
        maxTokens: 3200,
        timeoutMs: 45_000,
        preferFast: true,
      });
      await recordClientAiUsage(client.id, "topic_pool_research", model, usage);

      const parsed = parseClaudeJson<{ topics?: Array<Record<string, unknown>> }>(text);
      const nowIso = new Date().toISOString();
      const created: TopicPoolItem[] = (parsed.topics || []).map((raw, idx) => {
        const st = String(raw.sourceType || "evergreen-viral");
        const sourceType: TopicPoolItem["sourceType"] =
          st === "indonesia-news" || st === "history-archive" || st === "evergreen-viral"
            ? st
            : "evergreen-viral";
        const nIdx = Number(raw.newsIndex);
        const matchedNews =
          Number.isInteger(nIdx) && nIdx >= 1 && nIdx <= liveNews.length
            ? liveNews[nIdx - 1]
            : undefined;
        return {
          id: `tp-${Date.now()}-${idx}`,
          title: String(raw.title || "Ide Konten Baru").trim(),
          hookIdea: String(raw.hookIdea || "").trim(),
          pillar: String(raw.pillar || client.pillars?.[0] || "EDUKASI").trim(),
          sourceType,
          sourceName: matchedNews?.source || (raw.sourceName ? String(raw.sourceName) : undefined),
          sourceUrl: matchedNews?.url || (raw.sourceUrl ? String(raw.sourceUrl) : undefined),
          sourceDate: matchedNews?.dateId || (raw.sourceDate ? String(raw.sourceDate) : todayStr),
          factSummary: String(raw.factSummary || "").trim(),
          score: normalizeScore(raw.score as Partial<TopicScoreBreakdown>),
          status: "pool",
          createdAt: nowIso,
        };
      });

      const prevPool = Array.isArray(bk.topicPool) ? bk.topicPool : [];
      const seenTitles = new Set(prevPool.map((p) => p.title.toLowerCase()));
      const merged = [
        ...created.filter((c) => !seenTitles.has(c.title.toLowerCase())),
        ...prevPool,
      ]
        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
        .slice(0, 60);

      const nextBrandKit: BrandKitJson = {
        ...bk,
        accountBrief: briefCfg,
        topicPool: merged,
      };
      await sb.from("clients").update({ brand_kit: nextBrandKit }).eq("id", client.id);

      return NextResponse.json({
        topicPool: merged,
        addedCount: created.length,
        liveNewsCount: liveNews.length,
        model,
        usage,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal riset topic pool";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  // === 2. SCORE MANUAL TOPIC ===
  if (action === "score_manual_topic") {
    const manualTitle = String(body.title || "").trim();
    const manualFact = String(body.factSummary || "").trim();
    const manualPillar = String(body.pillar || client.pillars?.[0] || "EDUKASI").trim();
    if (!manualTitle) {
      return NextResponse.json({ error: "Judul konten wajib diisi." }, { status: 400 });
    }

    try {
      const { text, model, usage } = await createClaudeText({
        system:
          "You are an Indonesian short-form viral content analyst. Return ONLY valid compact JSON (no markdown).",
        userPrompt: `Account: ${client.name} | Niche: ${client.niche} | Brief: ${briefCfg.brief}
Goal: ${bp.goal.targetValue.toLocaleString("en-US")} ${bp.meta.label}
Manual Title Idea: "${manualTitle}"
Notes: "${manualFact || "-"}"

Evaluate this title critically (0-100 each) and write a sharper 3-second Indonesian hookIdea:
{"hookIdea":"...","factSummary":"...","score":{"hookPower":85,"trendFreshness":78,"dopaminePotential":84,"brandFit":90,"rationale":"1-sentence Indonesian feedback"}}`,
        maxTokens: 600,
        timeoutMs: 25_000,
        preferFast: true,
      });
      await recordClientAiUsage(client.id, "topic_score_manual", model, usage);

      const parsed = parseClaudeJson<{
        hookIdea?: string;
        factSummary?: string;
        score?: Partial<TopicScoreBreakdown>;
      }>(text);

      const item: TopicPoolItem = {
        id: `tp-manual-${Date.now()}`,
        title: manualTitle,
        hookIdea: parsed.hookIdea || manualTitle,
        pillar: manualPillar,
        sourceType: "manual",
        sourceName: "Ide Manual",
        sourceDate: formatDateID(new Date()),
        factSummary: manualFact || parsed.factSummary || "",
        score: normalizeScore(parsed.score),
        status: "pool",
        createdAt: new Date().toISOString(),
      };

      const prevPool = Array.isArray(bk.topicPool) ? bk.topicPool : [];
      const merged = [item, ...prevPool]
        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
        .slice(0, 60);

      await sb
        .from("clients")
        .update({ brand_kit: { ...bk, accountBrief: briefCfg, topicPool: merged } })
        .eq("id", client.id);

      return NextResponse.json({ topicPool: merged, item, model, usage });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menilai judul";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  // === 3. AI SUGGEST CONSISTENT CHARACTER POOL ===
  if (action === "suggest_characters") {
    const mode = bk.videoFormatMode || "motion-graphic";
    try {
      const { text, model, usage } = await createClaudeText({
        system:
          "You are a Creative Director designing a memorable, consistent character cast for an Indonesian short-form brand channel. Return ONLY valid JSON (no markdown).",
        userPrompt: `Account: ${client.name} (${client.handle})
Niche: ${client.niche}
Brief: ${briefCfg.brief}
Format Mode: ${mode} (${mode === "cartoon-conversation" ? "MUST include 1 Main Human role='host' + 1 Cute Icon/Mascot role='icon' + 1 optional co-host/customer" : "Include 1 Main Host role='host' + 1 Cute Icon/Sidekick role='icon' + 1 Relatable Customer/Audience role='customer'"})

Design 3 consistent reusable characters in Indonesian so every episode feels recognizable and builds loyal followers.
For EACH character, also write a catchy 5-second Indonesian introduction line ("introLine", max 16 words, e.g. "Halo, aku Mas Digi! Host utama UMKM Menuju Digital, siap bongkar rahasia cuan tiap hari!").
Return ONLY JSON:
{"characters":[{"name":"...","role":"host","emoji":"🧑‍💻","voice":"id-ID-ArdiNeural","visualSignature":"Consistent appearance, outfit, glasses, props, brand colors","personality":"Speaking vibe, catchphrase, attitude","introLine":"Halo, aku ...","isMain":true,"active":true}]}
Allowed roles: "host","icon","co-host","customer","antagonist","figuran".
Allowed voices: "id-ID-ArdiNeural" (Pria Jakarta) or "id-ID-GadisNeural" (Wanita Jakarta). Make host & icon have DIFFERENT voices! Set isMain=true on the FIRST main character only.`,
        maxTokens: 1300,
        timeoutMs: 30_000,
        preferFast: true,
      });
      await recordClientAiUsage(client.id, "character_pool_suggest", model, usage);

      const parsed = parseClaudeJson<{ characters?: Array<Record<string, unknown>> }>(text);
      const prevChars = Array.isArray(bk.characterPool) ? bk.characterPool : [];
      const alreadyHasMain = prevChars.some((p) => p.isMain);
      const suggested: PlanningCharacter[] = (parsed.characters || []).map((c, idx) => {
        const rawRole = String(c.role || "host");
        const role: PlanningCharacter["role"] =
          rawRole === "icon" ||
          rawRole === "co-host" ||
          rawRole === "customer" ||
          rawRole === "antagonist" ||
          rawRole === "figuran"
            ? rawRole
            : "host";
        const voice: PlanningCharacter["voice"] =
          String(c.voice || "").includes("Gadis") ? "id-ID-GadisNeural" : "id-ID-ArdiNeural";
        const nameStr = String(c.name || `Karakter ${idx + 1}`).trim();
        return {
          id: `char-${Date.now()}-${idx}`,
          name: nameStr,
          role,
          emoji: String(c.emoji || (role === "icon" ? "✨" : "🧑‍💻")),
          voice,
          visualSignature: String(c.visualSignature || "").trim(),
          personality: String(c.personality || "").trim(),
          introLine: String(
            c.introLine ||
              `Halo, saya ${nameStr}! Siap menemani konten ${client.name} biar makin seru dan gampang dipahami.`
          ).trim(),
          isMain: !alreadyHasMain && idx === 0,
          active: idx < 2,
        };
      });

      const merged = [...prevChars, ...suggested].slice(0, 12);

      await sb
        .from("clients")
        .update({ brand_kit: { ...bk, accountBrief: briefCfg, characterPool: merged } })
        .eq("id", client.id);

      return NextResponse.json({ characterPool: merged, addedCount: suggested.length, model, usage });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat saran karakter";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  // === 4. BULK GENERATE MANY CONTENTS FROM SELECTED TOPIC POOL TITLES ===
  if (action === "bulk_generate") {
    const topicIds: string[] = Array.isArray(body.topicIds) ? body.topicIds.slice(0, 5) : [];
    const pool = Array.isArray(bk.topicPool) ? bk.topicPool : [];
    const selected = pool.filter((t) => topicIds.includes(t.id));
    if (selected.length === 0) {
      return NextResponse.json({ error: "Pilih minimal 1 judul dari Topic Pool." }, { status: 400 });
    }

    const activeChars = (bk.characterPool || []).filter((c) => c.active);
    const createdEpisodes: Array<{ id: string; title: string; topicId: string }> = [];
    const errors: string[] = [];

    for (const item of selected) {
      try {
        const epSlug = `ep-${Date.now().toString().slice(-6)}-${item.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 22)}`;

        const topicPrompt = `${item.title}${item.hookIdea ? ` | Opening Hook: ${item.hookIdea}` : ""}`;
        const sourceCtx = [
          item.sourceName ? `Source: ${item.sourceName} (${item.sourceDate || ""})` : "",
          item.factSummary ? `Verified Context: ${item.factSummary}` : "",
        ]
          .filter(Boolean)
          .join(" | ");

        const generated = await generateEpisodeWithClaude({
          clientSlug: client.client_slug,
          clientName: client.name,
          handle: client.handle,
          niche: client.niche,
          pillar: item.pillar || client.pillars?.[0] || "EDUKASI",
          topic: topicPrompt,
          episodeId: epSlug,
          videoFormatMode: bk.videoFormatMode,
          stylePreset: bk.stylePreset,
          styleNotes: bk.styleNotes,
          accountBrief: briefCfg.brief,
          characterPool: activeChars,
          sourceContext: sourceCtx || undefined,
          growthGoal: bk.growthGoal,
        });

        const { _aiMeta, ...episodePayload } = generated;
        if (_aiMeta) {
          await recordClientAiUsage(client.id, "bulk_pool_script", _aiMeta.model, _aiMeta.usage);
        }

        const { data: saved, error: insErr } = await sb
          .from("reels_queue")
          .insert({
            client_id: client.id,
            episode_id: epSlug,
            pillar: item.pillar || client.pillars?.[0] || "EDUKASI",
            title: episodePayload.title || item.title,
            hook_text: episodePayload.hookText || item.hookIdea || item.title,
            caption: episodePayload.socialCaption || "",
            episode_json: episodePayload,
            status: "draft",
          })
          .select("id, title")
          .single();

        if (insErr) {
          errors.push(`${item.title}: ${insErr.message}`);
        } else if (saved) {
          createdEpisodes.push({ id: saved.id, title: saved.title, topicId: item.id });
        }
      } catch (e) {
        errors.push(`${item.title}: ${e instanceof Error ? e.message : "error"}`);
      }
    }

    // Mark successfully drafted topics as "queued"
    const draftedIds = new Set(createdEpisodes.map((e) => e.topicId));
    const updatedPool: TopicPoolItem[] = pool.map((t) =>
      draftedIds.has(t.id) ? { ...t, status: "queued" } : t
    );
    await sb
      .from("clients")
      .update({ brand_kit: { ...bk, topicPool: updatedPool } })
      .eq("id", client.id);

    return NextResponse.json({
      created: createdEpisodes,
      errors,
      topicPool: updatedPool,
    });
  }

  return NextResponse.json({ error: `Action "${action}" tidak dikenal.` }, { status: 400 });
}
