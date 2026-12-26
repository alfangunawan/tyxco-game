"""Tekstur lembar absen DAFTAR: atlas 3x2 lembar, 2048x2048.
warna.png  : RGB kertas + cetakan, TANPA tanda tangan
orm.png    : R = AO kusut, G = kasar, B = tinta tanda tangan bawaan (dibaca shader)
normal.png : kusut kertas (OpenGL, Y ke atas)
Rumus kisi (sama dengan shader): lihat konstanta di bawah."""
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as gf, map_coordinates, zoom
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay
N = 2048; NX, NY = 3, 2; BARIS = 14; T0, T1 = .225, .945; S0, S1, S2, S3 = .055, .13, .55, .945
OUT = os.path.join(os.path.dirname(__file__), '..', 'tek', ''); F = 'C:/Windows/Fonts/'
rng = np.random.default_rng(11)
DEPAN = 'Rizky Dimas Bagas Fajar Ilham Yoga Aditya Reza Galih Wahyu Hendra Taufik Rangga Bayu Eka Dwi Tri Putri Nisa Intan Wulan Ratna Sari Anisa Dinda Fitri Yuni Laras Mega Nadia Tiara Vina Winda Yulia Zahra Asep Dadan Ujang Cecep Euis Neneng Ai Lilis Teguh Surya Hanif Farhan Naufal Rafi'.split()
BLKG = 'Pratama Saputra Nugroho Hidayat Ramadhan Kurniawan Setiawan Permana Wibowo Santoso Maulana Firmansyah Gunadi Suryana Hermawan Susanto Lestari Rahmawati Handayani Puspita Anggraini Safitri Wulandari Kusuma Maharani Utami Oktaviani Rahayu Nuraini Fauziah Mulyani Suhendar Sutisna Komara Kosasih'.split()
def nama():
    a, b = rng.choice(DEPAN), rng.choice(BLKG); r = rng.random()
    if r < .25: c = rng.choice(BLKG); return f'{a} {b} {c}' if c != b and len(a + b + c) < 24 else f'{a} {b}'
    return f'{a} {chr(65 + rng.integers(26))}. {b}' if r < .42 else f'{a} {b}'
def derau(h, w, k, okt=5, kasar=.55, arah=(1, 1)):
    o = np.zeros((h, w)); a = 1.
    for i in range(okt):
        s = (max(2, int(k * arah[0] * 2 ** i)) + 3, max(2, int(k * arah[1] * 2 ** i * w / h)) + 3); g = rng.normal(size=s)
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); o += a * map_coordinates(g, [1 + yy / h * (s[0] - 3), 1 + xx / w * (s[1] - 3)], order=1 if i > 2 else 3, mode='nearest'); a *= kasar
    return (o - o.mean()) / (o.std() + 1e-9)
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def kusut(h, w):
    """Kertas diremas: bidang-bidang datar bersudut tajam (segitiga acak), dua ukuran, ditambah lipatan."""
    yy, xx = np.mgrid[0:h, 0:w]; z = np.zeros((h, w)); bx = xx + derau(h, w, 5, 3) * 9; by = yy + derau(h, w, 5, 3) * 9
    for n, a in ((26, .9), (90, .50), (420, .22)):
        p = rng.uniform(-.15, 1.15, (n, 2)) * [w, h]; q = np.concatenate([p, [[-w, -h], [2 * w, -h], [-w, 2 * h], [2 * w, 2 * h]]]); v = rng.normal(size=len(q)) * a / np.sqrt(n) * 5
        z += LinearNDInterpolator(Delaunay(q), v)(bx, by)
    z = gf(z, .9) * .7 + gf(z, 3) * .3
    lip = np.zeros((h, w))
    for t, ax in ((.5 + rng.normal(0, .01), 1), (.5 + rng.normal(0, .01), 0), (.25, 0), (.75, 0)):
        if rng.random() < .75: d = ((xx / w if ax else yy / h) - t) * (w if ax else h) + derau(h, w, 3, 3) * 1.6; z += -np.abs(d) / 700 * rng.choice([-1, 1]) * np.exp(-np.abs(d) / 60); lip = np.maximum(lip, np.exp(-(d / 2.2) ** 2))
    return z, lip
