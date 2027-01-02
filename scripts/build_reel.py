"""
Automation Cartoon Reels — Universal Multi-Client Build CLI
Usage:
  python scripts/build_reel.py --client umkm-menuju-digital --episode ep02-bhinneka
  python scripts/build_reel.py --client umkm-menuju-digital --episode ep02-bhinneka --audio-only
"""
import argparse
import asyncio
import json
import math
import os
import re
import shutil
import struct
import subprocess
import time
import urllib.error
import urllib.request
import wave
import edge_tts

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def probe_duration(path: str) -> float:
    probe = subprocess.run(
        [
            "ffprobe",
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            path,
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(probe.stdout.strip())


def write_silence_wav(path: str, duration: float):
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
            "-t", f"{duration:.4f}", "-ar", "48000", "-ac", "1", path,
        ],
        check=True,
        capture_output=True,
    )


def map_display_words(words: list) -> list:
    """Map spoken Indonesian acronyms/numbers back to crisp visual caption tokens."""
    out = []
    skip_until = -1
    for idx, w in enumerate(words):
        if idx <= skip_until:
            continue
        low = w["word"].lower().strip(".,?!:")
        if low == "ce" and idx + 2 < len(words) and words[idx + 1]["word"].lower() == "o" and words[idx + 2]["word"].lower().startswith("de"):
            out.append({"word": "COD", "start": w["start"], "end": words[idx + 2]["end"]})
            skip_until = idx + 2
        elif low == "seribu" and idx + 5 < len(words) and words[idx + 5]["word"].lower().startswith("sembilan"):
            out.append({"word": "1999", "start": w["start"], "end": words[idx + 5]["end"]})
            skip_until = idx + 5
        elif low == "dua" and idx > 0 and words[idx - 1]["word"].lower() in ("part", "episode"):
            out.append({"word": "2", "start": w["start"], "end": w["end"]})
        elif low == "tiga" and idx > 0 and words[idx - 1]["word"].lower() in ("part", "episode"):
            out.append({"word": "3", "start": w["start"], "end": w["end"]})
        else:
            out.append(w)
    return out


def _parse_rate_to_speed(rate: str) -> float:
    """Convert '+12%' / '-5%' to ElevenLabs float speed (0.85..1.18)."""
    m = re.search(r"([+-]?\d+)", str(rate or "0"))
    if not m:
        return 1.04
    pct = int(m.group(1))
    # Keep natural human cadence — never overly rushed
    return round(max(0.85, min(1.15, 1.0 + pct / 160.0)), 2)


