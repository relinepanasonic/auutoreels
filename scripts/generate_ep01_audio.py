import asyncio
import json
import math
import os
import struct
import subprocess
import wave
import edge_tts

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_DIR = os.path.join(WORKSPACE, "public", "ep01")
SFX_DIR = os.path.join(PUBLIC_DIR, "sfx")
EP_DIR = os.path.join(WORKSPACE, "src", "episodes", "ep01")
os.makedirs(PUBLIC_DIR, exist_ok=True)
os.makedirs(SFX_DIR, exist_ok=True)
os.makedirs(EP_DIR, exist_ok=True)

VOICE = "id-ID-ArdiNeural"

# Fast, punchy documentary pacing (+11% to +13% rate, tight 0.06s-0.11s pauses -> ~85-90s total!)
BEATS = [
    {
        "id": "beat1_hook",
        "label": "ARSIP DIGITAL • EP 01",
        "scene": "scene1_hook.png",
        "callout": "TANPA APLIKASI • TANPA KERANJANG",
        "calloutColor": "teal",
        "sentences": [
            {
                "tts": "Sebelum ada Shopee dan Tokopedia, orang Indonesia belanja online tanpa aplikasi, tanpa keranjang, bahkan tanpa sistem pembayaran.",
                "display": "Sebelum ada Shopee dan Tokopedia, orang Indonesia belanja online tanpa aplikasi, tanpa keranjang, bahkan tanpa sistem pembayaran.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.08,
            },
            {
                "tts": "Kok bisa, forum anak kuliahan berubah jadi cikal bakal e-commerce Indonesia.",
                "display": "Kok bisa, forum anak kuliahan berubah jadi cikal bakal e-commerce Indonesia?",
                "rate": "+11%",
                "pitch": "+0Hz",
                "pause": 0.12,
            },
        ],
        "highlights": ["Shopee", "Tokopedia", "tanpa", "aplikasi", "pembayaran", "forum", "e-commerce"],
    },
    {
        "id": "beat2_seattle",
        "label": "ARSIP DIGITAL • SEATTLE 1999",
        "scene": "scene2_seattle.png",
        "callout": "KASAK-KUSUK (KASKUS)",
        "calloutColor": "gold",
        "sentences": [
            {
                "tts": "Semua bermula di Seattle, tahun seribu sembilan ratus sembilan puluh sembilan.",
                "display": "Semua bermula di Seattle, tahun 1999.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.07,
            },
            {
                "tts": "Tiga mahasiswa Indonesia, Andrew Darwis, Ronald Stephanus, dan Budi Dharmawan, bikin forum Kaskus, singkatan Kasak-Kusuk, biar anak rantau tetap terhubung.",
                "display": "Tiga mahasiswa Indonesia, Andrew Darwis, Ronald Stephanus, dan Budi Dharmawan, bikin forum Kaskus, singkatan Kasak-Kusuk, biar anak rantau tetap terhubung.",
                "rate": "+13%",
                "pitch": "+0Hz",
                "pause": 0.08,
            },
            {
                "tts": "Tapi kalau awalnya cuma forum ngobrol, kenapa tiba-tiba berubah jadi pasar raksasa.",
                "display": "Tapi kalau awalnya cuma forum ngobrol, kenapa tiba-tiba berubah jadi pasar raksasa?",
                "rate": "+11%",
                "pitch": "+0Hz",
                "pause": 0.12,
            },
        ],
        "highlights": ["Seattle", "1999", "Andrew", "Darwis", "Kaskus", "Kasak-Kusuk", "pasar", "raksasa"],
    },
    {
        "id": "beat3_fjb",
        "label": "ARSIP DIGITAL • FJB KASKUS",
        "scene": "scene3_fjb.png",
        "callout": "PERTAMAX • SUNDUL GAN • NO AFGAN",
        "calloutColor": "orange",
        "sentences": [
            {
                "tts": "Karena lahirnya FJB, Forum Jual Beli. Di sini orang bebas jualan apa aja, dari HP bekas, baju, sampai mobil.",
                "display": "Karena lahirnya FJB, Forum Jual Beli. Di sini orang bebas jualan apa aja, dari HP bekas, baju, sampai mobil.",
                "rate": "+13%",
                "pitch": "+0Hz",
                "pause": 0.08,
            },
            {
                "tts": "Budaya belanja online Indonesia pun lahir lewat istilah ikonik, Pertamax, Sundul Gan, Cendol, sampai No Afgan.",
                "display": "Budaya belanja online Indonesia pun lahir lewat istilah ikonik: Pertamax, Sundul Gan, Cendol, sampai No Afgan!",
                "rate": "+13%",
                "pitch": "+0Hz",
                "pause": 0.09,
            },
            {
                "tts": "Masalahnya, forum bebas itu rawan penipuan. Gimana orang berani transfer uang ke orang asing.",
                "display": "Masalahnya, forum bebas itu rawan penipuan. Gimana orang berani transfer uang ke orang asing?",
                "rate": "+11%",
                "pitch": "+0Hz",
                "pause": 0.12,
            },
        ],
        "highlights": ["FJB", "Forum", "Jual", "Beli", "Pertamax", "Sundul", "Gan", "Cendol", "Afgan", "penipuan"],
    },
    {
        "id": "beat4_rekber",
        "label": "ARSIP DIGITAL • COD & REKBER",
        "scene": "scene4_rekber.png",
        "callout": "COD & REKBER (REKENING BERSAMA)",
        "calloutColor": "emerald",
        "sentences": [
            {
                "tts": "Dari rasa takut itulah lahir dua jurus legendaris netizen Indonesia.",
                "display": "Dari rasa takut itulah lahir dua jurus legendaris netizen Indonesia.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.07,
            },
            {
                "tts": "Pertama, Ce O De, alias Cash on Delivery, ketemuan langsung di mal atau parkiran.",
                "display": "Pertama, COD, alias Cash on Delivery, ketemuan langsung di mal atau parkiran.",
                "rate": "+13%",
                "pitch": "+0Hz",
                "pause": 0.07,
            },
            {
                "tts": "Kedua, Rekber, Rekening Bersama, pihak ketiga terpercaya yang menahan uang pembeli sampai barang tiba.",
                "display": "Kedua, Rekber, Rekening Bersama, pihak ketiga terpercaya yang menahan uang pembeli sampai barang tiba.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.09,
            },
            {
                "tts": "Kalau FJB dan Rekber sekuat itu, kenapa sekarang hampir nggak ada yang belanja di Kaskus.",
                "display": "Kalau FJB dan Rekber sekuat itu, kenapa sekarang hampir nggak ada yang belanja di Kaskus?",
                "rate": "+11%",
                "pitch": "+0Hz",
                "pause": 0.12,
            },
        ],
        "highlights": ["COD", "Cash", "Delivery", "Rekber", "Rekening", "Bersama", "Kaskus"],
    },
    {
        "id": "beat5_decline",
        "label": "ARSIP DIGITAL • TITIK BALIK",
        "scene": "scene5_decline.png",
        "callout": "MANUAL • KEPERCAYAAN GOYAH",
        "calloutColor": "red",
        "sentences": [
            {
                "tts": "Karena semuanya masih serba manual. Mau beli harus balas thread, chat satu-satu, dan cek transfer manual.",
                "display": "Karena semuanya masih serba manual. Mau beli harus balas thread, chat satu-satu, dan cek transfer manual.",
                "rate": "+13%",
                "pitch": "+0Hz",
                "pause": 0.08,
            },
            {
                "tts": "Puncaknya, saat layanan Rekber terbesar bermasalah, kepercayaan pembeli langsung runtuh, tepat ketika era smartphone mulai meledak.",
                "display": "Puncaknya, saat layanan Rekber terbesar bermasalah, kepercayaan pembeli langsung runtuh, tepat ketika era smartphone mulai meledak.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.12,
            },
        ],
        "highlights": ["manual", "thread", "Rekber", "bermasalah", "runtuh", "smartphone", "meledak"],
    },
    {
        "id": "beat6_bridge",
        "label": "ARSIP DIGITAL • NEXT EPISODE",
        "scene": "scene6_bridge.png",
        "callout": "LANJUT EP 02: TOKO ONLINE PERTAMA",
        "calloutColor": "emerald",
        "sentences": [
            {
                "tts": "Dari keterbatasan inilah lahir gelombang toko online dan marketplace otomatis di Indonesia, yang akhirnya membuka jalan bagi jutaan UMKM.",
                "display": "Dari keterbatasan inilah lahir gelombang toko online dan marketplace otomatis di Indonesia, yang akhirnya membuka jalan bagi jutaan UMKM.",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.08,
            },
            {
                "tts": "Tapi sebelum Tokopedia dan Shopee lahir, siapa toko online pertama di Indonesia. Lanjut Episode dua di Arsip Digital, follow UMKM Menuju Digital.",
                "display": "Tapi sebelum Tokopedia dan Shopee lahir, siapa toko online pertama di Indonesia? Lanjut Episode 2 di Arsip Digital, follow UMKM Menuju Digital!",
                "rate": "+12%",
                "pitch": "+0Hz",
                "pause": 0.30,
            },
        ],
        "highlights": ["otomatis", "UMKM", "Tokopedia", "Shopee", "pertama", "Episode", "Arsip", "Digital"],
    },
]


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


