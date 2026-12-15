import json
import os
import subprocess

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(WORKSPACE, "src", "episodes", "ep01", "manifest.json")
PUBLIC_DIR = os.path.join(WORKSPACE, "public", "ep01")
OUT_DIR = os.path.join(WORKSPACE, "output", "ep01-kaskus")
TEMP_DIR = os.path.join(OUT_DIR, "_tmp")
os.makedirs(TEMP_DIR, exist_ok=True)


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = int(round((sec - int(sec)) * 100))
    if cs == 100:
        s += 1
        cs = 0
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def build_ass_subtitles(manifest: dict, ass_path: str):
    """
    Generate bold, word-by-word highlighted ASS subtitles in the Reels/Shorts/TikTok safe zone
    (bottom margin ~440px on 1920px height) with dark opaque pill box and gold/orange keyword highlights.
    """
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Narrow,66,&H00F0F5F7,&H004BB8E8,&H00090B0E,&HD2090B0E,-1,0,0,0,100,100,1.5,0,3,14,0,2,70,70,440,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    chunks = manifest["captionChunks"]
    for c_idx, chunk in enumerate(chunks):
        words = chunk["words"]
        next_chunk_start = chunks[c_idx + 1]["start"] if c_idx + 1 < len(chunks) else chunk["end"] + 0.25
        # Emit a dialogue line per spoken word so the currently spoken word pops in bright gold/orange
        for active_idx, active_w in enumerate(words):
            start_t = active_w["start"]
            end_t = (
                words[active_idx + 1]["start"]
                if active_idx + 1 < len(words)
                else min(chunk["end"] + 0.08, next_chunk_start - 0.01)
            )
            if end_t <= start_t:
                end_t = start_t + 0.04

            parts = []
            for idx, w in enumerate(words):
                txt = w["word"].upper()
                if idx == active_idx:
                    # Active word: bright gold (or warm orange if highlight)
                    color = "&H00265DE8&" if w["highlight"] else "&H004BB8E8&"
                    parts.append(f"{{\\c{color}\\b1}}{txt}{{\\c&H00F0F5F7&}}")
                elif idx < active_idx:
                    color = "&H00A2E4F9&" if w["highlight"] else "&H00F0F5F7&"
                    parts.append(f"{{\\c{color}}}{txt}")
                else:
                    parts.append(f"{{\\c&H0090969E&}}{txt}")

            line_text = " ".join(parts)
            lines.append(
                f"Dialogue: 0,{fmt_ass_time(start_t)},{fmt_ass_time(end_t)},Default,,0,0,0,,{line_text}\n"
            )

    with open(ass_path, "w", encoding="utf-8") as f:
        f.writelines(lines)


