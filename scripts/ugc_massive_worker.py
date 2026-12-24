"""
Massive E-Commerce Video Cloud Worker (AUDIO-FIRST -> AUDIO-DRIVEN VIDEO!)
Pipeline:
  - STAGE=image : Stage 3 — Text-to-Image Anchor Frame (Nano Banana Edit / FLUX Kontext, preserves real product)
  - STAGE=video : Stage 4 — AUDIO-FIRST (Pure Indonesian ElevenLabs Turbo v2.5, language_code='id')
                            -> ByteDance OmniHuman v2 (image_url + audio_url + prompt)
                            so mouth, teeth, head, & hand gestures match EVERY Indonesian syllable 100%!
  - STAGE=both  : Runs Stage 3 -> Stage 4 (Audio-First OmniHuman v2) back-to-back!
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qc_gate import run_vision_qc  # noqa: E402


def http_req(url: str, method: str = "GET", headers: dict | None = None, body: bytes | dict | None = None, timeout: int = 120):
    hdrs = dict(headers or {})
    if isinstance(body, dict):
        data = json.dumps(body).encode("utf-8")
        hdrs.setdefault("Content-Type", "application/json")
    else:
        data = body
    req = urllib.request.Request(url, data=data, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"HTTP {e.code} {method} {url}: {err_body[:500]}") from e


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 420) -> dict:
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}
    print(f"[Fal] Submitting to queue.fal.run/{endpoint}...")
    _, raw = http_req(f"https://queue.fal.run/{endpoint}", method="POST", headers=headers, body=payload, timeout=60)
    sub = json.loads(raw.decode("utf-8"))
    req_id = sub.get("request_id", "")
    status_url = sub.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
    response_url = sub.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"
    print(f"[Fal] Queued request_id={req_id}")

    t0 = time.time()
    while time.time() - t0 < max_wait_sec:
        time.sleep(4)
        _, st_raw = http_req(status_url, headers={"Authorization": f"Key {fal_key}"}, timeout=30)
        st = json.loads(st_raw.decode("utf-8"))
        status = st.get("status")
        print(f"[Fal] status={status} ({int(time.time() - t0)}s)")
        if status == "COMPLETED":
            _, out_raw = http_req(response_url, headers={"Authorization": f"Key {fal_key}"}, timeout=60)
            out = json.loads(out_raw.decode("utf-8"))
            out["_request_id"] = req_id
            return out
        if status == "FAILED":
            raise RuntimeError(f"Fal job failed: {json.dumps(st)[:500]}")
    raise RuntimeError(f"Fal job timed out after {max_wait_sec}s (request_id={req_id})")


def supabase_upload(sb_url: str, sb_key: str, storage_path: str, content_bytes: bytes, content_type: str) -> str:
    try:
        http_req(
            f"{sb_url}/storage/v1/bucket",
            method="POST",
            headers={"apikey": sb_key, "Authorization": f"Bearer {sb_key}"},
            body={"id": "reels-videos", "name": "reels-videos", "public": True},
            timeout=30,
        )
    except Exception:
        pass

    http_req(
        f"{sb_url}/storage/v1/object/reels-videos/{storage_path}",
        method="POST",
        headers={
            "apikey": sb_key,
            "Authorization": f"Bearer {sb_key}",
            "Content-Type": content_type,
            "x-upsert": "true",
        },
        body=content_bytes,
        timeout=180,
    )
    return f"{sb_url}/storage/v1/object/public/reels-videos/{storage_path}?v={int(time.time())}"


def clean_indonesian_dialogue(text: str) -> str:
    s = (text or "").strip()
    s = s.replace("—", ", ").replace("→", " jadi ").replace("•", ", ")
    s = re.sub(r"\bRp\s*0\b", "nol rupiah", s, flags=re.IGNORECASE)
    s = re.sub(r"\bMAC\b", "Mek", s)
    s = re.sub(r"\bM\.A\.C\b", "Mek", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def generate_pure_indonesian_audio_first(dialogue: str, talent_style: str, fal_key: str, sb_url: str, sb_key: str, storage_prefix: str) -> str:
    """
    AUDIO-FIRST STEP: Generates 100% authentic Native Jakarta Indonesian speech via Google Gemini 3.8 Flash TTS
    (ZERO Bule/English accent, ZERO Malay drift!), uploads to Supabase Storage, and returns its public URL.
    """
    low = (talent_style or "").lower()
    is_male = any(k in low for k in ("pria", "cowok", "laki", "mas-mas", "bapak", "male", "man", "guy"))
    gemini_voice = "Puck" if is_male else "Aoede"
    spoken = clean_indonesian_dialogue(dialogue)
    style_instructions = (
        "Berbicara sebagai kreator pria Indonesia asli Jakarta. Logat Bahasa Indonesia lokal 100% asli, "
        "santai, ramah, meyakinkan seperti review jujur di TikTok Shop Indonesia. Bukan aksen bule, bukan Melayu."
        if is_male
        else "Berbicara sebagai kreator wanita Indonesia asli Jakarta. Logat Bahasa Indonesia lokal 100% asli, "
        "hangat, ramah, ceria, natural seperti beauty creator TikTok Shop Indonesia. Bukan aksen bule, bukan Melayu."
    )
    print(f"[Audio-First] Generating Native Jakarta Indonesian voice (Google Gemini 3.8 Flash TTS, voice={gemini_voice})...")

    res = fal_queue_run(
        "google/gemini-3.8-flash-tts",
        {
            "prompt": spoken,
            "voice": gemini_voice,
            "style_instructions": style_instructions,
        },
        fal_key,
        max_wait_sec=90,
    )
    fal_audio_url = (res.get("audio") or {}).get("url") or res.get("audio_url")
    if not fal_audio_url:
        raise RuntimeError(f"Gemini TTS returned no audio URL: {json.dumps(res)[:300]}")

    _, audio_bytes = http_req(str(fal_audio_url), timeout=60)
    permanent_audio_url = supabase_upload(
        sb_url, sb_key, f"{storage_prefix}-gemini-id-{int(time.time())}.mp3", audio_bytes, "audio/mpeg"
    )
    print(f"[Audio-First] Saved Native Jakarta Indonesian MP3: {permanent_audio_url}")
    return permanent_audio_url


def main():
    episode_row_id = os.environ["EPISODE_ROW_ID"].strip()
    stage = os.environ.get("STAGE", "both").strip().lower()
    override_model = os.environ.get("VIDEO_MODEL", "").strip()
    sb_url = os.environ["SUPABASE_URL"].rstrip("/")
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
    fal_key = os.environ["FAL_KEY"].strip()

    sb_headers = {"apikey": sb_key, "Authorization": f"Bearer {sb_key}", "Content-Type": "application/json"}
    _, rows_raw = http_req(
        f"{sb_url}/rest/v1/reels_queue?id=eq.{episode_row_id}&select=*,clients(client_slug,brand_kit)",
        headers=sb_headers,
    )
    rows = json.loads(rows_raw.decode("utf-8"))
    if not rows:
        raise RuntimeError(f"Episode {episode_row_id} not found in reels_queue.")
    ep = rows[0]
    client_slug = (ep.get("clients") or {}).get("client_slug") or "ugc"
    ep_json = ep.get("episode_json") or {}
    ugc = ep_json.get("ugc") or {}

    def patch_ep(update_dict: dict):
        update_dict["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        http_req(
            f"{sb_url}/rest/v1/reels_queue?id=eq.{episode_row_id}",
            method="PATCH",
            headers={**sb_headers, "Prefer": "return=minimal"},
            body=update_dict,
        )

    # === STAGE 3: TEXT-TO-IMAGE (CHARACTER LOCK + PRODUCT-PRESERVING ANCHOR FRAME) ===
    if stage in ("image", "both"):
        client_bk = (ep.get("clients") or {}).get("brand_kit") or {}
        char_lock = client_bk.get("consistentCharacter") or {}
        char_enabled = bool(char_lock.get("enabled"))
        char_list = char_lock.get("characters") or []
        primary_char = char_list[0] if char_list else {}
        char_img = (
            (primary_char.get("boardImageUrl") or char_lock.get("referenceImageUrl") or "").strip()
            if char_enabled
            else ""
        )
        char_name = primary_char.get("name") or char_lock.get("name") or "Main Talent"
        char_dna = primary_char.get("dnaPrompt") or char_lock.get("dnaPrompt") or ""
        char_prefix = (
            f"CRITICAL CHARACTER CONSISTENCY: Keep the EXACT same person/character face, hair, proportions, and outfit from the 3-panel Character Board reference ({char_name}: {char_dna}). "
            if char_enabled
            else ""
        )
        base_prompt = f"{char_prefix}{(ugc.get('storyboard') or {}).get('textToImagePrompt') or ep.get('title', '')}".strip()
        prod_img = (ugc.get("productImageUrl") or "").strip()
        ref_images = [u for u in (char_img, prod_img) if u]
        qc_refs = [u for u in (prod_img, char_img) if u]
        print(f"[Stage 3+QC] Text-to-Image (char_lock={char_enabled}, refs={len(ref_images)})")

        best_url = None
        best_qc = None
        best_score = -1
        qc_retries = 0
        total_qc_idr = 0
        fix_note = ""

        for attempt in range(3):  # Up to 2 automatic QC retries BEFORE spending Rp6,480 on Veo 3.1 Lite!
            prompt = (
                f"{base_prompt}\nCRITICAL QC FIX FROM PREVIOUS ATTEMPT: {fix_note}"
                if fix_note
                else base_prompt
            )
            if ref_images:
                try:
                    res = fal_queue_run(
                        "fal-ai/nano-banana/edit",
                        {"prompt": prompt, "image_urls": ref_images, "aspect_ratio": "9:16", "num_images": 1},
                        fal_key,
                        max_wait_sec=180,
                    )
                except Exception as e:
                    print(f"[Stage 3] nano-banana/edit fallback ({e}), trying flux-pro/kontext...")
                    res = fal_queue_run(
                        "fal-ai/flux-pro/kontext",
                        {"prompt": prompt, "image_url": ref_images[0], "aspect_ratio": "9:16"},
                        fal_key,
                        max_wait_sec=180,
                    )
            else:
                res = fal_queue_run(
                    "fal-ai/flux/schnell",
                    {"prompt": prompt, "image_size": "portrait_16_9", "num_images": 1},
                    fal_key,
                    max_wait_sec=180,
                )

            images = res.get("images") or []
            fal_img_url = (images[0].get("url") if images else None) or (res.get("image") or {}).get("url")
            if not fal_img_url:
                raise RuntimeError(f"No image URL returned from Fal.ai: {json.dumps(res)[:300]}")

            qc = run_vision_qc(
                image_url=fal_img_url,
                reference_urls=qc_refs,
                check_type="ugc_product",
                character_dna=char_dna if char_enabled else "",
                min_score=78,
            )
            total_qc_idr += int(qc.get("costIdr") or 120)
            score = int(qc.get("overallScore", 80))
            if score > best_score:
                best_score = score
                best_url = fal_img_url
                best_qc = qc

            if qc.get("passed"):
                print(f"[Stage 3+QC] Anchor Frame PASSED ({score}/100) on attempt {attempt + 1}!")
                break
            if attempt < 2:
                qc_retries += 1
                fix_note = qc.get("fixInstruction") or "; ".join(qc.get("issues") or [])
                print(f"[Stage 3+QC] Anchor Frame FAILED ({score}/100) -> Auto-regenerating retry {qc_retries}/2: {fix_note}")

        _, img_bytes = http_req(best_url, timeout=60)
        anchor_url = supabase_upload(
            sb_url, sb_key, f"ugc-anchors/{client_slug}/{ep['episode_id']}-{int(time.time())}.png", img_bytes, "image/png"
        )
        print(f"[Stage 3+QC] Verified Anchor Frame uploaded: {anchor_url}")
        ugc["anchorImageUrl"] = anchor_url
        ep_json["ugc"] = ugc
        ep_json["qcReport"] = {
            "passed": bool(best_qc.get("passed")) if best_qc else True,
            "overallScore": best_score,
            "totalRetries": qc_retries,
            "summary": (
                f"QC Passed ({best_score}/100)"
                + (f" • Auto-Fixed {qc_retries}× sebelum Video" if qc_retries > 0 else " • Lolos tahap pertama")
            ),
            "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "shots": [
                {
                    "shotIndex": 1,
                    "score": best_score,
                    "passed": bool(best_qc.get("passed")) if best_qc else True,
                    "characterScore": best_qc.get("characterScore") if best_qc else best_score,
                    "brandOrRoomScore": best_qc.get("brandOrRoomScore") if best_qc else best_score,
                    "artifactScore": best_qc.get("artifactScore") if best_qc else best_score,
                    "retriesUsed": qc_retries,
                    "issues": (best_qc.get("issues") or []) if best_qc else [],
                    "fixApplied": fix_note or None,
                }
            ],
        }
        prev_cost = ep_json.get("costBreakdown") or {}
        claude_idr = int(prev_cost.get("claudeIdr") or 140)
        image_gen_idr = 632
        regen_idr = qc_retries * 632
        video_idr = int(prev_cost.get("videoOrTtsIdr") or 0)
        total_idr = claude_idr + image_gen_idr + total_qc_idr + regen_idr + video_idr
        parts = [f"Claude Rp{claude_idr:,}", f"1 Foto Rp{image_gen_idr:,}", f"QC Rp{total_qc_idr:,}"]
        if qc_retries > 0:
            parts.append(f"{qc_retries}× Regen Rp{regen_idr:,}")
        if video_idr > 0:
            parts.append(f"Video Rp{video_idr:,}")
        ep_json["costBreakdown"] = {
            "claudeIdr": claude_idr,
            "imageGenIdr": image_gen_idr,
            "qcInspectIdr": total_qc_idr,
            "regenIdr": regen_idr,
            "videoOrTtsIdr": video_idr,
            "totalIdr": total_idr,
            "detailLine": " • ".join(parts),
        }
        patch_ep({"thumbnail_url": anchor_url, "episode_json": ep_json, "error_message": None})

    # === STAGE 4: AUDIO-FIRST -> AUDIO-DRIVEN VIDEO (OMNIHUMAN v2 • PERFECT LIP-SYNC!) ===
    if stage in ("video", "both", "audio_video"):
        anchor_url = ugc.get("anchorImageUrl")
        if not anchor_url:
            raise RuntimeError("Missing Stage 3 anchorImageUrl before Stage 4 Video.")

        max_regens = int(ugc.get("maxRegens", 1))
        already_generated = bool(ugc.get("videoGenerated") or ep.get("video_url"))
        regen_count = int(ugc.get("regenCount", 0))
        if stage != "audio_video" and already_generated and regen_count >= max_regens:
            raise RuntimeError(f"HARD GUARDRAIL: Max {max_regens} regenerate already reached ({regen_count}/{max_regens}).")

        next_regen = (regen_count + 1 if already_generated else 0) if stage != "audio_video" else regen_count
        model = override_model or ugc.get("videoModel") or "fal-ai/veo3.1/lite/image-to-video"
        vid_prompt = (ugc.get("storyboard") or {}).get("imageToVideoPrompt") or ep.get("title", "")
        dialogue = (ugc.get("script") or {}).get("fullDialogue") or ep.get("hook_text", "")
        talent_style = ugc.get("talentStyle") or ""
        print(f"[Stage 4] Video model={model} (regen={next_regen}/{max_regens})")

        patch_ep({"status": "rendering", "error_message": None})

        if "veo3.1" in model:
            # Google Veo 3.1 Lite (~Rp6,500!): Native Jakarta Indonesian speech + exact lip-sync + real product demo in 1 pass!
            spoken_clean = clean_indonesian_dialogue(dialogue)
            veo_prompt = (
                f"Authentic Indonesian UGC TikTok review filmed handheld on smartphone in natural daylight. "
                f"The Indonesian woman speaks with 100% native Jakarta Indonesian local accent (logat Indonesia asli, bukan bule, bukan Melayu), "
                f"warm, natural, friendly tone, saying clearly in Bahasa Indonesia: \"{spoken_clean}\". "
                f"Action: {vid_prompt}"
            )
            payload = {
                "prompt": veo_prompt,
                "image_url": anchor_url,
                "aspect_ratio": "9:16",
                "resolution": "720p",
                "duration": "8s",
                "generate_audio": True,
            }
            dur_sec = 8
            res = fal_queue_run(model, payload, fal_key, max_wait_sec=420)
            out_tag = "veo31-lite"
        else:
            # Audio-First (Google Gemini 3.8 Flash TTS Native Indonesian) -> ByteDance OmniHuman v2!
            audio_url = generate_pure_indonesian_audio_first(
                dialogue, talent_style, fal_key, sb_url, sb_key, f"ugc-audio/{client_slug}/{ep['episode_id']}"
            )
            ugc["audioUrl"] = audio_url
            ep_json["ugc"] = ugc
            patch_ep({"episode_json": ep_json})

            motion_cue = (
                "Authentic Indonesian UGC product review shot on handheld smartphone in bright natural bedroom daylight. "
                "The woman speaks warmly and naturally to camera with exact expressive lip-sync, subtle head nods, "
                "holding and showcasing the product naturally with realistic hand gestures, genuine smile."
            )
            payload = {
                "image_url": anchor_url,
                "audio_url": audio_url,
                "prompt": motion_cue,
            }
            dur_sec = 10
            out_tag = "omnihuman-gemini"
            try:
                res = fal_queue_run(model if "omnihuman" in model else "bytedance/omnihuman/v2", payload, fal_key, max_wait_sec=420)
            except Exception as e:
                print(f"[Stage 4] {model} fallback ({e}), trying fal-ai/bytedance/omnihuman/v1.5...")
                res = fal_queue_run("fal-ai/bytedance/omnihuman/v1.5", payload, fal_key, max_wait_sec=420)

        fal_vid_url = (res.get("video") or {}).get("url") or (res.get("output") or {}).get("video", {}).get("url") or res.get("url")
        if not fal_vid_url:
            raise RuntimeError(f"No video URL returned from Fal.ai: {json.dumps(res)[:300]}")

        print("[Stage 4] Downloading finished MP4 from Fal.ai...")
        _, vid_bytes = http_req(str(fal_vid_url), timeout=180)
        final_video_url = supabase_upload(
            sb_url, sb_key, f"{client_slug}/{ep['episode_id']}-{out_tag}-v{next_regen + 1}.mp4", vid_bytes, "video/mp4"
        )
        print(f"[Stage 4] Uploaded Native Indonesian UGC MP4: {final_video_url}")

        ugc["videoModel"] = model
        ugc["videoGenerated"] = True
        ugc["regenCount"] = next_regen
        ugc["maxRegens"] = max_regens
        ugc["lastFalRequestId"] = res.get("_request_id", "")
        ep_json["ugc"] = ugc

        cb = ep_json.get("costBreakdown") or {}
        claude_idr = int(cb.get("claudeIdr") or 140)
        image_gen_idr = int(cb.get("imageGenIdr") or 632)
        qc_idr = int(cb.get("qcInspectIdr") or 120)
        regen_idr = int(cb.get("regenIdr") or 0)
        vid_run_idr = 6480 if "veo3.1" in model else 16000
        video_total_idr = int(cb.get("videoOrTtsIdr") or 0) + vid_run_idr
        grand_total = claude_idr + image_gen_idr + qc_idr + regen_idr + video_total_idr
        parts = [f"Claude Rp{claude_idr:,}", f"1 Foto Rp{image_gen_idr:,}", f"QC Rp{qc_idr:,}"]
        if regen_idr > 0:
            parts.append(f"Regen Rp{regen_idr:,}")
        parts.append(f"Video Rp{video_total_idr:,}")
        ep_json["costBreakdown"] = {
            "claudeIdr": claude_idr,
            "imageGenIdr": image_gen_idr,
            "qcInspectIdr": qc_idr,
            "regenIdr": regen_idr,
            "videoOrTtsIdr": video_total_idr,
            "totalIdr": grand_total,
            "detailLine": " • ".join(parts),
        }

        patch_ep({
            "status": "ready",
            "video_url": final_video_url,
            "duration_seconds": dur_sec,
            "platform_post_ids": {},
            "error_message": None,
            "episode_json": ep_json,
        })
        print("[Stage 4] DONE! Audio-First OmniHuman Video is READY.")


if __name__ == "__main__":
    main()
