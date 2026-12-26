"""Membuat suara tokoh dengan OmniVoice di komputer sendiri, tanpa internet dan tanpa jatah.

Tiap tokoh dirancang sekali (kalimat acuan 6 sampai 9 detik), lalu semua ucapannya meniru acuan itu
supaya suaranya sama dari awal sampai akhir.

  acuan  KE nama[,nama] benih[,benih]     acuan KE/<nama>_<benih>.wav dari TOKOH di bawah
  sandi  a.wav b.wav ...                  acuan disandikan sekali menjadi a.pt, b.pt (di CPU)
  ucap   DAFTAR.json KE                   [{id, acuan, naskah, lisan, laju, benih}] menjadi KE/<id>.wav

Jalankan dengan .tools/omnivoice/venv/Scripts/python.exe. Bobot model: CC-BY-NC, bukan untuk game yang dijual.
"""
import json, os, re, sys, time

AKAR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".tools", "omnivoice")
os.environ.setdefault("HF_HUB_OFFLINE", "1"); os.environ.setdefault("TRANSFORMERS_OFFLINE", "1"); os.environ.setdefault("USE_HUB_KERNELS", "0"); os.environ.setdefault("HF_HOME", os.path.join(AKAR, "hf"))
import numpy as np, soundfile as sf, torch  # noqa: E402

LAJU = 24000
# rancang: kata yang dikenal OmniVoice (jenis suara, umur). "moderate pitch" dan "high pitch" membuat bahasa Indonesia jadi derau. acuan: kalimat rekaan, bukan dari naskah.
TOKOH = {
    "aku": ("male, young adult, low pitch", "Hujannya belum berhenti. Aku duduk sebentar di depan kos, nunggu napasku tenang, baru jalan lagi pelan-pelan."),
    "ario": ("male, young adult", "Santai aja, lah. Gue juga baru nyampe, kok. Eh, lu udah makan belum? Traktir gue sekali-sekali, dong."),
    "zharif": ("male, young adult", "Iya, tenang aja. Nanti aku anterin sampai depan. Motornya cuma perlu dipanasin sebentar, habis itu kita jalan."),
    "fadhlan": ("male, young adult, very low pitch", "Nggak apa-apa. Aku cuma perlu tidur sebentar. Besok juga sudah enakan, kamu nggak usah khawatir."),
    "alifio": ("male, teenager", "Coba lihat ini. Tadi malam aku foto dari atas, dan aku yakin banget ada yang bergerak di situ."),
    "naya": ("female, young adult", "Aku sudah baca semuanya dari awal. Ada yang nggak cocok, dan aku mau tahu kenapa nggak ada yang nanya."),
    "bu_danis": ("female, middle-aged", "Sini duduk dulu, Nak. Nasinya masih hangat, sayurnya juga baru matang. Makan yang banyak, ya."),
    "bu_euis": ("female, middle-aged", "Mau beli apa, Kang? Yang itu habis, tinggal yang di rak atas. Sebentar, Ibu ambilkan dulu."),
    "ibu": ("female, elderly", "Ibu cuma mau dengar suaramu. Di sini hujan terus. Kamu jaga badan, ya, jangan tidur terlalu malam."),
    "bapak_ario": ("male, elderly", "Di rumah baik-baik saja. Bapak cuma mau tanya kabarmu. Kalau sempat, pulanglah barang sehari."),
    "pak_udin": ("male, elderly, low pitch", "Saya sudah lama jaga di sini. Kalau malam begini jangan keluyuran sendirian. Lebih baik kamu pulang."),
    "mas_jono": ("male, middle-aged", "Monggo, silakan duduk. Kopinya sebentar lagi, ya. Hari ini ramai, saya sendirian di belakang."),
    "mang_asep": ("male, middle-aged", "Boleh, boleh. Mau berapa lembar? Mesinnya agak rewel hari ini, jadi tunggu sebentar, ya."),
    "kang_asgar": ("male, middle-aged", "Duduk saja di situ. Rambutmu belum terlalu panjang. Nanti saya rapikan pinggirnya sedikit."),
    "dika": ("male, child", "Aku tadi main di sana sama teman-teman. Terus aku sembunyi di belakang pohon, nggak ada yang nemu!"),
}