def main():
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    fps = 30
    beats = manifest["beats"]
    total_dur = manifest["durationSeconds"]

    # Step 1: Render 6 transparent editorial overlay PNGs via Remotion (already cached bundle)
    for i in range(len(beats)):
        overlay_png = os.path.join(TEMP_DIR, f"overlay_{i + 1}.png")
        if not os.path.exists(overlay_png):
            print(f"Rendering Remotion overlay {i + 1}/{len(beats)}...")
            subprocess.run(
                [
                    "npx.cmd", "remotion", "still", "src/index.ts",
                    f"Ep01Overlay{i + 1}", overlay_png,
                    "--image-format=png",
                ],
                cwd=WORKSPACE,
                check=True,
            )

    # Step 2: Render each beat as a smooth Ken Burns clip + transparent overlay plate
    beat_clips = []
    for i, beat in enumerate(beats):
        start_s = 0.0 if i == 0 else beat["start"]
        end_s = total_dur if i == len(beats) - 1 else beats[i + 1]["start"]
        dur_s = round(max(0.5, end_s - start_s), 3)
        frames = int(round(dur_s * fps))

        scene_jpg = os.path.join(PUBLIC_DIR, beat["scene"].replace(".png", ".jpg"))
        overlay_png = os.path.join(TEMP_DIR, f"overlay_{i + 1}.png")
        clip_mp4 = os.path.join(TEMP_DIR, f"beat_{i + 1}.mp4")

        # Alternate zoom-in and zoom-out for dynamic motion
        if i % 2 == 0:
            zp = f"zoompan=z='1.02+0.10*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"
        else:
            zp = f"zoompan=z='1.12-0.10*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1080x1920:fps={fps}"

        filter_complex = (
            f"[0:v]scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,{zp},format=rgba[bg];"
            f"[1:v]format=rgba,fade=t=in:st=0.05:d=0.35:alpha=1[ov];"
            f"[bg][ov]overlay=0:0:shortest=1,format=yuv420p[v]"
        )

        if not os.path.exists(clip_mp4):
            print(f"Compositing beat {i + 1}/{len(beats)} ({dur_s}s)...")
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-i", scene_jpg,
                    "-loop", "1", "-t", str(dur_s), "-i", overlay_png,
                    "-filter_complex", filter_complex,
                    "-map", "[v]",
                    "-t", str(dur_s),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-r", str(fps),
                    clip_mp4,
                ],
                check=True,
                capture_output=True,
            )
        beat_clips.append(clip_mp4)

    # Step 3: Concatenate beat clips
    concat_txt = os.path.join(TEMP_DIR, "clips.txt")
    with open(concat_txt, "w", encoding="utf-8") as f:
        for p in beat_clips:
            safe_p = p.replace("\\", "/")
            f.write(f"file '{safe_p}'\n")

    raw_video = os.path.join(TEMP_DIR, "raw_video.mp4")
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
            "-c", "copy", raw_video,
        ],
        check=True,
        capture_output=True,
    )

    # Step 4: Mix audio (voiceover + BGM + whoosh SFX at each beat cut)
    vo_mp3 = os.path.join(PUBLIC_DIR, "voiceover.mp3")
    bgm_mp3 = os.path.join(PUBLIC_DIR, "bgm.mp3")
    whoosh_mp3 = os.path.join(PUBLIC_DIR, "whoosh.mp3")
    mixed_audio = os.path.join(TEMP_DIR, "mixed_audio.m4a")

    audio_inputs = ["-i", vo_mp3, "-i", bgm_mp3]
    af_parts = [
        "[0:a]volume=1.0[vo]",
        "[1:a]volume=0.28[bgm]",
    ]
    mix_labels = ["[vo]", "[bgm]"]
    for i in range(1, len(beats)):
        delay_ms = int(round(beats[i]["start"] * 1000))
        audio_inputs.extend(["-i", whoosh_mp3])
        in_idx = i + 1
        af_parts.append(f"[{in_idx}:a]adelay={delay_ms}|{delay_ms},volume=0.55[w{i}]")
        mix_labels.append(f"[w{i}]")

    af_parts.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,alimiter=limit=0.95[aout]"
    )

    print("Mixing voiceover + BGM + whoosh SFX...")
    subprocess.run(
        [
            "ffmpeg", "-y",
            *audio_inputs,
            "-filter_complex", ";".join(af_parts),
            "-map", "[aout]",
            "-c:a", "aac", "-b:a", "192k",
            mixed_audio,
        ],
        check=True,
        capture_output=True,
    )

    # Step 5: Burn in word-by-word ASS captions + top gold progress bar + mux audio
    ass_path = os.path.join(TEMP_DIR, "captions.ass")
    build_ass_subtitles(manifest, ass_path)

    # Escape path for ffmpeg ass filter on Windows
    ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
    final_mp4 = os.path.join(OUT_DIR, "ep01-kaskus.mp4")

    print("Burning in synced captions and encoding final 1080x1920 MP4...")
    vf = (
        f"ass='{ass_escaped}',"
        f"drawbox=x=0:y=0:w=iw:h=8:color=white@0.15:t=fill,"
        f"drawbox=x=0:y=0:w='iw*t/{total_dur}':h=8:color=0xE8B84B@0.95:t=fill"
    )
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", raw_video,
            "-i", mixed_audio,
            "-vf", vf,
            "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
            "-c:a", "copy",
            "-movflags", "+faststart",
            "-shortest",
            final_mp4,
        ],
        check=True,
        capture_output=True,
    )

    # Extract 4 verification frames (Beat 1, Beat 3, Beat 4, Beat 6)
    for label, ts in [("frame_beat1_hook.jpg", 2.2), ("frame_beat3_fjb.jpg", 39.0), ("frame_beat4_rekber.jpg", 62.0), ("frame_beat6_bridge.jpg", 104.0)]:
        subprocess.run(
            [
                "ffmpeg", "-y", "-ss", str(ts), "-i", final_mp4,
                "-vframes", "1", "-q:v", "2",
                os.path.join(TEMP_DIR, label),
            ],
            check=True,
            capture_output=True,
        )

    size_mb = os.path.getsize(final_mp4) / (1024 * 1024)
    print(f"DONE! Rendered {final_mp4} ({size_mb:.2f} MB, {total_dur}s)")


if __name__ == "__main__":
    main()
