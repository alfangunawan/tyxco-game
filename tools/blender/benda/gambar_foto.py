"""Foto keluarga lama: orang dari kapsul 2,5D bercahaya, lalu diburamkan, dipudarkan, dan dinodai. Tanpa wajah orang asli."""
import numpy as np, sys; from PIL import Image, ImageFilter; sys.dont_write_bytecode = True
from gambar import derau
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/'; W, H = 1440, 1024; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); L = np.array([-.45, -.62, .64]); N = np.random.default_rng(4)
def halus(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
C = np.zeros((H, W, 3), np.float32); Z = np.full((H, W), -1e3, np.float32)
def isi(m, w): C[m] = np.broadcast_to(np.array(w, np.float32), C.shape)[m] if np.ndim(w) < 3 else w[m]
# latar: rumah, teras, pintu, jendela, pohon, tanah
g = derau(W, H, 300, 1); g2 = derau(W, H, 60, 2); isi(Y >= 0, (.80, .82, .80)); tj = np.array([.66, .62, .50]) * (.82 + .25 * g)[..., None]; isi((Y > 190) & (Y < 800) & (X > 130) & (X < 1330), tj)
for i in range(3): pass
atap = (Y > 60 + abs(X - 730) * .10) & (Y < 214 + 8 * np.sin(X / 11.)) & (abs(X - 730) < 700); isi(atap, np.array([.42, .20, .14]) * (.75 + .35 * (.5 + .5 * np.sin(X / 11.)) * (.6 + .4 * np.sin(Y / 14.)))[..., None]); C *= np.where((Y > 206) & (Y < 270) & (X > 130) & (X < 1330), .45 + .55 * halus(206, 270, Y), 1)[..., None]
def kotak(x0, y0, x1, y1, w): isi((X > x0) & (X < x1) & (Y > y0) & (Y < y1), w)
kotak(640, 300, 830, 800, (.24, .15, .09)); kotak(656, 316, 814, 800, np.array([.30, .19, .11]) * (.8 + .3 * derau(W, H, 90, 7))[..., None]); [kotak(674, y, 796, y + 190, (.21, .13, .08)) for y in (340, 560)]
for x in (250, 960):
    kotak(x, 330, x + 250, 620, (.86, .84, .76)); kotak(x + 14, 344, x + 236, 606, (.10, .12, .12)); [kotak(x + 14, y, x + 236, y + 30, np.array([.34, .38, .38]) * (.6 + .6 * g)[..., None]) for y in range(350, 600, 44)]; kotak(x + 118, 340, x + 132, 610, (.86, .84, .76))
for x in (170, 1262): kotak(x, 214, x + 44, 830, np.array([.80, .78, .70])[None, None] * (.55 + .5 * np.sin(np.clip((X - x) / 44, 0, 1) * np.pi))[..., None])
isi(Y > 790, np.array([.52, .47, .40]) * (.75 + .35 * g2)[..., None]); isi((Y > 790) & (Y < 806), (.38, .34, .30)); isi((Y > 806) & ((np.abs((X - 720) * (1 + (900 - Y) / 900)) % 120 < 3) | ((Y - 806) % 48 < 2)), (.40, .36, .30))
dn = derau(W, H, 34, 9) + .5 * derau(W, H, 110, 10); pot = ((X - 1390) / 150) ** 2 + ((Y - 560) / 260) ** 2 + (dn - .75) * 1.2 < 1; isi(pot, np.array([.13, .22, .09]) * (.5 + 1.0 * dn)[..., None])
# bayangan orang di lantai
for cx, r in ((470, 130), (800, 135), (1040, 90)): C *= (1 - .55 * np.exp(-(((X - cx - 30) / r) ** 2 + ((Y - 968) / 24) ** 2)))[..., None]
def kap(a, b, r0, r1, w, z=0., pola=None, gepeng=1.):
    """Kapsul dengan jari-jari berubah; z = kedalaman; gepeng < 1 membuat permukaan lebih datar."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; q = max(d @ d, 1e-6); t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / q, 0, 1); px, py = X - a[0] - t * d[0], Y - a[1] - t * d[1]; r = r0 + (r1 - r0) * t; e = np.hypot(px, py); m = e < r; h = np.sqrt(np.clip(r * r - e * e, 0, None)) * gepeng; m &= (h + z) > Z
    nx, ny = px / r, py / r; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, .02, 1)); s = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1); s = .34 + .80 * s; w = np.broadcast_to(np.array(w, np.float32), C.shape) if pola is None else pola; C[m] = (w * s[..., None])[m]; Z[m] = (h + z)[m]
KL = (.60, .40, .27); RB = (.035, .03, .03)
def kepala(x, y, r, rambut=True, jilbab=None):
    kap((x, y - r * .22), (x, y + r * .42), r * .80, r * .60, KL, 60, gepeng=.8)
    for q in (-1, 1): C[:] *= (1 - .42 * np.exp(-(((X - x - q * r * .32) / (r * .17)) ** 2 + ((Y - y - r * .02) / (r * .085)) ** 2)))[..., None]; C[:] *= (1 - .20 * np.exp(-(((X - x - q * r * .34) / (r * .24)) ** 2 + ((Y - y + r * .16) / (r * .05)) ** 2)))[..., None]
    C[:] *= (1 - .22 * np.exp(-(((X - x - r * .10) / (r * .10)) ** 2 + ((Y - y - r * .26) / (r * .12)) ** 2)))[..., None]; C[:] *= (1 - .32 * np.exp(-(((X - x) / (r * .26)) ** 2 + ((Y - y - r * .52) / (r * .055)) ** 2)))[..., None]
    if rambut:
        m = (((X - x) / (r * .90)) ** 2 + ((Y - y + r * .28) / (r * .86)) ** 2 < 1) & ~(((X - x + r * .06) / (r * .70)) ** 2 + ((Y - y - r * .20) / (r * .74)) ** 2 < 1) & (Y < y + r * .22); C[m] = (np.array(RB) * (.8 + 1.6 * np.clip(-(X - x) / r - (Y - y) / r - .5, 0, 1))[..., None])[m]
        for q in (-1, 1): kap((x + q * r * .80, y + r * .0), (x + q * r * .78, y + r * .20), r * .12, r * .10, KL, 40)
def batik(w1, w2, sk): a = derau(W, H, sk, 21); b = derau(W, H, sk // 2, 22); m = (np.abs(a - .5) < .05) | (np.abs(b - .5) < .05); return np.where(m[..., None], np.array(w2), np.array(w1)).astype(np.float32)
def orang(x, kaki, t, badan, celana, lebar, pola=None, pendek=False, lengan_kulit=.5, k=1.):
    """t = tinggi piksel; proporsi dewasa 7,2 kepala (k memperbesar kepala anak)."""
    hd = t / 7.2 * k; y0 = kaki - t; ch = y0 + hd * .55; bh = y0 + hd * 1.42; pg = kaki - t * .47; lt = kaki - t * .25; w = lebar
    for q in (-1, 1):
        kap((x + q * w * .22, pg), (x + q * w * .26, lt), w * .215, w * .165, celana, 0); kap((x + q * w * .26, lt), (x + q * w * .28, kaki - t * .035), w * (.165 if not pendek else .12), w * (.14 if not pendek else .09), celana if not pendek else KL, -2); kap((x + q * w * .28, kaki - t * .015), (x + q * w * .36, kaki + 2), w * .11, w * .12, (.12, .09, .07), 2)
        s = (x + q * w * .47, bh + t * .022); e = (x + q * w * .60, bh + t * .175); g_ = (x + q * w * .58, bh + t * .315); m = (s[0] + (e[0] - s[0]) * lengan_kulit * 1.4, s[1] + (e[1] - s[1]) * lengan_kulit * 1.4)
        kap(s, e, w * .125, w * .095, KL, 4); kap(e, g_, w * .09, w * .065, KL, 6); kap(g_, (g_[0] - q * w * .02, g_[1] + t * .035), w * .075, w * .05, KL, 7); kap(s, m if lengan_kulit < 1 else e, w * .150, w * .135, badan, 8, pola); lengan_kulit >= 1 and kap(e, (g_[0], g_[1] - t * .02), w * .115, w * .09, badan, 9, pola)
    kap((x - w * .26, bh + t * .05), (x + w * .26, bh + t * .05), w * .23, w * .23, badan, 12, pola, .8); kap((x, bh + t * .06), (x, pg + t * .02), w * .47, w * .43, badan, 10, pola, .6); kap((x - w * .12, bh + t * .16), (x - w * .16, pg + t * .035), w * .30, w * .30, badan, 14, pola, .5); kap((x + w * .12, bh + t * .16), (x + w * .16, pg + t * .035), w * .30, w * .30, badan, 14, pola, .5)
    kap((x, ch + hd * .3), (x, bh + t * .02), w * .13, w * .15, KL, 20); return ch, hd
ch, hd = orang(470, 962, 660, (.62, .60, .52), (.10, .10, .13), 176, batik((.34, .20, .11), (.72, .60, .38), 46), lengan_kulit=.62); kepala(470, ch, hd * .60)
C0 = C.copy()
# ibu: baju panjang dan kerudung
x = 800; kaki = 958; t = 600; kap((x, kaki - 330), (x, kaki - 30), 92, 118, (.16, .20, .30), 0, batik((.13, .17, .27), (.24, .30, .42), 60), .5); ch, hd = orang(x, 958, t, (.18, .23, .36), (.16, .20, .30), 158, batik((.15, .20, .32), (.30, .38, .52), 52), lengan_kulit=1.); kap((x, ch + hd * .2), (x, ch + hd * 1.35), hd * .56, hd * 1.02, (.56, .50, .42), 30, None, .5); kap((x, ch - hd * .08), (x, ch + hd * .16), hd * .62, hd * .60, (.60, .54, .46), 46, None, .7); Z[((X - x) / (hd * .44)) ** 2 + ((Y - ch - hd * .04) / (hd * .56)) ** 2 < 1] = -1; kepala(x, ch, hd * .56, False)
m = (Y > 952 + 5 * np.sin(X / 13.)) & (abs(X - x) < 170); C[m] = (C0 * .72)[m]; Z[m] = -1e3
ch, hd = orang(1040, 966, 400, (.58, .22, .16), (.14, .17, .28), 126, None, True, .7, 1.28); kepala(1040, ch, hd * .56)
for q in range(3): kap((980 + q * 3, 742 + q * 5), (1100, 738 + q * 5), 3, 3, (.80, .74, .62), 60)
im = Image.fromarray((np.clip(C, 0, 1) ** (1 / 1.9) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.4)); a = np.asarray(im).astype(np.float32) / 255
# proses cetak lama: warna pudar ke magenta-kuning, butiran, bocor cahaya, noda air
lm = a @ np.array([.3, .55, .15]); a = a * .62 + lm[..., None] * .38; a = a * np.array([.80, .72, .60]) + np.array([.145, .115, .10]); a += N.normal(0, 1, (H, W, 1)) * .022 + (np.asarray(Image.fromarray(N.normal(128, 40, (H // 2, W // 2)).clip(0, 255).astype(np.uint8)).resize((W, H)).filter(ImageFilter.GaussianBlur(1)))[..., None] / 255. - .5) * .05
v = np.hypot((X / W - .5) / .75, (Y / H - .5) / .75); a *= (1.05 - .30 * v ** 2)[..., None]; a += np.array([.22, .10, .02]) * np.exp(-((X - 1440) / 190) ** 2)[..., None] * (.6 + .5 * g)[..., None]
n = derau(W, H, 330, 12) * .8 + derau(W, H, 80, 13) * .2; b = np.exp(-((n - .60) / .012) ** 2) * .22; i = halus(.60, .66, n) * .16; a = a * (1 - i[..., None]) + np.array([.80, .71, .52]) * i[..., None]; a = a * (1 - b[..., None]) + np.array([.46, .33, .17]) * b[..., None]
r = np.asarray(Image.open(D + 'peta/gores.png').convert('RGB').resize((1024, 1024))).astype(np.float32) / 255; r = np.tile(r, (1, 2, 1))[:H, :W]; a += (r[..., 1:2] * .10 + r[..., 0:1] * .02)
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(D + 'mentah/gambar/foto_keluarga.png'); Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((1080, 768)).save(D + 'tmp/fk.jpg')
