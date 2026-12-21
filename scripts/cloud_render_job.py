"""
Cloud Render Worker Wrapper (runs inside GitHub Actions with ZERO PC required!)
- If JOB_ID + SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set:
  1. Fetches `brand_kit` & `episode_json` from Supabase `reels_queue`
  2. Writes them to clients/<client_id>/... and runs scripts/build_reel.py
  3. Uploads the finished 1080x1920 MP4 to Supabase Storage bucket `reels-videos`
  4. Calls CALLBACK_URL (/api/webhooks/render-complete) with the public MP4 URL!
- Otherwise runs local JSON directly via scripts/build_reel.py.
"""
import json
import os
import subprocess
import urllib.error
import urllib.request

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def http_json(url: str, method: str = "GET", headers: dict | None = None, body: dict | None = None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=60) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


def main():
    client_id = os.environ["CLIENT_ID"]
    episode_id = os.environ["EPISODE_ID"]
    job_id = os.environ.get("JOB_ID", "")
    callback_url = os.environ.get("CALLBACK_URL", "")
    webhook_secret = os.environ.get("RENDER_WEBHOOK_SECRET", "")
    sb_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    sb_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

    # 1. If triggered by SaaS app, hydrate brand.json & episode.json from Supabase
    if job_id and sb_url and sb_key:
        print(f"[CloudWorker] Hydrating job {job_id} from Supabase...")
        headers = {"apikey": sb_key, "Authorization": f"Bearer {sb_key}"}
        rows = http_json(
            f"{sb_url}/rest/v1/reels_queue?id=eq.{job_id}&select=*,clients(client_slug,brand_kit)",
            headers=headers,
        )
        if not rows:
            raise RuntimeError(f"Job {job_id} not found in Supabase reels_queue.")
        row = rows[0]
        client_obj = row["clients"]
        client_id = client_obj["client_slug"]
        episode_id = row["episode_id"]

        client_dir = os.path.join(WORKSPACE, "clients", client_id)
        ep_dir = os.path.join(client_dir, "episodes")
        os.makedirs(ep_dir, exist_ok=True)
        bk = client_obj.get("brand_kit") or {}
        bk.setdefault("clientId", client_id)
        bk.setdefault("watermarkText", client_id.upper())
        bk.setdefault("colors", {
            "bgDark": "#070C14", "primary": "#10B981", "primaryLight": "#34D399",
            "gold": "#F5B82E", "goldLight": "#FDE047", "accent": "#F97316",
            "danger": "#EF4444", "info": "#38BDF8",
        })
        # Ensure custom Brand Identity primary/gold colors override legacy light defaults
        colors = bk["colors"]
        if colors.get("primary") and colors.get("primary") != "#10B981" and colors.get("primaryLight") == "#34D399":
            colors["primaryLight"] = colors["primary"]
        if colors.get("gold") and colors.get("gold") != "#F5B82E" and colors.get("goldLight") == "#FDE047":
            colors["goldLight"] = colors["gold"]
        bk.setdefault("audio", {
            "ttsProvider": "edge", "voice": "id-ID-ArdiNeural",
            "defaultRate": "+6%", "bgmBpm": 122, "bgmVolume": 0.14,
        })
        with open(os.path.join(client_dir, "brand.json"), "w", encoding="utf-8") as f:
            json.dump(bk, f, ensure_ascii=False, indent=2)
        ep_json = row["episode_json"] or {}
        ep_json["episodeId"] = episode_id
        ep_json["clientId"] = client_id
        with open(os.path.join(ep_dir, f"{episode_id}.json"), "w", encoding="utf-8") as f:
            json.dump(ep_json, f, ensure_ascii=False, indent=2)

    # 2. Run universal audio + Remotion + 1080p FFmpeg build
    subprocess.run(
        ["python", "scripts/build_reel.py", "--client", client_id, "--episode", episode_id],
        cwd=WORKSPACE,
        check=True,
    )

    final_mp4 = os.path.join(WORKSPACE, "output", client_id, episode_id, f"{episode_id}.mp4")
    props_path = os.path.join(WORKSPACE, "output", client_id, episode_id, "render_props.json")
    with open(props_path, "r", encoding="utf-8") as f:
        duration_sec = json.load(f)["manifest"]["durationSeconds"]

    # 3. Ensure public bucket `reels-videos` exists, upload MP4 & notify Vercel webhook
    video_url = ""
    if sb_url and sb_key and os.path.exists(final_mp4):
        # Auto-create public bucket `reels-videos` if missing (ignores 409 already exists)
        try:
            create_bucket_req = urllib.request.Request(
                f"{sb_url}/storage/v1/bucket",
                data=json.dumps({"id": "reels-videos", "name": "reels-videos", "public": True}).encode("utf-8"),
                method="POST",
                headers={
                    "apikey": sb_key,
                    "Authorization": f"Bearer {sb_key}",
                    "Content-Type": "application/json",
                },
            )
            with urllib.request.urlopen(create_bucket_req, timeout=30) as resp:
                resp.read()
            print("[CloudWorker] Created public Supabase Storage bucket 'reels-videos'.")
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")
            print(f"[CloudWorker] Bucket check ({e.code}): {err_body[:160]}")

        storage_path = f"{client_id}/{episode_id}.mp4"
        upload_url = f"{sb_url}/storage/v1/object/reels-videos/{storage_path}"
        print(f"[CloudWorker] Uploading MP4 ({os.path.getsize(final_mp4)} bytes) to Supabase Storage: {storage_path}...")
        with open(final_mp4, "rb") as f:
            mp4_bytes = f.read()
        req = urllib.request.Request(
            upload_url,
            data=mp4_bytes,
            method="POST",
            headers={
                "apikey": sb_key,
                "Authorization": f"Bearer {sb_key}",
                "Content-Type": "video/mp4",
                "x-upsert": "true",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                resp.read()
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"Supabase upload failed ({e.code}): {err_body}") from e
        import time
        cache_bust = int(time.time())
        video_url = f"{sb_url}/storage/v1/object/public/reels-videos/{storage_path}?v={cache_bust}"
        print(f"[CloudWorker] Uploaded: {video_url}")

    if job_id and callback_url:
        print(f"[CloudWorker] Calling webhook {callback_url}...")
        http_json(
            callback_url,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "x-render-secret": webhook_secret,
            },
            body={
                "job_id": job_id,
                "video_url": video_url,
                "duration_seconds": duration_sec,
            },
        )
        print("[CloudWorker] Webhook delivered! Closed loop step complete.")


if __name__ == "__main__":
    main()
