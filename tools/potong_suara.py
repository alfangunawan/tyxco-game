"""Memotong rekaman berisi beberapa kalimat menjadi satu berkas tiap kalimat, sambil memeriksa apakah ucapannya benar.

Dijalankan oleh tools/suara_dialog.mjs. Satu baris JSON masuk, satu baris JSON keluar:
  {"berkas": "x.wav", "ke": "data/dialog", "ucap": [{"id": "a1b2c3d4", "teks": "...", "lisan": "..."}]}
  -> {"baik": [["a1b2c3d4", 0.93]], "ragu": [["e5f6a7b8", 0.31, "yang terdengar"]]}
Kata dikenali oleh faster-whisper di komputer ini, tidak ada yang dikirim keluar. MODEL_WHISPER berisi folder modelnya.
Jeda antarkalimat tidak bisa dibedakan dari jeda di dalam kalimat, jadi batasnya dicari dari kata-katanya dulu, baru digeser ke hening terdekat.
"""
import json, os, re, sys, wave
from difflib import SequenceMatcher
import numpy as np

LAJU, B = 24000, 240


def baca(f):
    with wave.open(f) as w:
        assert w.getnchannels() == 1 and w.getsampwidth() == 2, "harus mono 16 bit"
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        r = w.getframerate()
    return x if r == LAJU else np.interp(np.arange(int(len(x) * LAJU / r)) * r / LAJU, np.arange(len(x)), x).astype(np.float32)


