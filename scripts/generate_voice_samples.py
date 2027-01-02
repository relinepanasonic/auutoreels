"""
Generate 9 authentic Native Jakarta Indonesian voice samples (8 Google Gemini 3.8 Flash TTS voices + Lumen mascot)
and upload them to Supabase Storage `reels-videos/voices/<id>.mp3` for instant 100ms browser auditioning.
"""
import concurrent.futures
import json
import os
import time
import urllib.request

VOICE_SPECS = [
    (
        "puck",
        "Puck",
        "Halo semuanya! Yuk kita bedah strategi konten dan bisnis yang beneran jalan di Indonesia, santai tapi ngena banget.",
        "Berbicara sebagai konten kreator pria Indonesia asli Jakarta usia 26 tahun. Logat Bahasa Indonesia lokal yang 100% asli, ramah, ceria, santai, ekspresif seperti YouTuber edukasi bisnis Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu, bukan robot.",
    ),
    (
        "charon",
        "Charon",
        "Selamat datang. Dalam membangun merek yang dipercaya pembeli, konsistensi dan kejujuran jauh lebih kuat dari sekadar viral sesaat.",
        "Berbicara sebagai mentor bisnis dan profesor pria Indonesia asli Jakarta usia 38 tahun dengan suara bariton dalam, tenang, berwibawa, dan meyakinkan. Logat Bahasa Indonesia lokal yang 100% asli dan jernih. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "fenrir",
        "Fenrir",
        "Tahukah kamu? Di balik perang merek besar yang kita lihat tiap hari, ada satu keputusan nekat yang mengubah segalanya.",
        "Berbicara sebagai narator storytelling pria Indonesia asli Jakarta yang tegas, dramatis, cepat, dan bikin penasaran seperti channel sejarah bisnis viral Indonesia. Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "orus",
        "Orus",
        "Eh, duduk sebentar yuk. Kadang di tengah hari yang melelahkan, kita cuma butuh satu obrolan hangat biar hati lebih tenang.",
        "Berbicara sebagai sahabat pria Indonesia asli Jakarta yang hangat, lembut, santai, dan menenangkan seperti obrolan akrab di meja belajar malam hari. Logat Bahasa Indonesia lokal 100% asli dan tulus. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "aoede",
        "Aoede",
        "Hai semuanya! Hari ini aku mau kasih lihat cara paling simpel biar konten harianmu makin rapi dan bikin orang betah nonton.",
        "Berbicara sebagai konten kreator wanita Indonesia asli Jakarta usia 25 tahun. Logat Bahasa Indonesia lokal yang 100% asli, ramah, natural, santai dan meyakinkan seperti review jujur di Instagram Indonesia. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "kore",
        "Kore",
        "Halo, saya Clara. Mari kita lihat data sebenarnya di balik keputusan pembeli sebelum kamu mengeluarkan budget iklan lebih besar.",
        "Berbicara sebagai konsultan brand dan presenter wanita Indonesia asli Jakarta usia 30 tahun. Suara elegan, tegas, cerdas, dan terpercaya dengan logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "leda",
        "Leda",
        "Tarik napas pelan ya. Tidak semua hal harus selesai hari ini, yang penting kamu tetap melangkah dengan hati yang damai.",
        "Berbicara sebagai pendongeng wanita Indonesia asli Jakarta yang lembut, tulus, empatik, dan menenangkan hati. Logat Bahasa Indonesia lokal 100% asli, intonasi halus dan hangat. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "zephyr",
        "Zephyr",
        "Tunggu dulu, jangan di-scroll! Ternyata ada satu rahasia tren tahun ini yang bikin penjualan naik tiga kali lipat!",
        "Berbicara sebagai kreator TikTok dan Reels wanita Indonesia asli Jakarta usia 23 tahun yang enerjik, antusias, cepat, dan ekspresif. Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
    (
        "lumen",
        "Orus",
        "Halo sahabat Ruang Iman, aku Lumen! Di meja ini aku siap menemani obrolan hangat, belajar firman, dan menguatkan hatimu setiap hari.",
        "Berbicara sebagai maskot sahabat iman pria muda Indonesia asli Jakarta yang sangat hangat, ceria, tulus, ramah, dan membawa damai di hati. Logat Bahasa Indonesia lokal 100% asli. Sama sekali bukan aksen bule atau Inggris, bukan logat Melayu.",
    ),
]


def generate_and_upload(spec, fal_key: str, sb_url: str, sb_key: str):
    file_id, gemini_voice, prompt_text, style_instructions = spec
    headers = {"Authorization": f"Key {fal_key}", "Content-Type": "application/json"}
    payload = {
        "prompt": prompt_text,
        "voice": gemini_voice,
        "style_instructions": style_instructions,
    }

    audio_bytes = None
    last_err = None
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
            for _ in range(35):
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
                    raise RuntimeError(f"Failed: {st}")

            if audio_url:
                with urllib.request.urlopen(urllib.request.Request(audio_url), timeout=45) as dl:
                    audio_bytes = dl.read()
                break
        except Exception as e:
            last_err = e

    if not audio_bytes:
        raise RuntimeError(f"[{file_id}] Failed to generate audio: {last_err}")

    content_type = "audio/wav" if audio_bytes[:4] == b"RIFF" else "audio/mpeg"
    storage_path = f"voices/{file_id}.mp3"
    # Normalize to crisp MP3 via ffmpeg if WAV was returned
    if content_type == "audio/wav":
        import subprocess, tempfile

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf_in:
            tf_in.write(audio_bytes)
            in_path = tf_in.name
        out_path = in_path + ".mp3"
        subprocess.run(
            ["ffmpeg", "-y", "-i", in_path, "-b:a", "128k", "-ar", "44100", out_path],
            check=True,
            capture_output=True,
        )
        with open(out_path, "rb") as f:
            audio_bytes = f.read()
        os.remove(in_path)
        os.remove(out_path)

    up_req = urllib.request.Request(
        f"{sb_url.rstrip('/')}/storage/v1/object/reels-videos/{storage_path}",
        data=audio_bytes,
        method="POST",
        headers={
            "apikey": sb_key,
            "Authorization": f"Bearer {sb_key}",
            "Content-Type": "audio/mpeg",
            "x-upsert": "true",
        },
    )
    with urllib.request.urlopen(up_req, timeout=60) as up_resp:
        up_resp.read()

    public_url = f"{sb_url.rstrip('/')}/storage/v1/object/public/reels-videos/{storage_path}"
    print(f"[OK] {file_id} ({gemini_voice}) -> {len(audio_bytes):,} bytes -> {public_url}")
    return file_id


def main():
    fal_key = os.environ["FAL_KEY"].strip()
    sb_url = os.environ["SUPABASE_URL"].strip()
    sb_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(generate_and_upload, spec, fal_key, sb_url, sb_key) for spec in VOICE_SPECS]
        for fut in concurrent.futures.as_completed(futs):
            fut.result()

    print("All 9 Google Gemini 3.8 Flash TTS Indonesian local-accent voice samples uploaded!")


if __name__ == "__main__":
    main()
