#!/usr/bin/env python3
"""
Human AI Lifestyle Influencer Content Worker (e.g., Lilac Noir / @unboxingharian)
WITH BUILT-IN AI VISION QUALITY CONTROL (QC) GATE & HOLLYWOOD EDITORIAL FINISH:
  - Inspects EVERY generated shot BEFORE combining into a Carousel or animating into Video!
  - Supports:
      * IG Story (9:16), IG Feed (4:5), IG Carousel (3-5 photos, 4:5)
      * IG Reel (8s Google Veo 3.1 Lite • Hollywood Quality):
          - Strictly NO robotic AI voiceover!
          - Pure 35mm cinema motion + Left-Side Birthmark Lock
          - Hollywood color grade + soft cinema vignette + Vogue/Dior-style animated on-screen text beats
          - Custom warm luxury sunset-lounge music bed (copyright-free, zero harsh frequencies)
  - Stores complete QC Scorecard + exact per-content Rupiah Cost Breakdown!
"""
import json
import math
import os
import struct
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qc_gate import run_vision_qc  # noqa: E402


MAX_QC_RETRIES = 2
COST_NANO_BANANA_IDR = 632      # ~$0.039/image @ Rp16,200
COST_VEO31_LITE_8S_IDR = 6480   # $0.05/s x 8s = $0.40 @ Rp16,200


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


def generate_luxury_lounge_bgm(out_wav: str, duration_sec: float = 8.4, sr: int = 44100):
    """
    Synthesizes a lush, warm, copyright-free luxury sunset deep-lounge music bed
    (Fmaj7 -> Em7 -> Dm9 -> Cmaj9 warm Rhodes electric piano pad + silky sub-bass + soft 104 BPM pulse).
    Strictly low-harmonic warmth (zero harsh high-pitch frequencies!).
    """
    chords = [
        (87.31, [174.61, 220.00, 261.63, 329.63]),  # Fmaj7
        (82.41, [164.81, 196.00, 246.94, 293.66]),  # Em7
        (73.42, [146.83, 220.00, 261.63, 329.63]),  # Dm9
        (65.41, [130.81, 196.00, 246.94, 293.66]),  # Cmaj9
    ]
    n_samples = int(duration_sec * sr)
    bar_sec = duration_sec / len(chords)
    beat_sec = 60.0 / 104.0  # Smooth 104 BPM luxury lounge groove

    buf = bytearray()
    for i in range(n_samples):
        t = i / sr
        c_idx = min(len(chords) - 1, int(t / bar_sec))
        bar_t = t - c_idx * bar_sec
        bass_f, notes = chords[c_idx]

        # Smooth chord envelope (gentle Rhodes swell)
        c_env = min(1.0, bar_t / 0.14) * math.exp(-bar_t * 0.42)
        if bar_t > bar_sec - 0.15:
            c_env *= max(0.0, (bar_sec - bar_t) / 0.15)

        # Warm electric-piano chord (fundamental + soft 2nd harmonic only — zero piercing highs)
        pad = 0.0
        for idx, f in enumerate(notes):
            detune = 1.0 + (idx - 1.5) * 0.0012
            pad += 0.22 * math.sin(2.0 * math.pi * f * detune * t)
            pad += 0.05 * math.sin(2.0 * math.pi * (f * 2.0) * t) * math.exp(-bar_t * 1.4)

        # Silky sub-bass + soft sidechain breathing on each beat
        beat_t = t % beat_sec
        sidechain = 0.55 + 0.45 * min(1.0, beat_t / 0.18)
        sub = 0.26 * math.sin(2.0 * math.pi * bass_f * t) * sidechain

        # Subtle warm muted kick thump (52 Hz pitch drop) for modern Chanel-runway lounge pulse
        kick = 0.0
        if beat_t < 0.11:
            k_freq = 48.0 + 42.0 * math.exp(-beat_t * 36.0)
            kick = 0.28 * math.sin(2.0 * math.pi * k_freq * beat_t) * math.exp(-beat_t * 24.0)

        # Gentle master fade-in (0.4s) and fade-out (0.8s)
        fade = 1.0
        if t < 0.4:
            fade = t / 0.4
        elif t > duration_sec - 0.8:
            fade = max(0.0, (duration_sec - t) / 0.8)

        val = (pad * c_env * sidechain + sub + kick) * fade * 0.52
        val = max(-0.95, min(0.95, val))
        s16 = int(val * 32767)
        buf.extend(struct.pack("<hh", s16, s16))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(buf))


def _esc_drawtext(txt: str) -> str:
    return (
        (txt or "")
        .replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\u2019")
        .replace("%", "\\%")
        .replace("[", "\\[")
        .replace("]", "\\]")
    )


