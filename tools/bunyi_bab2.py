"""Menyintesis musik, ambience, dan efek suara bab 2 ke game/aset/bunyi. Aman dijalankan berulang."""
import concurrent.futures as cf, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'game', 'aset', 'bunyi'); SR = 44100
R = lambda s: np.random.default_rng(s)
T = lambda s: np.arange(int(s * SR)) / SR
def save(name, x, peak=.8):
    x = np.asarray(x, np.float32); x = x / (np.abs(x).max() + 1e-9) * peak
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f'{OUT}/{name}.ogg'], stdin=subprocess.PIPE)
    p.communicate(x.tobytes()); assert p.returncode == 0, name; return name
def band(x, lo, hi):
    n = 2 ** int(np.ceil(np.log2(len(x)))); F = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(F * np.exp(-((np.log(f + 1) - np.log((lo * hi) ** .5)) / (np.log(hi / lo) / 2 + .01)) ** 2), n)[:len(x)]
def noise(s, seed): return R(seed).normal(size=int(s * SR))
def reverb(x, s=2.5, decay=3., wet=.4, seed=1, lo=150, hi=5000):
    ir = band(R(seed).normal(size=int(s * SR)) * np.exp(-T(s) * decay), lo, hi); ir /= np.sqrt((ir ** 2).sum())
    y = np.concatenate([x, np.zeros(len(ir))]); n = 2 ** int(np.ceil(np.log2(len(y) + len(ir)))); w = np.fft.irfft(np.fft.rfft(y, n) * np.fft.rfft(ir, n), n)[:len(y)]
    return y * (1 - wet) + w * wet
def loop(x, s=2.):
    k = int(s * SR); f = np.linspace(0, 1, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(f) + x[-k:] * np.sqrt(1 - f); return y
def wrap(x, n):  # ekor gema dilipat ke awal supaya putaran musik mulus
    y = np.zeros(n); 
    for i in range(0, len(x), n): s = x[i:i + n]; y[:len(s)] += s
    return y
def put(buf, x, at, g=1.):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * g
def env(n, a, r):
    t = np.arange(n) / SR; d = n / SR; return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def thud(f=70, d=.5, k=9, click=.3, seed=2):
    t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.exp(-t * 40))) / SR) * np.exp(-t * k) + band(R(seed).normal(size=len(t)), 300, 2500) * np.exp(-t * 60) * click * 4
def string(f, d, seed=0, bright=1., vib=.004):
    t = T(d); r = R(seed); y = 0
    for v in range(4):
        det = 1 + r.normal() * .004; ph = 2 * np.pi * np.cumsum(f * det * (1 + vib * np.sin(2 * np.pi * (4.7 + r.random()) * t + r.random() * 6))) / SR
        y = y + sum(np.sin(ph * k + r.random() * 6) / k ** (1.9 - .5 * bright) for k in range(1, 15) if f * k < 9000)
    return y * (1 + .25 * band(r.normal(size=len(t)), 8, 40))
def bell(f, d=3., bright=1.):  # bilah logam gamelan
    t = T(d); return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 1.4), (2.76, .5 * bright, 3), (5.4, .28 * bright, 6), (8.9, .12 * bright, 10)))
def whisper(syl, seed, rate=1.):
    """Bisikan: derau yang dibentuk formant. syl = [(jenis, F1, F2, F3, lama, keras)]"""
    out = []
    for i, (kind, f1, f2, f3, d, g) in enumerate(syl):
        n = int(d * rate * SR); w = R(seed + i).normal(size=n)
        if kind == 'v': y = band(w, f1 * .85, f1 * 1.15) * 1.0 + band(w, f2 * .9, f2 * 1.1) * .9 + band(w, f3 * .92, f3 * 1.08) * .5 + band(w, 4000, 9000) * .06; y *= env(n, .035, .06)
        elif kind == 's': y = band(w, f1, f2) * env(n, .02, .04)
        elif kind == 'r': y = (band(w, 400, 1800)) * (.35 + .65 * (np.sin(2 * np.pi * 24 * np.arange(n) / SR) > -.2)) * env(n, .02, .03)
        elif kind == 'k': y = np.zeros(n); m = int(.03 * SR); s0 = max(0, n - m); y[s0:] = band(R(seed + 50).normal(size=n), 1200, 3800)[s0:] * np.exp(-np.arange(n - s0) / 260) * 3
        else: y = np.zeros(n)
        out.append(y / (np.abs(y).max() + 1e-9) * g)
    x = out[0]; c = int(.022 * SR)
    for y in out[1:]:
        if len(x) > c and len(y) > c: x = np.concatenate([x[:-c], x[-c:] + y[:c], y[c:]])
        else: x = np.concatenate([x, y])
    return x