async def generate_sentence_tts(tag: str, sent: dict):
    raw_mp3 = os.path.join(PUBLIC_DIR, f"{tag}_raw.mp3")
    clean_wav = os.path.join(PUBLIC_DIR, f"{tag}_clean.wav")

    words = []
    last_err = None
    for attempt in range(4):
        try:
            words = []
            communicate = edge_tts.Communicate(
                sent["tts"],
                VOICE,
                rate=sent["rate"],
                pitch=sent["pitch"],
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
            print(f"Retry {attempt + 1}/4 for {tag} ({e})...")
            await asyncio.sleep(1.5)
    if last_err is not None:
        raise last_err

    raw_dur = probe_duration(raw_mp3)
    fade_start = max(0.05, raw_dur - 0.04)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", f"afade=t=in:st=0:d=0.012,afade=t=out:st={fade_start:.4f}:d=0.04",
            "-ar", "44100", "-ac", "1", clean_wav,
        ],
        check=True,
        capture_output=True,
    )
    os.remove(raw_mp3)

    # Map spoken numbers back to crisp visual digits
    display_words = []
    skip_until = -1
    for idx, w in enumerate(words):
        if idx <= skip_until:
            continue
        low = w["word"].lower()
        if low == "seribu" and idx + 5 < len(words) and words[idx + 5]["word"].lower().startswith("sembilan"):
            display_words.append({
                "word": "1999",
                "start": w["start"],
                "end": words[idx + 5]["end"],
            })
            skip_until = idx + 5
        elif low == "ce" and idx + 2 < len(words) and words[idx + 1]["word"].lower() == "o" and words[idx + 2]["word"].lower().startswith("de"):
            display_words.append({
                "word": "COD",
                "start": w["start"],
                "end": words[idx + 2]["end"],
            })
            skip_until = idx + 2
        elif low == "dua" and idx > 0 and words[idx - 1]["word"].lower() in ("part", "episode"):
            display_words.append({
                "word": "2",
                "start": w["start"],
                "end": w["end"],
            })
        else:
            display_words.append(w)

    return clean_wav, raw_dur, display_words


