#!/usr/bin/env python3
"""
Human AI Lifestyle Influencer Content Worker (e.g., Lilac Noir / @unboxingharian).
Generates ultra-consistent photorealistic DSLR content using:
  - Master Character Board + Hero Portrait Close-up
  - Optional Consistent Room/Location Board (Smart Home & White Bedroom)
  - Full Character Lock DNA + Strict Negative Prompt
Supports:
  - IG Story (9:16 candid luxury lifestyle photo)
  - IG Feed (4:5 editorial DSLR photo)
  - IG Carousel (3-5 cohesive lifestyle photos, 4:5)
  - IG Reel (9:16 anchor frame -> 8s Veo 3.1 Lite video with natural audio)
"""
import json
import os
import time
import urllib.error
import urllib.request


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
        fmt = (inf.get("format") or "feed").lower()  # story | feed | carousel | reel
        use_home = bool(inf.get("useHomeLocation", False))
        shots = inf.get("shotPrompts") or [inf.get("scenePrompt") or ep.get("title", "Luxury lifestyle portrait")]
        if fmt == "carousel":
            shots = shots[:5]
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
            main_char.get("boardImageUrl") or cc.get("referenceImageUrl"),
            main_char.get("seedPhotoUrl"),
            (loc_char.get("boardImageUrl") if (use_home and loc_char) else None),
        ):
            if u and str(u).strip() and str(u).strip() not in ref_images:
                ref_images.append(str(u).strip())

        aspect = "9:16" if fmt in ("story", "reel") else "4:5"
        print(f"[Influencer] format={fmt} aspect={aspect} shots={len(shots)} refs={len(ref_images)} home={use_home}")

        image_urls = []
        for idx, shot_scene in enumerate(shots, start=1):
            full_prompt = (
                f"STRICT CHARACTER CONSISTENCY FROM REFERENCE SHEET & PORTRAIT:\n{char_dna}\n\n"
                + (f"STRICT HOME ENVIRONMENT CONSISTENCY FROM ROOM REFERENCE BOARD:\n{loc_dna}\n\n" if loc_dna else "")
                + f"SCENE / OUTFIT OVERRIDE:\n{shot_scene}\n\n"
                + (f"STRICTLY AVOID / NEGATIVE PROMPT: {neg_prompt}" if neg_prompt else "")
            )
            if ref_images:
                res = fal_queue_run(
                    "fal-ai/nano-banana/edit",
                    {
                        "prompt": full_prompt,
                        "image_urls": ref_images,
                        "aspect_ratio": aspect,
                        "num_images": 1,
                    },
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

            _, img_bytes = http_req(fal_url, timeout=60)
            path = f"influencer/{client_slug}/{ep['episode_id']}/shot-{idx:02d}-{int(time.time())}.png"
            perm_url = supabase_upload(sb_url, sb_key, path, img_bytes, "image/png")
            image_urls.append(perm_url)
            print(f"[Influencer] Uploaded shot {idx}/{len(shots)}: {perm_url}")

        inf["imageUrls"] = image_urls
        inf["slideCount"] = len(image_urls)
        ep_json["influencer"] = inf

        video_url = None
        if fmt == "reel" and image_urls:
            motion_prompt = inf.get("videoMotionPrompt") or (
                f"Natural handheld luxury lifestyle vlog movement, {shots[0]}. "
                f"Subtle natural smile, soft hair movement, authentic 24fps cinematic lighting, zero facial distortion."
            )
            print("[Influencer] Animating 8s Reel via Veo 3.1 Lite...")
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
            fal_vid = (vres.get("video") or {}).get("url") or vres.get("video_url")
            if not fal_vid:
                raise RuntimeError(f"Veo 3.1 Lite returned no video URL: {json.dumps(vres)[:300]}")
            _, vid_bytes = http_req(fal_vid, timeout=180)
            vid_path = f"influencer/{client_slug}/{ep['episode_id']}/reel-8s-{int(time.time())}.mp4"
            video_url = supabase_upload(sb_url, sb_key, vid_path, vid_bytes, "video/mp4")
            print(f"[Influencer] Uploaded 8s Reel MP4: {video_url}")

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
        print(f"[Influencer] Episode {episode_row_id} READY!")

        if auto_publish:
            print(f"[Influencer] Auto-publishing {episode_row_id} via {app_url}/api/episodes/{episode_row_id}/publish...")
            try:
                http_req(
                    f"{app_url}/api/episodes/{episode_row_id}/publish",
                    method="POST",
                    headers={"Content-Type": "application/json"},
                    body={},
                    timeout=240,
                )
                print("[Influencer] Auto-published successfully!")
            except Exception as pub_err:
                print(f"[Influencer] Auto-publish note (item stays ready): {pub_err}")

    except Exception as exc:
        print(f"[Influencer ERROR] {exc}")
        patch_ep({"status": "failed", "error_message": str(exc)[:400]})
        raise


if __name__ == "__main__":
    main()
