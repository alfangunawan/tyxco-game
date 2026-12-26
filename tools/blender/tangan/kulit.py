"""Tekstur kulit tangan 2K: warna, normal, ORM. Semua rumus dalam mm di ruang tangan kanan; tangan kiri memakai benih lain."""
import time, sys; from alat import *; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt; from PIL import Image
t0 = time.time(); log = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
b = np.load('data/teksel.npz'); UK = int(b['UK']); yy, xx, kiri = b['yy'], b['xx'], b['kiri']; P = b['P'] * 1000; N = b['N']; W = b['W']; C = b['C']; n = len(P); K = json.load(open('data/rangka.json')); Kt = {k: np.array(v) for k, v in K['tulang'].items()}; f4 = 'float32'
ss = lambda a, c, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (c - a), 0, 1)).astype(f4)
gs = lambda x, w: np.exp(-(x / w) ** 2).astype(f4)
Ps = P + np.where(kiri[:, None], np.array([311., 157., 83.], f4), 0).astype(f4)  # koordinat derau
_pm = np.random.default_rng(5).permutation(256); _pm = np.r_[_pm, _pm, _pm]; _gr = satuan(np.random.default_rng(6).normal(size=(256, 3))).astype(f4)
def _derau(q):  # Perlin 3D, -1..1
    i = np.floor(q).astype(np.int32); f = (q - i).astype(f4); i &= 255; w = f * f * f * (f * (f * 6 - 15) + 10); o = 0
    for a in (0, 1):
        for c in (0, 1):
            for e in (0, 1):
                g = _gr[_pm[_pm[_pm[i[:, 0] + a] + i[:, 1] + c] + i[:, 2] + e]]; d = g[:, 0] * (f[:, 0] - a) + g[:, 1] * (f[:, 1] - c) + g[:, 2] * (f[:, 2] - e); o = o + d * (w[:, 0] if a else 1 - w[:, 0]) * (w[:, 1] if c else 1 - w[:, 1]) * (w[:, 2] if e else 1 - w[:, 2])
    return o * 1.6
def derau(q):
    q = np.asarray(q, f4); return np.concatenate([_derau(q[i:i + 250000]) for i in range(0, len(q), 250000)]) if len(q) else np.zeros(0, f4)
def fbm(uk, okt=4, geser=0., k=.55):
    o = 0; a = 1; s = 0
    for i in range(okt): o = o + a * derau(Ps / uk * 2 ** i + geser + i * 17.3); s += a; a *= k
    return o / s * 1.5
def dalam_poligon(q, p):
    d = np.zeros(len(p), bool); a = q[:-1]; c = q[1:]
    for (x0, y0), (x1, y1) in zip(a, c):
        if y0 != y1: m = (y0 > p[:, 1]) != (y1 > p[:, 1]); d ^= m & (p[:, 0] < (x1 - x0) * (p[:, 1] - y0) / (y1 - y0) + x0)
    return d
def lokal(t): # koordinat mm dalam rangka tulang t
    M = Kt[t]; return ((P - M[:3, 3] * 1000) @ M[:3, :3]).astype(f4)
iT = {t: i for i, t in enumerate(TULANG)}; wj = {j: W[:, iT[j + '1']] + W[:, iT[j + '2']] + W[:, iT[j + '3']] for j in JARI}; nl = N[:, 2] * np.clip(1 - sum(wj.values()), 0, 1)
for j in JARI:
    for i in '123': nl += (N @ Kt[j + i][:3, 2]).astype(f4) * W[:, iT[j + i]]
dors = ss(-.25, .35, nl); jari = np.clip(sum(wj.values()), 0, 1); log('awal', n)
h = np.zeros(n, f4); kerut = np.zeros(n, f4); buku = np.zeros(n, f4)
# --- 1. jaring kerut halus (Worley pada permukaan)
def bibit(s, q, rng):
    k = np.floor(q / s).astype(np.int64); k = (k[:, 0] + 5000) * 100000000 + (k[:, 1] + 5000) * 10000 + k[:, 2] + 5000; r = rng.permutation(len(q)); _, i = np.unique(k[r], return_index=True); return r[i]
