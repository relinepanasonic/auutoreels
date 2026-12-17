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
        "rate": "+10%",
        "text": "Halo! Saya Concept Satu, Cartoon Diorama. Gaya drama kantor dan UMKM dengan karakter ekspresif ini bikin penonton langsung relate dan betah nonton sampai habis.",
    },
    "c2": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+12%",
        "text": "Kenalkan, Concept Dua, Stickman Lore. Karakter simpel dengan ekspresi anime tajam ini juara untuk cerita sejarah, drama bisnis, dan bikin retensi penonton melonjak.",
    },
    "c3": {
        "voice": "id-ID-GadisNeural",
        "rate": "+8%",
        "text": "Saya Concept Tiga, Sketchbook Fable. Ilustrasi tinta tangan yang hangat ini menyentuh emosi, membuat penonton rajin menyimpan dan membagikan kontenmu.",
    },
    "c4": {
        "voice": "id-ID-ArdiNeural",
        "rate": "+10%",
        "text": "Halo! Saya Prof dari Concept Empat, Tiga D Micro Story. Visual tiga dimensi yang hidup dan sinematik bikin brand kamu tampil premium dan langsung dipercaya.",
    },
    "c5": {
        "voice": "id-ID-GadisNeural",
        "rate": "+10%",
        "text": "Halo! Saya Concept Lima, Flat Vector Human Explainer. Karakter manusia modern dengan infografis bersih ini bikin edukasi bisnis dan angka jadi sangat mudah dipahami.",
    },
}

VOCAL_CHAIN = (
    "highpass=f=80,"
    "equalizer=f=160:t=q:w=1.1:g=2.5,"
    "equalizer=f=450:t=q:w=1.4:g=-1.8,"
    "equalizer=f=3000:t=q:w=1.2:g=1.8,"
    "equalizer=f=7200:t=q:w=1.6:g=-3.2,"
    "lowpass=f=13500,"
    "acompressor=threshold=-18dB:ratio=2.4:attack=15:release=160:makeup=2,"
    "loudnorm=I=-15:TP=-1.5:LRA=8"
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
        ["ffmpeg", "-y", "-i", raw_mp3, "-af", VOCAL_CHAIN, "-ar", "44100", "-ac", "1", "-b:a", "192k", out_mp3],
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