def _clean_indonesian_tts_text(raw: str) -> str:
    """Normalize symbols/numbers so TTS always speaks pure Bahasa Indonesia cleanly."""
    s = (raw or "").strip()
    s = s.replace("→", " menjadi ").replace("—", ", ").replace("•", ", ")
    s = re.sub(r"\bRp\s*0\b", "nol rupiah", s, flags=re.IGNORECASE)
    s = re.sub(r"\b(\d+)\s*x\b", r"\1 kali", s, flags=re.IGNORECASE)
    s = re.sub(r"\bCOD\b", "Ce O De", s)
    s = re.sub(r"\bUMKM\b", "U M K M", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


GEMINI_INDONESIAN_VOICES = {
    "puck": (
        "Puck",
        "id-ID-ArdiNeural",
        "+4Hz",
        "Berbicara sebagai konten kreator pria Indonesia asli Jakarta usia 26 tahun. Logat Bahasa Indonesia lokal yang 100% asli, "
        "ramah, ceria, santai, ekspresif seperti YouTuber edukasi bisnis Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu, bukan robot.",
    ),
    "charon": (
        "Charon",
        "id-ID-ArdiNeural",
        "-8Hz",
        "Berbicara sebagai mentor bisnis dan profesor pria Indonesia asli Jakarta dengan suara bariton dalam, tenang, berwibawa, dan meyakinkan. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "fenrir": (
        "Fenrir",
        "id-ID-ArdiNeural",
        "-3Hz",
        "Berbicara sebagai narator storytelling pria Indonesia asli Jakarta yang tegas, dramatis, cepat, dan bikin penasaran. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "orus": (
        "Orus",
        "id-ID-ArdiNeural",
        "+0Hz",
        "Berbicara sebagai sahabat pria Indonesia asli Jakarta yang hangat, lembut, santai, dan menenangkan seperti obrolan akrab di meja malam hari. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "aoede": (
        "Aoede",
        "id-ID-GadisNeural",
        "+3Hz",
        "Berbicara sebagai konten kreator wanita Indonesia asli Jakarta usia 25 tahun. Logat Bahasa Indonesia lokal yang 100% asli, "
        "ramah, natural, santai, dan meyakinkan seperti review jujur di Instagram Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "kore": (
        "Kore",
        "id-ID-GadisNeural",
        "-4Hz",
        "Berbicara sebagai konsultan brand dan presenter wanita Indonesia asli Jakarta usia 30 tahun. Suara elegan, tegas, cerdas, dan terpercaya. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "leda": (
        "Leda",
        "id-ID-GadisNeural",
        "-2Hz",
        "Berbicara sebagai pendongeng wanita Indonesia asli Jakarta yang lembut, tulus, empatik, dan menenangkan hati. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    "zephyr": (
        "Zephyr",
        "id-ID-GadisNeural",
        "+6Hz",
        "Berbicara sebagai kreator Reels wanita Indonesia asli Jakarta usia 23 tahun yang enerjik, antusias, cepat, dan ekspresif. "
        "Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
}


def _resolve_gemini_voice(voice: str):
    raw = (voice or "").strip().lower()
    if raw.startswith("gemini:"):
        key = raw.split(":", 1)[1].strip()
        if key in GEMINI_INDONESIAN_VOICES:
            return GEMINI_INDONESIAN_VOICES[key]
    if raw in GEMINI_INDONESIAN_VOICES:
        return GEMINI_INDONESIAN_VOICES[raw]
    is_female = any(k in raw for k in ("gadis", "female", "girl", "woman", "wanita"))
    return GEMINI_INDONESIAN_VOICES["aoede" if is_female else "puck"]


def _fal_gemini_indonesian_tts_sync(text: str, voice: str, rate: str, raw_mp3: str, fal_key: str) -> bool:
    """
    Generate 100% authentic native Jakarta Indonesian creator speech via Fal.ai Google Gemini 3.8 Flash TTS.
    Supports all 8 Indonesian local-accent character voices (4 Male + 4 Female).
    Zero 'bule' English accent, zero Malay drift, zero robotic intonation!
    """
    gemini_voice, _edge_voice, _edge_pitch, style_instructions = _resolve_gemini_voice(voice)
    clean_text = _clean_indonesian_tts_text(text)

    payload = {
        "prompt": clean_text,
        "voice": gemini_voice,
        "style_instructions": style_instructions,
    }
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}

    for endpoint in ("google/gemini-3.8-flash-tts", "fal-ai/gemini-tts"):
        try:
            req = urllib.request.Request(
                f"https://queue.fal.run/{endpoint}",
                data=json.dumps(payload).encode("utf-8"),
                method="POST",
                headers=headers,
            )
            with urllib.request.urlopen(req, timeout=30) as resp:
                sub = json.loads(resp.read().decode("utf-8"))
            req_id = sub.get("request_id", "")
            status_url = sub.get("status_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}/status"
            response_url = sub.get("response_url") or f"https://queue.fal.run/{endpoint}/requests/{req_id}"

            audio_url = None
            for _ in range(30):
                time.sleep(1.5)
                st_req = urllib.request.Request(status_url, headers={"Authorization": f"Key {fal_key}"})
                with urllib.request.urlopen(st_req, timeout=20) as st_resp:
                    st = json.loads(st_resp.read().decode("utf-8"))
                if st.get("status") == "COMPLETED":
                    out_req = urllib.request.Request(response_url, headers={"Authorization": f"Key {fal_key}"})
                    with urllib.request.urlopen(out_req, timeout=30) as out_resp:
                        out = json.loads(out_resp.read().decode("utf-8"))
                    audio_url = (out.get("audio") or {}).get("url") or out.get("audio_url")
                    break
                if st.get("status") == "FAILED":
                    raise RuntimeError(f"Gemini TTS failed: {st}")

            if audio_url:
                with urllib.request.urlopen(urllib.request.Request(audio_url), timeout=45) as dl:
                    with open(raw_mp3, "wb") as f:
                        f.write(dl.read())
                return True
        except Exception as e:
            print(f"  [GeminiTTS {endpoint}] fallback ({e})")
    return False


def _estimate_word_timings(display_text: str, duration: float) -> list:
    tokens = [t for t in display_text.strip().split() if t]
    if not tokens:
        return []
    weights = [max(2, len(re.sub(r"[^A-Za-z0-9]", "", t))) + (2 if t[-1] in ",.;:?!—" else 0) for t in tokens]
    total_w = float(sum(weights)) or 1.0
    usable = max(0.2, duration - 0.08)
    cur = 0.03
    out = []
    for tok, w in zip(tokens, weights):
        seg = usable * (w / total_w)
        out.append({"word": tok, "start": round(cur, 4), "end": round(cur + seg, 4)})
        cur += seg
    return out


async def generate_sentence_tts(tag: str, sent: dict, voice: str, default_rate: str, out_dir: str):
    raw_mp3 = os.path.join(out_dir, f"{tag}_raw.mp3")
    clean_wav = os.path.join(out_dir, f"{tag}_clean.wav")
    rate = sent.get("rate") or default_rate
    fal_key = os.environ.get("FAL_KEY", "").strip()

    words = []
    used_gemini_tts = False

    # 1. Prefer Google Gemini 3.8 Flash TTS (100% Native Jakarta Indonesian accent — zero Bule, zero Malay, zero robot!)
    if fal_key:
        spoken_text = sent["tts"] or sent.get("display", "")
        used_gemini_tts = await asyncio.to_thread(
            _fal_gemini_indonesian_tts_sync, spoken_text, voice, rate, raw_mp3, fal_key
        )
        if used_gemini_tts:
            print(f"  [{tag}] Generated Native Jakarta Indonesian voice via Google Gemini 3.8 Flash TTS!")

    # 2. Fallback to Edge-TTS (strict id-ID locale, exact gender + pitch resolved from 8 voice profiles)
    if not used_gemini_tts:
        _gv, edge_voice, edge_pitch, _st = _resolve_gemini_voice(voice)
        last_err = None
        safe_rate = "+6%" if rate == "+12%" else rate
        for attempt in range(4):
            try:
                words = []
                communicate = edge_tts.Communicate(
                    _clean_indonesian_tts_text(sent["tts"]),
                    edge_voice,
                    rate=safe_rate,
                    pitch=edge_pitch,
                    boundary="WordBoundary",
                )
                with open(raw_mp3, "wb") as f:
                    async for chunk in communicate.stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            start_sec = chunk["offset"] / 10_000_000.0
                            dur_sec = chunk["duration"] / 10_000_000.0
                            words.append({
                                "word": chunk["text"],
                                "start": round(start_sec, 4),
                                "end": round(start_sec + dur_sec, 4),
                            })
                last_err = None
                break
            except Exception as e:
                last_err = e
                print(f"  Retry {attempt + 1}/4 for {tag} ({e})...")
                await asyncio.sleep(1.5)
        if last_err is not None:
            raise last_err

    raw_dur = probe_duration(raw_mp3)
    if used_gemini_tts:
        words = _estimate_word_timings(sent.get("display") or sent["tts"], raw_dur)

    fade_start = max(0.05, raw_dur - 0.04)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", f"aresample=48000,afade=t=in:st=0:d=0.012,afade=t=out:st={fade_start:.4f}:d=0.04",
            "-ar", "48000", "-ac", "1", clean_wav,
        ],
        check=True,
        capture_output=True,
    )
    os.remove(raw_mp3)
    return clean_wav, raw_dur, (words if used_gemini_tts else map_display_words(words))