def tulis(f, x):
    with wave.open(f, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(LAJU); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def keras(x):
    n = len(x) // B
    return 10 * np.log10((x[:n * B].reshape(n, B) ** 2).mean(1) + 1e-9)


def hening(db):
    """Bingkai yang tidak bersuara."""
    return db < max(-62, np.percentile(db, 95) - 32)


# Ejaan yang ditulis pengenal suara berbeda-beda; disamakan sebelum dibandingkan.
def polos(t):
    t = re.sub(r"[^a-z0-9]", "", t.lower().replace("é", "e"))
    return re.sub(r"(.)\1+", r"\1", t.replace("ngg", "g").replace("oe", "u").replace("dj", "j"))


ANGKA = "nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas".split()


def eja(n):
    n = int(n)
    if n < 12: return ANGKA[n]
    if n < 20: return ANGKA[n - 10] + " belas"
    if n < 100: return ANGKA[n // 10] + " puluh" + (" " + ANGKA[n % 10] if n % 10 else "")
    if n < 200: return "seratus" + (" " + eja(n - 100) if n > 100 else "")
    if n < 1000: return ANGKA[n // 100] + " ratus" + (" " + eja(n % 100) if n % 100 else "")
    if n < 2000: return "seribu" + (" " + eja(n - 1000) if n > 1000 else "")
    if n < 1000000: return eja(n // 1000) + " ribu" + (" " + eja(n % 1000) if n % 1000 else "")
    return str(n)


def kata(t):
    t = re.sub(r"<[^>]*>", " ", t)
    t = re.sub(r"\d+", lambda m: " " + eja(m.group()) + " ", t)
    return [p for p in (polos(k) for k in t.split()) if p]


def mirip(a, b):
    return SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0.0


def dengar(model, x):
    n = int(len(x) * 16000 / LAJU)
    y = np.interp(np.arange(n) * LAJU / 16000, np.arange(len(x)), x).astype(np.float32)
    s, _ = model.transcribe(y, language="id", word_timestamps=True, beam_size=1, temperature=[0, 0.3, 0.6], repetition_penalty=1.1, no_repeat_ngram_size=8, condition_on_previous_text=False, vad_filter=False)
    out = []
    for q in s:
        for w in q.words or []:
            for k in kata(w.word): out.append((k, float(w.start), float(w.end)))
    return out


def jajarkan(naskah, suara):
    """Pasangan (naskah, suara) terbaik. Kata boleh terlewat atau bertambah."""
    n, m = len(naskah), len(suara)
    D = np.zeros((n + 1, m + 1)); A = np.zeros((n + 1, m + 1), np.int8)
    D[1:, 0] = -0.5 * np.arange(1, n + 1); D[0, 1:] = -0.4 * np.arange(1, m + 1); A[1:, 0] = 1; A[0, 1:] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            r = mirip(naskah[i - 1], suara[j - 1][0])
            v = (D[i - 1, j - 1] + (2 * r - 0.8), D[i - 1, j] - 0.5, D[i, j - 1] - 0.4)
            A[i, j] = k = int(np.argmax(v)); D[i, j] = v[k]
    i, j, p = n, m, {}
    while i or j:
        k = A[i, j]
        if k == 0: i -= 1; j -= 1; p[i] = j
        elif k == 1: i -= 1
        else: j -= 1
    return p


def iris(x, a, b):
    """Potongan [a, b) detik tanpa hening di ujungnya, dengan ujung yang dihaluskan."""
    y = x[max(0, int(a * LAJU)):int(b * LAJU)]
    if len(y) < B * 8: return None
    ada = np.flatnonzero(~hening(keras(y)))
    if len(ada) < 4: return None
    y = y[max(0, ada[0] - 5) * B:min(len(y), (ada[-1] + 15) * B)].copy()
    f = min(B, len(y) // 2); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y


def ratakan(y, target=-21.0):
    """Menyamakan kerasnya, dengan puncak yang dibulatkan supaya tidak pecah."""
    db = keras(y); s = db[~hening(db)]
    g = min(10 ** ((target - 10 * np.log10((10 ** (s / 10)).mean())) / 20), 1.4 / max(1e-4, np.abs(y).max()))
    y = y * g; m = np.abs(y)
    return np.where(m < 0.7, y, np.sign(y) * (0.7 + 0.19 * np.tanh((m - 0.7) / 0.19)))


def olah(model, tugas):
    x, ucap, baik, ragu = baca(tugas["berkas"]), tugas["ucap"], [], []
    suara, akhir = dengar(model, x), len(x) / LAJU
    naskah = [kata(u.get("lisan") or u["teks"]) for u in ucap]
    rata, milik = [k for q in naskah for k in q], [i for i, q in enumerate(naskah) for _ in q]
    p = jajarkan(rata, suara); batas = [0.0]; db = keras(x); diam = hening(db)
    for i in range(len(ucap) - 1):
        kiri = [suara[p[n]][2] for n in p if milik[n] <= i]; kanan = [suara[p[n]][1] for n in p if milik[n] > i]
        a, b = (max(kiri) if kiri else 0.0), (min(kanan) if kanan else akhir)
        # Hening terpanjang yang menyentuh celah di antara kata terakhir dan kata pertama berikutnya.
        l, r = int(max(batas[-1], min(a, b) - 0.25) * 100), int(min(akhir, max(a, b) + 0.25) * 100); terbaik = (0, 0)
        n = l
        while n < min(r, len(diam)):
            if not diam[n]: n += 1; continue
            q = n
            while q < len(diam) and diam[q]: q += 1
            terbaik = max(terbaik, (q - n, (n + q) // 2)); n = q
        batas.append(terbaik[1] / 100 if terbaik[0] >= 12 else -1.0)
    batas.append(akhir)
    for i, u in enumerate(ucap):
        a, b = batas[i], batas[i + 1]
        if a < 0 or b < 0 or b <= a: ragu.append([u["id"], 0, "batasnya tidak ketemu"]); continue
        terdengar = [w[0] for w in suara if a <= (w[1] + w[2]) / 2 < b]; nilai = mirip("".join(naskah[i]), "".join(terdengar)); y = iris(x, a, b)
        cukup = tugas.get("cukup", 0.72 if len("".join(naskah[i])) > 8 else 0.6)
        wajar = y is not None and 0.02 < len(y) / LAJU / max(4, len(u["teks"])) < 0.42
        if nilai < cukup or not wajar: ragu.append([u["id"], round(nilai, 2), " ".join(terdengar)]); continue
        tulis(os.path.join(tugas["ke"], u["id"] + ".wav"), ratakan(y)); baik.append([u["id"], round(nilai, 2)])
    return {"baik": baik, "ragu": ragu}


if __name__ == "__main__":
    sys.stdin.reconfigure(encoding="utf-8"); sys.stdout.reconfigure(encoding="utf-8")
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ["MODEL_WHISPER"], device="cpu", compute_type="int8", cpu_threads=int(os.environ.get("UTAS", 8)))
    print(json.dumps({"siap": True}), flush=True)
    for baris in sys.stdin:
        if not baris.strip(): continue
        try: h = olah(model, json.loads(baris))
        except Exception as e: h = {"galat": f"{type(e).__name__}: {e}"}
        print(json.dumps(h, ensure_ascii=False), flush=True)
