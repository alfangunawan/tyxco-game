"""Klip DAFTAR (python biasa): tulang punggung dirumuskan, juntai dan sayap disimulasikan (verlet), lembar lepas melayang satu-satu.
Hasil langsung ditambalkan ke GLB: game/aset/makhluk/daftar.glb"""
import numpy as np, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro, Slerp
import glb
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); exec(open(K + 'skrip/tubuh.py', encoding='utf8').read().split('# ---------- Tulang')[0]) # bentuk badan untuk tabrakan
rng = np.random.default_rng(77); d_ = np.load(K + 'tmp/daftar.npz'); ALL = [str(x) for x in d_['nama']]; O = dict(zip(ALL, d_['pangkal'])); IND = {n: (str(i) or None) for n, i in zip(ALL, d_['induk'])}; NM = [n for n in ALL if n[0] != '_']; FPS = 30
SPN = [f'batang{i}' for i in range(1, 9)] + ['kepala', 'ujung']; KFN = [f'kafan{i}' for i in range(1, 9)] + ['kafan_kepala', 'kafan_ujung']; LEP = [n for n in NM if n.startswith('lepas')]; NTL = [n for n, _ in TALI]
JUN = [[f'lembar{i}_{r}' for r in range(1, 6)] + [f'_ujung_lembar{i}'] for i in range(1, 9)]; SAY = [[f'sayap_{s}{b}_{r}' for r in (1, 2, 3)] for s in ('ki', 'ka') for b in (1, 2, 3, 4)]; EKR = [f'ekor{i}' for i in range(1, 7)]
UJS = np.array([titik(np.array(rad(4.)) * (1 if i < 4 else -1), np.array((z0 + z1) / 2), .02, .3) for i, (z1, z0) in enumerate(((2.12, 1.66), (1.74, 1.30), (1.37, 1.00), (1.08, .60)) * 2)]) # ujung depan tiap baris sayap
eul = lambda p, r, y: Ro.from_euler('zxy', np.stack(np.broadcast_arrays(y, p, r), -1), degrees=True).as_matrix() # angguk, miring, toleh (derajat)
def eul(p, r, y): p, r, y = np.broadcast_arrays(p, r, y); return (Ro.from_euler('z', y, degrees=True) * Ro.from_euler('x', p, degrees=True) * Ro.from_euler('y', r, degrees=True)).as_matrix()
def kunci(n, *t): t = np.array(t, float); return PchipInterpolator(t[:, 0], t[:, 1])(np.arange(n)) # (bingkai, nilai)
def getar(n, f, seed, k=1.): r = np.random.default_rng(seed); t = np.arange(n) / FPS; return k * sum(np.sin(t * f * a * TAU + r.uniform(0, 6)) * b for a, b in ((1, .6), (1.7, .4), (2.9, .25)))
def getar_ulang(n, h, seed, k=1.): r = np.random.default_rng(seed); t = np.arange(n) / n * TAU; return k * sum(np.sin(t * a + r.uniform(0, 6)) * b for a, b in zip(h, (.6, .4, .3, .2)))
DASAR = np.array([1, 1, -2, 2, 4, 5, 6, 6, 9, -10.])
class Klip:
    def __init__(s, nama, n): s.nama, s.n = nama, n; s.R = {}; s.p = {}; s.sk = {}; s.m = np.zeros((n, 4)); s.R['akar'] = np.repeat(np.eye(3)[None], n, 0); s.p['akar'] = np.zeros((n, 3))
    def pasang(s, b, Rl=None, geser=None): # lokal terhadap induk
        i = IND[b]; Rp, pp = s.R[i], s.p[i]; o = O[b] - O[i] + (0 if geser is None else geser); s.p[b] = pp + np.einsum('nij,nj->ni', Rp, np.broadcast_to(o, (s.n, 3))); s.R[b] = Rp if Rl is None else Rp @ Rl
    def punggung(s, P, M, T, geser=0.): # P, M, T (n,10): angguk, miring, toleh tambahan
        for j, b in enumerate(SPN): s.pasang(b, eul(DASAR[j] + P[:, j], M[:, j], T[:, j]), geser if j == 0 else None)
        s.daun()
    def daun(s):
        for b in KFN + ['wajah', 'mulut_luar1', 'mulut_luar2'] + [f'tali_{n}_{q}' for n in NTL for q in ('ki', 'ka')]: s.pasang(b)
    def titik_ikat(s, b, x): return s.p[b] + np.einsum('nij,...j->n...i', s.R[b], x - O[b]).reshape(s.n, *np.shape(x)) if np.ndim(x) == 1 else s.p[b][:, None] + np.einsum('nij,kj->nki', s.R[b], x - O[b])
    def data(s): return {b: (s.R[b], s.p[b], s.sk.get(b)) for b in NM}
putar = lambda a, b: _putar(a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9), b / (np.linalg.norm(b, axis=-1, keepdims=True) + 1e-9))
def _putar(a, b): # rotasi terpendek a -> b
    v = np.cross(a, b); c = (a * b).sum(-1)[..., None, None]; Z = np.zeros(v.shape[:-1]); X = np.stack([np.stack([Z, -v[..., 2], v[..., 1]], -1), np.stack([v[..., 2], Z, -v[..., 0]], -1), np.stack([-v[..., 1], v[..., 0], Z], -1)], -2); return np.eye(3) + X + X @ X / np.maximum(1 + c, 1e-3)