A, I, E_ = (820, 1300, 2700), (330, 2350, 3100), (520, 1900, 2600)
RAKA = [('r', 0, 0, 0, .09, .5), ('v', *A, .26, 1), ('k', 0, 0, 0, .09, .9), ('v', *A, .5, .9)]
HADIR = [('s', 900, 3000, 0, .11, .35), ('v', *A, .24, 1), ('k', 0, 0, 0, .05, .4), ('v', *I, .3, .9), ('r', 0, 0, 0, .16, .4)]
JAWAB = [('s', 2500, 7000, 0, .07, .5), ('v', *A, .2, 1), ('v', 380, 800, 2300, .08, .6), ('v', *A, .28, .9), ('k', 0, 0, 0, .05, .5)]
def voiced(syl, seed, f0=215):  # suara perempuan bergumam, memanggil
    x = whisper(syl, seed, 1.25); n = len(x); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f0 * (1.12 - .22 * t / t[-1] + .012 * np.sin(2 * np.pi * 5.3 * t))) / SR
    src = sum(np.sin(ph * k) / k ** .9 for k in range(1, 26)); amp = np.convolve(np.abs(x), np.ones(1200) / 1200, 'same')
    y = band(src, 700, 950) + band(src, 1150, 1500) * .7 + band(src, 2500, 3000) * .35 + src * .06; return y * amp + x * .35
J = {}
def job(f): J[f.__name__] = f; return f
# --- Musik. Tangga nada degung (da mi na ti la): C E F G B, digeser ke D. ---
DEG = [293.66, 369.99, 392.0, 440.0, 554.37, 587.33, 739.99]
@job
def musik_sepi():  # lorong kosong: dengung, bilah logam jauh, gesekan
    n = int(48 * SR); b = np.zeros(int(58 * SR)); r = R(3)
    for i, f in enumerate((36.7, 55, 73.4, 77.8)): put(b, string(f, 56, i, .3, .002) * env(int(56 * SR), 6, 6) * (1 + .5 * np.sin(T(56) * (.17 + i * .06))), 0, .16)
    for at, k in ((3, 0), (4.6, 1), (11, 4), (17.5, 2), (19, 0), (27, 5), (28.3, 4), (36, 1), (37.1, 0), (43, 3)): put(b, bell(DEG[k] * (1 + r.normal() * .006), 5, .6), at, .5)
    for at in (8, 23, 33, 41): put(b, band(r.normal(size=int(4 * SR)), 1800, 2600) * env(int(4 * SR), 2.5, 1.2) * (1 + np.sin(T(4) * 40)), at, .5)
    return wrap(reverb(b, 5, .9, .65, 4)[:int(62 * SR)], n), .6
@job
def musik_intai():  # dia dekat: denyut rendah 66 bpm dan senar bergetar
    bt = 60 / 66; n = int(32 * bt * SR); b = np.zeros(n + SR * 4); r = R(5)
    for i in range(32): put(b, thud(46, .7, 6, .05), i * bt, 1.0 if i % 4 == 0 else .55); put(b, thud(46, .6, 8, .02), i * bt + bt * .33, .35)
    for i in range(8):
        f = (73.4, 77.8, 73.4, 69.3)[i % 4]; d = 4 * bt + .6; m = int(d * SR); trem = .55 + .45 * np.sign(np.sin(2 * np.pi * 9.2 * T(d)[:m])); trem = np.convolve(trem, np.ones(300) / 300, 'same')
        put(b, (string(f, d, i, .9) + string(f * 1.4983 * 1.06, d, i + 9, .9) * .5)[:m] * trem * env(m, .8, .8), i * 4 * bt, .14)
        put(b, band(r.normal(size=m), 3200, 5200) * env(m, 2.2, .3) * .6, i * 4 * bt, .25 if i % 2 else 0)
    return wrap(reverb(b, 2.5, 2, .35, 6), n), .75
