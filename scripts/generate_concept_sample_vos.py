"""
Generates 5 original ~10-second Indonesian character-intro voiceovers (+0Hz natural pitch + podcast mastering)
for the 5 Video Concepts in Automation Cartoon Reels.
"""
import asyncio
import os
import subprocess
import edge_tts

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(WORKSPACE, "public", "samples_vo")
os.makedirs(OUT_DIR, exist_ok=True)

SCRIPTS = {
    "c1": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+5%",
        "text": "Halo, saya Komik Kantor! Ekspresi lucu dan latar meja nyata, bikin cerita bisnis dan U M K M terasa dekat, seru, dan ditonton sampai habis.",
    },
    "c2": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+5%",
        "text": "Halo, saya Stikman! Karakter sederhana dengan ekspresi tajam ini, jagoan untuk cerita sejarah dan drama bisnis yang bikin penonton ketagihan.",
    },
    "c3": {
        "voice": "id-ID-GadisNeural",
        "rate": "+3%",
        "text": "Halo, saya Dongeng. Ilustrasi cat air yang hangat ini menyentuh hati penonton, membuat kontenmu lebih sering disimpan dan dibagikan.",
    },
    "c4": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+5%",
        "text": "Halo, saya Prof Tiga De! Visual tiga dimensi yang hidup dan sinematik, membuat merekmu tampil berkelas dan langsung dipercaya pembeli.",
    },
    "c5": {
        "voice": "id-ID-GadisNeural",
        "rate": "+5%",
        "text": "Halo, saya Infografis! Presenter modern dengan grafik bersih ini, paling pas untuk edukasi data, angka, dan konten bisnis yang profesional.",
    },
}

VOCAL_CHAIN = (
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


async def gen_one(key: str, cfg: dict):
    raw_mp3 = os.path.join(OUT_DIR, f"{key}_raw.mp3")
    out_mp3 = os.path.join(OUT_DIR, f"{key}.mp3")
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(cfg["text"], cfg["voice"], rate=cfg["rate"], pitch="+0Hz")
            await comm.save(raw_mp3)
            break
        except Exception as e:
            print(f"Retry {attempt+1}/4 for {key}: {e}")
            await asyncio.sleep(1.2)
    subprocess.run(
        ["ffmpeg", "-y", "-i", raw_mp3, "-af", VOCAL_CHAIN, "-ar", "48000", "-ac", "1", "-b:a", "192k", out_mp3],
        check=True,
        capture_output=True,
    )
    os.remove(raw_mp3)
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", out_mp3],
        capture_output=True, text=True, check=True,
    )
    print(f"OK {key}.mp3 -> {float(probe.stdout.strip()):.2f}s")


async def main():
    for k, cfg in SCRIPTS.items():
        await gen_one(k, cfg)
        await asyncio.sleep(0.5)


if __name__ == "__main__":
    asyncio.run(main())