def coret(d, x, y, l, t, tebal, maks=1.):
    """Tanda tangan: satu tarikan pena berulir, kadang garis bawah."""
    n = rng.integers(5, 10); px = np.linspace(0, 1, n) + rng.normal(0, .07, n); py = np.where(np.arange(n) % 2, 1, -1) * rng.uniform(.25, 1, n) * np.linspace(1, .45, n); py[0] *= 1.4
    tt = np.linspace(0, n - 1.001, 140); i = tt.astype(int); f = tt - i; idx = lambda k: np.clip(i + k, 0, n - 1)
    cr = lambda P: .5 * (2 * P[idx(0)] + (P[idx(1)] - P[idx(-1)]) * f + (2 * P[idx(-1)] - 5 * P[idx(0)] + 4 * P[idx(1)] - P[idx(2)]) * f ** 2 + (3 * P[idx(0)] - P[idx(-1)] - 3 * P[idx(1)] + P[idx(2)]) * f ** 3)
    ul = rng.uniform(.0, .10); X = cr(px) + ul * np.sin(tt * 6.283 * rng.choice([.5, 1])); Y = cr(py); mir = rng.uniform(-.35, .1)
    P = [(x + a * l, y + (b * .5 + mir * (a - .5) * .6) * t) for a, b in zip(X, Y)]
    for a, b, k in zip(P[:-1], P[1:], np.linspace(0, 1, len(P))): d.line([a, b], fill=int(255 * maks), width=max(1, round(tebal * (1.15 - .5 * k * rng.uniform(.6, 1)))))
    if rng.random() < .45: yb = y + t * rng.uniform(.3, .55); d.line([(x + l * .05, yb), (x + l * rng.uniform(.8, 1.15), yb - t * rng.uniform(0, .3))], fill=int(230 * maks), width=max(1, round(tebal * .8)))
