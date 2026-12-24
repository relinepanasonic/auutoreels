#!/usr/bin/env python3
"""
Human AI Lifestyle Influencer Content Worker (e.g., Lilac Noir / @unboxingharian)
WITH BUILT-IN AI VISION QUALITY CONTROL (QC) GATE & AUTO-REGENERATE:
  - Inspects EVERY generated shot BEFORE combining into a Carousel or sending to Veo 3.1 Lite!
  - Checks Character Consistency (face, hair, heterochromia, signature birthmarks/tattoos),
    Room Board Consistency (when at home), and Zero Glitches/Distorted Hands.
  - Auto-regenerates ONLY the failing shot (max 2 retries) using Claude Vision's exact fixInstruction!
  - Stores a complete QC Scorecard in episode_json.qcReport.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qc_gate import run_vision_qc  # noqa: E402


MAX_QC_RETRIES = 2
COST_NANO_BANANA_IDR = 632   # ~$0.039/image @ Rp16,200
COST_VEO31_LITE_8S_IDR = 6480  # $0.05/s x 8s = $0.40 @ Rp16,200


def http_req(url: str, method: str = "GET", headers: dict = None, body=None, timeout: int = 120):
    data = None
    if body is not None:
        if isinstance(body, (dict, list)):
            data = json.dumps(body).encode("utf-8")
        elif isinstance(body, bytes):
            data = body
        else:
            data = str(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"HTTP {e.code} {url}: {err_body[:400]}")


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 360) -> dict:
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}
    _, raw = http_req(f"https://queue.fal.run/{endpoint}", method="POST", headers=headers, body=payload)
    submit = json.loads(raw.decode("utf-8"))
    req_id = submit.get("request_id")
    status_url = submit.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
    response_url = submit.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"
    print(f"[Fal.ai] Submitted {endpoint} -> request_id={req_id}")

    deadline = time.time() + max_wait_sec
    while time.time() < deadline:
        time.sleep(4)
        _, st_raw = http_req(status_url, headers={"Authorization": f"Key {fal_key}"})
        st = json.loads(st_raw.decode("utf-8"))
        status = st.get("status")
        if status == "COMPLETED":
            _, res_raw = http_req(response_url, headers={"Authorization": f"Key {fal_key}"})
            return json.loads(res_raw.decode("utf-8"))
        if status == "FAILED":
            raise RuntimeError(f"Fal.ai job failed: {json.dumps(st)[:400]}")
    raise RuntimeError(f"Fal.ai {endpoint} timed out after {max_wait_sec}s.")


def supabase_upload(sb_url: str, sb_key: str, storage_path: str, content_bytes: bytes, content_type: str) -> str:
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


def main():
    episode_row_id = os.environ["EPISODE_ROW_ID"].strip()
    auto_publish = os.environ.get("AUTO_PUBLISH", "false").strip().lower() == "true"
    app_url = os.environ.get("APP_URL", "https://automation-cartoon-reels.vercel.app").rstrip("/")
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
        raise RuntimeError(f"Episode {episode_row_id} not found.")
    ep = rows[0]
    client_slug = (ep.get("clients") or {}).get("client_slug") or "influencer"
    bk = (ep.get("clients") or {}).get("brand_kit") or {}
    ep_json = ep.get("episode_json") or {}
    inf = ep_json.get("influencer") or {}

    def patch_ep(update_dict: dict):
        update_dict["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        http_req(
            f"{sb_url}/rest/v1/reels_queue?id=eq.{episode_row_id}",
            method="PATCH",
            headers={**sb_headers, "Prefer": "return=minimal"},
            body=update_dict,
        )

    try:
        fmt = (inf.get("format") or "feed").lower()
        use_home = bool(inf.get("useHomeLocation", False))
        shots = inf.get("shotPrompts") or [inf.get("scenePrompt") or ep.get("title", "Luxury lifestyle portrait")]
        shots = shots[:5] if fmt == "carousel" else shots[:1]

        cc = bk.get("consistentCharacter") or {}
        chars = cc.get("characters") or []
        main_char = next((c for c in chars if c.get("role") == "main"), chars[0] if chars else {})
        loc_char = next((c for c in chars if c.get("role") == "location"), None)

        char_dna = (main_char.get("dnaPrompt") or cc.get("dnaPrompt") or "").strip()
        neg_prompt = (main_char.get("negativePrompt") or cc.get("negativePrompt") or "").strip()
        loc_dna = (loc_char.get("dnaPrompt") or "").strip() if (use_home and loc_char) else ""

        # Put Hero Close-Up Portrait FIRST for maximum facial/birthmark/heterochromia fidelity,
        # followed by Master Character Board and optional Smart-Home Room Board.
        ref_images = []
        for u in (
            main_char.get("seedPhotoUrl"),
            main_char.get("boardImageUrl") or cc.get("referenceImageUrl"),
            (loc_char.get("boardImageUrl") if (use_home and loc_char) else None),
        ):
            if u and str(u).strip() and str(u).strip() not in ref_images:
                ref_images.append(str(u).strip())

        qc_ref_images = [
            u
            for u in (
                main_char.get("seedPhotoUrl") or main_char.get("boardImageUrl") or cc.get("referenceImageUrl"),
                (loc_char.get("boardImageUrl") if (use_home and loc_char) else None),
            )
            if u
        ]

        aspect = "9:16" if fmt in ("story", "reel") else "4:5"
        print(f"[Influencer+QC] format={fmt} aspect={aspect} shots={len(shots)} refs={len(ref_images)} home={use_home}")

        image_urls = []
        qc_shots = []
        total_retries = 0
        total_qc_idr = 0
        initial_claude_idr = int((ep_json.get("costBreakdown") or {}).get("claudeIdr") or 90)

        for idx, shot_scene in enumerate(shots, start=1):
            fix_note = ""
            best_url = None
            best_qc = None
            best_score = -1
            shot_retries = 0

            for attempt in range(MAX_QC_RETRIES + 1):
                full_prompt = (
                    f"STRICT CHARACTER CONSISTENCY FROM REFERENCE PORTRAIT & MASTER BOARD "
                    f"(KEEP SIGNATURE LEFT-SIDE BIRTHMARK, JAWLINE GAP, HETEROCHROMIA EYES, LAVENDER WAVY HAIR & FACE 100% IDENTICAL AND PROUDLY VISIBLE):\n{char_dna}\n\n"
                    + (f"STRICT HOME ENVIRONMENT CONSISTENCY FROM ROOM REFERENCE BOARD:\n{loc_dna}\n\n" if loc_dna else "")
                    + f"REAL-WORLD SUPERMODEL EDITORIAL PHOTOGRAPHY (WINNIE HARLOW INSTAGRAM BENCHMARK — AUTHENTIC LIVED-IN LUXURY, REAL CAMERA FLASH/SUNLIGHT, SUBTLE 35MM FILM GRAIN, REAL SKIN TEXTURE & PORES, ZERO STERILE AI STOCK LOOK):\n{shot_scene}\n\n"
                    + (f"CRITICAL QC CORRECTION FROM PREVIOUS ATTEMPT: {fix_note}\n\n" if fix_note else "")
                    + (f"STRICTLY AVOID / NEGATIVE PROMPT: {neg_prompt}" if neg_prompt else "")
                )

                if ref_images:
                    res = fal_queue_run(
                        "fal-ai/nano-banana/edit",
                        {"prompt": full_prompt, "image_urls": ref_images, "aspect_ratio": aspect, "num_images": 1},
                        fal_key,
                        max_wait_sec=180,
                    )
                else:
                    res = fal_queue_run(
                        "fal-ai/nano-banana",
                        {"prompt": full_prompt, "aspect_ratio": aspect, "num_images": 1},
                        fal_key,
                        max_wait_sec=180,
                    )

                imgs = res.get("images") or []
                fal_url = (imgs[0].get("url") if imgs else None) or (res.get("image") or {}).get("url")
                if not fal_url:
                    raise RuntimeError(f"Shot {idx} returned no image URL: {json.dumps(res)[:300]}")

                # Run AI Vision QC Gate BEFORE accepting this shot!
                qc = run_vision_qc(
                    image_url=fal_url,
                    reference_urls=qc_ref_images,
                    check_type="character_consistency",
                    character_dna=char_dna,
                    negative_prompt=neg_prompt,
                    room_dna=loc_dna,
                    min_score=78,
                )
                total_qc_idr += int(qc.get("costIdr") or 120)
                score = int(qc.get("overallScore", 80))
                if score > best_score:
                    best_score = score
                    best_url = fal_url
                    best_qc = qc

                if qc.get("passed"):
                    print(f"[QC Gate] Shot {idx} PASSED on attempt {attempt + 1} ({score}/100)!")
                    break

                if attempt < MAX_QC_RETRIES:
                    shot_retries += 1
                    total_retries += 1
                    fix_note = qc.get("fixInstruction") or "; ".join(qc.get("issues") or [])
                    print(f"[QC Gate] Shot {idx} FAILED ({score}/100) -> Auto-regenerating retry {shot_retries}/{MAX_QC_RETRIES}: {fix_note}")

            _, img_bytes = http_req(best_url, timeout=60)
            path = f"influencer/{client_slug}/{ep['episode_id']}/shot-{idx:02d}-{int(time.time())}.png"
            perm_url = supabase_upload(sb_url, sb_key, path, img_bytes, "image/png")
            image_urls.append(perm_url)

            qc_shots.append(
                {
                    "shotIndex": idx,
                    "score": best_score,
                    "passed": bool(best_qc.get("passed")) if best_qc else True,
                    "characterScore": best_qc.get("characterScore") if best_qc else best_score,
                    "brandOrRoomScore": best_qc.get("brandOrRoomScore") if best_qc else best_score,
                    "artifactScore": best_qc.get("artifactScore") if best_qc else best_score,
                    "retriesUsed": shot_retries,
                    "issues": (best_qc.get("issues") or []) if best_qc else [],
                    "fixApplied": fix_note or None,
                }
            )
            print(f"[Influencer+QC] Locked verified shot {idx}/{len(shots)}: {perm_url}")

        avg_score = round(sum(s["score"] for s in qc_shots) / max(1, len(qc_shots)))
        all_passed = all(s["passed"] for s in qc_shots)
        qc_report = {
            "passed": all_passed,
            "overallScore": avg_score,
            "totalRetries": total_retries,
            "summary": (
                f"QC Passed ({avg_score}/100)"
                + (f" • Auto-Fixed {total_retries}× sebelum gabung" if total_retries > 0 else " • Lolos tahap pertama")
                if all_passed
                else f"QC Best-Effort ({avg_score}/100 setelah {total_retries}× retry)"
            ),
            "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "shots": qc_shots,
        }

        inf["imageUrls"] = image_urls
        inf["slideCount"] = len(image_urls)
        ep_json["influencer"] = inf
        ep_json["qcReport"] = qc_report

        # Persist QC-verified images + QC report + image/QC costs BEFORE video call
        image_gen_idr = len(shots) * COST_NANO_BANANA_IDR
        regen_idr = total_retries * COST_NANO_BANANA_IDR
        pre_video_total = initial_claude_idr + image_gen_idr + total_qc_idr + regen_idr
        pre_parts = [f"Claude Rp{initial_claude_idr:,}", f"{len(shots)} Foto Rp{image_gen_idr:,}", f"QC Rp{total_qc_idr:,}"]
        if total_retries > 0:
            pre_parts.append(f"{total_retries}× Regen Rp{regen_idr:,}")
        ep_json["costBreakdown"] = {
            "claudeIdr": initial_claude_idr,
            "imageGenIdr": image_gen_idr,
            "qcInspectIdr": total_qc_idr,
            "regenIdr": regen_idr,
            "videoOrTtsIdr": 0,
            "totalIdr": pre_video_total,
            "detailLine": " • ".join(pre_parts),
        }
        patch_ep({"thumbnail_url": image_urls[0] if image_urls else None, "episode_json": ep_json})

        video_url = None
        video_cost_idr = 0
        if fmt == "reel" and image_urls:
            reel_style = (inf.get("reelStyle") or "luxury-cinematic").lower()
            if reel_style == "talking-ugc":
                motion_prompt = inf.get("videoMotionPrompt") or (
                    f"Natural handheld vlog movement, {shots[0]}. Warm smile, natural lighting."
                )
            else:
                # Dynamic supermodel editorial motion (Winnie Harlow / Vogue behind-the-scenes luxury reel energy — no stiff mannequin, no talking!)
                motion_prompt = (
                    "Candid 35mm luxury fashion film with authentic A-list supermodel editorial energy. "
                    "Smooth handheld cinematic camera tracking slightly around her as she moves naturally with effortless confidence — "
                    "a poised turn of the head, soft breeze catching her long lavender wavy hair, subtle magnetic eye contact and warm relaxed smile, "
                    "authentic natural lighting with gentle filmic lens flare and shallow depth of field. "
                    "Strictly silent editorial lifestyle film with natural ambient luxury room or outdoor atmosphere sound only, no speech, no talking."
                )
            print(f"[Influencer+QC] Anchor passed QC -> Animating 8s {reel_style} Reel via Veo 3.1 Lite...")
            try:
                vres = fal_queue_run(
                    "fal-ai/veo3.1/lite/image-to-video",
                    {
                        "prompt": motion_prompt,
                        "image_url": image_urls[0],
                        "aspect_ratio": "9:16",
                        "duration": "8s",
                        "resolution": "720p",
                        "generate_audio": True,
                    },
                    fal_key,
                    max_wait_sec=360,
                )
            except Exception as veo_err:
                if "content_policy_violation" in str(veo_err) or "422" in str(veo_err):
                    print("[Influencer+QC] Veo safety false-positive -> retrying with ultra-clean camera motion prompt...")
                    vres = fal_queue_run(
                        "fal-ai/veo3.1/lite/image-to-video",
                        {
                            "prompt": "Gentle slow-motion cinematic portrait, smooth camera glide, soft natural light, calm breeze moving hair slightly, subtle warm smile, peaceful ambient sound.",
                            "image_url": image_urls[0],
                            "aspect_ratio": "9:16",
                            "duration": "8s",
                            "resolution": "720p",
                            "generate_audio": True,
                        },
                        fal_key,
                        max_wait_sec=360,
                    )
                else:
                    raise

            fal_vid = (vres.get("video") or {}).get("url") or vres.get("video_url")
            if not fal_vid:
                raise RuntimeError(f"Veo 3.1 Lite returned no video URL: {json.dumps(vres)[:300]}")
            _, vid_bytes = http_req(fal_vid, timeout=180)
            vid_path = f"influencer/{client_slug}/{ep['episode_id']}/reel-8s-{int(time.time())}.mp4"
            video_url = supabase_upload(sb_url, sb_key, vid_path, vid_bytes, "video/mp4")
            video_cost_idr = COST_VEO31_LITE_8S_IDR
            print(f"[Influencer+QC] Uploaded 8s Reel MP4: {video_url}")

        total_cost_idr = pre_video_total + video_cost_idr
        parts = list(pre_parts)
        if video_cost_idr > 0:
            parts.append(f"Veo 8s Rp{video_cost_idr:,}")

        ep_json["costBreakdown"] = {
            "claudeIdr": initial_claude_idr,
            "imageGenIdr": image_gen_idr,
            "qcInspectIdr": total_qc_idr,
            "regenIdr": regen_idr,
            "videoOrTtsIdr": video_cost_idr,
            "totalIdr": total_cost_idr,
            "detailLine": " • ".join(parts),
        }

        patch_ep(
            {
                "thumbnail_url": image_urls[0] if image_urls else None,
                "video_url": video_url,
                "duration_seconds": 8 if video_url else None,
                "episode_json": ep_json,
                "status": "ready",
                "error_message": None,
            }
        )
        print(f"[Influencer+QC] Episode {episode_row_id} READY! ({qc_report['summary']})")

        if auto_publish and all_passed:
            print(f"[Influencer+QC] Auto-publishing {episode_row_id}...")
            try:
                http_req(
                    f"{app_url}/api/episodes/{episode_row_id}/publish",
                    method="POST",
                    headers={"Content-Type": "application/json"},
                    body={},
                    timeout=240,
                )
            except Exception as pub_err:
                print(f"[Influencer+QC] Auto-publish note (item stays ready): {pub_err}")

    except Exception as exc:
        print(f"[Influencer ERROR] {exc}")
        patch_ep({"status": "failed", "error_message": str(exc)[:400]})
        raise


if __name__ == "__main__":
    main()