def generate_bgm_and_copy_sfx(out_dir: str, total_duration: float, bpm: float):
    """Generate clean rhythmic documentary BGM + reuse/copy standard SFX library."""
    sample_rate = 16000
    bgm_wav = os.path.join(out_dir, "bgm_raw.wav")
    bgm_mp3 = os.path.join(out_dir, "bgm.mp3")
    n_samples = int((total_duration + 1.5) * sample_rate)

    step_sec = 60.0 / bpm / 2.0
    bass_roots = (146.83, 116.54, 174.61, 130.81)
    arps = (
        (293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 440.00),
        (233.08, 293.66, 349.23, 440.00, 349.23, 293.66, 349.23, 440.00),
        (261.63, 349.23, 440.00, 523.25, 440.00, 349.23, 392.00, 440.00),
        (261.63, 329.63, 392.00, 523.25, 440.00, 329.63, 293.66, 329.63),
    )

    two_pi = 2.0 * math.pi
    sin = math.sin
    exp = math.exp

    buf = bytearray(n_samples * 2)
    for i in range(n_samples):
        t = i / sample_rate
        step_idx = int(t / step_sec)
        local_t = t - step_idx * step_sec
        bar_idx = (step_idx // 8) % 4
        note_idx = step_idx % 8

        arp_freq = arps[bar_idx][note_idx]
        arp_env = exp(-local_t * 11.0)
        arp_val = (sin(two_pi * arp_freq * t) + 0.35 * sin(two_pi * arp_freq * 2.0 * t)) * arp_env * 0.22

        bass_freq = bass_roots[bar_idx]
        bass_t = t - (step_idx // 4) * (step_sec * 4.0)
        bass_env = exp(-bass_t * 3.2)
        bass_val = sin(two_pi * bass_freq * t) * bass_env * 0.24

        tick_val = 0.0
        if note_idx % 2 == 0:
            tick_env = exp(-local_t * 48.0)
            tick_val = sin(two_pi * 1800.0 * t) * tick_env * 0.08

        fade = 1.0
        if t < 0.8:
            fade = t / 0.8
        elif t > total_duration - 1.0:
            fade = max(0.0, (total_duration - t) / 1.0)

        sample = max(-0.95, min(0.95, (arp_val + bass_val + tick_val) * fade))
        struct.pack_into("<h", buf, i * 2, int(sample * 32767))

    with wave.open(bgm_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(buf)

    subprocess.run(
        ["ffmpeg", "-y", "-i", bgm_wav, "-ar", "44100", "-ac", "1", "-b:a", "128k", bgm_mp3],
        check=True,
        capture_output=True,
    )
    os.remove(bgm_wav)

    # Copy shared SFX library
    src_sfx = os.path.join(WORKSPACE, "public", "ep01", "sfx")
    dst_sfx = os.path.join(out_dir, "sfx")
    os.makedirs(dst_sfx, exist_ok=True)
    if os.path.isdir(src_sfx):
        for fname in os.listdir(src_sfx):
            if fname.endswith(".mp3"):
                shutil.copy2(os.path.join(src_sfx, fname), os.path.join(dst_sfx, fname))


async def build_audio_and_manifest(brand: dict, episode: dict) -> tuple[dict, str]:
    client_id = brand["clientId"]
    ep_id = episode["episodeId"]
    audio_rel_dir = f"clients/{client_id}/{ep_id}"
    audio_dir = os.path.join(WORKSPACE, "public", "clients", client_id, ep_id)
    os.makedirs(audio_dir, exist_ok=True)

    voice = brand["audio"]["voice"]
    default_rate = brand["audio"]["defaultRate"]
    fps = episode.get("fps", 30)

    concat_list = []
    temp_files = []
    timeline_beats = []
    all_words = []
    cursor = 0.0

    # 0.18s clean opening lead-in
    open_sil = os.path.join(audio_dir, "sil_open.wav")
    write_silence_wav(open_sil, 0.18)
    concat_list.append(open_sil)
    temp_files.append(open_sil)
    cursor += 0.18

    print(f"[1/3] Generating single-pass +0Hz TTS for {client_id}/{ep_id}...")
    for b_idx, beat in enumerate(episode["beats"], start=1):
        beat_start = round(cursor, 4)
        hl_set = {h.lower() for h in beat.get("highlights", [])}

        for s_idx, sent in enumerate(beat["sentences"], start=1):
            tag = f"b{b_idx}_s{s_idx}"
            sent_speaker = (sent.get("speaker") or "").lower()
            if sent_speaker == "icon":
                # 2-Person Cartoon Conversation: Icon/Mascot speaks with opposite native Indonesian voice!
                sent_voice = "id-ID-ArdiNeural" if "gadis" in (voice or "").lower() else "id-ID-GadisNeural"
            else:
                sent_voice = voice
            wav_path, dur, words = await generate_sentence_tts(tag, sent, sent_voice, default_rate, audio_dir)
            await asyncio.sleep(0.45)

            for w in words:
                clean_tok = w["word"].strip(".,?!:;\"'()").lower()
                all_words.append({
                    "word": w["word"],
                    "start": round(cursor + w["start"], 4),
                    "end": round(cursor + w["end"], 4),
                    "highlight": clean_tok in hl_set,
                    "speaker": sent_speaker or "narrator",
                })

            concat_list.append(wav_path)
            temp_files.append(wav_path)
            cursor += dur

            pause = float(sent.get("pause", 0.09))
            if pause > 0:
                sil_path = os.path.join(audio_dir, f"sil_{tag}.wav")
                write_silence_wav(sil_path, pause)
                concat_list.append(sil_path)
                temp_files.append(sil_path)
                cursor += pause

        timeline_beats.append({
            "id": beat["id"],
            "label": beat["label"],
            "start": beat_start,
            "end": round(cursor, 4),
            "sfx": beat.get("sfx"),
        })

    list_txt = os.path.join(audio_dir, "concat.txt")
    with open(list_txt, "w", encoding="utf-8") as f:
        for p in concat_list:
            f.write(f"file '{p.replace(chr(92), '/')}'\n")
    temp_files.append(list_txt)

    raw_vo_wav = os.path.join(audio_dir, "voiceover_raw.wav")
    temp_files.append(raw_vo_wav)
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list_txt, "-c", "copy", raw_vo_wav],
        check=True,
        capture_output=True,
    )

    # Pure warm Shure SM7B podcast mastering chain (resample 48kHz FIRST to prevent Nyquist whine!)
    voiceover_mp3 = os.path.join(audio_dir, "voiceover.mp3")
    vocal_chain = (
        "aresample=48000,"
        "highpass=f=75,"
        "equalizer=f=180:t=q:w=1.0:g=2.0,"
        "equalizer=f=500:t=q:w=1.2:g=-1.8,"
        "equalizer=f=2800:t=q:w=1.2:g=1.2,"
        "equalizer=f=6500:t=q:w=1.4:g=-3.5,"
        "lowpass=f=10500,"
        "acompressor=threshold=-16dB:ratio=2.2:attack=12:release=140:makeup=2,"
        "loudnorm=I=-14:TP=-1.0:LRA=7"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_vo_wav,
            "-af", vocal_chain,
            "-ar", "48000", "-ac", "1", "-b:a", "192k", voiceover_mp3,
        ],
        check=True,
        capture_output=True,
    )

    total_duration = round(probe_duration(voiceover_mp3), 3)
    timeline_beats[-1]["end"] = total_duration

    for p in temp_files:
        if os.path.exists(p):
            os.remove(p)

    generate_bgm_and_copy_sfx(audio_dir, total_duration, float(brand["audio"].get("bgmBpm", 122)))

    # Sanitize every beat.sfx against actual files in audio_dir/sfx so Remotion can NEVER 404!
    sfx_dir = os.path.join(audio_dir, "sfx")
    valid_sfx = {
        os.path.splitext(f)[0]
        for f in (os.listdir(sfx_dir) if os.path.isdir(sfx_dir) else [])
        if f.endswith(".mp3")
    }

    def resolve_sfx(raw_sfx):
        if not raw_sfx or not valid_sfx:
            return None
        s = str(raw_sfx).strip().lower()
        if s in valid_sfx:
            return s
        if any(k in s for k in ("alert", "tension", "warn", "ping", "suspense")) and "alert_ping" in valid_sfx:
            return "alert_ping"
        if any(k in s for k in ("slam", "snap", "twist", "impact", "boom")) and "stamp_slam" in valid_sfx:
            return "stamp_slam"
        if any(k in s for k in ("cash", "win", "triumph", "chime", "ding", "success")) and "cash_chime" in valid_sfx:
            return "cash_chime"
        if any(k in s for k in ("pop", "click", "bubble")) and "pop" in valid_sfx:
            return "pop"
        if any(k in s for k in ("paper", "slide", "swipe")) and "paper_slide" in valid_sfx:
            return "paper_slide"
        return "whoosh" if "whoosh" in valid_sfx else next(iter(valid_sfx))

    for b in episode.get("beats", []):
        b["sfx"] = resolve_sfx(b.get("sfx"))
    for tb in timeline_beats:
        tb["sfx"] = resolve_sfx(tb.get("sfx"))

    # Guard hostVideo so missing local files never 404 in cloud
    hv = brand.get("hostVideo")
    if hv and not os.path.exists(os.path.join(WORKSPACE, "public", hv)):
        brand["hostVideo"] = ""

    # 2-3 word caption chunks (break cleanly whenever speaker changes in 2-Person Conversation!)
    chunks = []
    buf = []
    for idx, w in enumerate(all_words):
        buf.append(w)
        ends_sentence = any(w["word"].endswith(ch) for ch in [".", "?", "!", ",", ":"])
        next_gap = (all_words[idx + 1]["start"] - w["end"]) if idx + 1 < len(all_words) else 1.0
        speaker_changes = idx + 1 < len(all_words) and all_words[idx + 1].get("speaker") != w.get("speaker")
        max_words = 4 if w.get("speaker") in ("human", "icon") else 3
        if len(buf) >= max_words or ends_sentence or next_gap > 0.25 or speaker_changes:
            chunks.append({
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "speaker": buf[0].get("speaker", "narrator"),
                "words": buf,
            })
            buf = []
    if buf:
        chunks.append({
            "start": buf[0]["start"],
            "end": buf[-1]["end"],
            "speaker": buf[0].get("speaker", "narrator"),
            "words": buf,
        })

    is_conversation = (
        brand.get("videoFormatMode") == "cartoon-conversation"
        or brand.get("stylePreset") == "dialog-3d"
        or bool(episode.get("conversationMode"))
        or any(w.get("speaker") == "icon" for w in all_words)
    )

    manifest = {
        "episodeId": ep_id,
        "clientId": client_id,
        "fps": fps,
        "durationSeconds": total_duration,
        "durationFrames": int(math.ceil(total_duration * fps)),
        "audioDir": audio_rel_dir,
        "conversationMode": is_conversation,
        "beats": timeline_beats,
        "captionChunks": chunks,
    }

    out_dir = os.path.join(WORKSPACE, "output", client_id, ep_id)
    os.makedirs(out_dir, exist_ok=True)
    props_path = os.path.join(out_dir, "render_props.json")
    with open(props_path, "w", encoding="utf-8") as f:
        json.dump({"brand": brand, "episode": episode, "manifest": manifest}, f, ensure_ascii=False, indent=2)

    print(f"  Audio ready: {total_duration}s ({manifest['durationFrames']} frames, {len(all_words)} words)")
    return manifest, props_path