def _find_font_file() -> str:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return ""


def hollywood_finish_reel(raw_mp4: str, on_screen_texts: list, out_mp4: str):
    """
    Hollywood-grade FFmpeg editorial post-production:
      1. 1080x1920 30fps cinema upscale + subtle Vogue warm contrast & vignette + fade-in
      2. Clean luxury editorial on-screen typography beats (Hook -> Aspiration -> Engagement CTA)
      3. Lush warm luxury sunset-lounge music bed mixed cleanly (ZERO robotic AI narration!)
    """
    tmpdir = os.path.dirname(out_mp4)
    bgm_wav = os.path.join(tmpdir, "luxury_lounge_bgm.wav")
    generate_luxury_lounge_bgm(bgm_wav, duration_sec=8.4)

    font_path = _find_font_file()
    font_opt = f":fontfile='{font_path}'" if font_path else ""

    vf_parts = [
        "scale=1080:1920:force_original_aspect_ratio=increase",
        "crop=1080:1920",
        "fps=30",
        "eq=contrast=1.06:brightness=0.01:saturation=1.08",
        "vignette=PI/6",
        "fade=t=in:st=0:d=0.35",
    ]

    # Subtle bottom dark gradient readability band (luxury editorial lower third)
    vf_parts.append("drawbox=x=0:y=1420:w=1080:h=500:color=black@0.28:t=fill")

    for beat in (on_screen_texts or [])[:3]:
        st = float(beat.get("start", 0.2))
        en = float(beat.get("end", 2.6))
        tag = _esc_drawtext(str(beat.get("topTag") or "").upper())
        line = _esc_drawtext(str(beat.get("line") or ""))
        if not line:
            continue
        # Smooth alpha fade-in (0.25s) & fade-out (0.25s)
        alpha = (
            f"if(lt(t,{st:.2f}),0,"
            f"if(lt(t,{st + 0.25:.2f}),(t-{st:.2f})/0.25,"
            f"if(lt(t,{en - 0.25:.2f}),1,"
            f"if(lt(t,{en:.2f}),({en:.2f}-t)/0.25,0))))"
        )
        if tag:
            vf_parts.append(
                f"drawtext=text='{tag}'{font_opt}:fontsize=26:fontcolor=0xE9D5FF:"
                f"alpha='{alpha}':x=(w-text_w)/2:y=1515:shadowcolor=black@0.65:shadowx=0:shadowy=2"
            )
        # Wrap long lines cleanly into max 2 lines (~26 chars per line)
        words = line.split()
        lines_out = []
        cur = ""
        for w in words:
            if len(cur) + len(w) + 1 <= 26:
                cur = f"{cur} {w}".strip()
            else:
                if cur:
                    lines_out.append(cur)
                cur = w
        if cur:
            lines_out.append(cur)
        lines_out = lines_out[:2]

        base_y = 1565 if len(lines_out) == 1 else 1555
        for li, ltxt in enumerate(lines_out):
            vf_parts.append(
                f"drawtext=text='{ltxt}'{font_opt}:fontsize=52:fontcolor=white:"
                f"alpha='{alpha}':x=(w-text_w)/2:y={base_y + li * 66}:"
                f"shadowcolor=black@0.75:shadowx=0:shadowy=4"
            )

    vf_parts.append("format=yuv420p")
    vf_str = ",".join(vf_parts)

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", raw_mp4,
            "-i", bgm_wav,
            "-vf", vf_str,
            "-filter_complex", "[1:a]lowpass=f=7500,loudnorm=I=-15:TP=-1.5:LRA=11[bgm]",
            "-map", "0:v:0",
            "-map", "[bgm]",
            "-c:v", "libx264", "-preset", "medium", "-crf", "17",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-shortest",
            "-movflags", "+faststart",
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
        initial_claude_idr = int((ep_json.get("costBreakdown") or {}).get("claudeIdr") or 240)

        for idx, shot_scene in enumerate(shots, start=1):
            fix_note = ""
            best_url = None
            best_qc = None
            best_score = -1
            shot_retries = 0

            for attempt in range(MAX_QC_RETRIES + 1):
                full_prompt = (
                    f"STRICT CHARACTER CONSISTENCY FROM REFERENCE PORTRAIT & MASTER BOARD "
                    f"(KEEP SIGNATURE LEFT-SIDE BIRTHMARK STRICTLY ON HER LEFT CHEEK/EYE ONLY — NEVER ON HER RIGHT CHEEK, JAWLINE GAP, HETEROCHROMIA EYES, LAVENDER WAVY HAIR & FACE 100% IDENTICAL):\n{char_dna}\n\n"
                    + (f"STRICT HOME ENVIRONMENT CONSISTENCY FROM ROOM REFERENCE BOARD:\n{loc_dna}\n\n" if loc_dna else "")
                    + f"0.1% ULTRA-LUXURY SUPERMODEL EDITORIAL PHOTOGRAPHY (WINNIE HARLOW INSTAGRAM BENCHMARK — ENVIOUS BEYOND-AVERAGE WEALTH & COUTURE AESTHETIC, REAL CAMERA FLASH/GOLDEN SUNLIGHT, SUBTLE 35MM FILM GRAIN, REAL SKIN PORES):\n{shot_scene}\n\n"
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
            # === GOOGLE VEO 3.1 LITE (8s, Rp6,480) + HOLLYWOOD EDITORIAL TEXT + LUXURY LOUNGE MUSIC ===
            motion_prompt = (
                "Hollywood 35mm luxury lifestyle editorial cinema shot in smooth slow motion. "
                "Camera glides gracefully revealing her effortless movement and extravagant ultra-luxury surroundings — "
                "soft breeze moving her long lavender wavy hair, poised confident posture, subtle genuine smile, golden filmic light flares. "
                "CRITICAL: Preserve her exact facial features and birthmark strictly on her LEFT cheek only — never mirror or shift it to her right cheek. "
                "Silent film motion only, zero talking, zero speech."
            )
            print("[Veo 3.1 Lite + Hollywood] Animating 8s Luxury Reel...")
            try:
                vres = fal_queue_run(
                    "fal-ai/veo3.1/lite/image-to-video",
                    {
                        "prompt": motion_prompt,
                        "image_url": image_urls[0],
                        "aspect_ratio": "9:16",
                        "duration": "8s",
                        "resolution": "720p",
                        "generate_audio": False,
                    },
                    fal_key,
                    max_wait_sec=360,
                )
            except Exception as veo_err:
                if "content_policy_violation" in str(veo_err) or "422" in str(veo_err):
                    vres = fal_queue_run(
                        "fal-ai/veo3.1/lite/image-to-video",
                        {
                            "prompt": "Gentle slow-motion luxury editorial film, smooth camera glide, soft natural light, breeze moving hair, keep exact face unchanged, no speech.",
                            "image_url": image_urls[0],
                            "aspect_ratio": "9:16",
                            "duration": "8s",
                            "resolution": "720p",
                            "generate_audio": False,
                        },
                        fal_key,
                        max_wait_sec=360,
                    )
                else:
                    raise

            fal_vid = (vres.get("video") or {}).get("url") or vres.get("video_url")
            if not fal_vid:
                raise RuntimeError(f"Veo 3.1 Lite returned no video URL: {json.dumps(vres)[:300]}")

            with tempfile.TemporaryDirectory() as tmpdir:
                raw_mp4 = os.path.join(tmpdir, "raw_veo.mp4")
                final_mp4 = os.path.join(tmpdir, "hollywood_reel.mp4")
                _, raw_bytes = http_req(str(fal_vid), timeout=180)
                with open(raw_mp4, "wb") as f:
                    f.write(raw_bytes)

                on_screen = inf.get("onScreenTexts") or [
                    {"start": 0.2, "end": 2.6, "topTag": "POV • 0.1% LIFE", "line": ep.get("hook_text") or ep.get("title") or "Soft life, different altitude."},
                    {"start": 2.7, "end": 5.5, "topTag": "LILAC NOIR", "line": "Hidup yang dulu cuma ada di vision board."},
                    {"start": 5.6, "end": 7.9, "topTag": "@UNBOXINGHARIAN", "line": "Save buat manifestasi tahun ini."},
                ]
                print("[Hollywood Finish] Applying cinema color grade, animated Vogue text beats & luxury lounge music...")
                hollywood_finish_reel(raw_mp4, on_screen, final_mp4)
                with open(final_mp4, "rb") as f:
                    fin_bytes = f.read()

            vid_path = f"influencer/{client_slug}/{ep['episode_id']}/hollywood-veo-8s-{int(time.time())}.mp4"
            video_url = supabase_upload(sb_url, sb_key, vid_path, fin_bytes, "video/mp4")
            video_cost_idr = COST_VEO31_LITE_8S_IDR
            final_dur_sec = 8
            print(f"[Hollywood Finish] Uploaded 8s Luxury Reel MP4: {video_url}")

        total_cost_idr = pre_video_total + video_cost_idr
        parts = list(pre_parts)
        if video_cost_idr > 0:
            parts.append(f"Veo 8s + Hollywood Edit Rp{video_cost_idr:,}")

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
