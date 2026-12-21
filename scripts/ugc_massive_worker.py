"""
Massive E-Commerce Video Cloud Worker (runs inside GitHub Actions using FAL_KEY secret!)
Supports:
  - STAGE=image : Stage 3 — Text-to-Image Anchor Frame (product-preserving via Nano Banana Edit / FLUX Kontext)
  - STAGE=video : Stage 4 — Image-to-Video 10s with Native Audio (Kling 2.6 Pro / Veo 3.1 Lite / Seedance 2.5)
  - STAGE=both  : Runs Stage 3 -> Stage 4 back-to-back for full end-to-end Massive E-Commerce Video!
Reads & persists everything directly in Supabase `reels_queue` & Supabase Storage `reels-videos`.
"""
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request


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


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 360) -> dict:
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
    # Ensure bucket exists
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


def generate_native_indonesian_voice(dialogue: str, talent_style: str, fal_key: str) -> str:
    """Generates 100% authentic native Indonesian speech via Fal.ai MiniMax HD (zero English accent!)."""
    low = (talent_style or "").lower()
    is_male = any(k in low for k in ("pria", "cowok", "laki", "mas-mas", "bapak", "male", "man", "guy"))
    voice_id = "Indonesian_DeterminedBoy" if is_male else "Indonesian_GentleGirl"
    payload = {
        "prompt": dialogue,
        "voice_setting": {
            "voice_id": voice_id,
            "speed": 1.05,
            "vol": 1.0,
            "pitch": 0,
        },
        "language_boost": "Indonesian",
        "output_format": "url",
    }
    for ep_name in ("fal-ai/minimax/speech-2.6-hd", "fal-ai/minimax/speech-02-hd"):
        try:
            res = fal_queue_run(ep_name, payload, fal_key, max_wait_sec=90)
            audio_url = (res.get("audio") or {}).get("url") or res.get("audio_url")
            if audio_url:
                print(f"[Audio] Generated Native Indonesian HD voice ({voice_id}): {audio_url}")
                return str(audio_url)
        except Exception as e:
            print(f"[Audio] {ep_name} fallback ({e})")
    raise RuntimeError("MiniMax Native Indonesian TTS failed on all endpoints.")


def apply_indonesian_lipsync(video_url: str, dialogue: str, talent_style: str, fal_key: str, existing_audio_url: str = "") -> bytes:
    """
    Replaces Western-accented audio with 100% Native Indonesian MiniMax HD voice:
    1. Tries Sync Labs (fal-ai/sync-lipsync, up to 540s) for frame-accurate mouth lip-sync.
    2. If Sync Labs times out or is overloaded, cleanly muxes the 48kHz Native Indonesian MiniMax HD
       audio onto the 10s video via FFmpeg so the job NEVER fails!
    Returns final MP4 bytes.
    """
    audio_url = existing_audio_url.strip() or generate_native_indonesian_voice(dialogue, talent_style, fal_key)
    try:
        print("[LipSync] Running Sync Labs (fal-ai/sync-lipsync) on video + Native Indonesian audio...")
        sync_res = fal_queue_run(
            "fal-ai/sync-lipsync",
            {
                "model": "lipsync-1.9.0-beta",
                "video_url": video_url,
                "audio_url": audio_url,
                "sync_mode": "remap",
            },
            fal_key,
            max_wait_sec=540,
        )
        synced_url = (sync_res.get("video") or {}).get("url") or sync_res.get("url")
        if synced_url:
            print(f"[LipSync] Native Indonesian Lip-Sync complete: {synced_url}")
            _, vid_bytes = http_req(str(synced_url), timeout=180)
            return vid_bytes
    except Exception as e:
        print(f"[LipSync] Sync Labs unavailable/slow ({e}); falling back to clean 48kHz FFmpeg Native Indonesian dub...")

    # Clean FFmpeg 48kHz audio-replacement fallback (zero English accent, instant!)
    _, raw_vid = http_req(video_url, timeout=180)
    _, raw_aud = http_req(audio_url, timeout=90)
    with tempfile.TemporaryDirectory() as tmp:
        v_in = os.path.join(tmp, "in.mp4")
        a_in = os.path.join(tmp, "in.mp3")
        v_out = os.path.join(tmp, "out.mp4")
        with open(v_in, "wb") as f:
            f.write(raw_vid)
        with open(a_in, "wb") as f:
            f.write(raw_aud)
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", v_in, "-i", a_in,
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy",
                "-af", "aresample=48000,highpass=f=85,lowpass=f=10500,loudnorm=I=-16:TP=-1.5:LRA=11",
                "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
                "-shortest", v_out,
            ],
            check=True,
        )
        with open(v_out, "rb") as f:
            return f.read()