def pakai():
    """Memori yang dipesan proses ini, MB. Di Windows ini juga membesarkan file paging, jadi dijaga kecil."""
    import psutil
    return psutil.Process().memory_info().private / 1e6


def penyandi():
    from transformers import HiggsAudioV2TokenizerModel
    return HiggsAudioV2TokenizerModel.from_pretrained(os.path.join(AKAR, "model", "audio_tokenizer"), device_map="cpu")


def muat():
    """Model tanpa bagian yang hanya dipakai untuk menyandi acuan (sekitar 0,7 GB)."""
    from omnivoice import OmniVoice
    import omnivoice.models.omnivoice as asal
    t = time.time(); kartu = os.environ.get("ALAT", "cuda:0")

    class Ringkas:
        @staticmethod
        def from_pretrained(tempat, device_map=None):
            a = penyandi()
            for n in ("semantic_model", "encoder_semantic", "decoder_semantic", "acoustic_encoder"): setattr(a, n, None)
            return a.to(device_map)
    asal.HiggsAudioV2TokenizerModel = Ringkas
    m = OmniVoice.from_pretrained(os.path.join(AKAR, "model"), device_map=kartu, dtype=torch.float16)
    print(f"[model] {time.time() - t:.0f} s, VRAM {torch.cuda.memory_allocated() / 1e6:.0f} MB, memori {pakai():.0f} MB", flush=True); return m


def sandikan(berkas):
    """Acuan .wav menjadi .pt di sebelahnya, di CPU."""
    from types import SimpleNamespace
    from omnivoice import OmniVoice
    torch.set_num_threads(6); a = SimpleNamespace(audio_tokenizer=penyandi(), sampling_rate=LAJU)
    for f in berkas:
        with torch.inference_mode(): OmniVoice.create_voice_clone_prompt(a, ref_audio=f, ref_text=TOKOH[re.sub(r"_\d+$", "", os.path.splitext(os.path.basename(f))[0])][1]).save(f[:-4] + ".pt")
    print(f"[sandi] {len(berkas)} acuan, memori {pakai():.0f} MB", flush=True)


def benihkan(n):
    torch.manual_seed(n); torch.cuda.manual_seed_all(n); np.random.seed(n % 2**32)


def acuan(ke, nama, benih):
    m = muat(); os.makedirs(ke, exist_ok=True)
    for n in nama:
        rancang, teks = TOKOH[n]
        for b in benih:
            benihkan(b); t = time.time(); x = m.generate(text=teks, language="id", instruct=rancang, num_step=32)[0]
            sf.write(f"{ke}/{n}_{b}.wav", np.asarray(x, np.float32), LAJU)
            print(f"[acuan] {n}_{b} {len(x) / LAJU:.1f} s suara dalam {time.time() - t:.1f} s, puncak VRAM {torch.cuda.max_memory_allocated() / 1e6:.0f} MB", flush=True)


def ucap(daftar, ke):
    from omnivoice import VoiceClonePrompt
    m = muat(); os.makedirs(ke, exist_ok=True); kenal, bunyi, lama = {}, 0.0, time.time()
    for u in json.load(open(daftar, encoding="utf-8")):
        if os.path.exists(f"{ke}/{u['id']}.wav"): continue  # melanjutkan yang terhenti
        a = u["acuan"][:-4] + ".pt"
        if a not in kenal: kenal[a] = VoiceClonePrompt.load(a)
        benihkan(u.get("benih", 7)); x = np.asarray(m.generate(text=u["lisan"], language="id", voice_clone_prompt=kenal[a], num_step=32, speed=u.get("laju"))[0], np.float32)
        sf.write(f"{ke}/{u['id']}.wav", x, LAJU); bunyi += len(x) / LAJU
    print(f"[ucap] {bunyi:.0f} s suara dalam {time.time() - lama:.0f} s, puncak VRAM {torch.cuda.max_memory_allocated() / 1e6:.0f} MB, memori {pakai():.0f} MB", flush=True)


if __name__ == "__main__":
    if sys.argv[1] == "acuan": acuan(sys.argv[2], list(TOKOH) if sys.argv[3] == "semua" else sys.argv[3].split(","), [int(b) for b in sys.argv[4].split(",")])
    elif sys.argv[1] == "sandi": sandikan(sys.argv[2:])
    else: ucap(sys.argv[2], sys.argv[3])
