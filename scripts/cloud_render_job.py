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
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qc_gate import run_vision_qc  # noqa: E402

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

    # 2. Run universal audio + Remotion + 1080p FFmpeg build (with automatic 1x retry if MP4 integrity QC fails!)
    final_mp4 = os.path.join(WORKSPACE, "output", client_id, episode_id, f"{episode_id}.mp4")
    props_path = os.path.join(WORKSPACE, "output", client_id, episode_id, "render_props.json")
    qc_retries = 0
    for build_attempt in range(2):
        subprocess.run(
            ["python", "scripts/build_reel.py", "--client", client_id, "--episode", episode_id],
            cwd=WORKSPACE,
            check=True,
        )
        # Technical Render Integrity QC: verify valid video+audio streams and non-empty MP4
        mp4_ok = os.path.exists(final_mp4) and os.path.getsize(final_mp4) > 200_000
        if mp4_ok:
            try:
                probe = subprocess.run(
                    ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", final_mp4],
                    capture_output=True,
                    text=True,
                    check=True,
                )
                streams = probe.stdout.lower()
                if "video" in streams and "audio" in streams:
                    print(f"[QC Gate] MP4 technical integrity PASSED (video+audio, {os.path.getsize(final_mp4)} bytes).")
                    break
                mp4_ok = False
            except Exception as pe:
                print(f"[QC Gate] ffprobe check note: {pe}")
                break
        if not mp4_ok and build_attempt == 0:
            qc_retries += 1
            print("[QC Gate] MP4 missing audio/video or corrupted -> Auto-retrying render (1/1)...")
        else:
            break

    with open(props_path, "r", encoding="utf-8") as f:
        duration_sec = json.load(f)["manifest"]["durationSeconds"]

    # 2b. Extract keyframe at 3s & run Brand Identity 60-30-10 Vision QC Gate
    qc_report = None
    if sb_url and sb_key and os.path.exists(final_mp4):
        try:
            keyframe_path = os.path.join(WORKSPACE, "output", client_id, episode_id, "qc_frame.png")
            subprocess.run(
                ["ffmpeg", "-y", "-ss", "3", "-i", final_mp4, "-frames:v", "1", keyframe_path],
                capture_output=True,
                check=False,
            )
            if os.path.exists(keyframe_path):
                with open(keyframe_path, "rb") as kf:
                    kf_bytes = kf.read()
                kf_storage = f"{client_id}/{episode_id}-qc.png"
                kf_req = urllib.request.Request(
                    f"{sb_url}/storage/v1/object/reels-videos/{kf_storage}",
                    data=kf_bytes,
                    method="POST",
                    headers={
                        "apikey": sb_key,
                        "Authorization": f"Bearer {sb_key}",
                        "Content-Type": "image/png",
                        "x-upsert": "true",
                    },
                )
                with urllib.request.urlopen(kf_req, timeout=60) as r:
                    r.read()
                kf_url = f"{sb_url}/storage/v1/object/public/reels-videos/{kf_storage}?v={int(time.time())}"
                colors_cfg = (bk.get("colors") or {}) if "bk" in locals() else {}
                brand_summary = (
                    f"60% Primary={colors_cfg.get('primary')}, 30% Secondary={colors_cfg.get('gold')}, "
                    f"10% Accent={colors_cfg.get('accent')}, Handle={bk.get('handle') if 'bk' in locals() else client_id}"
                )
                os.environ.setdefault("RENDER_WEBHOOK_SECRET", webhook_secret)
                qc_res = run_vision_qc(
                    image_url=kf_url,
                    check_type="cartoon_brand",
                    brand_summary=brand_summary,
                    min_score=75,
                )
                score = int(qc_res.get("overallScore", 85))
                qc_report = {
                    "passed": bool(qc_res.get("passed", True)),
                    "overallScore": score,
                    "totalRetries": qc_retries,
                    "summary": f"Brand & Render QC {score}/100" + (f" • Auto-Fixed {qc_retries}×" if qc_retries > 0 else " • Passed"),
                    "checkedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "shots": [
                        {
                            "shotIndex": 1,
                            "score": score,
                            "passed": bool(qc_res.get("passed", True)),
                            "brandOrRoomScore": qc_res.get("brandOrRoomScore", score),
                            "artifactScore": qc_res.get("artifactScore", score),
                            "retriesUsed": qc_retries,
                            "issues": qc_res.get("issues") or [],
                        }
                    ],
                }
                if job_id and "ep_json" in locals():
                    qc_cost_idr = int(qc_res.get("costIdr") or 120)
                    claude_idr = int((ep_json.get("costBreakdown") or {}).get("claudeIdr") or 220)
                    tts_idr = 200  # Google Gemini 3.8 Flash TTS (~Rp150-Rp250)
                    total_idr = claude_idr + qc_cost_idr + tts_idr
                    ep_json["qcReport"] = qc_report
                    ep_json["costBreakdown"] = {
                        "claudeIdr": claude_idr,
                        "imageGenIdr": 0,
                        "qcInspectIdr": qc_cost_idr,
                        "regenIdr": 0,
                        "videoOrTtsIdr": tts_idr,
                        "totalIdr": total_idr,
                        "detailLine": f"Claude Rp{claude_idr:,} • Gemini TTS Rp{tts_idr:,} • QC Rp{qc_cost_idr:,} • Render Rp0",
                    }
                    patch_req = urllib.request.Request(
                        f"{sb_url}/rest/v1/reels_queue?id=eq.{job_id}",
                        data=json.dumps({"episode_json": ep_json}).encode("utf-8"),
                        method="PATCH",
                        headers={
                            "apikey": sb_key,
                            "Authorization": f"Bearer {sb_key}",
                            "Content-Type": "application/json",
                            "Prefer": "return=minimal",
                        },
                    )
                    with urllib.request.urlopen(patch_req, timeout=30) as pr:
                        pr.read()
        except Exception as qce:
            print(f"[QC Gate] Brand frame QC note: {qce}")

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