def tabrak(x, Rs, ps, off=.022):
    """Dorong titik keluar dari badan: ukur di ruas tulang punggung terdekat memakai bentuk pose ikat."""
    z = x[:, 2]; j = np.clip((z[:, None] > ps[None, :, 2]).sum(1) - 1, 0, len(ps) - 1); A = Rs[j]; o = OS[j]; q = np.einsum('kji,kj->ki', A, x - ps[j]) + o; zq = np.clip(q[:, 2], .03, 2.9); dx, dy = q[:, 0] - CX(zq), q[:, 1] - CY(zq); th = np.arctan2(dx, -dy); r = np.hypot(dx, dy); m = halus(th, zq) + off; ka = (r < m) & (r > .01); q[:, 0] = np.where(ka, CX(zq) + dx / r * m, q[:, 0]); q[:, 1] = np.where(ka, CY(zq) + dy / r * m, q[:, 1]); return np.where(ka[:, None], ps[j] + np.einsum('kij,kj->ki', A, q - o), x)
OS = np.array([O[b] for b in SPN])
def simulasi(k, rantai, akhir, x0=None, ulang=1, v=0., kaku=.05, redam=.985, lepas=None, dorong=None, badan_=True, gesek=.35, sub=6, tahan=None):
    """Verlet untuk sekumpulan rantai sepanjang klip. Kembali posisi (n, jumlah rantai, simpul, 3). lepas: bingkai saat ikatan dibuka; sebelumnya ikut `tahan`."""
    n = k.n; X0 = np.array([[O[b] for b in r[:3 if len(r) == 3 else None]] + ([akhir[i]] if akhir is not None else []) for i, r in enumerate(rantai)]); m = X0.shape[1]; L = np.linalg.norm(np.diff(X0, axis=1), axis=-1); I = [IND[r[0]] for r in rantai]
    jang = np.stack([k.titik_ikat(I[i], X0[i, 0]) for i in range(len(rantai))], 1); ar0 = np.stack([np.einsum('nij,j->ni', k.R[I[i]], X0[i, 1] - X0[i, 0]) for i in range(len(rantai))], 1); x = (X0 + jang[0][:, None] - X0[:, :1] if x0 is None else x0).copy(); xl = x.copy(); dt = 1 / FPS / sub; Rs = np.stack([k.R[b] for b in SPN], 1); ps = np.stack([k.p[b] for b in SPN], 1); H = []; v = np.broadcast_to(v, n)
    for u in range(ulang):
        for f in range(n):
            g = (f + 1) % n if ulang > 1 else min(f + 1, n - 1); H.append(x.copy())
            for q in range(sub):
                w = (q + 1) / sub; A = jang[f] * (1 - w) + jang[g] * w; D = ar0[f] * (1 - w) + ar0[g] * w; y = x + (x - xl) * redam; y[..., 2] -= 9.8 * dt * dt
                if dorong is not None: y += dorong(f, x) * dt * dt
                xl = x; x = y; lt = x[..., 2] < .02; xl = np.where(lt[..., None], xl * (1 - gesek) + (x - np.array([0, v[f] * dt, 0])) * gesek, xl)
                for _ in range(8):
                    x[:, 0] = A; t1 = A + D; x[:, 1] += (t1 - x[:, 1]) * kaku
                    for j in range(m - 1): e = x[:, j + 1] - x[:, j]; l = np.linalg.norm(e, axis=-1, keepdims=True) + 1e-9; c = e * (1 - L[:, j, None] / l); s0 = 0. if j == 0 else .5; x[:, j] += c * s0; x[:, j + 1] -= c * (1 - s0)
                    x[..., 2] = np.maximum(x[..., 2], .014)
                if badan_: b_ = tabrak(x[:, 1:].reshape(-1, 3), Rs[f], ps[f]); x[:, 1:] = b_.reshape(len(x), m - 1, 3)
                if lepas is not None:
                    for i, bl in enumerate(lepas):
                        if f < bl: x[i] = tahan[f, i] * (1 - w) + tahan[g, i] * w; xl[i] = x[i] - (tahan[g, i] - tahan[f, i]) / sub
    H = np.array(H).reshape(ulang, n, len(rantai), m, 3)
    if ulang == 1: return H[0], x
    w = np.clip((np.arange(n) - (n - 24)) / 24, 0, 1) ** 2; w = (w * (3 - 2 * w))[:, None, None, None]; return H[-1] * (1 - w) + H[-2] * w, x
def pakai_rantai(k, rantai, X, akhir=None, rebah=False):
    for i, r in enumerate(rantai):
        b = r[:3] if len(r) == 3 else r[:-1]; ujung_ = akhir[i] if akhir is not None else O[r[-1]]; Q = [O[c] for c in b] + [ujung_]; Rp = k.R[IND[b[0]]]
        for j, c in enumerate(b):
            d0 = Q[j + 1] - Q[j]; d = X[:, i, j + 1] - X[:, i, j]
            if rebah: # sayap: sumbu tegaknya direbahkan ketika mendekati lantai
                a0 = d0 / np.linalg.norm(d0); z0 = np.array([0, 0, 1.]) - a0 * a0[2]; z0 /= np.linalg.norm(z0); F0 = np.stack([a0, z0, np.cross(a0, z0)], 1); a = d / (np.linalg.norm(d, axis=-1, keepdims=True) + 1e-9); t = (X[:, i, j, 2] + X[:, i, j + 1, 2]) / 2; s = sm(-t, -.42, -.06)[:, None]; hr = np.cross(a, [0, 0, 1.]) * (1 if i % 2 else -1) + 1e-6; hr /= np.linalg.norm(hr, axis=-1, keepdims=True); z = np.einsum('nij,j->ni', Rp, np.array([0, 0, 1.])) * (1 - s) + hr * s; z -= a * (z * a).sum(-1, keepdims=True); z /= np.linalg.norm(z, axis=-1, keepdims=True) + 1e-9; F = np.stack([a, z, np.cross(a, z)], -1); R = F @ F0.T
            else: R = putar(np.einsum('nij,j->ni', Rp, d0), d) @ Rp
            k.R[c], k.p[c] = R, X[:, i, j]; Rp = R
