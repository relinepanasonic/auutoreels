#!/usr/bin/env python3
"""
Human AI Lifestyle Influencer Content Worker (e.g., Lilac Noir / @unboxingharian)
WITH BUILT-IN AI VISION QUALITY CONTROL (QC) GATE & AUTO-REGENERATE:
  - Inspects EVERY generated shot BEFORE combining into a Carousel or animating into Video!
  - Supports:
      * IG Story (9:16) & IG Feed (4:5) & IG Carousel (3-5 photos, 4:5)
      * IG Reel (10s 2-Clip Daily Activity Mini-Vlog):
          - Kling 2.6 Pro (2 x 5s silent physical realism) + Google Gemini 3.8 Flash TTS
            Native South-Jakarta Female Voiceover + FFmpeg crisp 1080x1920 stitch!
          - Or Veo 3.1 Lite fallback (8s)
  - Stores complete QC Scorecard + exact per-content Rupiah Cost Breakdown!
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qc_gate import run_vision_qc  # noqa: E402


MAX_QC_RETRIES = 2
COST_NANO_BANANA_IDR = 632      # ~$0.039/image @ Rp16,200
COST_KLING26_5S_IDR = 5670      # $0.35 per 5s silent Kling 2.6 Pro clip @ Rp16,200
COST_VEO31_LITE_8S_IDR = 6480   # $0.05/s x 8s = $0.40 @ Rp16,200
COST_GEMINI_TTS_IDR = 150       # Google Gemini 3.8 Flash TTS (~Rp150)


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


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 420) -> dict:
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


def generate_jakarta_voiceover(vo_text: str, fal_key: str, out_mp3_path: str) -> bool:
    spoken = re.sub(r"\s+", " ", (vo_text or "").replace("—", ", ").replace("•", ", ")).strip()
    if not spoken:
        return False
    style_instructions = (
        "Berbicara sebagai lifestyle influencer wanita muda Jakarta Selatan (usia awal 20-an). "
        "Suara lembut, hangat, santai, elegan, natural seperti lagi curhat santai di IG Reels 'Day in my life'. "
        "Logat Bahasa Indonesia Jakarta 100% asli (bukan aksen bule, bukan Melayu, bukan nada iklan/berita)."
    )
    print(f"[Voiceover] Generating Native Jakarta VO via Google Gemini 3.8 Flash TTS: {spoken[:90]}...")
    res = fal_queue_run(
        "google/gemini-3.8-flash-tts",
        {
            "prompt": spoken,
            "voice": "Aoede",
            "style_instructions": style_instructions,
        },
        fal_key,
        max_wait_sec=120,
    )
    fal_audio_url = (res.get("audio") or {}).get("url") or res.get("audio_url")
    if not fal_audio_url:
        print(f"[Voiceover] Warning: no audio URL returned: {json.dumps(res)[:200]}")
        return False
    _, audio_bytes = http_req(str(fal_audio_url), timeout=60)
    with open(out_mp3_path, "wb") as f:
        f.write(audio_bytes)
    print(f"[Voiceover] Saved Jakarta VO ({len(audio_bytes)} bytes)")
    return True


def stitch_minivlog_ffmpeg(clip_paths: list, vo_path: str, out_mp4: str):
    """
    Normalizes all clips to 1080x1920 30fps H.264, concatenates smoothly,
    and layers the native Jakarta voiceover cleanly (with subtle warm acoustic room ambience if needed).
    """
    norm_paths = []
    tmpdir = os.path.dirname(out_mp4)
    for idx, cp in enumerate(clip_paths):
        np = os.path.join(tmpdir, f"norm_{idx}.mp4")
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", cp,
                "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p",
                "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                "-an",
                np,
            ],
            check=True,
            capture_output=True,
        )
        norm_paths.append(np)

    concat_list = os.path.join(tmpdir, "concat.txt")
    with open(concat_list, "w", encoding="utf-8") as f:
        for np in norm_paths:
            f.write(f"file '{np}'\n")

    stitched_silent = os.path.join(tmpdir, "stitched_silent.mp4")
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_list, "-c", "copy", stitched_silent],
        check=True,
        capture_output=True,
    )

    if vo_path and os.path.exists(vo_path):
        # Delay voiceover 0.35s so the opening frame breathes naturally, pad silence to match full video length
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", stitched_silent,
                "-i", vo_path,
                "-filter_complex", "[1:a]adelay=350|350,loudnorm=I=-16:TP=-1.5:LRA=11,apad[aud]",
                "-map", "0:v:0",
                "-map", "[aud]",
                "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-shortest",
                "-movflags", "+faststart",
                out_mp4,
            ],
            check=True,
            capture_output=True,
        )
    else:
        subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", stitched_silent,
                "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
                "-shortest", "-movflags", "+faststart",
                out_mp4,
            ],
            check=True,
            capture_output=True,
        )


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
        reel_style = (inf.get("reelStyle") or "luxury-cinematic").lower()
        video_engine = (inf.get("videoEngine") or "kling-2.6-pro").lower()
        use_home = bool(inf.get("useHomeLocation", False))
        shots = inf.get("shotPrompts") or [inf.get("scenePrompt") or ep.get("title", "Luxury lifestyle portrait")]
        if fmt == "carousel":
            shots = shots[:5]
        elif fmt == "reel" and reel_style != "talking-ugc":
            shots = shots[:2]  # 2-Clip Daily Activity Mini-Vlog!
        else:
            shots = shots[:1]

        cc = bk.get("consistentCharacter") or {}
        chars = cc.get("characters") or []
        main_char = next((c for c in chars if c.get("role") == "main"), chars[0] if chars else {})
        loc_char = next((c for c in chars if c.get("role") == "location"), None)

        char_dna = (main_char.get("dnaPrompt") or cc.get("dnaPrompt") or "").strip()
        neg_prompt = (main_char.get("negativePrompt") or cc.get("negativePrompt") or "").strip()
        loc_dna = (loc_char.get("dnaPrompt") or "").strip() if (use_home and loc_char) else ""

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
        print(f"[Influencer+QC] format={fmt} engine={video_engine} aspect={aspect} shots={len(shots)} refs={len(ref_images)} home={use_home}")

        image_urls = []
        qc_shots = []
        total_retries = 0
        total_qc_idr = 0
        initial_claude_idr = int((ep_json.get("costBreakdown") or {}).get("claudeIdr") or 220)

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
        final_dur_sec = None

        if fmt == "reel" and image_urls:
            clip_motions = inf.get("clipMotions") or []
            vo_script = (inf.get("voiceoverScript") or "").strip()

            if video_engine == "kling-2.6-pro" and reel_style != "talking-ugc":
                # === KLING 2.6 PRO 2-CLIP MINI-VLOG (2 x 5s = 10s REAL HUMAN DAILY ACTIVITY) + JAKARTA VOICEOVER ===
                with tempfile.TemporaryDirectory() as tmpdir:
                    local_clips = []
                    for cidx, img_u in enumerate(image_urls):
                        c_motion = (
                            clip_motions[cidx]
                            if cidx < len(clip_motions) and clip_motions[cidx]
                            else "Natural candid handheld luxury lifestyle movement, graceful human walking or casual daily activity, subtle hair movement, genuine relaxed expression, cinematic 35mm film lighting, zero lip-sync talking."
                        )
                        print(f"[Kling 2.6 Pro] Generating Clip {cidx + 1}/{len(image_urls)} (5s silent physical realism)...")
                        kres = fal_queue_run(
                            "fal-ai/kling-video/v2.6/pro/image-to-video",
                            {
                                "prompt": c_motion,
                                "image_url": img_u,
                                "duration": "5",
                                "aspect_ratio": "9:16",
                                "generate_audio": False,
                                "negative_prompt": "blur, distort, robotic motion, stiff mannequin, morphing face, extra fingers, lip-sync talking",
                            },
                            fal_key,
                            max_wait_sec=420,
                        )
                        fal_clip = (kres.get("video") or {}).get("url") or kres.get("video_url")
                        if not fal_clip:
                            raise RuntimeError(f"Kling 2.6 Pro clip {cidx + 1} returned no video URL: {json.dumps(kres)[:300]}")
                        _, clip_bytes = http_req(str(fal_clip), timeout=180)
                        cpath = os.path.join(tmpdir, f"clip_{cidx}.mp4")
                        with open(cpath, "wb") as f:
                            f.write(clip_bytes)
                        local_clips.append(cpath)
                        video_cost_idr += COST_KLING26_5S_IDR
                        print(f"[Kling 2.6 Pro] Clip {cidx + 1} ready ({len(clip_bytes)} bytes)")

                    # Generate Native South-Jakarta Female Voiceover (Gemini 3.8 Flash TTS)
                    vo_path = os.path.join(tmpdir, "jakarta_vo.mp3")
                    has_vo = False
                    if vo_script:
                        try:
                            has_vo = generate_jakarta_voiceover(vo_script, fal_key, vo_path)
                            if has_vo:
                                video_cost_idr += COST_GEMINI_TTS_IDR
                        except Exception as vo_err:
                            print(f"[Voiceover] Warning (continuing without VO): {vo_err}")

                    out_mp4 = os.path.join(tmpdir, "final_minivlog.mp4")
                    stitch_minivlog_ffmpeg(local_clips, vo_path if has_vo else "", out_mp4)
                    with open(out_mp4, "rb") as f:
                        final_vid_bytes = f.read()
                    vid_path = f"influencer/{client_slug}/{ep['episode_id']}/minivlog-kling-{int(time.time())}.mp4"
                    video_url = supabase_upload(sb_url, sb_key, vid_path, final_vid_bytes, "video/mp4")
                    final_dur_sec = 5 * len(local_clips)
                    print(f"[Kling 2.6 Pro] Uploaded {final_dur_sec}s Mini-Vlog MP4: {video_url}")
            else:
                # === VEO 3.1 LITE (8s) FALLBACK OR TALKING UGC ===
                motion_prompt = (
                    inf.get("videoMotionPrompt")
                    or "Candid 35mm luxury fashion film with authentic A-list supermodel editorial energy, graceful natural movement, subtle warm smile, ambient atmosphere sound only, no speech."
                )
                print(f"[Veo 3.1 Lite] Animating 8s Reel...")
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
                final_dur_sec = 8

        total_cost_idr = pre_video_total + video_cost_idr
        parts = list(pre_parts)
        if video_cost_idr > 0:
            vid_lbl = (
                f"Kling 2.6 Pro ({len(image_urls)}×5s) + VO"
                if video_engine == "kling-2.6-pro" and reel_style != "talking-ugc"
                else "Veo 8s"
            )
            parts.append(f"{vid_lbl} Rp{video_cost_idr:,}")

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
                "duration_seconds": final_dur_sec,
                "episode_json": ep_json,
                "status": "ready",
                "error_message": None,
            }
        )
        print(f"[Influencer+QC] Episode {episode_row_id} READY! ({qc_report['summary']} | Total Rp{total_cost_idr:,})")

        if auto_publish and all_passed:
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