def generate_rhythmic_bgm_and_sfx(total_duration: float):
    """
    Generate an energetic, curious 112 BPM Vox/Johnny-Harris-style documentary BGM
    (rhythmic plucked marimba arpeggio + warm bass pulse + crisp documentary tick)
    PLUS 7 detailed SFX files in public/ep01/sfx/.
    """
    sample_rate = 16000
    bgm_wav = os.path.join(PUBLIC_DIR, "bgm_raw.wav")
    bgm_mp3 = os.path.join(PUBLIC_DIR, "bgm.mp3")
    n_samples = int((total_duration + 1.5) * sample_rate)

    bpm = 122.0
    step_sec = 60.0 / bpm / 2.0  # eighth note (~0.268s)
    # Curious modern business-documentary progression: Dm -> Bb -> F -> C
    bass_roots = (146.83, 116.54, 174.61, 130.81)
    arps = (
        (293.66, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 440.00),
        (233.08, 293.66, 349.23, 440.00, 349.23, 293.66, 349.23, 440.00),
        (261.63, 349.23, 440.00, 523.25, 440.00, 349.23, 392.00, 440.00),
        (261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 329.63),
    )

    two_pi = 2.0 * math.pi
    sin = math.sin
    exp = math.exp
    buf = bytearray(n_samples * 2)
    pack_into = struct.pack_into

    for i in range(n_samples):
        t = i / sample_rate
        step_idx = int(t / step_sec)
        step_t = t - step_idx * step_sec
        bar_idx = (step_idx // 8) & 3
        note_idx = step_idx & 7

        # 1. Crisp plucked marimba/kalimba note on every 8th note
        arp_f = arps[bar_idx][note_idx]
        pluck_env = exp(-step_t * 14.0) * (1.0 if step_t > 0.004 else step_t / 0.004)
        marimba = pluck_env * (
            0.75 * sin(two_pi * arp_f * t)
            + 0.25 * sin(two_pi * (arp_f * 2.0) * t) * exp(-step_t * 28.0)
        )

        # 2. Driving warm bass pulse on beats 1 and 3 (steps 0 and 4)
        bass_f = bass_roots[bar_idx] * 0.5
        bass_t = t - (step_idx - (step_idx % 4)) * step_sec
        bass = 0.45 * exp(-bass_t * 3.8) * sin(two_pi * bass_f * t)

        # 3. Subtle rhythmic percussive woodblock tick on off-beats
        tick = 0.0
        if (note_idx % 2 == 1) and step_t < 0.025:
            tick = 0.16 * exp(-step_t * 110.0) * sin(two_pi * 1150.0 * step_t)

        # 4. Warm soft string pad bed
        pad = 0.14 * (sin(two_pi * bass_roots[bar_idx] * t) + 0.7 * sin(two_pi * arps[bar_idx][2] * 0.5 * t))

        fade_in = 1.0 if t > 0.8 else t / 0.8
        fade_out = 1.0 if t < total_duration - 0.5 else max(0.0, (total_duration + 1.0 - t) / 1.5)

        sample = (marimba * 0.34 + bass * 0.32 + tick + pad) * fade_in * fade_out * 0.72
        if sample > 1.0:
            sample = 1.0
        elif sample < -1.0:
            sample = -1.0
        pack_into("<h", buf, i * 2, int(sample * 32767))

    with wave.open(bgm_wav, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(buf)

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", bgm_wav,
            "-af", "lowpass=f=2400,aecho=0.8:0.85:32:0.12,volume=0.55",
            "-ar", "44100", "-b:a", "128k", bgm_mp3,
        ],
        check=True,
        capture_output=True,
    )
    os.remove(bgm_wav)

    # --- 7 DETAILED SFX ---
    # 1. Fast Whoosh (scene transitions)
    whoosh_mp3 = os.path.join(SFX_DIR, "whoosh.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anoisesrc=d=0.32:c=pink:r=44100",
            "-af", "bandpass=f=1100:width_type=h:w=900,afade=t=in:st=0:d=0.09,afade=t=out:st=0.14:d=0.18,volume=0.45",
            "-b:a", "128k", whoosh_mp3,
        ],
        check=True, capture_output=True,
    )

    # 2. Bouncy UI Pop (pills, host, cards)
    pop_mp3 = os.path.join(SFX_DIR, "pop.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "sine=frequency=620:duration=0.09",
            "-af", "asetrate=44100*1.15,aresample=44100,afade=t=in:st=0:d=0.008,afade=t=out:st=0.02:d=0.06,volume=0.35",
            "-b:a", "128k", pop_mp3,
        ],
        check=True, capture_output=True,
    )

    # 3. Heavy Stamp Slam (PERTAMAX!, SUNDUL GAN!, CENDOL +1, NO AFGAN!)
    stamp_mp3 = os.path.join(SFX_DIR, "stamp_slam.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", "sine=frequency=110:duration=0.18",
            "-f", "lavfi", "-i", "anoisesrc=d=0.12:c=white:r=44100",
            "-filter_complex",
            "[0:a]afade=t=out:st=0.03:d=0.15,volume=0.8[low];"
            "[1:a]bandpass=f=1600:w=1200,afade=t=out:st=0.01:d=0.11,volume=0.35[slap];"
            "[low][slap]amix=inputs=2:duration=longest:normalize=0[out]",
            "-map", "[out]", "-b:a", "128k", stamp_mp3,
        ],
        check=True, capture_output=True,
    )

    # 4. Paper Slide (tactile masking-tape collage cards)
    paper_mp3 = os.path.join(SFX_DIR, "paper_slide.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", "anoisesrc=d=0.22:c=white:r=44100",
            "-af", "highpass=f=2200,lowpass=f=6500,afade=t=in:st=0:d=0.04,afade=t=out:st=0.08:d=0.14,volume=0.25",
            "-b:a", "128k", paper_mp3,
        ],
        check=True, capture_output=True,
    )

    # 5. Retro Keyboard Typing burst (0.65s rapid clicks)
    kb_wav = os.path.join(SFX_DIR, "kb_tmp.wav")
    kb_mp3 = os.path.join(SFX_DIR, "keyboard.mp3")
    kb_sr = 44100
    kb_len = int(0.65 * kb_sr)
    kb_buf = bytearray(kb_len * 2)
    click_times = [0.02, 0.11, 0.19, 0.29, 0.37, 0.48, 0.56]
    for i in range(kb_len):
        t = i / kb_sr
        v = 0.0
        for ct in click_times:
            dt = t - ct
            if 0.0 <= dt < 0.018:
                v += 0.45 * math.exp(-dt * 240.0) * math.sin(two_pi * 2400.0 * dt)
        struct.pack_into("<h", kb_buf, i * 2, int(max(-1.0, min(1.0, v)) * 32767))
    with wave.open(kb_wav, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(kb_sr)
        wf.writeframes(kb_buf)
    subprocess.run(["ffmpeg", "-y", "-i", kb_wav, "-b:a", "128k", kb_mp3], check=True, capture_output=True)
    os.remove(kb_wav)

    # 6. Cash / Trust Chime (bright two-note chime for Rekber & Tokopedia)
    chime_mp3 = os.path.join(SFX_DIR, "cash_chime.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", "sine=frequency=880:duration=0.20",
            "-f", "lavfi", "-i", "sine=frequency=1318.5:duration=0.35",
            "-filter_complex",
            "[0:a]afade=t=in:st=0:d=0.01,afade=t=out:st=0.05:d=0.15,volume=0.28[n1];"
            "[1:a]adelay=110|110,afade=t=in:st=0.11:d=0.01,afade=t=out:st=0.18:d=0.28,volume=0.32[n2];"
            "[n1][n2]amix=inputs=2:duration=longest:normalize=0[out]",
            "-map", "[out]", "-b:a", "128k", chime_mp3,
        ],
        check=True, capture_output=True,
    )

    # 7. Alert Ping (warning / trust drop)
    alert_mp3 = os.path.join(SFX_DIR, "alert_ping.mp3")
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", "sine=frequency=440:duration=0.22",
            "-f", "lavfi", "-i", "sine=frequency=330:duration=0.30",
            "-filter_complex",
            "[0:a]afade=t=out:st=0.05:d=0.17,volume=0.32[a1];"
            "[1:a]adelay=160|160,afade=t=out:st=0.22:d=0.24,volume=0.36[a2];"
            "[a1][a2]amix=inputs=2:duration=longest:normalize=0[out]",
            "-map", "[out]", "-b:a", "128k", alert_mp3,
        ],
        check=True, capture_output=True,
    )


