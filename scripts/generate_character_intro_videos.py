"""
Generate REAL talking character introduction videos using Google Veo 3.1 Lite (`fal-ai/veo3.1/lite/image-to-video`)
and upload crisp 720x720 H.264 MP4s to Supabase Storage `reels-videos/character-intros/<slug>.mp4`.

Usage (via GitHub Actions with FAL_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY):
  python scripts/generate_character_intro_videos.py --slugs ruang-iman-mascot,fajar-cozy,gio-santai,alya-night,nisa-chill
"""
import argparse
import concurrent.futures
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

APP_BASE = "https://pabriksosmed.profesoronline.id"

UNIFORM_INTRO = (
    "Halo, salam kenal! Aku siap menemani konten harianmu dengan gaya santai, jelas, "
    "dan bikin penonton betah nonton sampai habis."
)

LUMEN_INTRO = (
    "Halo sahabat Ruang Iman, aku Lumen! Di meja ini aku siap menemani obrolan hangat, "
    "belajar firman, dan menguatkan hatimu setiap hari."
)

CHARACTER_SPECS = {
    "ruang-iman-mascot": {
        "image_url": f"{APP_BASE}/characters/dialog-3d/ruang-iman-mascot.jpg",
        "prompt": (
            "Cozy indie low-poly faceted 3D animated short video on a warm wooden desk at night with soft navy bokeh lights. "
            "Keep the exact golden sunburst low-poly clay mascot with midnight-navy ring, tiny gold forehead cross, "
            "and open miniature white-and-gold book 100% consistent. "
            "The cute mascot comes alive and speaks warmly directly to camera: its small mouth opens and closes naturally in sync with speech, "
            "cute blocky eyes blink gently, its raised golden hand waves warmly in a friendly greeting gesture while talking, "
            "subtle joyful bounce on its little feet. Static locked tripod camera, smooth cinema 3D animation. "
            f"Speaking warmly in native Jakarta Indonesian local accent: \"{LUMEN_INTRO}\""
        ),
    },
    "fajar-cozy": {
        "image_url": f"{APP_BASE}/characters/dialog-3d/fajar-cozy.jpg",
        "prompt": (
            "Cozy indie stylized 3D animated character introduction portrait in a warm nighttime room with soft desk lamp bokeh. "
            "Keep the exact young man in round glasses, tousled brown hair, and cream hoodie 100% identical to the reference image. "
            "He looks directly into the camera and speaks warmly with natural realistic lip-sync mouth movement, "
            "natural eye blinks, friendly eyebrow raises, gentle conversational head nods, and warm welcoming smile. "
            "Locked steady camera, smooth high-end 3D animation, zero morphing. "
            f"Speaking naturally as a friendly Jakarta Indonesian young man: \"{UNIFORM_INTRO}\""
        ),
    },
    "gio-santai": {
        "image_url": f"{APP_BASE}/characters/dialog-3d/gio-santai.jpg",
        "prompt": (
            "Cozy indie stylized 3D animated character introduction portrait in a warm nighttime room with soft desk lamp bokeh. "
            "Keep the exact young man in grey knit beanie and blue denim jacket 100% identical to the reference image. "
            "He looks directly into the camera and talks playfully with expressive natural mouth movement, "
            "blinking eyes, charismatic smirk-to-smile expression, and casual upbeat head nods while introducing himself. "
            "Locked steady camera, smooth high-end 3D animation, zero morphing. "
            f"Speaking naturally as a casual upbeat Jakarta Indonesian young man: \"{UNIFORM_INTRO}\""
        ),
    },
    "alya-night": {
        "image_url": f"{APP_BASE}/characters/dialog-3d/alya-night.jpg",
        "prompt": (
            "Cozy indie stylized 3D animated character introduction portrait in a warm nighttime room with soft desk lamp bokeh. "
            "Keep the exact young woman with shoulder-length brown hair, tiny hair clip, and lavender knit sweater 100% identical to the reference image. "
            "She looks directly into the camera and speaks gently with smooth natural lip-sync mouth movement, "
            "soft natural eye blinks, warm empathetic smile, and subtle graceful head tilt while introducing herself. "
            "Locked steady camera, smooth high-end 3D animation, zero morphing. "
            f"Speaking warmly as a gentle Jakarta Indonesian young woman: \"{UNIFORM_INTRO}\""
        ),
    },
    "nisa-chill": {
        "image_url": f"{APP_BASE}/characters/dialog-3d/nisa-chill.jpg",
        "prompt": (
            "Cozy indie stylized 3D animated character introduction portrait in a warm nighttime room with soft desk lamp bokeh. "
            "Keep the exact young woman in sage-green hijab, round glasses, and charcoal cardigan 100% identical to the reference image. "
            "She looks directly into the camera and speaks warmly with clear natural lip-sync mouth movement, "
            "natural blinking eyes, cheerful approachable smile, and friendly conversational head nods while introducing herself. "
            "Locked steady camera, smooth high-end 3D animation, zero morphing. "
            f"Speaking warmly as a friendly Jakarta Indonesian young woman: \"{UNIFORM_INTRO}\""
        ),
    },
}