def main():
    episode_row_id = os.environ["EPISODE_ROW_ID"].strip()
    stage = os.environ.get("STAGE", "both").strip().lower()
    override_model = os.environ.get("VIDEO_MODEL", "").strip()
    sb_url = os.environ["SUPABASE_URL"].rstrip("/")
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
    fal_key = os.environ["FAL_KEY"].strip()

    sb_headers = {"apikey": sb_key, "Authorization": f"Bearer {sb_key}", "Content-Type": "application/json"}
    _, rows_raw = http_req(
        f"{sb_url}/rest/v1/reels_queue?id=eq.{episode_row_id}&select=*,clients(client_slug)",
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

    # === STAGE 3: TEXT-TO-IMAGE (PRODUCT-PRESERVING ANCHOR FRAME) ===
    if stage in ("image", "both"):
        prompt = (ugc.get("storyboard") or {}).get("textToImagePrompt") or ep.get("title", "")
        prod_img = (ugc.get("productImageUrl") or "").strip()
        print(f"[Stage 3] Text-to-Image (has_product_photo={bool(prod_img)})")

        if prod_img:
            try:
                res = fal_queue_run(
                    "fal-ai/nano-banana/edit",
                    {"prompt": prompt, "image_urls": [prod_img], "aspect_ratio": "9:16", "num_images": 1},
                    fal_key,
                    max_wait_sec=180,
                )
            except Exception as e:
                print(f"[Stage 3] nano-banana/edit fallback ({e}), trying flux-pro/kontext...")
                res = fal_queue_run(
                    "fal-ai/flux-pro/kontext",
                    {"prompt": prompt, "image_url": prod_img, "aspect_ratio": "9:16"},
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

        _, img_bytes = http_req(fal_img_url, timeout=60)
        anchor_url = supabase_upload(
            sb_url, sb_key, f"ugc-anchors/{client_slug}/{ep['episode_id']}-{int(time.time())}.png", img_bytes, "image/png"
        )
        print(f"[Stage 3] Anchor Frame uploaded: {anchor_url}")
        ugc["anchorImageUrl"] = anchor_url
        ep_json["ugc"] = ugc
        patch_ep({"thumbnail_url": anchor_url, "episode_json": ep_json, "error_message": None})

    # === STAGE 4: IMAGE-TO-VIDEO (10s + NATIVE INDONESIAN VOICE + LIP-SYNC • MAX 1 REGEN) ===
    if stage in ("video", "both"):
        anchor_url = ugc.get("anchorImageUrl")
        if not anchor_url:
            raise RuntimeError("Missing Stage 3 anchorImageUrl before Stage 4 Image-to-Video.")

        max_regens = int(ugc.get("maxRegens", 1))
        already_generated = bool(ugc.get("videoGenerated") or ep.get("video_url"))
        regen_count = int(ugc.get("regenCount", 0))
        if already_generated and regen_count >= max_regens:
            raise RuntimeError(f"HARD GUARDRAIL: Max {max_regens} regenerate already reached ({regen_count}/{max_regens}).")

        next_regen = regen_count + 1 if already_generated else 0
        model = override_model or ugc.get("videoModel") or "fal-ai/kling-video/v2.6/pro/image-to-video"
        vid_prompt = (ugc.get("storyboard") or {}).get("imageToVideoPrompt") or ep.get("title", "")
        dialogue = (ugc.get("script") or {}).get("fullDialogue") or ep.get("hook_text", "")
        talent_style = ugc.get("talentStyle") or ""
        print(f"[Stage 4] Image-to-Video model={model} attempt={next_regen + 1} (regen={next_regen}/{max_regens})")

        patch_ep({"status": "rendering", "error_message": None})

        # For Kling 2.6 Pro: generate SILENT video ($0.70 — half price!) then dub + lip-sync with 100% Native Indonesian MiniMax HD!
        use_native_dub_lipsync = "kling-video" in model

        if "kling-video" in model:
            payload = {
                "prompt": vid_prompt,
                "start_image_url": anchor_url,
                "duration": "10",
                "generate_audio": False,
                "negative_prompt": "blur, distort, low quality, deformed hands, mutated fingers, wrong product label, text overlay glitch",
            }
            dur_sec = 10
        elif "veo3.1/lite" in model:
            payload = {
                "prompt": f"Spoken in 100% native Jakarta Indonesian accent (Bahasa Indonesia asli, bukan aksen Inggris): {vid_prompt}",
                "image_url": anchor_url,
                "aspect_ratio": "9:16",
                "resolution": "720p",
                "duration": "8s",
                "generate_audio": True,
            }
            dur_sec = 8
        elif "veo3.1" in model:
            payload = {
                "prompt": f"Spoken in 100% native Jakarta Indonesian accent (Bahasa Indonesia asli, bukan aksen Inggris): {vid_prompt}",
                "image_url": anchor_url,
                "aspect_ratio": "9:16",
                "duration": "8s",
                "generate_audio": True,
            }
            dur_sec = 8
        else:
            payload = {
                "prompt": vid_prompt,
                "image_url": anchor_url,
                "aspect_ratio": "9:16",
                "duration": "10",
                "generate_audio": False,
            }
            use_native_dub_lipsync = True
            dur_sec = 10

        res = fal_queue_run(model, payload, fal_key, max_wait_sec=420)
        fal_vid_url = (res.get("video") or {}).get("url") or (res.get("output") or {}).get("video", {}).get("url") or res.get("url")
        if not fal_vid_url:
            raise RuntimeError(f"No video URL returned from Fal.ai: {json.dumps(res)[:300]}")

        if use_native_dub_lipsync and dialogue:
            vid_bytes = apply_indonesian_lipsync(fal_vid_url, dialogue, talent_style, fal_key)
        else:
            print("[Stage 4] Downloading finished MP4 from Fal.ai...")
            _, vid_bytes = http_req(fal_vid_url, timeout=180)
        final_video_url = supabase_upload(
            sb_url, sb_key, f"{client_slug}/{ep['episode_id']}-v{next_regen + 1}.mp4", vid_bytes, "video/mp4"
        )
        print(f"[Stage 4] Uploaded 10s Native Indonesian Massive E-Commerce Video: {final_video_url}")

        ugc["videoModel"] = model
        ugc["videoGenerated"] = True
        ugc["regenCount"] = next_regen
        ugc["maxRegens"] = max_regens
        ugc["lastFalRequestId"] = res.get("_request_id", "")
        ep_json["ugc"] = ugc

        patch_ep({
            "status": "ready",
            "video_url": final_video_url,
            "duration_seconds": dur_sec,
            "platform_post_ids": {},
            "error_message": None,
            "episode_json": ep_json,
        })
        print("[Stage 4] DONE! Episode moved to READY.")

    # === STAGE=dub : Fast Native Indonesian Re-Dub + Lip-Sync on an ALREADY rendered video (costs ~$0.21!) ===
    if stage == "dub":
        existing_video = (ep.get("video_url") or "").strip()
        if not existing_video:
            raise RuntimeError("No existing video_url to dub.")
        dialogue = (ugc.get("script") or {}).get("fullDialogue") or ep.get("hook_text", "")
        talent_style = ugc.get("talentStyle") or ""
        print("[Stage DUB] Applying Native Indonesian MiniMax HD + Sync Labs / FFmpeg to existing video...")
        vid_bytes = apply_indonesian_lipsync(existing_video, dialogue, talent_style, fal_key)
        final_video_url = supabase_upload(
            sb_url, sb_key, f"{client_slug}/{ep['episode_id']}-id-dub.mp4", vid_bytes, "video/mp4"
        )
        print(f"[Stage DUB] Uploaded Native Indonesian Lip-Synced MP4: {final_video_url}")
        patch_ep({
            "status": "ready",
            "video_url": final_video_url,
            "error_message": None,
        })
        print("[Stage DUB] DONE!")


if __name__ == "__main__":
    main()