def make_silence_wav(path: str, dur: float):
    subprocess.run(
        ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{dur:.4f}", path],
        check=True,
        capture_output=True,
    )


async def main():
    temp_files = []
    timeline_beats = []
    all_words = []
    current_offset = 0.18  # snappy opening

    open_sil = os.path.join(PUBLIC_DIR, "sil_open.wav")
    make_silence_wav(open_sil, current_offset)
    temp_files.append(open_sil)
    concat_list = [open_sil]

    for i, beat in enumerate(BEATS):
        beat_start = round(current_offset, 4)
        hl_lower = {h.lower() for h in beat["highlights"]}
        beat_sentences_meta = []

        for s_idx, sent in enumerate(beat["sentences"]):
            tag = f"b{i + 1}_s{s_idx + 1}"
            await asyncio.sleep(0.5)
            wav_path, dur, words = await generate_sentence_tts(tag, sent)
            temp_files.append(wav_path)
            concat_list.append(wav_path)

            sent_start = round(current_offset, 4)
            for w in words:
                clean = w["word"].strip(".,!?:;\"'()-").lower()
                item = {
                    "word": w["word"],
                    "start": round(w["start"] + current_offset, 4),
                    "end": round(w["end"] + current_offset, 4),
                    "highlight": clean in hl_lower,
                }
                all_words.append(item)

            current_offset += dur
            beat_sentences_meta.append({
                "start": sent_start,
                "end": round(current_offset, 4),
            })

            pause = sent["pause"]
            sil_path = os.path.join(PUBLIC_DIR, f"sil_{tag}.wav")
            make_silence_wav(sil_path, pause)
            temp_files.append(sil_path)
            concat_list.append(sil_path)
            current_offset += pause

        beat_end = round(current_offset, 4)
        timeline_beats.append({
            "id": beat["id"],
            "label": beat["label"],
            "scene": beat["scene"],
            "callout": beat["callout"],
            "calloutColor": beat["calloutColor"],
            "start": beat_start,
            "end": beat_end,
            "text": " ".join(s["display"] for s in beat["sentences"]),
            "sentences": beat_sentences_meta,
        })

    list_txt = os.path.join(PUBLIC_DIR, "concat.txt")
    with open(list_txt, "w", encoding="utf-8") as f:
        for p in concat_list:
            safe_p = p.replace("\\", "/")
            f.write(f"file '{safe_p}'\n")
    temp_files.append(list_txt)

    raw_vo_wav = os.path.join(PUBLIC_DIR, "voiceover_raw.wav")
    temp_files.append(raw_vo_wav)
    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list_txt, "-c", "copy", raw_vo_wav],
        check=True, capture_output=True,
    )

    # Pure warm Shure SM7B podcast vocal mastering chain (ZERO comb-filter echo / ZERO pitch shift!)
    voiceover_mp3 = os.path.join(PUBLIC_DIR, "voiceover.mp3")
    vocal_chain = (
        "highpass=f=80,"
        "equalizer=f=160:t=q:w=1.1:g=2.8,"
        "equalizer=f=450:t=q:w=1.4:g=-2.0,"
        "equalizer=f=3000:t=q:w=1.2:g=1.8,"
        "equalizer=f=7200:t=q:w=1.6:g=-3.5,"
        "lowpass=f=13500,"
        "acompressor=threshold=-18dB:ratio=2.4:attack=15:release=160:makeup=2,"
        "loudnorm=I=-15:TP=-1.5:LRA=8"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_vo_wav,
            "-af", vocal_chain,
            "-ar", "44100", "-ac", "1", "-b:a", "192k", voiceover_mp3,
        ],
        check=True, capture_output=True,
    )

    total_duration = round(probe_duration(voiceover_mp3), 3)
    timeline_beats[-1]["end"] = total_duration

    for p in temp_files:
        if os.path.exists(p):
            os.remove(p)

    generate_rhythmic_bgm_and_sfx(total_duration)

    # 2-4 word caption chunks
    chunks = []
    buf = []
    for idx, w in enumerate(all_words):
        buf.append(w)
        ends_sentence = any(w["word"].endswith(ch) for ch in [".", "?", "!", ",", ":"])
        next_gap = (all_words[idx + 1]["start"] - w["end"]) if idx + 1 < len(all_words) else 1.0
        if len(buf) >= 3 or ends_sentence or next_gap > 0.25:
            chunks.append({
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "words": buf,
            })
            buf = []
    if buf:
        chunks.append({
            "start": buf[0]["start"],
            "end": buf[-1]["end"],
            "words": buf,
        })

    manifest = {
        "episodeId": "ep01-kaskus",
        "seriesTitle": "ARSIP DIGITAL",
        "title": "Dari Forum Kaskus ke E-Commerce Indonesia (Ep 01)",
        "fps": 30,
        "durationSeconds": total_duration,
        "durationFrames": int(math.ceil(total_duration * 30)),
        "beats": timeline_beats,
        "captionChunks": chunks,
    }

    manifest_path = os.path.join(EP_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"SUCCESS: voiceover.mp3 ({total_duration}s, {len(all_words)} words, {len(chunks)} chunks) + 112 BPM BGM + 7 SFX")


if __name__ == "__main__":
    asyncio.run(main())