def worley(s, an, benih):
    q = Ps * np.array(an, f4); i = bibit(s, q, np.random.default_rng(benih)); d, j = cKDTree(q[i]).query(q, k=2, workers=8); return (d[:, 1] - d[:, 0]).astype(f4)
warp = np.stack([derau(Ps / 3.1), derau(Ps / 3.1 + 9), derau(Ps / 3.1 + 21)], 1) * .45; Ps0 = Ps; Ps = (Ps + warp).astype(f4)
e1 = worley(1.25, (.80, 1.35, 1.), 1); e2 = worley(.72, (.9, 1.2, 1.), 2); Ps = Ps0; jala = gs(e1, .24); jala2 = gs(e2, .16); log('jaring')
# --- 2. kerut buku jari
rng = np.random.default_rng(3)
def garis(L, y0, bow, hw, dalam, lebar, topeng, goyang=.5, fr=1.0, sg=0):
    """garis melintang jari pada y0, melengkung; menambah kedalaman"""
    m = np.nonzero(topeng * (abs(L[:, 1] - y0) < abs(bow) + 3) > .02)[0]
    if not len(m): return
    x, y = L[m, 0], L[m, 1]; g = derau(np.stack([x / 4.5 * fr + sg, np.full(len(m), y0 * .37 + sg), kiri[m] * 7.7 + 0 * x], 1).astype(f4)) * goyang; yc = y0 - bow * (x / hw) ** 2 + g; pudar = ss(1.05, .55, abs(x) / hw) * topeng[m] * np.clip(.75 + .6 * derau(np.stack([x / 3 + 5 * sg, np.full(len(m), y0 + 31.), kiri[m] * 3.3 + 0 * x], 1).astype(f4)), .15, 1.2)
    v = gs(y - yc, lebar) * pudar; h[m] -= dalam * v; kerut[m] = np.maximum(kerut[m], v * min(1, dalam / .2))
for j in JARI:
    hw = {'jempol': 10.5, 'telunjuk': 8.8, 'tengah': 9.0, 'manis': 8.5, 'kelingking': 7.2}[j]; sk = hw / 8.8
    t2, t3 = (j + '2', j + '3') if j != 'jempol' else (j + '3', None); L = lokal(t2); w = wj[j]; Dz = ss(-.05, .45, nl) * w; r = np.hypot(L[:, 0] / hw, L[:, 1] / 9 / sk); buku = np.maximum(buku, gs(r, .85) * ss(.1, .7, nl) * w)
    for q, y0 in enumerate((-6.6, -5.0, -3.7, -2.5, -1.35, -.2, 1.0, 2.2, 3.5, 5.0, 6.6)): garis(L, y0 * sk + rng.normal(0, .15), y0 * sk * .5, hw, (.10 + .16 * np.exp(-(y0 / 3.6) ** 2)) * rng.uniform(.8, 1.25), rng.uniform(.26, .4), Dz, .45, 1, q + iT[t2])
    h += .10 * gs(r, .6) * Dz * derau(np.stack([L[:, 0] / 6, L[:, 1] / 1.6, kiri * 5.5], 1).astype(f4))
    pal = ss(.05, -.45, nl) * w  # lipatan telapak
    for y0, d in ((-.9, .26), (.8, .30), (-3.6, .06), (3.4, .08), (5.2, .05)): garis(L, y0, -.5, hw * 1.1, d, .34 if d > .2 else .25, pal, .35, .6, y0)
    if t3:
        L = lokal(t3); Dz = ss(-.05, .45, nl) * w; buku = np.maximum(buku, .6 * gs(np.hypot(L[:, 0] / hw, L[:, 1] / 5.5), .85) * ss(.1, .7, nl) * w)
        for q, y0 in enumerate((-4.2, -2.9, -1.6, -.3, 1.0, 2.4)): garis(L, y0 * sk + rng.normal(0, .15), y0 * .35, hw * .95, (.06 + .09 * np.exp(-(y0 / 2.) ** 2)) * rng.uniform(.8, 1.25), rng.uniform(.24, .34), Dz, .4, 1, q + iT[t3])
        for y0, d in ((-.2, .30), (1.7, .07), (-2.6, .07)): garis(L, y0, -.3, hw * 1.1, d, .32 if d > .2 else .25, pal, .3, .6, y0 + 3)
    # buku pangkal (MCP)
    L = lokal(j + '1' if j != 'jempol' else j + '2'); r = np.hypot(L[:, 0] / 10.5, L[:, 1] / 11); Dz = ss(.35, .75, nl) * ss(1.3, .5, r); buku = np.maximum(buku, .62 * gs(r, .75) * ss(.35, .8, nl))
    for q, y0 in enumerate((-7.5, -5.4, -3.6, -2.0, -.5, 1.1, 2.7, 4.6, 6.8)): garis(L, y0 + rng.normal(0, .3), y0 * .3, 11, rng.uniform(.045, .085), rng.uniform(.25, .36), Dz, .9, .8, q + 40 + iT[j + '1'])