def ekor(k, a=.05, ulang=True):
    t = np.arange(k.n) / k.n * TAU
    for j, b in enumerate(EKR): k.pasang(b, eul(0, 0, a * 57 * .35 * np.sin(t - j * .8) * min(1, j * .5)))
def sayap_buka(k, a, regang=1., gel=0.): # a (n,3): bukaan tiap ruas, derajat
    for i, r in enumerate(SAY):
        s = 1 if i < 4 else -1
        for j, b in enumerate(r): g = getar_ulang(k.n, (3, 5, 8), i * 10 + j, gel); k.pasang(b, eul(0, 0, s * (a[:, j] + g)), None if j == 0 else (O[b] - O[IND[b]])[None] * (np.broadcast_to(regang, k.n)[:, None] - 1))
def lepas_diam(k, amp, frek=(4, 7, 11)):
    for i, b in enumerate(LEP): c = O[b]; t = np.arctan2(c[0] - CX(c[2]), -(c[1] - CY(c[2]))); a = np.clip(getar_ulang(k.n, frek, 500 + i, 1.), -.2, 2) * amp; k.pasang(b, Ro.from_rotvec(np.stack([np.cos(t) * -a, np.sin(t) * -a, 0 * a], -1) * np.pi / 180).as_matrix(), np.stack([np.sin(t) * np.abs(a), -np.cos(t) * np.abs(a), 0 * a], -1) * .0018)
KLIP = []; bobot = lambda *a: np.array(a, float); sebar_ = lambda t, w: t[:, None] * w[None]
# ================= melayang: 4 detik, ulang. Laju maju yang cocok 0,75 m/dtk.
n = 120; k = Klip('melayang', n); w = np.arange(n) / n * TAU; fz = np.arange(10) * .24
lj = lambda x: np.sin(x) + .33 * np.sin(2 * x - .5); M = np.stack([a * np.sin(w - f) for a, f in zip((1.7, 1.2, 1., 1., 1., 1.1, 1.2, 1.5, 2.8, 4), fz)], 1); P = np.stack([a * lj(2 * w - f * 1.5) for a, f in zip((.9, .6, .6, .6, .7, .8, .9, 1.1, 1.9, 5), fz)], 1); T = np.stack([a * np.sin(w + 1.1 - f) for a, f in zip((1, .8, .6, .6, .7, .8, 1., 1.2, 2., 0), fz)], 1)
sentak = kunci(n, (0, 0), (66, 0), (70, 1), (74, .55), (78, .8), (96, 0), (119, 0)); M += np.array([0, -1.5, -3, -4, -3, 1.5, 6, 9, 14, 6.]); P[:, 8] += 5; M[:, 8] += 9 * sentak; T[:, 8] -= 9 * sentak; k.punggung(P, M, T, np.stack([.050 * np.sin(w + .4), -.030 * lj(2 * w + .5), .014 * np.sin(2 * w)], -1)); X, x_akhir = simulasi(k, JUN, None, ulang=4, v=.75); XM = X[0].copy(); pakai_rantai(k, JUN, X); ekor(k, .05); sayap_buka(k, np.stack([2 + 1.5 * np.sin(w - 1), 2 + 2 * np.sin(w - 1.5), 2.5 + 2.5 * np.sin(w * 2 - 2)], 1), gel=.8); lepas_diam(k, 3.5)
bis = lambda f, s: np.clip(getar_ulang(n, f, s, 1.), 0, 1); k.m[:, 0] = .22 * bis((2, 5, 9), 1); k.m[:, 1] = .22 * bis((3, 5, 8), 2); k.m[:, 2] = .25 * bis((2, 6, 7), 3); k.m[:, 3] = .05 + .05 * np.sin(2 * w); KLIP.append(k)
# ================= mendengar: 6 detik, ulang. Kepala miring lalu berputar pelan sekali.
n = 180; k = Klip('mendengar', n); w = np.arange(n) / n * TAU; per = lambda *t: PchipInterpolator(*map(np.array, zip(*([(a - n, b) for a, b in t[:-1]] + list(t) + [(a + n, b) for a, b in t[1:]]))))(np.arange(n))
tol = per((0, -30), (26, -31), (104, 44), (128, 45), (180, -30)); mir = per((0, 27), (26, 28), (90, -6), (112, -21), (128, -22), (180, 27)); ang = per((0, -7), (60, -3), (116, -9), (180, -7)); tg = getar_ulang(n, (37, 53, 71), 5, .35) * (.3 + .7 * np.abs(np.sin(w))); klik = per((0, 0), (52, 0), (54, 1), (60, .1), (80, 0), (82, .8), (89, 0), (180, 0)) # dua sentakan kecil seperti leher patah
W = bobot(0, 0, 0, .02, .04, .08, .14, .22, .50, .1); P = sebar_(ang * .9 + tg, W) - np.array([0, 0, 0, .5, .5, 1, 1, 1, 2, 0]); M = sebar_(mir + 6 * klik, W) + np.array([1.2, .8, .5, 0, -.5, -1, -1, 0, 0, 0]) + sebar_(np.sin(w - .5), np.full(10, .35)); T = sebar_(tol - 5 * klik + tg, W); k.punggung(P, M, T, np.stack([.012 * np.sin(w), .015 + 0 * w, 0 * w], -1)); X, _ = simulasi(k, JUN, None, x0=XM, ulang=2, v=0., gesek=.9); pakai_rantai(k, JUN, X); ekor(k, .0); sayap_buka(k, np.zeros((n, 3)) + 1.5, gel=.25); lepas_diam(k, 1.1, (3, 7, 13)); k.m[:, 1] = .35 * per((0, 0), (52, 0), (58, 1), (76, .5), (88, 0), (180, 0)); k.m[:, 2] = .25 * per((0, 0), (120, 0), (134, 1), (160, 0), (180, 0)); k.m[:, 3] = .04; KLIP.append(k)
# ================= memanggil: 3,6 detik, sekali.
n = 108; k = Klip('memanggil', n); L = kunci(n, (0, 0), (14, -.38), (19, -.40), (34, 1.06), (40, .96), (80, 1.), (86, .98), (107, 0)); gt = getar(n, 7.5, 3) * kunci(n, (0, 0), (30, .1), (40, 1), (82, .9), (96, 0), (107, 0)); P = sebar_(L, bobot(2.5, 3.5, 4, 6, 8, 9, 9, 6, -30, 6)) + sebar_(gt, bobot(0, .1, .1, .2, .3, .4, .5, .6, 2.2, 3)); M = sebar_(getar(n, 5.2, 8) * np.clip(L, 0, 1), bobot(.1, .1, .1, .2, .2, .3, .4, .6, 2., 2)); T = sebar_(getar(n, 1.1, 12) * np.clip(L, 0, 1), bobot(0, 0, 0, .3, .3, .5, .5, .8, 2, 0)); k.punggung(P, M, T, np.stack([0 * L, -.10 * L, .03 * np.clip(-L, 0, 1)], -1)); X, _ = simulasi(k, JUN, None, x0=XM, v=0., gesek=.8); pakai_rantai(k, JUN, X); ekor(k, .0); b = np.clip(L, 0, 1.1); sayap_buka(k, np.stack([7 * b, 12 * b, 16 * b], 1) + gt[:, None] * [.6, 1.2, 2.2] + 1.5); lepas_diam(k, 3 + 0 * w[0]); 
for i, b in enumerate(LEP): # semua lembar terangkat oleh suaranya
    c = O[b]; t = np.arctan2(c[0] - CX(c[2]), -(c[1] - CY(c[2]))); a = np.clip(L, 0, 1) * (16 + 9 * rng.random()) * (1 + .5 * getar(n, 6 + 3 * rng.random(), 900 + i)); k.pasang(b, Ro.from_rotvec(np.stack([-np.cos(t) * a, -np.sin(t) * a, 0 * a], -1) * np.pi / 180).as_matrix(), np.stack([np.sin(t) * a, -np.cos(t) * a, .3 * a], -1) * .0015)
