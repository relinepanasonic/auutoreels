import json
import os
import subprocess

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(WORKSPACE, "src", "episodes", "ep01", "manifest.json")
PUBLIC_DIR = os.path.join(WORKSPACE, "public", "ep01")
FRAMES_DIR = os.path.join(WORKSPACE, "output", "ep01-kaskus", "_tmp", "3d_frames")
TMP_DIR = os.path.join(WORKSPACE, "output", "ep01-kaskus", "_tmp")
OUT_MP4 = os.path.join(WORKSPACE, "output", "ep01-kaskus", "ep01-3d-preview.mp4")


def fmt_ass(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = int(round((sec - int(sec)) * 100))
    if cs == 100:
        s += 1
        cs = 0
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def build_clean_top_ass(manifest: dict, ass_path: str, max_sec: float = 8.4):
    """Clean @canwebuildthis-style centered top dark-pill subtitles."""
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Segoe UI,54,&H00FFFFFF,&H004BB8E8,&H000A0A0D,&HB40A0A0D,-1,0,0,0,100,100,0.5,0,3,18,0,8,90,90,175,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for c in manifest["captionChunks"]:
        if c["start"] >= max_sec:
            break
        txt = " ".join(w["word"] for w in c["words"])
        end_t = min(max_sec, c["end"] + 0.10)
        lines.append(f"Dialogue: 0,{fmt_ass(c['start'])},{fmt_ass(end_t)},Default,,0,0,0,,{txt}\n")

    with open(ass_path, "w", encoding="utf-8") as f:
        f.writelines(lines)


def main():
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    ass_path = os.path.join(TMP_DIR, "3d_preview.ass")
    build_clean_top_ass(manifest, ass_path, max_sec=8.4)
    ass_esc = ass_path.replace("\\", "/").replace(":", "\\:")

    vo = os.path.join(PUBLIC_DIR, "voiceover.mp3")
    bgm = os.path.join(PUBLIC_DIR, "bgm.mp3")
    whoosh = os.path.join(PUBLIC_DIR, "sfx", "whoosh.mp3")

    # Mix 8.4s of voiceover + BGM + whoosh SFX on camera cuts (2.4s, 4.9s, 6.6s)
    mixed_m4a = os.path.join(TMP_DIR, "3d_preview_audio.m4a")
    af = (
        "[0:a]atrim=0:8.42,volume=1.0[vo];"
        "[1:a]atrim=0:8.42,volume=0.25[bgm];"
        "[2:a]adelay=2400|2400,volume=0.35[w1];"
        "[3:a]adelay=4900|4900,volume=0.35[w2];"
        "[4:a]adelay=6600|6600,volume=0.35[w3];"
        "[vo][bgm][w1][w2][w3]amix=inputs=5:duration=first:normalize=0,alimiter=limit=0.95[aout]"
    )
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", vo, "-i", bgm, "-i", whoosh, "-i", whoosh, "-i", whoosh,
            "-filter_complex", af, "-map", "[aout]",
            "-c:a", "aac", "-b:a", "192k", mixed_m4a,
        ],
        check=True, capture_output=True,
    )

    # Encode 24fps 3D frames -> crisp 1080x1920 + clean top captions + audio
    vf = f"scale=1080:1920:flags=bicubic,ass='{ass_esc}'"
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-framerate", "24",
            "-i", os.path.join(FRAMES_DIR, "frame_%04d.jpg"),
            "-i", mixed_m4a,
            "-vf", vf,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "copy", "-movflags", "+faststart", "-shortest",
            OUT_MP4,
        ],
        check=True, capture_output=True,
    )
    sz = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"DONE: {OUT_MP4} ({sz:.2f} MB)")


if __name__ == "__main__":
    main()