@job
def musik_kejar():  # dikejar: tambur 152 bpm, senar gerinda, sirene rendah
    bt = 60 / 152; n = int(64 * bt * SR); b = np.zeros(n + SR * 3); r = R(7)
    pola = [1, 0, .5, .8, 0, .6, 1, .4]
    for i in range(128):
        g = pola[i % 8]; 
        if g: put(b, thud(62 if i % 8 in (0, 6) else 92, .45, 10, .9, i), i * bt / 2, g * 1.1)
        put(b, band(r.normal(size=int(.06 * SR)), 4000, 11000) * np.exp(-T(.06) * 70), i * bt / 2, .5 if i % 2 else .25)
        if i % 32 == 28: [put(b, thud(120 + 20 * q, .3, 12, 1, q), i * bt / 2 + q * bt / 4, .8) for q in range(6)]
    for i in range(16):
        d = 4 * bt; f = (73.4, 73.4, 77.8, 69.3)[i // 4]; m = int(d * SR); ch = ((np.arange(m) / SR / (bt / 2)) % 1) < .62
        ch = np.convolve(ch.astype(float), np.ones(220) / 220, 'same'); y = np.tanh((string(f, d, i, 1.4) + string(f * 1.0595, d, i + 20, 1.4) * .7 + string(f * 2.12, d, i + 40, 1.4) * .5)[:m] * .5); put(b, y * ch, i * 4 * bt, .55)
        if i % 4 == 3: g = T(d); put(b, np.tanh(sum(np.sin(2 * np.pi * np.cumsum(fr * (1 + .5 * g / d)) / SR * k) / k for fr in (392, 415, 466) for k in (1, 2, 3))) * env(m, d * .8, .05), i * 4 * bt, .35)
    return wrap(reverb(np.tanh(b * .7), 1.4, 4, .22, 8), n), .9
@job
def musik_kotak():  # kotak musik Naya, sedikit fals
    bt = .46; mel = [0, 2, 3, None, 4, 3, 2, None, 0, 1, 2, None, 1, None, None, None, 0, 2, 3, None, 5, 4, 3, None, 2, 1, 0, None, 0, None, None, None]; n = int(len(mel) * bt * SR); b = np.zeros(n + 5 * SR); r = R(9)
    for i, k in enumerate(mel):
        if k is not None: put(b, bell(DEG[k] * 2 * (1 + r.normal() * .007), 2.6, .8), i * bt + r.normal() * .012 + .02, .8)
        if i % 8 == 0: put(b, bell(DEG[0] * (1 if i % 16 == 0 else .75), 3, .3), i * bt + .02, .5)
        put(b, band(r.normal(size=int(.02 * SR)), 2500, 6000) * np.exp(-T(.02) * 200), i * bt, .12)
    return wrap(reverb(b, 3, 1.6, .4, 10), n), .6
# --- Ambience. ---
@job
def dengung_kos():
    t = T(24); w = noise(24, 11); return loop(sum(np.sin(2 * np.pi * f * t + np.sin(t * q)) * a for f, q, a in ((50, .1, .5), (100, .2, .25), (31, .3, 1), (33.4, .23, .8))) + band(w, 60, 240) * 1.2 * (1 + .5 * np.sin(t * .5)) + band(w, 700, 1400) * .12 * (1 + np.sin(t * .9)), 3), .6
@job
def hujan_dalam():
    w = noise(20, 12); r = R(13); y = band(w, 180, 900) * .8 + band(w, 2500, 6000) * .12
    for _ in range(260): put(y, np.sin(2 * np.pi * r.uniform(500, 1900) * T(.05)) * np.exp(-T(.05) * 90), r.uniform(0, 19.8), r.random() ** 2 * 1.6)
    return loop(y, 2), .6
@job
def bisik_banyak():
    b = np.zeros(int(20 * SR)); r = R(14)
    for i in range(64): put(b, whisper([RAKA, HADIR, JAWAB][i % 3], 100 + i, r.uniform(.7, 1.5)), r.uniform(0, 18), r.uniform(.15, 1) ** 1.5)
    return loop(reverb(b, 1.5, 3, .4, 15)[:len(b)], 2), .55
@job
def statis():
    w = noise(8, 16); t = T(8); g = np.clip(np.convolve(R(17).random(len(t)) ** 9, np.ones(900) / 900, 'same') * 14, .2, 1); return loop((band(w, 1200, 5200) + np.sign(np.sin(2 * np.pi * 50 * t)) * .12 + np.sin(2 * np.pi * 2150 * t) * .06) * g, .5), .5
@job
def napas():
    y = np.zeros(int(3.2 * SR)); put(y, band(noise(1.1, 18), 900, 3600) * env(int(1.1 * SR), .5, .4), .05, .7); put(y, band(noise(1.4, 19), 400, 2000) * env(int(1.4 * SR), .2, 1), 1.4, 1); return y, .5
@job
def terengah():
    y = np.zeros(int(1.3 * SR)); put(y, band(noise(.45, 20), 1000, 4200) * env(int(.45 * SR), .2, .15), 0, .8); put(y, band(noise(.6, 21), 450, 2600) * env(int(.6 * SR), .05, .4), .52, 1); return y, .6
# --- Dia. ---
@job
def geram():
    t = T(2.6); f = 58 + 14 * np.sin(t * 3) + band(noise(2.6, 22), 6, 30) * 9; ph = 2 * np.pi * np.cumsum(f) / SR; s = sum(np.sin(ph * k + k) / k ** .6 for k in range(1, 40)) * (.6 + .4 * np.sin(ph * .5)); return reverb((band(s, 250, 600) + band(s, 900, 1500) * .6 + band(noise(2.6, 23), 500, 3000) * .5) * env(len(t), .3, 1), 1.6, 3, .3, 24), .8
@job
def jerit():
    t = T(2.2); u = t / 2.2; y = 0
    for i, f in enumerate((620, 655, 930, 1180)): ph = 2 * np.pi * np.cumsum(f * (1 + .55 * np.exp(-((u - .25) * 4) ** 2) + .05 * np.sin(2 * np.pi * (31 + i * 7) * t))) / SR; y = y + sum(np.sin(ph * k) / k for k in range(1, 9))
    y = np.tanh(y * (1 + .8 * band(noise(2.2, 25), 30, 90))) + band(noise(2.2, 26), 1500, 7000) * .7; return reverb(y * env(len(t), .03, 1.2), 2.4, 2, .35, 27), .98
@job
def tulang():
    b = np.zeros(int(1.1 * SR)); r = R(28)
    for i in range(16): d = r.uniform(.008, .03); put(b, band(r.normal(size=int(d * SR) + 400), 900, 4200) * np.exp(-np.arange(int(d * SR) + 400) / (d * SR * .4)), r.uniform(0, .8) ** 1.3, r.uniform(.3, 1))
    return reverb(b, .8, 5, .2, 29), .75
@job
def seret():
    t = T(1.3); return (band(noise(1.3, 30), 300, 1800) * (1 + .7 * np.sin(2 * np.pi * 13 * t + np.sin(t * 9))) + band(noise(1.3, 31), 60, 160) * .8) * env(len(t), .25, .5), .6
@job
def langkah_dia():
    y = np.zeros(int(.7 * SR)); put(y, thud(54, .5, 9, .1, 32), 0, 1); put(y, band(noise(.3, 33), 500, 2600) * np.exp(-T(.3) * 14) * (1 + .8 * np.sin(2 * np.pi * 38 * T(.3))), .02, .6); return y, .9
@job
def raka_bisik(): return reverb(whisper(RAKA, 200, 1.25), 2, 2.4, .35, 34), .7
@job
def hadir_bisik(): return reverb(whisper(HADIR, 210, 1.3), 2, 2.4, .35, 35), .7
@job
def raka_panggil(): return reverb(voiced(RAKA, 220), 2.6, 1.8, .4, 36), .75
# --- Benda. ---
@job
def ketuk():
    y = np.zeros(int(1.6 * SR)); [put(y, thud(150, .2, 24, 1.1, 40 + i), a, g) for i, (a, g) in enumerate(((0, .8), (.42, .9), (.86, 1)))]; return reverb(y, 1, 4, .2, 37), .85
@job
def gebrak():
    y = np.zeros(int(1.0 * SR)); put(y, thud(85, .6, 8, 1.6, 41), 0, 1); put(y, band(noise(.5, 42), 200, 1200) * np.exp(-T(.5) * 16), .01, 1.2); put(y, band(noise(.4, 43), 2500, 6000) * np.exp(-T(.4) * 22), .03, .5); return reverb(np.tanh(y * 1.4), 1.6, 3, .3, 38), .97
@job
def derit():
    t = T(1.8); f = 330 + 190 * np.sin(t * 2.1) + 60 * np.sin(t * 7); ph = np.cumsum(f) / SR; puls = np.exp(-((ph * .24) % 1) * 26); y = band(puls * R(44).normal(1, .3, len(t)), 500, 3400); return reverb(y * env(len(t), .15, .5), 1.4, 3, .25, 39), .55
@job
def pintu_buka(): return np.concatenate([thud(210, .12, 30, 1.4, 45), derit()[0][:int(.8 * SR)] * .35 / np.abs(derit()[0]).max()]), .6
@job
def pintu_tutup():
    y = np.zeros(int(.7 * SR)); put(y, thud(105, .4, 13, 1.2, 46), 0, 1); put(y, thud(420, .06, 60, 1.5, 47), .05, .5); return reverb(y, .9, 5, .2, 48), .8
@job
def terkunci():
    y = np.zeros(int(.6 * SR)); [put(y, band(noise(.08, 50 + i), 900, 4200) * np.exp(-T(.08) * 50) + thud(260, .08, 45, .4, 60 + i) * .5, a, 1) for i, a in enumerate((0, .11, .24, .33))]; return y, .6
@job
def kursi_seret():
    t = T(1.5); return reverb(band(noise(1.5, 51), 180, 900) * (np.sin(2 * np.pi * np.cumsum(46 + 18 * np.sin(t * 5)) / SR) > .1) * env(len(t), .1, .3), 1.8, 2.4, .5, 52, 100, 1800), .6
@job
def langkah_atas():
    y = np.zeros(int(3.4 * SR)); [put(y, thud(62, .4, 12, .08, 53 + i), a, g) for i, (a, g) in enumerate(((0, .7), (.62, .8), (1.22, .9), (1.8, 1), (2.6, .7)))]; return reverb(y, 1.2, 4, .35, 54, 40, 500), .7
@job
def kunci():
    y = np.zeros(int(.7 * SR)); r = R(55); [put(y, bell(r.uniform(2400, 5200), .25, .7) * np.exp(-T(.25) * 16), r.uniform(0, .4), r.uniform(.3, 1)) for _ in range(9)]; return y, .5
@job
def saklar(): y = np.zeros(int(1.4 * SR)); put(y, thud(120, .3, 16, 2, 56), 0, 1); put(y, np.sign(np.sin(2 * np.pi * 50 * T(1.1))) * np.exp(-T(1.1) * 2.4) * .3 + band(noise(1.1, 57), 2000, 7000) * np.exp(-T(1.1) * 6) * .3, .06, 1); return y, .8
@job
def korek():
    y = np.zeros(int(1.3 * SR)); [put(y, band(noise(.09, 58 + i), 2500, 9000) * np.exp(-T(.09) * 40), a, 1) for i, a in enumerate((0, .3))]; put(y, band(noise(.8, 61), 250, 1600) * env(int(.8 * SR), .05, .6), .36, .6); return y, .55
@job
def isap():
    y = np.zeros(int(2.6 * SR)); r = R(62)
    for _ in range(46): put(y, r.normal(size=260) * np.exp(-np.arange(260) / 40), r.uniform(.05, .9), r.random() ** 2)  # kretek
    put(y, band(noise(.9, 63), 1500, 5000) * env(int(.9 * SR), .4, .3), .05, .7); put(y, band(noise(1.1, 64), 500, 2200) * env(int(1.1 * SR), .15, .9), 1.4, 1); return y, .5
@job
def lempar(): t = T(.35); return band(noise(.35, 65), 500, 2400) * env(len(t), .12, .2), .45
@job
def sandal():
    y = np.zeros(int(.5 * SR)); put(y, thud(190, .2, 26, 2.2, 66), 0, 1); put(y, thud(240, .15, 34, 1.6, 67), .16, .45); return reverb(y, 1.4, 3, .3, 68), .85
@job
def geser_lemari():
    t = T(2.4); return reverb((band(noise(2.4, 69), 90, 500) * 1.4 + band(noise(2.4, 70), 900, 2400) * .3) * (1 + .5 * np.sin(2 * np.pi * 9 * t)) * env(len(t), .2, .3), 1.2, 4, .2, 71), .8
@job
def kilat():
    t = T(1.1); return np.exp(-t * 60) * noise(1.1, 72) + np.sin(2 * np.pi * np.cumsum(1800 + 5200 * t) / SR) * .12 * np.clip(t - .15, 0, 1), .6
@job
def pecah():
    y = np.zeros(int(1.2 * SR)); r = R(73); put(y, noise(.2, 74) * np.exp(-T(.2) * 30), 0, 1); [put(y, bell(r.uniform(2500, 8000), .3) * np.exp(-T(.3) * 20), r.uniform(0, .6) ** 1.6, r.uniform(.1, .7)) for _ in range(40)]; return reverb(y, 1.2, 4, .2, 75), .85
@job
def nada_kode(): return np.sin(2 * np.pi * 1180 * T(.07)) * env(int(.07 * SR), .005, .03), .3
# --- Kejut dan jeda. ---
@job
def kejut():  # hantaman saat melihatnya
    b = np.zeros(int(2.8 * SR)); [put(b, string(f, 2.6, i, 1.8) * env(int(2.6 * SR), .01, 2.3), 0, .3) for i, f in enumerate((233, 247, 349, 370, 523, 554, 880, 932))]; put(b, thud(40, 1.6, 3, 1, 76), 0, 2.4); return reverb(np.tanh(b * .8), 2.6, 1.6, .35, 77), .98
@job
def kejut_kecil():
    b = np.zeros(int(2 * SR)); [put(b, string(f, 1.9, i, 1.2) * env(int(1.9 * SR), .02, 1.8), 0, .3) for i, f in enumerate((466, 494, 698, 740))]; return reverb(b, 2.4, 1.8, .45, 78), .7
@job
def naik():  # tarikan sebelum sesuatu terjadi
    t = T(4); u = t / 4; y = sum(np.sin(2 * np.pi * np.cumsum(f * 2 ** (u * 1.2)) / SR) for f in (110, 116.5, 164.8, 174.6)) + band(noise(4, 79), 1000, 6000) * 1.4; return y * u ** 2.4 * np.clip((1 - u) / .008, 0, 1), .85
@job
def bum(): return reverb(thud(34, 2.4, 2, .3, 80), 3, 1.4, .3, 81, 30, 300), .95
@job
def dering():
    t = T(2.4); g = ((t * 20) % 1 < .5) * ((t % 1.2) < .7); return reverb((np.sin(2 * np.pi * 1450 * t) + np.sin(2 * np.pi * 1120 * t)) * g * (1 - .2 * t), .8, 5, .15, 82), .4
def run(n): x, p = J[n](); return save(n, x, p)
if __name__ == '__main__':
    pilih = sys.argv[1:] or list(J)
    with cf.ProcessPoolExecutor(8) as ex: done = list(ex.map(run, pilih))
    print(len(done), 'bunyi jadi')