bk = lambda a, s: kunci(n, (0, 0), (a - 4, 0), (a + 8, 1), (78, .95), (98, 0), (107, 0)) * np.clip(.86 + .16 * getar(n, 4.3, s), 0, 1.05); k.m[:, 0], k.m[:, 1], k.m[:, 2] = bk(24, 1), bk(29, 2), bk(33, 3); k.m[:, 3] = kunci(n, (0, 0), (12, 0), (20, .05), (38, 1), (82, .95), (103, .0), (107, 0)) * (1 + .06 * getar(n, 8, 9)); KLIP.append(k)
# ================= terkam: 1 detik, sekali. Pemain (kamera) 1,3 m di depan, tinggi mata 1,62.
n = 31; k = Klip('terkam', n); L = kunci(n, (0, 0), (4, -.4), (6, -.4), (12, 1.), (30, 1.)); beda = lambda *c: np.diff(np.r_[0, c]) - DASAR; PA = -bobot(3.3, 4.4, 5, 6.6, 7.2, 6.6, 5.5, 3.3, -30, 8); PB = beda(-15, -21, -10, 26, 62, 90, 96, 72, 12, 4); PC = beda(-8, -10, 4, 38, 70, 92, 96, 74, 24, 12); wa = kunci(n, (0, 0), (4, 1), (6, 1), (11, 0), (30, 0)); wb = kunci(n, (0, 0), (6, 0), (12, 1.06), (14, 1), (23, 1), (29, 0), (30, 0)); wc = kunci(n, (0, 0), (22, 0), (29, 1), (30, 1)); hd = np.clip(L, 0, 1)
P = sebar_(wa, PA) + sebar_(wb, PB) + sebar_(wc, PC) + sebar_(getar(n, 9, 3) * hd, bobot(0, 0, 0, 0, .2, .3, .5, .8, 1.5, 2)); k.punggung(P, sebar_(getar(n, 3, 5) * hd, np.full(10, .3)) + sebar_(kunci(n, (0, 0), (8, 0), (13, 1), (23, 1.5), (30, 1)), bobot(0, 0, 0, 0, 0, 0, 1, 2, 7, 3)), np.zeros((n, 10)), np.stack([0 * L, .14 * wa + .06 * wb - .20 * wc + kunci(n, (0, 0), (14, 0), (23, -.06), (30, -.10)), 0 * L], -1)); X, _ = simulasi(k, JUN, None, x0=XM, v=0., gesek=.4, kaku=.12, redam=.93); pakai_rantai(k, JUN, X); ekor(k, .0)
b1 = kunci(n, (0, 0), (5, 20), (12, 52), (18, 40), (30, 4)); b2 = kunci(n, (0, 0), (5, 10), (13, 70), (19, 58), (30, 14)); b3 = kunci(n, (0, 0), (5, 10), (14, 62), (20, 44), (30, 6)); sayap_buka(k, np.stack([b1, b2, b3], 1), kunci(n, (0, 1), (6, 1), (14, 2.0), (30, 2.3)), 2.5); lepas_diam(k, 4)
for i, b in enumerate(LEP): c = O[b]; t = np.arctan2(c[0] - CX(c[2]), -(c[1] - CY(c[2]))); a = kunci(n, (0, 0), (6, 4), (15, 34), (30, 22)) * (.6 + .8 * rng.random()); k.pasang(b, Ro.from_rotvec(np.stack([-np.cos(t) * a, -np.sin(t) * a, 0 * a], -1) * np.pi / 180).as_matrix(), np.stack([np.sin(t) * a, -np.cos(t) * a, .3 * a], -1) * .0022)
gt = np.sin(np.arange(n)[:, None] * np.array([2.1, 2.6, 1.7]) + [0, 2, 4]) * (np.clip((np.arange(n) - 11) / 3, 0, 1) * .22)[:, None]; k.m[:, 0] = kunci(n, (0, 0), (5, .2), (11, 1), (30, 1.1)); k.m[:, 1] = kunci(n, (0, 0), (5, 0), (11, 1), (30, 1.1)); k.m[:, 2] = kunci(n, (0, 0), (7, 0), (13, 1), (30, 1.1)); k.m[:, :3] = np.clip(k.m[:, :3] - .11 * (gt != 0) + gt, 0, 1.15); k.m[:, 3] = kunci(n, (0, 0), (5, 0), (12, .9), (23, 1.1), (30, 1.4)); KLIP.append(k); q = k.titik_ikat('kepala', np.array([0, -.16, 2.525])); print('terkam: rongga di', q[12].round(2), q[18].round(2), q[23].round(2), q[30].round(2), 'arah', (k.R['kepala'][18] @ [0, -1, 0]).round(2))
# ---------- Bantuan untuk muncul dan runtuh: tumpukan di lantai
def tumpuk(r): return .24 * np.exp(-(r / .42) ** 2) + .016
def datar(b, r_): # rotasi akhir lembar: muka luar menghadap atas, sedikit miring
    c = O[b]; t = np.arctan2(c[0] - CX(c[2]), -(c[1] - CY(c[2]))); n0 = np.array([np.sin(t), -np.cos(t), 0]); up = np.array([*r_.normal(0, .16, 2), 1. if r_.random() < .8 else -1.]); return Ro.from_matrix(putar(n0, up)[None][0]) , t