log('buku jari')
# --- 3. guratan umum lewat titik (telapak, urat, parut, tinta, bulu)
I2 = {(q, s): np.nonzero((nl < -.1 if q == 'p' else nl > .1) & (kiri == s))[0] for q in 'pd' for s in (0, 1)}; T2 = {k: cKDTree(P[v][:, :2]) for k, v in I2.items()}
def tapak(xy, sisi, s): k = (sisi, s); d, i = T2[k].query(xy); return P[I2[k][i]], d < 1.0
def halus(p, langkah=.35):  # Catmull-Rom
    p = np.array(p, float); p = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; o = []
    for i in range(1, len(p) - 2):
        m = max(2, int(np.linalg.norm(p[i + 1] - p[i]) / langkah)); t = np.arange(m)[:, None] / m; o.append(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2 + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return np.concatenate(o)
def goresan(titik, s, maks=6.):  # titik (m, 3+): xyz, lebar, kuat
    m = np.nonzero(kiri == s)[0]; d, i = cKDTree(titik[:, :3]).query(P[m], distance_upper_bound=maks, workers=8); k = np.isfinite(d); return m[k], d[k].astype(f4), i[k]
urat = np.zeros(n, f4)
VENA = [([(-12, 93), (-13, 76), (-9, 56), (-4, 39), (-6, 20), (-9, 0), (-12, -22), (-11, -50)], 1.55, .62), ([(13, 89), (13, 71), (9, 56), (2, 44), (-4, 38)], 1.35, .55), ([(33, 76), (32, 61), (25, 45), (18, 30), (16, 12), (12, -6), (10, -50)], 1.6, .62), ([(13, 71), (20, 60), (25, 46)], 1.0, .34), ([(47, 55), (41, 39), (31, 23), (17, 13)], 1.2, .42), ([(-41, 45), (-33, 28), (-27, 10), (-23, -10), (-20, -50)], 1.6, .55), ([(-25, 62), (-17, 46), (-7, 32)], 1.0, .34), ([(2, 44), (10, 34), (18, 29)], .9, .30)]
for s in (0, 1):
    T_ = []
    for q, (v, l, t) in enumerate(VENA):
        r = np.random.default_rng(100 * s + q); v = np.array(v, float); v[1:-1] += r.normal(0, 2.2 if s else 1.0, v[1:-1].shape); c = halus(v, .5); a = np.arange(len(c)) * .5; c += np.stack([np.sin(a / 5.1 + q) * .7 + np.sin(a / 2.7 + 2 * q) * .3, 0 * a], 1); X, ok = tapak(c, 'd', s); T_.append(np.c_[X, np.full(len(X), l), t * (.75 + .25 * np.sin(a / 9 + q))][ok])
    T_ = np.concatenate(T_); m, d, i = goresan(T_, s, 7); l, t = T_[i, 3], T_[i, 4]; h[m] += (t * np.exp(-(d / l) ** 2 * .9) * ss(-.1, .5, nl[m]) * (1 - .8 * jari[m])).astype(f4); urat[m] = np.maximum(urat[m], (np.exp(-(d / l / 1.5) ** 2) * t / .6 * ss(-.1, .4, nl[m]) * (1 - .8 * jari[m])).astype(f4))
telapak = ss(.1, -.35, nl)
for s in (0, 1):  # garis telapak halus
    r = np.random.default_rng(40 + s); T_ = []
    for _ in range(120):
        p = np.array([r.uniform(-36, 46), r.uniform(6, 92)]); a = r.normal(.15 if r.random() < .6 else 1.45, .45); L = r.uniform(5, 24); q = [p]
        for _k in range(4): a += r.normal(0, .16); q.append(q[-1] + L / 4 * np.array([np.cos(a), np.sin(a)]))
        c = halus(q, .3); u = np.linspace(-1, 1, len(c)); X, ok = tapak(c, 'p', s); T_.append(np.c_[X, np.full(len(X), r.uniform(.18, .30)), r.uniform(.03, .11) * (1 - u ** 2)][ok])
    T_ = np.concatenate(T_); m, d, i = goresan(T_, s, 1.2); v = np.exp(-(d / T_[i, 3]) ** 2) * T_[i, 4] * telapak[m]; h[m] -= v.astype(f4); kerut[m] = np.maximum(kerut[m], (v / .12 * .55).astype(f4))
log('urat + telapak')
# sidik kulit telapak: alur ~0.8 mm mengalir
al = derau(Ps / 14.) * 5 + derau(Ps / 7.) * 1.6; sidik = np.zeros(n, f4); ujk = {j: float(np.linalg.norm(np.array(K['ujung'][j]) - Kt[j + '3'][:3, 3]) * 1000) for j in JARI}; w3 = {j: W[:, iT[j + '3']] for j in JARI}
for j in JARI:
    L = lokal(j + '3'); q = np.sqrt(L[:, 0] ** 2 + ((L[:, 1] - ujk[j] + 9) * .72) ** 2 + (L[:, 2] * .5) ** 2); sidik += np.sin((q + al * .25) / .82 * 2 * np.pi).astype(f4) * w3[j]
sidik += np.sin((P[:, 1] * .8 + P[:, 0] * .45 + al) / .85 * 2 * np.pi).astype(f4) * np.clip(1 - sum(w3.values()), 0, 1)
# --- kuku
KUKU = {'jempol': [(-11.2, 3.2), (-10, 4.), (-7, 4.9), (-3.5, 5.6), (.2, 5.8), (1.5, 4.5), (2.2, 1), (2.9, -1.5), (2.6, -4), (1., -5.8), (-2, -6.8), (-5, -7.8), (-8, -8.2), (-9.6, -7), (-10.4, -3.5), (-11, 0)], 'telunjuk': [(-4.8, 7.5), (-3.5, 9.5), (-1, 10.4), (1, 10.3), (3.2, 9.5), (4.3, 8), (4.9, 4), (4.6, 1), (3.5, -.8), (1.5, -1.6), (-1, -2), (-3.5, -1.2), (-5, .6), (-5.5, 3)], 'tengah': [(-5.4, 6.5), (-4.2, 8.6), (-2.3, 9.2), (0, 8.6), (3, 7.7), (4.1, 6), (4.2, 3.5), (3.8, 0), (3.2, -3), (1.5, -4.2), (-1, -4.8), (-3.5, -4.2), (-5.3, -2.5), (-6, 1)], 'manis': [(-5.1, 7), (-4.8, 8.3), (-3, 9.4), (-.5, 10), (2, 9.9), (3.8, 8.8), (4.7, 6), (4.8, 3), (4.2, 0), (2.8, -2), (.5, -3.2), (-2, -3.2), (-3.7, -1.8), (-4.5, 1)], 'kelingking': [(-2.2, 7.7), (0, 8.3), (2.5, 8.6), (4.5, 8), (4.7, 6), (4.3, 2.5), (3.8, 0), (2.5, -1.3), (.5, -1.5), (-1.7, -.9), (-2.9, .2), (-2.9, 3), (-2.5, 6)]}
kuku = np.full(n, -9., f4); kv = np.zeros(n, f4); ku = np.zeros(n, f4)  # jarak bertanda ke tepi (positif = dalam), posisi panjang 0..1, melintang mm
for j in JARI:
    L = lokal(j + '3'); L[:, 1] -= ujk[j] - 10; m = np.nonzero((w3[j] > .3) & (L[:, 1] > -14) & (N @ Kt[j + '3'][:3, 2] > -.35))[0]; q = halus(np.r_[KUKU[j], KUKU[j][:1]], .2); q = np.r_[q, q[:1]]; d, _ = cKDTree(q).query(L[m][:, :2]); dl = dalam_poligon(q, L[m][:, :2]); kuku[m] = np.maximum(kuku[m], np.where(dl, d, -d)); y0, y1 = q[:, 1].min(), q[:, 1].max(); kv[m] = (L[m, 1] - y0) / (y1 - y0); ku[m] = L[m, 0]
KM = ss(-.12, .22, kuku); lipat = gs(kuku + .25, .42) * (kuku > -5); ujungk = ss(.80, .86, kv + .02 * derau(Ps / 1.5)) * KM; log('kuku', (kuku > 0).sum())
# --- tinggi akhir
kuat = (.55 + 1.3 * buku) * dors * (1 - KM); h -= .062 * jala * kuat; h -= .026 * jala2 * (.6 + .8 * buku) * dors * (1 - KM); h += .018 * sidik * telapak * (1 - KM) * (1 - .7 * kerut); h += .05 * derau(Ps / 1.7) * (1 - KM) * (.4 + .6 * dors) + .02 * derau(Ps / .55) * (1 - KM)
h = h * (1 - KM) + KM * (.028 * np.sin(ku / .62 * 2 * np.pi + 2 * derau(Ps / 4)) * .5 + .02 * derau(np.stack([ku / .4, kv * 3, Ps[:, 2] * 0 + kiri * 9], 1).astype(f4))); h -= .16 * lipat * (1 - .5 * ujungk); h += .10 * gs(kuku + 1.0, .5) * (kv < .25)
# folikel
rp = np.random.default_rng(8); fo = bibit(2.3, Ps0, rp); fo = fo[(nl[fo] > .25) & (kuku[fo] < -3) & (rp.random(len(fo)) < .55 + .3 * (P[fo, 1] < 0))]; d, _ = cKDTree(Ps0[fo]).query(Ps0, distance_upper_bound=.8, workers=8); pori = np.exp(-(np.minimum(d, 9) / .22) ** 2).astype(f4) * (1 - KM); h -= .05 * pori; h = h.astype(f4); log('tinggi', h.min(), h.max())
# --- normal: gradien permukaan
def citra(v, isi=0.): o = np.full((UK, UK) + v.shape[1:], isi, f4); o[yy, xx] = v; return o
Pi = citra(P.astype(f4), 1e6); Pi[yy, xx, 0] += kiri * 1000; Hi = citra(h)
def beda(ax):
    a, c = np.roll(Pi, -1, ax)[yy, xx], np.roll(Pi, 1, ax)[yy, xx]; p = Pi[yy, xx]; oa, oc = np.abs(a - p).max(-1) < 1.2, np.abs(c - p).max(-1) < 1.2; ha, hc = np.roll(Hi, -1, ax)[yy, xx], np.roll(Hi, 1, ax)[yy, xx]
    k = np.maximum(oa.astype(f4) + oc, 1)[:, None]; return (np.where(oa[:, None], a - p, 0) + np.where(oc[:, None], p - c, 0)) / k, (np.where(oa, ha - h, 0) + np.where(oc, h - hc, 0)) / k[:, 0]
Pu, hu = beda(1); Pv, hv = beda(0); E, Fg, Gg = (Pu * Pu).sum(1), (Pu * Pv).sum(1), (Pv * Pv).sum(1); det = np.maximum(E * Gg - Fg ** 2, 1e-7); gu = (Gg * hu - Fg * hv) / det; gv = (E * hv - Fg * hu) / det; gr = Pu * gu[:, None] + Pv * gv[:, None]; pj = np.linalg.norm(gr, axis=1, keepdims=True); gr *= np.minimum(1, 1.1 / np.maximum(pj, 1e-6)); M_ = satuan(N - gr).astype(f4); del Pi, Hi, Pu, Pv
cer = np.where(kiri[:, None], np.array([-1, 1, 1], f4), 1).astype(f4); M_ = M_ * cer; LN, LT = satuan(b['LN']).astype(f4), satuan(b['LT']).astype(f4); LB = np.cross(LN, LT) * b['LS'][:, None]; nt = np.linalg.solve(np.stack([LT, LB, LN], 2), M_[..., None])[..., 0]; nt = satuan(nt); log('normal', nt[:, 2].min()); del LN, LT, LB, M_, gr, E, Fg, Gg, det, gu, gv, hu, hv, warp, e1, e2; b = None; import gc; gc.collect()
# --- warna (sRGB 0..1)
rgb = lambda *c: np.array(c, f4) / 255
def cam(a, c, f): f = np.asarray(f, f4)[:, None]; return a * (1 - f) + c * f
mel, hem, ber = fbm(26, 4, 3.), fbm(17, 4, 50.), fbm(5, 3, 90.); w = cam(np.tile(rgb(186, 134, 104), (n, 1)), rgb(147, 99, 69), dors)
w = w * (1 - .10 * mel[:, None] * rgb(200, 255, 300) - .05 * ber[:, None] * rgb(200, 255, 290)); w = w * (1 + hem[:, None] * np.array([.045, -.045, -.05], f4))
w = cam(w, w * rgb(188, 163, 150), np.clip(buku * (.95 + .4 * ber), 0, 1) * .60)
tip = sum(w3[j] * ss(-16, -3, lokal(j + '3')[:, 1] - ujk[j]) for j in JARI); w = cam(w, rgb(190, 116, 96), .42 * tip * (1 - .35 * dors)); w = cam(w, rgb(196, 120, 98), .22 * gs(kuku + 1.2, 1.6))
w = cam(w, rgb(112, 101, 84), .40 * np.clip(urat, 0, 1) * dors)
cv1, cv2 = np.clip(C[:, 0] / .10, -1, 1), np.clip(C[:, 1] / .55, -1, 1); cek = np.clip(np.maximum(cv1, 0) * .7 + np.maximum(cv2, 0) * .5, 0, 1) * (1 - KM)
w = w * (1 - .27 * cek[:, None] * rgb(150, 225, 255)); w = w * (1 + .07 * np.maximum(-cv2, 0)[:, None]); w = w * (1 - .42 * np.clip(kerut, 0, 1)[:, None] * rgb(165, 230, 255)); w = w * (1 - .15 * (jala * kuat)[:, None] * rgb(170, 230, 255)); w = w * (1 - .045 * (sidik * .5 + .5)[:, None] * telapak[:, None] * rgb(150, 230, 255)); w = w * (1 - .26 * pori[:, None])
bin_ = np.clip(derau(Ps / 1.15) - .42, 0, 1) * 2.2 * dors; w = cam(w, w * rgb(200, 180, 170), np.clip(bin_, 0, 1) * .55)  # bintik kecil
# kuku
ku_w = cam(np.tile(rgb(194, 140, 120), (n, 1)), rgb(212, 172, 154), gs(kv - .02, .17) * ss(1., 3., kuku) * .9); ku_w = cam(ku_w, rgb(192, 122, 106), .5 * ss(.35, .8, kv)); ku_w = cam(ku_w, rgb(186, 166, 134), ujungk); kk = derau(Ps / .8); ku_w = cam(ku_w, rgb(74, 53, 39), ujungk * ss(-.35, .55, kk + .5 * derau(Ps / 3.) + .30) * .74); ku_w = cam(ku_w, rgb(70, 50, 37), gs(kv - .86, .035) * KM * np.clip(.62 + .5 * derau(Ps / 1.3), 0, 1) * .62); ku_w = ku_w * (1 + .035 * np.sin(ku / .62 * 2 * np.pi))[:, None]
w = cam(w, ku_w, KM); w = cam(w, rgb(66, 45, 34), np.clip(lipat * (.45 + .5 * derau(Ps / 1.6)) * (kv > -.3), 0, 1) * .72); w = cam(w, rgb(206, 166, 140), gs(kuku + .75, .35) * (kv < .35) * np.clip(.35 + .6 * kk, 0, 1) * .6)
# tahi lalat
for s, x, y, r in ((0, 14, 52, .75), (0, -19, 33, .5), (1, 5, 63, .6), (1, 31, 47, .85), (1, -30, 52, .5)):
    X, _ = tapak(np.array([[x, y]]), 'd', s); d = np.linalg.norm(P - X, axis=1) + .25 * derau(Ps / .6); w = cam(w, rgb(74, 44, 32), ss(r * 1.25, r * .55, d) * (kiri == s) * .85)
# parut pucat di kiri, luka gores kecil di kanan
ks = np.zeros(n, f4)
for s, grs, col, a, l in ((1, [(-17, 58), (-13, 62), (-8, 64), (-4, 69)], (206, 158, 134), .75, .55), (0, [(29, 58), (33, 55), (38, 54)], (104, 38, 30), .8, .33), (0, [(31, 61), (35, 59), (38, 59)], (120, 52, 40), .55, .24)):
    X, _ = tapak(halus(grs, .2), 'd', s); m, d, i = goresan(X, s, 2.5); u = np.abs(np.linspace(-1, 1, len(X)))[i]; q = np.zeros(n, f4); q[m] = np.exp(-(d / l / (1.1 - .6 * u)) ** 2) * np.clip(.8 + .7 * derau(Ps[m] / 1.1), 0, 1) * a; w = cam(w, rgb(*col), q); ks = np.maximum(ks, q); q = np.zeros(n, f4); q[m] = np.exp(-(d / 1.6) ** 2) * .25 * (s == 0); w = cam(w, rgb(188, 104, 88), q)
# bulu halus gelap
al_b = np.zeros(n, f4)
for s in (0, 1):
    r = np.random.default_rng(60 + s); I = np.nonzero(kiri == s)[0]; tr = cKDTree(P[I]); c = I[r.choice(len(I), 5200)]; q = P[c]; ph = sum(W[c, iT[j + '1']] for j in JARI[1:]); pr = np.where(nl[c] > .35, .10 + .22 * ss(5, 40, q[:, 0]) * ss(95, 60, q[:, 1]) + .5 * ss(.6, .95, ph) + .35 * ss(12, -15, q[:, 1]), 0) * (1 - ss(-6, -3, kuku[c])) * (buku[c] < .35) * .6; c = c[r.random(len(c)) < pr]; tit, a_ = [], []
    for i in c:
        p = P[i].astype(float); a = r.normal(.75 if P[i, 1] > 10 else .2, .35); di = np.array([np.sin(a), np.cos(a), 0]); L = r.uniform(3., 7.5) * (.75 if P[i, 1] > 85 else 1); k = r.normal(0, .06); m = int(L / .12); nn = N[i].astype(float)
        for t in range(m): di = di - k * .12 * np.cross(nn, di); di = di - di @ nn * nn; di /= np.sqrt(di @ di); p = p + di * .12; tit.append(p); a_.append((1 - t / m) ** .7)
    tit = np.array(tit); d, i = tr.query(tit, k=3, workers=8); a_ = np.repeat(np.array(a_)[:, None], 3, 1) * np.exp(-(d / .13) ** 2); np.maximum.at(al_b, I[i.ravel()], a_.ravel().astype(f4))
w = cam(w, rgb(46, 32, 25), al_b * .42); log('bulu')
# tinta: sisi jempol telunjuk kanan + bantalan jari tengah kanan
tin = np.zeros(n, f4); r = np.random.default_rng(77)
for j, x0, ya, yb, zm, m_ in (('telunjuk', -7.5, -4, 11, 0., 9), ('tengah', -7.5, 1, 13, 2., 6)):
    L = lokal(j + '3'); I = np.nonzero((w3[j] + W[:, iT[j + '2']] > .5) & (kiri == 0) & (L[:, 0] < -2))[0]; tr = cKDTree(L[I]); T_ = []
    for _ in range(m_):
        a = np.array([x0, r.uniform(ya, yb), zm + r.normal(0, 2.2)]); di = satuan(np.array([0, r.normal(.4, .8), r.normal(0, 1)])); Lg = r.uniform(1.5, 7); c = halus([a, a + di * Lg / 2 + r.normal(0, .5, 3), a + di * Lg], .15); d, i = tr.query(c); T_.append(np.c_[P[I[i]], np.full(len(c), r.uniform(.22, .5)), np.full(len(c), r.uniform(.5, .95))])
    T_ = np.concatenate(T_); m, d, i = goresan(T_, 0, 2.2); tin[m] = np.maximum(tin[m], (np.exp(-(d / T_[i, 3]) ** 4) * T_[i, 4] * np.clip(.75 + .9 * derau(Ps[m] / .9), 0, 1)).astype(f4)); tin[m] = np.maximum(tin[m], (np.exp(-(d / 1.9) ** 2) * .30 * np.clip(.6 + derau(Ps[m] / 2.5), 0, 1)).astype(f4))
tin = np.clip(tin * (1 + .5 * (jala + kerut)), 0, .95) * (1 - .4 * KM); w = cam(w, rgb(27, 32, 74), tin * .86)
# debu/kotor tipis di ujung jari dan tepi telapak
kot = np.clip(fbm(9, 4, 130.) * .9 + .1, 0, 1) * (.35 * tip + .22 * telapak + .10) * (1 - KM * .6); kot = kot * (1 + .8 * np.clip(kerut + jala * .5, 0, 1)); w = cam(w, rgb(92, 72, 56), np.clip(kot, 0, .5) * .62); w = np.clip(w, .02, .98); log('warna', (w.mean(0) * 255).round())
# --- ORM
ao = np.clip(1 - .38 * cek - .35 * kerut - .18 * jala * kuat - .5 * lipat, .25, 1); lem = ss(.15, .75, fbm(13, 3, 200.)); rg = .56 - .055 * telapak + .07 * buku + .05 * ber - .10 * lem * (1 - buku) + .06 * jala * kuat + .10 * kot - .06 * tip; rg = np.where(ks > .3, rg - .05, rg); rg = rg * (1 - KM) + KM * (.30 + .10 * ujungk + .06 * derau(Ps / 1.2) + .05 * kot); rg = np.clip(rg + .06 * lipat, .2, .85)
luar = np.ones((UK, UK), bool); luar[yy, xx] = False; ix = distance_transform_edt(luar, return_distances=False, return_indices=True)
def simpan(v, nama): o = np.zeros((UK, UK, 3), f4); o[yy, xx] = v; o = o[ix[0], ix[1]]; Image.fromarray((np.clip(o, 0, 1) * 255 + np.random.default_rng(1).random(o.shape, dtype=f4) * .999).astype(np.uint8)[::-1]).save(f'data/{nama}.png')
simpan(w, 'lengan_kulit_warna'); simpan(nt * .5 + .5, 'lengan_kulit_normal'); simpan(np.stack([ao, rg, 0 * ao], 1), 'lengan_kulit_orm'); log('selesai')