def http_req(url: str, method: str = "GET", headers: dict | None = None, body: bytes | None = None, timeout: int = 90):
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", "ignore")
        raise RuntimeError(f"HTTP {e.code} on {url}: {err_body[:400]}")


def fal_veo31_run(image_url: str, prompt: str, fal_key: str) -> str:
    endpoint = "fal-ai/veo3.1/lite/image-to-video"
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}

    # Try 6s + auto aspect ratio first (cheaper & square-preserving), fallback cleanly to 8s + 9:16
    attempts = [
        {"prompt": prompt, "image_url": image_url, "aspect_ratio": "auto", "resolution": "720p", "duration": "6s", "generate_audio": True},
        {"prompt": prompt, "image_url": image_url, "aspect_ratio": "16:9", "resolution": "720p", "duration": "6s", "generate_audio": True},
        {"prompt": prompt, "image_url": image_url, "aspect_ratio": "9:16", "resolution": "720p", "duration": "8s", "generate_audio": True},
    ]

    sub = None
    last_err = None
    for payload in attempts:
        try:
            _, raw = http_req(
                f"https://queue.fal.run/{endpoint}",
                method="POST",
                headers=headers,
                body=json.dumps(payload).encode("utf-8"),
                timeout=45,
            )
            sub = json.loads(raw.decode("utf-8"))
            print(f"  [Veo3.1] Submitted duration={payload['duration']} ar={payload['aspect_ratio']} req={sub.get('request_id')}")
            break
        except Exception as e:
            last_err = e
            print(f"  [Veo3.1] Payload rejected ({payload['duration']}/{payload['aspect_ratio']}): {e}")

    if not sub:
        raise RuntimeError(f"Failed to submit Veo 3.1 Lite job: {last_err}")

    req_id = sub.get("request_id", "")
    status_url = sub.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
    response_url = sub.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"

    deadline = time.time() + 420
    while time.time() < deadline:
        time.sleep(5)
        _, st_raw = http_req(status_url, headers={"Authorization": f"Key {fal_key}"}, timeout=30)
        st = json.loads(st_raw.decode("utf-8"))
        status = st.get("status")
        if status == "COMPLETED":
            _, out_raw = http_req(response_url, headers={"Authorization": f"Key {fal_key}"}, timeout=45)
            out = json.loads(out_raw.decode("utf-8"))
            vid_url = (out.get("video") or {}).get("url") or (out.get("output") or {}).get("video", {}).get("url") or out.get("url")
            if not vid_url:
                raise RuntimeError(f"Completed without video url: {json.dumps(out)[:300]}")
            return str(vid_url)
        if status == "FAILED":
            raise RuntimeError(f"Veo 3.1 Lite FAILED: {json.dumps(st)[:400]}")

    raise RuntimeError(f"Timed out waiting for Veo 3.1 Lite req={req_id}")


def process_one(slug: str, fal_key: str, sb_url: str, sb_key: str):
    spec = CHARACTER_SPECS[slug]
    print(f"[{slug}] Generating real talking intro via Google Veo 3.1 Lite...")
    vid_url = fal_veo31_run(spec["image_url"], spec["prompt"], fal_key)
    _, raw_mp4 = http_req(vid_url, timeout=180)

    # Center-crop to crisp 720x720 square H.264 MP4 with faststart so it loads instantaneously inside 1:1 portrait cards
    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tf_in:
        tf_in.write(raw_mp4)
        in_path = tf_in.name
    out_path = in_path + "_sq.mp4"

    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", in_path,
                "-vf", "crop='min(iw,ih)':'min(iw,ih)',scale=640:640:flags=lanczos",
                "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "128k",
                "-movflags", "+faststart",
                out_path,
            ],
            check=True,
            capture_output=True,
        )
        with open(out_path, "rb") as f:
            final_bytes = f.read()
    finally:
        if os.path.exists(in_path):
            os.remove(in_path)
        if os.path.exists(out_path):
            os.remove(out_path)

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
    public_url = f"{sb_url.rstrip('/')}/storage/v1/object/public/reels-videos/{storage_path}"
    print(f"[OK] {slug} -> {len(final_bytes):,} bytes -> {public_url}")
    return slug


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--slugs",
        default="ruang-iman-mascot,fajar-cozy,gio-santai,alya-night,nisa-chill",
        help="Comma-separated character slugs to render",
    )
    args = parser.parse_args()
    slugs = [s.strip() for s in args.slugs.split(",") if s.strip() in CHARACTER_SPECS]
    if not slugs:
        raise SystemExit("No valid character slugs specified.")

    fal_key = os.environ["FAL_KEY"].strip()
    sb_url = os.environ["SUPABASE_URL"].strip()
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()

    print(f"Rendering {len(slugs)} Dialog 3D talking intro videos via Veo 3.1 Lite: {slugs}")
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(process_one, slug, fal_key, sb_url, sb_key) for slug in slugs]
        for fut in concurrent.futures.as_completed(futs):
            fut.result()

    print("All requested Veo 3.1 Lite character talking intro videos uploaded!")


if __name__ == "__main__":
    main()