def luncur(R0, R1, w): return Slerp([0, 1], Ro.concatenate([R0, R1]))(np.clip(w, 0, 1)).as_matrix()
PANJ = np.diff(np.concatenate([[0], OS[:, 2]]))
def kolom(k, c, geser, Rj, mel): # c (n,10): 0 tegak .. 1 mengempis; susun ruas dari bawah
    z = np.zeros(k.n); ps = k.p.copy(); Rs = {b: k.R[b] for b in SPN}
    for j, b in enumerate(SPN): z = z + (ps[b][:, 2] - (ps[SPN[j - 1]][:, 2] if j else 0)) * (1 - .955 * c[:, j]); q = ps[b].copy(); e = c[:, j:j + 1]; q[:, :2] = q[:, :2] * (1 - e) + geser[j] * e; q[:, 2] = z + .012 * j * c[:, j]; k.p[b] = q; k.R[b] = np.stack([Slerp([0, 1], Ro.concatenate([Ro.from_matrix(Rs[b][f]), Rj[j]]))(e[f, 0]).as_matrix() for f in range(k.n)])
    k.daun()
    for j, b in enumerate(KFN): e = c[:, j]; k.sk[b] = np.stack([1 + mel * e, 1 + mel * e, 1 - .62 * e], -1)
# ================= runtuh: 5,6 detik, sekali. Ikatan putus satu per satu dari atas.
n = 168; k = Klip('runtuh', n); PUT = dict(ujung=8, leher=28, dada=54, pinggang=79, lutut=101); f = np.arange(n); limp = lambda a: np.where(f > a, 1 - np.exp(-(f - a) / 7) * np.cos((f - a) * .33), 0.); hen = sum(np.where(f >= a, np.exp(-(f - a) / 5) * np.sin((f - a) * 1.5), 0) for a in PUT.values()); lm = limp(PUT['leher']); ld = limp(PUT['dada']) * .7
P = sebar_(hen, bobot(.4, .5, .6, .8, 1, 1.2, 1.4, 1.6, 3, 6)) + sebar_(lm, bobot(0, 0, 0, 0, 1, 2, 3, 6, 34, 40)) + sebar_(ld, bobot(0, 0, 0, 3, 7, 8, 8, 6, 0, 0)); M = sebar_(hen, np.full(10, .5)) + sebar_(lm, bobot(0, 0, 0, 0, 0, 1, 2, 4, 16, 25)) + sebar_(ld, bobot(0, 0, 0, -3, -5, -5, -4, 0, 0, 0)); k.punggung(P, M, np.zeros((n, 10)))
mulai_ = np.array([102, 101, 88, 83, 71, 66, 60, 57, 55, 54.]); lama = np.array([26, 24, 24, 22, 22, 22, 22, 20, 20, 20.]); c = np.stack([np.clip((f - a) / l, 0, 1) ** 1.9 for a, l in zip(mulai_, lama)], 1); r = np.random.default_rng(5); a = r.uniform(0, TAU, 10); geser = np.stack([np.cos(a), np.sin(a)], 1) * np.linspace(.03, .30, 10)[:, None] + [0, -.06]; Rj = [Ro.from_rotvec(r.normal(0, 1, 3) * [1, 1, .6] * np.radians(24 + 4.5 * j)) for j in range(10)]; kolom(k, c, geser, Rj, .30); kep = sm(f, 30, 68); k.sk['kafan_kepala'] = k.sk['kafan_kepala'] * np.stack([1 - .18 * kep, 1 - .45 * kep, 1 - .15 * kep], -1)
for b in ('wajah', 'mulut_luar1', 'mulut_luar2'): e = 1 - .999 * sm(f, 45, 64); k.sk[b] = np.stack([e] * 3, -1)
for i, (q, a) in enumerate(PUT.items()): # belahan tali terpental lalu jatuh
    for s, nm in ((1, 'ki'), (-1, 'ka')):
        b = f'tali_{q}_{nm}'; p0 = k.p[b][a]; v = np.array([s * rng.uniform(.9, 1.7), -rng.uniform(.2, 1.1), rng.uniform(.6, 1.4)]); t = np.clip(f - a, 0, None) / FPS; z = p0[2] + v[2] * t - 4.9 * t * t; ti = (v[2] + np.sqrt(v[2] ** 2 + 19.6 * max(p0[2] - .03, .01))) / 9.8; te = np.minimum(t, ti + .12 * (1 - np.exp(-np.clip(t - ti, 0, None) * 6))); q_ = p0 + v * te[:, None]; q_[:, 2] = np.maximum(p0[2] + v[2] * np.minimum(t, ti) - 4.9 * np.minimum(t, ti) ** 2, .03); m_ = f >= a; k.p[b] = np.where(m_[:, None], q_, k.p[b]); R1 = Ro.from_euler('zy', [rng.uniform(-90, 90), s * rng.uniform(4, 14)], degrees=True); Rm = luncur(Ro.from_matrix(k.R[b][a]), R1, te / ti); tum = Ro.from_rotvec(np.outer(np.sin(np.clip(te / ti, 0, 1) * np.pi) * 1.3, [.4, s, .2])).as_matrix(); k.R[b] = np.where(m_[:, None, None], tum @ Rm, k.R[b]); e = np.where(m_, 1 + .35 * (1 - np.exp(-(f - a) / 3.)), 1.); k.sk[b] = np.stack([e, e, 1 + 0 * e], -1)
