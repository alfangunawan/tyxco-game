"""Peta kotoran buatan sendiri, berulang mulus: goresan, sidik jari dan usapan, tetes air."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
K = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/peta/'; r = np.random.default_rng(7); N = 2048
def simpan(n, *a): Image.fromarray((np.clip(np.stack(a, -1), 0, 1) * 255).round().astype(np.uint8)).save(K + n)
def derau(k, okt=5, h=.55, n=N):
    """Derau nilai berulang, k sel di oktaf pertama."""
    s = np.zeros((n, n)); a = 1; t = 0
    for i in range(okt):
        g = r.random((k, k)); q = np.arange(n) * k / n; X, Y = np.meshgrid(q, q); s += a * mc(g, [Y, X], order=3, mode='grid-wrap'); t += a; a *= h; k = min(k * 2, n)
    s /= t; return (s - s.min()) / np.ptp(s)
def garis(jumlah, pj, tb, ter, lengkung=.4, arah=None, skala=2):
    n = N * skala; im = Image.new('L', (n, n)); d = ImageDraw.Draw(im)
    for _ in range(jumlah):
        L = r.uniform(*pj) * skala; a = r.uniform(0, 2 * math.pi) if arah is None else r.normal(arah, .15); da = r.normal(0, lengkung) / 12; p = r.random(2) * n; T = [tuple(p)]; puncak = r.uniform(.2, .8)
        for i in range(12): a += da; p = p + np.array([math.cos(a), math.sin(a)]) * L / 12; T.append(tuple(p))
        w = r.uniform(*tb) * skala; v = r.uniform(*ter)
        for i in range(12):
            f = 1 - abs((i + .5) / 12 - puncak) ** 1.5 * 1.2; c = int(255 * v * max(0, f))
            for ox in (-n, 0, n):
                for oy in (-n, 0, n):
                    A = (T[i][0] + ox, T[i][1] + oy); B = (T[i + 1][0] + ox, T[i + 1][1] + oy)
                    if max(A[0], B[0]) < 0 or min(A[0], B[0]) > n or max(A[1], B[1]) < 0 or min(A[1], B[1]) > n: continue
                    d.line([A, B], fill=c, width=max(1, round(w)))
    return np.asarray(im.resize((N, N), Image.LANCZOS)) / 255.
def gores():
    halus = np.clip(garis(2600, (60, 700), (.5, 1.1), (.15, .75), .5) + garis(900, (20, 160), (.5, .9), (.3, 1), .2) * .7, 0, 1); dalam = garis(70, (80, 520), (1.2, 3.2), (.6, 1), .25)
    lecet = np.zeros((N, N))
    for _ in range(9): m = np.roll(garis(260, (30, 150), (.6, 1.6), (.4, 1), .05, r.uniform(0, 6.28), 1), r.integers(0, N, 2), (0, 1)); y, x = np.mgrid[:N, :N]; c = r.random(2) * N; dx = np.abs(x - c[0]); dx = np.minimum(dx, N - dx); dy = np.abs(y - c[1]); dy = np.minimum(dy, N - dy); lecet = np.maximum(lecet, m * np.exp(-(dx ** 2 + dy ** 2) / (2 * r.uniform(70, 170) ** 2)))
    simpan('gores.png', halus, dalam, np.clip(lecet * 1.3, 0, 1))
def sidik():
    R = np.zeros((N, N)); S = 200
    for _ in range(46):
        y, x = np.mgrid[-1:1:S * 1j, -1:1:S * 1j]; w1, w2 = [gf(r.normal(size=(S, S)), 26) * 26 for _ in range(2)]; jenis = r.random(); xx = x + w1 * .5; yy = y * r.uniform(.75, .95) + w2 * .5 + r.uniform(-.1, .25)
        f = np.hypot(xx, yy + .25 * xx ** 2) if jenis < .65 else np.sqrt(xx ** 2 * .5 + (yy + .8) ** 2); g = .5 + .5 * np.sin(f * r.uniform(74, 88) + w1 * 3); g = np.clip((g - .35) * 2, 0, 1); bintik = gf(r.normal(size=(S, S)), 2.2) * 9; e = (x / .62) ** 2 + (y / .86) ** 2; m = np.clip((1 - e) * 2.5, 0, 1) * np.clip(.65 + bintik * .35 + w2 * 1.2, 0, 1)
        t = Image.fromarray((np.clip(g * m, 0, 1) * 255).astype(np.uint8)).rotate(r.normal(0, 40), Image.BICUBIC); a = np.asarray(t) / 255. * r.uniform(.4, 1); X, Y = r.integers(0, N, 2); ix = (np.arange(S) + X) % N; iy = (np.arange(S) + Y) % N; R[np.ix_(iy, ix)] = np.maximum(R[np.ix_(iy, ix)], a)
    usap = np.zeros((N, N))
    for _ in range(14): a = garis(420, (120, 460), (1, 3), (.2, .7), .15, r.uniform(0, 6.28), 1); y, x = np.mgrid[:N, :N]; c = r.random(2) * N; dx = np.abs(x - c[0]); dx = np.minimum(dx, N - dx); dy = np.abs(y - c[1]); dy = np.minimum(dy, N - dy); usap = np.maximum(usap, gf(a, 1.2, mode='wrap') * np.exp(-(dx ** 2 + dy ** 2) / (2 * r.uniform(120, 260) ** 2)))
    lemak = np.clip((derau(6) - .5) * 3, 0, 1) * .5; bintik = np.zeros((N, N)); p = r.integers(0, N, (5200, 2)); bintik[p[:, 0], p[:, 1]] = r.uniform(.3, 1, 5200) * 9; bintik = gf(bintik, .8, mode='wrap'); p = r.integers(0, N, (700, 2)); b2 = np.zeros((N, N)); b2[p[:, 0], p[:, 1]] = 22; bintik += gf(b2, 1.5, mode='wrap'); serat = garis(90, (12, 70), (.6, 1.1), (.4, .9), 2.2)
    simpan('sidik.png', R, np.clip(usap * 1.4 + lemak, 0, 1), np.clip(bintik + serat, 0, 1))
def tetes():
    H = np.zeros((N, N)); G = np.zeros((N, N)); pusat = []
    def taruh(rad, coba):
        for _ in range(coba):
            c = r.random(2) * N; ok = True
            for q, s in pusat:
                d = np.abs(c - q); d = np.minimum(d, N - d)
                if np.hypot(*d) < (rad + s) * 1.02: ok = False; break
            if ok: pusat.append((c, rad)); return c
    for rmin, rmax, n in ((22, 34, 42), (12, 22, 190), (6, 12, 800), (3, 6, 1700)):
        for _ in range(n):
            rad = r.uniform(rmin, rmax); c = taruh(rad, 6)
            if c is None: continue
            S = int(rad * 1.5) + 2; y, x = np.mgrid[-S:S + 1, -S:S + 1]; fr = c - np.floor(c); a = np.arctan2(y, x); f = 1 + sum(r.normal(0, .07 / k) * np.cos(k * a + r.uniform(0, 6.28)) for k in range(2, 5)); d = np.hypot(x - fr[0], (y - fr[1]) * r.uniform(.86, 1.05)) / (rad * f); h = np.sqrt(np.clip(1 - d * d, 0, 1)); h = h ** .8 * rad / 34; m = np.clip((1 - d) * rad / 1.2, 0, 1); ix = (np.arange(-S, S + 1) + int(c[0])) % N; iy = (np.arange(-S, S + 1) + int(c[1])) % N; H[np.ix_(iy, ix)] = np.maximum(H[np.ix_(iy, ix)], h); G[np.ix_(iy, ix)] = np.maximum(G[np.ix_(iy, ix)], m)
    simpan('tetes.png', H, G, np.zeros((N, N)))
import sys
for f in (sys.argv[1:] or ['gores', 'sidik', 'tetes']): globals()[f]()
