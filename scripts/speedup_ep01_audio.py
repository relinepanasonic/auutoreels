import json
import math
import os
import subprocess

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_DIR = os.path.join(WORKSPACE, "public", "ep01")
MANIFEST_PATH = os.path.join(WORKSPACE, "src", "episodes", "ep01", "manifest.json")

SPEED = 0.90  # -10% slower from rap pace (~105.6s total) -> crisp, natural documentary pace!

vo_in = os.path.join(PUBLIC_DIR, "voiceover.mp3")
vo_tmp = os.path.join(PUBLIC_DIR, "voiceover_fast.mp3")
bgm_in = os.path.join(PUBLIC_DIR, "bgm.mp3")
bgm_tmp = os.path.join(PUBLIC_DIR, "bgm_fast.mp3")

subprocess.run(
    ["ffmpeg", "-y", "-i", vo_in, "-af", f"atempo={SPEED}", "-ar", "44100", "-b:a", "192k", vo_tmp],
    check=True, capture_output=True,
)
os.replace(vo_tmp, vo_in)

subprocess.run(
    ["ffmpeg", "-y", "-i", bgm_in, "-af", f"atempo={SPEED}", "-ar", "44100", "-b:a", "128k", bgm_tmp],
    check=True, capture_output=True,
)
os.replace(bgm_tmp, bgm_in)

probe = subprocess.run(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", vo_in],
    capture_output=True, text=True, check=True,
)
new_dur = round(float(probe.stdout.strip()), 3)

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["durationSeconds"] = new_dur
manifest["durationFrames"] = int(math.ceil(new_dur * manifest["fps"]))

for b in manifest["beats"]:
    b["start"] = round(b["start"] / SPEED, 4)
    b["end"] = round(b["end"] / SPEED, 4)
    for s in b.get("sentences", []):
        s["start"] = round(s["start"] / SPEED, 4)
        s["end"] = round(s["end"] / SPEED, 4)
manifest["beats"][-1]["end"] = new_dur

for c in manifest["captionChunks"]:
    c["start"] = round(c["start"] / SPEED, 4)
    c["end"] = round(c["end"] / SPEED, 4)
    for w in c["words"]:
        w["start"] = round(w["start"] / SPEED, 4)
        w["end"] = round(w["end"] / SPEED, 4)

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"SPEEDUP DONE! New duration: {new_dur}s ({manifest['durationFrames']} frames @ {SPEED}x pace)")