X, _ = simulasi(k, JUN, None, x0=XM, v=0., gesek=.6, badan_=False, kaku=.03); pakai_rantai(k, JUN, X); ekor(k, 0.)
sayap_buka(k, np.stack([1.5 + 0 * f] * 3, 1)); tah = np.stack([np.stack([k.p[b] for b in r_] + [k.titik_ikat(r_[2], UJS[i])], 1) for i, r_ in enumerate(SAY)], 1); lps = [PUT['dada'] + 1, PUT['dada'] + 4, PUT['pinggang'] + 1, PUT['pinggang'] + 6] * 2
def tiup(f_, x): # dorongan keluar sesaat setelah ikatan putus
    F = np.zeros_like(x)
    for i, a in enumerate(lps):
        if a <= f_ < a + 7: s = 1 if i < 4 else -1; F[i, 1:] += np.array([s * 34, -10, 14]) * np.array([.3, .7, 1.])[:, None]
    return F
X, _ = simulasi(k, SAY, UJS, v=0., gesek=.6, badan_=False, kaku=.0, lepas=lps, tahan=tah, dorong=tiup, redam=.978); pakai_rantai(k, SAY, X, UJS, rebah=True)
def jatuh(k, b, a, r_): # satu lembar kertas melayang turun
    i = IND[b]; k.pasang(b); p0, R0 = k.p[b][a], Ro.from_matrix(k.R[b][a]); R1, t = datar(b, r_); luar = k.R[i][a] @ np.array([np.sin(t), -np.cos(t), 0]); fr = r_.uniform(.8, 1.35); am = r_.uniform(.10, .30); fs = r_.uniform(0, 6); vt = r_.uniform(.85, 1.5); jr = r_.uniform(.25, 1.15); t_ = np.clip(f[:k.n] - a, 0, None) / FPS; ar = np.array([luar[0], luar[1]]) + r_.normal(0, .35, 2); q = p0[None] + 0 * k.p[b]; q[:, :2] += np.outer(jr * (1 - np.exp(-t_ * 1.6)), ar); go = am * np.sin(TAU * fr * t_ + fs) * np.clip(t_ * 2, 0, 1); q[:, 0] += go * np.cos(fs); q[:, 1] += go * np.sin(fs); z = p0[2] + .10 * np.sin(np.clip(t_ * 6, 0, np.pi)) - vt * np.clip(t_ - .1, 0, None) - .07 * np.cos(2 * TAU * fr * t_ + 2 * fs) * np.clip(t_ * 2, 0, 1); lt = tumpuk(np.hypot(q[:, 0], q[:, 1])) + r_.uniform(0, .03); kena = np.argmax(z < lt) if (z < lt).any() else k.n - 1; T_ = max(kena, a + 1)
    q[:, 2] = np.where(f[:k.n] < kena, z, lt[kena]); st = 1 - np.exp(-np.clip(f[:k.n] - kena, 0, None) / 4.); q[:, :2] = np.where((f[:k.n] >= kena)[:, None], q[kena, :2] + np.outer(st, (q[kena, :2] - q[max(kena - 3, 0), :2]) * .8), q[:, :2]); w_ = np.clip((f[:k.n] - a) / (T_ - a), 0, 1); goy = Ro.from_rotvec(np.outer(np.cos(TAU * fr * t_ + fs) * .85 * np.clip(t_ * 2, 0, 1) * np.clip((T_ - f[:k.n]) / 6, 0, 1), [-np.sin(fs), np.cos(fs), .3])).as_matrix(); m_ = f[:k.n] >= a; k.p[b] = np.where(m_[:, None], q, k.p[b]); k.R[b] = np.where(m_[:, None, None], goy @ luncur(R0, R1, w_ ** .7), k.R[b])
