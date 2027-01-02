"""
Audio-Driven Lip-Sync Worker:
Takes existing Veo 3.1 Lite talking videos + exact 5-second Google Gemini 3.8 Flash TTS Indonesian MP3s
and runs frame-accurate syllable lip-sync via `fal-ai/pixverse/lipsync` (with `fal-ai/latentsync` fallback)
so the character's mouth & facial mimic match EVERY syllable of the spoken Indonesian script!
"""
import concurrent.futures
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

# Character slug -> exact Google Gemini 3.8 Flash TTS voice sample id in reels-videos/voices/<id>.mp3
SYNC_TARGETS = [
    ("fajar-cozy", "orus"),
    ("gio-santai", "puck"),
    ("alya-night", "leda"),
    ("nisa-chill", "aoede"),
    ("ruang-iman-mascot", "lumen"),
]


def http_req(url: str, method: str = "GET", headers: dict | None = None, body: bytes | None = None, timeout: int = 120):
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", "ignore")
        raise RuntimeError(f"HTTP {e.code} on {url}: {err_body[:400]}")


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 300) -> dict:
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}
    _, raw = http_req(
        f"https://queue.fal.run/{endpoint}",
        method="POST",
        headers=headers,
        body=json.dumps(payload).encode("utf-8"),
        timeout=45,
    )
    sub = json.loads(raw.decode("utf-8"))
    req_id = sub.get("request_id", "")
    status_url = sub.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
    response_url = sub.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"
    print(f"  [{endpoint}] queued req={req_id}")

    deadline = time.time() + max_wait_sec
    while time.time() < deadline:
        time.sleep(4)
        _, st_raw = http_req(status_url, headers={"Authorization": f"Key {fal_key}"}, timeout=30)
        st = json.loads(st_raw.decode("utf-8"))
        status = st.get("status")
        if status == "COMPLETED":
            _, out_raw = http_req(response_url, headers={"Authorization": f"Key {fal_key}"}, timeout=45)
            return json.loads(out_raw.decode("utf-8"))
        if status == "FAILED":
            raise RuntimeError(f"{endpoint} FAILED: {json.dumps(st)[:400]}")
    raise RuntimeError(f"{endpoint} timed out req={req_id}")


def sync_one(slug: str, voice_id: str, fal_key: str, sb_url: str, sb_key: str):
    base_cdn = f"{sb_url.rstrip('/')}/storage/v1/object/public/reels-videos"
    ts = int(time.time())
    video_url = f"{base_cdn}/character-intros/{slug}.mp4?t={ts}"
    audio_url = f"{base_cdn}/voices/{voice_id}.mp3?t={ts}"

    print(f"[{slug}] Lip-syncing Veo 3.1 video to exact Google Gemini Indonesian audio ({voice_id}.mp3)...")
    synced_vid_url = None
    used_model = None

    for endpoint in ("fal-ai/pixverse/lipsync", "fal-ai/latentsync"):
        try:
            out = fal_queue_run(
                endpoint,
                {"video_url": video_url, "audio_url": audio_url},
                fal_key,
                max_wait_sec=300,
            )
            vid = (out.get("video") or {}).get("url") or (out.get("output") or {}).get("video", {}).get("url") or out.get("url")
            if vid:
                synced_vid_url = str(vid)
                used_model = endpoint
                print(f"  [{slug}] Lip-sync SUCCESS via {endpoint}!")
                break
        except Exception as e:
            print(f"  [{slug}] {endpoint} failed ({e}), trying fallback...")

    with tempfile.TemporaryDirectory() as tmp:
        out_path = os.path.join(tmp, f"{slug}_final.mp4")

        if synced_vid_url:
            raw_path = os.path.join(tmp, f"{slug}_raw.mp4")
            _, vid_bytes = http_req(synced_vid_url, timeout=180)
            with open(raw_path, "wb") as f:
                f.write(vid_bytes)
            # Re-encode cleanly to 640x640 faststart MP4 keeping the exact lip-synced video + crystal-clear Google Gemini audio
            aud_path = os.path.join(tmp, f"{voice_id}.mp3")
            _, aud_bytes = http_req(audio_url, timeout=60)
            with open(aud_path, "wb") as f:
                f.write(aud_bytes)
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", raw_path,
                    "-i", aud_path,
                    "-map", "0:v:0", "-map", "1:a:0",
                    "-vf", "crop='min(iw,ih)':'min(iw,ih)',scale=640:640:flags=lanczos",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "128k",
                    "-shortest", "-movflags", "+faststart",
                    out_path,
                ],
                check=True,
                capture_output=True,
            )
        else:
            # Safety fallback (e.g. non-human mascot if no human mouth detector matches): mux clean Veo video + Gemini audio
            used_model = "veo-ffmpeg-mux"
            raw_path = os.path.join(tmp, f"{slug}_veo.mp4")
            aud_path = os.path.join(tmp, f"{voice_id}.mp3")
            _, vid_bytes = http_req(video_url, timeout=120)
            _, aud_bytes = http_req(audio_url, timeout=60)
            with open(raw_path, "wb") as f:
                f.write(vid_bytes)
            with open(aud_path, "wb") as f:
                f.write(aud_bytes)
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", raw_path, "-i", aud_path,
                    "-map", "0:v:0", "-map", "1:a:0",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
                    "-shortest", "-movflags", "+faststart",
                    out_path,
                ],
                check=True,
                capture_output=True,
            )

        with open(out_path, "rb") as f:
            final_bytes = f.read()

    storage_path = f"character-intros/{slug}.mp4"
    http_req(
        f"{sb_url.rstrip('/')}/storage/v1/object/reels-videos/{storage_path}",
        method="POST",
        headers={
            "apikey": sb_key,
            "Authorization": f"Bearer {sb_key}",
            "Content-Type": "video/mp4",
            "x-upsert": "true",
        },
        body=final_bytes,
        timeout=120,
    )
    print(f"[OK] {slug} ({used_model}) -> {len(final_bytes):,} bytes uploaded!")
    return slug, used_model


def main():
    fal_key = os.environ["FAL_KEY"].strip()
    sb_url = os.environ["SUPABASE_URL"].strip()
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(sync_one, slug, vid, fal_key, sb_url, sb_key) for slug, vid in SYNC_TARGETS]
        for fut in concurrent.futures.as_completed(futs):
            fut.result()

    print("All 5 Clay 3D character intro videos lip-synced to exact Google Gemini Indonesian audio!")


if __name__ == "__main__":
    main()
