#!/usr/bin/env python3
"""
Character Board (3-Panel Turnaround Sheet) Cloud Generator Worker.
Generates a crisp 16:9 studio Character Turnaround Sheet (Front Close-Up | 3/4 Side Profile | Full Body Outfit)
via Fal.ai Nano Banana (or Nano Banana Edit when a seed face photo is uploaded), uploads to Supabase Storage,
and saves directly into clients.brand_kit.consistentCharacter.
"""
import json
import os
import re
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


def fal_queue_run(endpoint: str, payload: dict, fal_key: str, max_wait_sec: int = 150) -> dict:
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}
    _, raw = http_req(f"https://queue.fal.run/{endpoint}", method="POST", headers=headers, body=payload)
    submit = json.loads(raw.decode("utf-8"))
    req_id = submit.get("request_id")
    status_url = submit.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
    response_url = submit.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"
    print(f"[Fal.ai] Submitted {endpoint} -> request_id={req_id}")

    deadline = time.time() + max_wait_sec
    while time.time() < deadline:
        time.sleep(3)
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
        timeout=120,
    )
    return f"{sb_url}/storage/v1/object/public/reels-videos/{storage_path}?v={int(time.time())}"


def build_turnaround_prompt(name: str, dna: str, style_category: str, has_seed: bool) -> str:
    seed_note = (
        "CRITICAL: Keep the EXACT same face, hair, skin tone, and identity from the reference photo across ALL THREE panels. "
        if has_seed
        else ""
    )
    if style_category == "human-ai":
        return (
            f"{seed_note}Professional photorealistic studio casting character turnaround sheet in a clean 3-panel horizontal layout on a neutral light-gray seamless studio background: "
            f"LEFT PANEL: Front-facing close-up portrait smiling naturally at camera; "
            f"CENTER PANEL: 3/4 side profile portrait showing clear facial structure and hairstyle; "
            f"RIGHT PANEL: Full-body standing shot wearing the exact signature outfit. "
            f"Character ({name}): {dna}. "
            f"Ultra-sharp 8K editorial commercial photography, consistent lighting, exact same Indonesian person in all 3 panels, NO text, NO labels, NO watermarks."
        )
    return (
        f"{seed_note}Professional animation studio character turnaround model sheet in a clean 3-panel horizontal layout on a neutral soft-gray studio background: "
        f"LEFT PANEL: Front-facing close-up expression portrait; "
        f"CENTER PANEL: 3/4 side profile angle; "
        f"RIGHT PANEL: Full-body standing pose wearing exact signature outfit. "
        f"Stylized 3D/2.5D character ({name}): {dna}. "
        f"Clean Pixar/modern studio animation quality, exact same character proportions and outfit across all 3 panels, NO text, NO labels, NO watermarks."
    )


def main():
    client_id = os.environ["CLIENT_ID"].strip()
    char_id = os.environ["CHAR_ID"].strip()
    char_name = os.environ.get("CHAR_NAME", "Karakter Utama").strip()
    char_dna = os.environ.get("CHAR_DNA", "Kreator Indonesia ramah, pakaian kasual modern").strip()
    style_category = os.environ.get("STYLE_CATEGORY", "human-ai").strip()
    seed_photo = os.environ.get("SEED_PHOTO_URL", "").strip()

    sb_url = os.environ["SUPABASE_URL"].rstrip("/")
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
    fal_key = os.environ["FAL_KEY"].strip()
    sb_headers = {"apikey": sb_key, "Authorization": f"Bearer {sb_key}", "Content-Type": "application/json"}

    _, rows_raw = http_req(
        f"{sb_url}/rest/v1/clients?id=eq.{client_id}&select=id,client_slug,brand_kit",
        headers=sb_headers,
    )
    rows = json.loads(rows_raw.decode("utf-8"))
    if not rows:
        raise RuntimeError(f"Client {client_id} not found.")
    client = rows[0]
    slug = client.get("client_slug") or "brand"
    bk = client.get("brand_kit") or {}

    prompt = build_turnaround_prompt(char_name, char_dna, style_category, bool(seed_photo))
    print(f"[CharacterBoard] Generating 3-panel Turnaround Sheet for {char_name} (seed={bool(seed_photo)})...")

    if seed_photo:
        res = fal_queue_run(
            "fal-ai/nano-banana/edit",
            {"prompt": prompt, "image_urls": [seed_photo], "aspect_ratio": "16:9", "num_images": 1},
            fal_key,
        )
    else:
        try:
            res = fal_queue_run(
                "fal-ai/nano-banana",
                {"prompt": prompt, "aspect_ratio": "16:9", "num_images": 1},
                fal_key,
            )
        except Exception as e:
            print(f"[CharacterBoard] nano-banana fallback ({e}), trying flux/schnell...")
            res = fal_queue_run(
                "fal-ai/flux/schnell",
                {"prompt": prompt, "image_size": "landscape_16_9", "num_images": 1},
                fal_key,
            )

    images = res.get("images") or []
    fal_img_url = (images[0].get("url") if images else None) or (res.get("image") or {}).get("url")
    if not fal_img_url:
        raise RuntimeError(f"No image URL returned from Fal.ai: {json.dumps(res)[:300]}")

    _, img_bytes = http_req(fal_img_url, timeout=60)
    safe_name = re.sub(r"[^a-z0-9]+", "-", char_name.lower()).strip("-")[:20] or "char"
    board_url = supabase_upload(
        sb_url,
        sb_key,
        f"character-boards/{slug}/{safe_name}-{int(time.time())}.png",
        img_bytes,
        "image/png",
    )
    print(f"[CharacterBoard] Uploaded board: {board_url}")

    # Persist directly into clients.brand_kit.consistentCharacter
    cc = bk.get("consistentCharacter") or {}
    chars = list(cc.get("characters") or [])
    updated_flag = False
    for ch in chars:
        if ch.get("id") == char_id:
            ch["boardImageUrl"] = board_url
            ch["name"] = char_name
            ch["dnaPrompt"] = char_dna
            if seed_photo:
                ch["seedPhotoUrl"] = seed_photo
            updated_flag = True
            break
    if not updated_flag:
        chars.append(
            {
                "id": char_id,
                "name": char_name,
                "role": "main",
                "dnaPrompt": char_dna,
                "boardImageUrl": board_url,
                "seedPhotoUrl": seed_photo or None,
            }
        )

    cc["enabled"] = True
    cc["characters"] = chars
    # Keep top-level backwards-compatible fields synced with first character
    if chars:
        cc["name"] = chars[0].get("name", char_name)
        cc["dnaPrompt"] = chars[0].get("dnaPrompt", char_dna)
        cc["referenceImageUrl"] = chars[0].get("boardImageUrl") or cc.get("referenceImageUrl")

    bk["consistentCharacter"] = cc
    http_req(
        f"{sb_url}/rest/v1/clients?id=eq.{client_id}",
        method="PATCH",
        headers={**sb_headers, "Prefer": "return=minimal"},
        body={"brand_kit": bk},
    )
    print(f"[CharacterBoard] Saved Character Board to client {slug} successfully!")


if __name__ == "__main__":
    main()