zt_ = dict(TALI)
for i, b in enumerate(LEP):
    r_ = np.random.default_rng(3000 + i); z = O[b][2]; dk = min(PUT, key=lambda q: abs(zt_[q] - z)); a = int(PUT[dk] + 2 + r_.uniform(0, 20)); a = min(a, 124); jatuh(k, b, a, r_)
k.m[:, 0] = kunci(n, (0, 0), (24, 0), (33, 1), (45, .9), (60, 0), (167, 0)); k.m[:, 1] = kunci(n, (0, 0), (6, 0), (12, .5), (28, .1), (36, 1), (50, .7), (62, 0), (167, 0)); k.m[:, 2] = kunci(n, (0, 0), (27, 0), (39, 1), (53, .6), (63, 0), (167, 0)); k.m[:, 3] = kunci(n, (0, 0), (24, 0), (40, .8), (70, .5), (110, .3), (167, .3)); KLIP.append(k)
# ================= muncul: 3,7 detik, sekali. Kertas berserakan merayap berkumpul; ikatan atas ditarik ke atas, badan terangkat, lalu mengisi.
n = 111; k = Klip('muncul', n); f = np.arange(n); hd = kunci(n, (0, 1), (86, 1), (92, -.35), (97, .1), (104, 0), (110, 0)); P = sebar_(hd, bobot(0, 0, 0, 1, 2, 4, 7, 9, 30, 20)); M = sebar_(hd, bobot(0, 0, 0, 0, 1, 1, 2, 3, 12, 10)) + sebar_(getar(n, 6, 2) * kunci(n, (0, 0), (60, .2), (84, 1), (100, 0), (110, 0)), np.full(10, .5)); T = np.zeros((n, 10)); k.punggung(P, M, T); tegak = {b: (k.p[b].copy(), k.R[b].copy()) for b in SPN}
naik = kunci(n, (0, 0), (28, 0), (40, .12), (66, .93), (74, 1.02), (82, .985), (92, 1), (110, 1)); isi = sm(f, 68, 90); zp = np.stack([tegak[b][0][:, 2] for b in SPN], 1); puncak = .30 + (zp[:, -1] - .30) * naik; pr = np.zeros((n, 10)); z = puncak.copy()
for j in range(9, -1, -1): pr[:, j] = np.maximum(z, .035 + .024 * j); z = z - (zp[:, j] - (zp[:, j - 1] if j else 0)) * (.985 + .015 * isi)
r = np.random.default_rng(8); Rj = [Ro.from_rotvec(r.normal(0, 1, 3) * [1, 1, 0] * np.radians(16 + 4 * j)) for j in range(10)]
for j, b in enumerate(SPN):
    e = np.clip((zp[:, j] - pr[:, j]) / max(zp[:, j].max() - .035 - .024 * j, .01), 0, 1); q = tegak[b][0].copy(); q[:, :2] = q[:, :2] * (1 - e)[:, None] + geser[j] * .6 * e[:, None]; q[:, 2] = pr[:, j]; pt = eul(0, 0, -150 * (1 - sm(f, 34, 92)) * (.3 + .07 * j)); k.p[b] = q; k.R[b] = np.stack([Slerp([0, 1], Ro.concatenate([Ro.from_matrix(tegak[b][1][i]), Rj[j]]))(e[i]).as_matrix() for i in range(n)]) @ pt; kur = .46 + .54 * isi; dt_ = e > .5; m_ = sm(e, .25, .8); k.sk.update({KFN[j]: np.stack([kur * (1 - m_) + 1.35 * m_] * 2 + [(1 - m_) + .30 * m_], -1)})
k.daun(); e = np.maximum(sm(f, 74, 92), .001)
for b in ('wajah', 'mulut_luar1', 'mulut_luar2'): k.sk[b] = np.stack([e] * 3, -1)
for i, (q, _) in enumerate(TALI): # tali melingkar naik dari lantai lalu mencekik
    for s, nm in ((1, 'ki'), (-1, 'ka')): b = f'tali_{q}_{nm}'; a = 62 + 5 * i; e = sm(f, a - 26, a); p1 = k.p[b].copy(); p1[:, 2] = p1[:, 2] * e + .03 * (1 - e); p1[:, :2] = p1[:, :2] * e[:, None] + (np.array([0, .25]) + geser[i] * 1.5) * (1 - e)[:, None]; k.p[b] = p1; k.R[b] = luncur(Ro.from_euler('z', s * 6 + 40 * i, degrees=True), Ro.from_matrix(k.R[b][-1]), e) if True else 0; g = kunci(n, (0, 2.6), (a - 26, 2.6), (a, 1.7), (a + 5, .93), (a + 9, 1.), (110 if a + 9 < 110 else 111, 1.)); k.sk[b] = np.stack([g, g, 1 + 0 * g], -1)