def render_video(client_id: str, ep_id: str, props_path: str):
    out_dir = os.path.join(WORKSPACE, "output", client_id, ep_id)
    tmp_dir = os.path.join(out_dir, "_tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    tmp_720p = os.path.join(tmp_dir, f"{ep_id}_720p.mp4")
    final_mp4 = os.path.join(out_dir, f"{ep_id}.mp4")

    print(f"[2/3] Rendering fast pass in Remotion ({client_id}/{ep_id})...")
    is_win = os.name == "nt"
    npx_bin = "npx.cmd" if is_win else "npx"
    cmd = [
        npx_bin, "remotion", "render", "src/index.ts", "UniversalReel", tmp_720p,
        f"--props={props_path}",
        "--scale=0.5",
        f"--concurrency={'8' if is_win else '4'}",
        "--jpeg-quality=80",
        "--x264-preset=veryfast",
        "--crf=19",
    ]
    if is_win:
        cmd.append("--gl=angle")
    subprocess.run(
        cmd,
        cwd=WORKSPACE,
        check=True,
    )

    print(f"[3/3] Upscaling to 1080x1920 -> {final_mp4}...")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", tmp_720p,
            "-vf", "scale=1080:1920:flags=bicubic",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
            "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart",
            final_mp4,
        ],
        check=True,
    )
    print(f"SUCCESS: {final_mp4}")


def main():
    parser = argparse.ArgumentParser(description="Automation Cartoon Reels — Universal Multi-Client Builder")
    parser.add_argument("--client", required=True, help="Client ID folder under clients/")
    parser.add_argument("--episode", required=True, help="Episode ID JSON under clients/<client>/episodes/")
    parser.add_argument("--audio-only", action="store_true", help="Generate audio + render_props.json only")
    args = parser.parse_args()

    brand_path = os.path.join(WORKSPACE, "clients", args.client, "brand.json")
    ep_path = os.path.join(WORKSPACE, "clients", args.client, "episodes", f"{args.episode}.json")

    with open(brand_path, "r", encoding="utf-8") as f:
        brand = json.load(f)
    with open(ep_path, "r", encoding="utf-8") as f:
        episode = json.load(f)

    _, props_path = asyncio.run(build_audio_and_manifest(brand, episode))
    if not args.audio_only:
        render_video(args.client, args.episode, props_path)


if __name__ == "__main__":
    main()