def lembar(k, w, h):
    SS = 2; TB = 2 if h > 700 else 1; W, H = w * SS, h * SS; cet = Image.new('L', (W, H), 0); d = ImageDraw.Draw(cet); tul = Image.new('L', (W, H), 0); e = ImageDraw.Draw(tul); ttd = Image.new('L', (W, H), 0); g = ImageDraw.Draw(ttd)
    tangan = k in (1, 4); ff = lambda n, s: ImageFont.truetype(F + n, int(s * SS)); judul = ff(['timesbd.ttf', 'arialbd.ttf', 'courbd.ttf'][k % 3], 50); isi = ff(['timesbd.ttf', 'arial.ttf', 'courbd.ttf'][k % 3], 27); kcl = ff(['times.ttf', 'arial.ttf', 'cour.ttf'][k % 3], 19); tg = ff(['Inkfree.ttf', 'segoepr.ttf'][k % 2], 27)
    d.text((W * .5, H * .055), 'DAFTAR HADIR', font=judul, fill=255, anchor='mm')
    for i, (a, b) in enumerate((('Mata kuliah', ''), ('Pertemuan', str(rng.integers(2, 15))), ('Hari / jam', 'malam'))): yy = H * (.105 + .026 * i); d.text((W * .07, yy), a, font=kcl, fill=235, anchor='lm'); d.text((W * .26, yy), ':', font=kcl, fill=235, anchor='lm'); d.line([(W * .28, yy + 9 * SS), (W * .62, yy + 9 * SS)], fill=120, width=SS); e.text((W * .295, yy - 2 * SS), b, font=tg, fill=220, anchor='lm')
    rh = (T1 - T0) / BARIS; hd = T0 - rh * .78; garis = [T0 + rh * i for i in range(BARIS + 1)]
    for y in [hd] + garis: d.line([(W * S0, H * y), (W * S3, H * y)], fill=240, width=4 * SS if y in (hd, T0, garis[-1]) else 5)
    for x in (S0, S1, S2, S3): d.line([(W * x, H * hd), (W * x, H * T1)], fill=240, width=5)
    for a, b, t in ((S0, S1, 'No'), (S1, S2, 'Nama'), (S2, S3, 'Tanda tangan')): d.text((W * (a + b) / 2, H * (hd + T0) / 2), t, font=isi, fill=250, anchor='mm')
    for i in range(BARIS):
        y = H * (T0 + rh * (i + .5)); d.text((W * (S0 + S1) / 2, y), str(i + 1 + 14 * (k % 3)), font=isi, fill=240, anchor='mm')
        if tangan: e.text((W * (S1 + .012), y + rng.uniform(-3, 3) * SS), nama(), font=tg, fill=int(rng.uniform(190, 240)), anchor='lm')
        else: d.text((W * (S1 + .015), y), nama(), font=isi, fill=240, anchor='lm')
        if rng.random() < .88: l = W * rng.uniform(.13, .21); x0 = W * (S2 + .02 + (.175 if i % 2 else 0) * rng.uniform(.7, 1)); coret(g, x0, y, l, H * rh * rng.uniform(.8, 1.35), 2.1 * SS)
    kec = lambda im: np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    cet, tul, ttd = kec(cet), kec(tul), kec(ttd); z, lip = kusut(h, w); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # Air: daerah basah dengan garis tepi gelap, tinta luntur ke bawah.
    air = np.zeros((h, w)); tepi = np.zeros((h, w))
    for _ in range(2): b = derau(h, w, 1.7, 5, .5); t = rng.uniform(.5, 1.1); m = sm(b, t - .05, t + .05); air = np.maximum(air, m * rng.uniform(.5, 1)); tepi = np.maximum(tepi, np.exp(-((b - t) / .045) ** 2) * rng.uniform(.25, .7))
    def luntur(a, kuat):
        p = a.copy(); L = np.zeros_like(a); s = a.copy()
        for i in range(70): s = np.roll(s, 1, 0) * .965; s[0] = 0; L = np.maximum(L, s) * .5 + (L * .5 + s * .04)
        jl = sm(derau(h, w, 9, 3, .6, (.12, 1.8)), -.1, 1.2); m = sm(air + derau(h, w, 6, 3) * .12, .25, .8); return np.clip(p * (1 - .55 * m) + gf(a, 2.2) * m * .9 + gf(L, (2, .8)) * m * jl * 1.6 * kuat, 0, 1)
    pudar = np.clip(.95 - .45 * sm(derau(h, w, 3, 4), .2, 1.6) - lip * .6, .15, 1); cet = np.clip(luntur(cet, .7) * pudar, 0, 1); tul = luntur(tul, 1.2) * pudar; ttd = np.clip(luntur(ttd, 1.5) * np.clip(pudar + .15, 0, 1), 0, 1)
    # Kertas: krem kelabu, serat, menguning di tepi, jamur, karat staples, darah tipis.
    dt = np.minimum.reduce([xx, w - xx, yy, h - yy]) / w; col = np.stack([derau(h, w, 3, 5) * .02 + c for c in (.79, .775, .715)], -1) + derau(h, w, 240, 1)[..., None] * .012 + derau(h, w, 60, 3, .8, (1, .3))[..., None] * .010
    def tumpang(col, m, c): return col * (1 - m[..., None]) + np.array(c) * m[..., None]
    kali = lambda col, m, c: col * (1 - m[..., None] * (1 - np.array(c)))
    col = kali(col, np.clip(sm(-dt, -.11, 0) * (.55 + .3 * derau(h, w, 5, 4)), 0, 1), (.70, .62, .50)); col = kali(col, air * .7, (.76, .72, .62)); col = kali(col, tepi * .7, (.60, .50, .38)); col = kali(col, np.clip(sm(derau(h, w, 2, 6, .65), .3, 1.6), 0, 1) * .5, (.78, .73, .63))
    lm = derau(h, w, 95, 4, .75); gugus = sm(derau(h, w, 3.5, 5, .65) + sm(-dt, -.08, 0) * .8, 1.0, 2.3); jamur = np.clip(sm(lm, .75, 1.5) * gugus + sm(gugus, .55, 1.) * .35, 0, 1); col = tumpang(col, jamur * .82, (.115, .125, .095)); bint = sm(derau(h, w, 70, 2), 2.0, 2.5); col = tumpang(col, bint * .6, (.36, .24, .13))
    if k in (0, 3, 5): b = derau(h, w, 3, 6, .6) - np.hypot((xx - w * rng.uniform(.2, .8)) / (w * .28), (yy - h * rng.uniform(.3, .9)) / (h * .16)); usap = sm(b, -.75, .1) * sm(derau(h, w, 16, 4, .7, (.25, 1.4)), -.9, .7); col = tumpang(col, usap * .72, (.17, .050, .032)); col = kali(col, sm(b, -1.3, -.2) * .5, (.75, .48, .36))
    kot = sm(gf(np.maximum(0, gf(z, 14) - z), 1.5) / .05, .1, 1); col = kali(col, kot * .45, (.60, .55, .47)); col = col + (lip * (.06 + .03 * derau(h, w, 30, 2)))[..., None]
    luar = sm(derau(h, w, 1.6, 5), .8, 2.); col = kali(col, luar * .45, (.50, .46, .38))
    hm = cet * .93; col = tumpang(col, hm, (.055, .052, .065)); col = tumpang(col, tul * .9, (.085, .095, .235))
    # Normal, AO, kasar.
    amp = 5.2; zz = z * amp * 7 + derau(h, w, 200, 2) * .10 + gf(jamur, 1) * .5; gx = np.gradient(zz, axis=1); gy = np.gradient(zz, axis=0); n = np.stack([-gx, gy, np.ones_like(gx) * 1.0], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ao = np.clip(1 - np.clip(gf(z, 10) - z, 0, None) * 9, .45, 1); col = col * (.80 + .20 * ao[..., None]); r = np.clip(.86 - air * .26 + derau(h, w, 90, 2) * .03 + jamur * .1 - luar * .08, .35, 1)
    return np.clip(col, .02, 1), n * .5 + .5, np.stack([ao, r, ttd], -1)
if __name__ == '__main__':
    A = [np.zeros((N, N, 3), np.float32) for _ in range(3)]; bx = [round(N * i / NX) for i in range(NX + 1)]; by = [round(N * i / NY) for i in range(NY + 1)]
    for k in range(NX * NY):
        i, j = k % NX, k // NX; q = lembar(k, bx[i + 1] - bx[i], by[j + 1] - by[j])
        for a, b in zip(A, q): a[by[j]:by[j + 1], bx[i]:bx[i + 1]] = b
        print('lembar', k, flush=True)
    for a, n in zip(A, ('warna', 'normal', 'orm')): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + f'daftar_{n}.png')
    c = A[0] * (1 - A[2][..., 2:3] * .9) + np.array([.07, .08, .22]) * A[2][..., 2:3] * .9; Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024)).save(OUT + '../tmp/lembar.jpg')