for i in range(10): pass
xl0 = XM.copy()
for i in range(8): a = i / 8 * TAU + .3; ar = np.array([np.cos(a), np.sin(a), 0]); s0 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array([O[b] for b in JUN[i]]), axis=0), axis=-1))]); xl0[i] = ar * (.10 + s0[:, None]) + [0, 0, .03]
X, _ = simulasi(k, JUN, None, x0=xl0, v=0., gesek=.5, badan_=False, kaku=.02); X = X.copy(); pakai_rantai(k, JUN, X); ekor(k, .0)
# Sayap: rebah melingkar di lantai, lalu terangkat dan membelit.
sayap_buka(k, np.stack([1.5 + 0 * f] * 3, 1)); tuj = np.stack([np.stack([k.p[b] for b in r_] + [k.titik_ikat(r_[2], UJS[i])], 1) for i, r_ in enumerate(SAY)], 1); aw = np.zeros((8, 4, 3))
for i in range(8): a = (i + .5) / 8 * TAU; ar = np.array([np.cos(a), np.sin(a), 0]); aw[i] = ar * (.18 + .30 * np.arange(4))[:, None] + [0, 0, .035 + .01 * i]
e = np.stack([sm(f, 50 + 3 * (i % 4) + 2 * 0, 84 + 2 * (i % 4)) for i in range(8)], 1)[:, :, None, None]; sp = np.stack([sm(f, 38, 60)] * 8, 1)[:, :, None, None]; buk = tuj + (tuj - np.stack([tuj[:, :, :1]] * 1, 0)[0]) * 0; tengah = np.stack([np.stack([k.p[IND[r_[0]]]] * 4, 1) for r_ in SAY], 1); lebar_s = tuj + (tuj - tengah) * [1.6, 1.6, 0] * np.sin(np.pi * e); Xs = aw[None] * (1 - e) + lebar_s * e; pakai_rantai(k, SAY, Xs, UJS, rebah=True)
for i, r_ in enumerate(SAY): # akhir persis sama dengan pose membelit
    w_ = sm(f, 84 + 2 * (i % 4), 92 + 2 * (i % 4)); 
    for b in r_: A = Klip('x', n); A.R, A.p = dict(k.R), dict(k.p)
sim = Klip('y', n); sim.R, sim.p = dict(k.R), dict(k.p); sayap_buka(sim, np.stack([1.5 + 0 * f] * 3, 1))
for i, r_ in enumerate(SAY):
    w_ = sm(f, 80, 96)
    for b in r_: k.p[b] = k.p[b] * (1 - w_)[:, None] + sim.p[b] * w_[:, None]; k.R[b] = np.stack([Slerp([0, 1], Ro.from_matrix(np.stack([k.R[b][j], sim.R[b][j]])))(w_[j]).as_matrix() for j in range(n)])
for i, b in enumerate(LEP): # merayap di lantai, menanjak di badan
    r_ = np.random.default_rng(6000 + i); k.pasang(b); ph, Rh = k.p[b].copy(), k.R[b].copy(); a = r_.uniform(0, TAU); rj = r_.uniform(.7, 3.1); R1, t = datar(b, r_); m0 = r_.uniform(4, 30); m1 = m0 + r_.uniform(20, 34) ; m2 = min(m1 + r_.uniform(14, 26), 92); m2 = max(m2, 64 + O[b][2] * 9); s1 = sm(f, m0, m1) ** 1.3; s2 = sm(f, m1 - 4, m2); lk = a + 1.5 * s1 * (1 if i % 2 else -1); rr = rj * (1 - s1) + .26 * s1; q = np.stack([rr * np.cos(lk), rr * np.sin(lk), .018 + .03 * r_.random() + .035 * np.abs(np.sin(f * .55 + i)) * np.sin(np.pi * s1)], -1); thr = np.arctan2(ph[:, 1], ph[:, 0]); q2 = q * (1 - s2)[:, None] + ph * s2[:, None]; pj = np.hypot(q2[:, 0], q2[:, 1]); q2[:, :2] *= (1 + .30 * np.sin(np.pi * s2) * .5 / np.maximum(pj, .2))[:, None]; k.p[b] = q2; R1 = Ro.from_euler('z', a * 57.3) * R1 if False else R1; gy = Ro.from_rotvec(np.outer(np.sin(f * .55 + i) * .30 * np.sin(np.pi * s1), [np.sin(a), np.cos(a), 0])).as_matrix(); k.R[b] = gy @ np.stack([Slerp([0, 1], Ro.concatenate([R1, Ro.from_matrix(Rh[j])]))(s2[j]).as_matrix() for j in range(n)])
k.m[:, 3] = kunci(n, (0, .3), (70, .3), (84, .1), (92, .75), (100, .2), (110, 0)); k.m[:, 0] = kunci(n, (0, 0), (84, 0), (92, .9), (104, .1), (110, 0)); k.m[:, 1] = kunci(n, (0, 0), (86, 0), (94, .8), (106, .1), (110, 0)); k.m[:, 2] = kunci(n, (0, 0), (88, 0), (95, .9), (108, 0), (110, 0)); KLIP.append(k)
# ================= Tambalkan
g = glb.Glb(K + 'tmp/daftar_polos.glb'); G = {}
for n_, f_ in (('daftar_kertas', 'daftar'), ('daftar_mulut', 'daftar_mulut'), ('daftar_tali', 'daftar_tali'), ('daftar_alat', 'daftar_alat')): t = [g.gambar(K + f'tek/{f_}_{j}.png', f'{f_}_{j}', 94 if j == 'normal' else 91) for j in ('warna', 'normal', 'orm')]; g.bahan(n_, *t, logam=1. if n_ == 'daftar_alat' else 0., dua=n_ == 'daftar_kertas')
for k in KLIP:
    D, m = k.data(), np.clip(k.m, 0, 1.4)
    if k.nama in ('melayang', 'mendengar'): tt = lambda a: None if a is None else np.concatenate([a, a[:1]]); D = {b: tuple(map(tt, v)) for b, v in D.items()}; m = tt(m) # bingkai penutup = bingkai awal
    g.animasi(k.nama, FPS, D, m, 'muka')
os.makedirs(K + '../../../game/aset/makhluk', exist_ok=True); g.simpan(K + '../../../game/aset/makhluk/daftar.glb'); print('daftar.glb', round(os.path.getsize(K + '../../../game/aset/makhluk/daftar.glb') / 1e6, 1), 'MB', [(k.nama, k.n) for k in KLIP])
