"""Bentuk DAFTAR (python biasa): kafan dari lembar absen, tali, sayap, juntai, ekor, rongga berlapis, mulut. Simpan tmp/daftar.npz.
Koordinat Blender: muka ke -Y, Z ke atas, meter. Pose ikat tegak lurus; bungkuk dan miring dikerjakan di klip."""
import numpy as np, os, sys
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates, gaussian_filter1d
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); rng = np.random.default_rng(23); TAU = 2 * np.pi
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); rad = np.radians
_G = rng.normal(size=(64, 64))
def nz(x, y, k=1., okt=3): # derau halus berulang, x dan y bebas satuan
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); bt = x.shape; x, y = np.atleast_1d(x), np.atleast_1d(y); o = 0; a = 1.
    for i in range(okt): o = o + a * map_coordinates(_G, [x * k * 2 ** i % 64, (y * k * 2 ** i + 17.3 * i) % 64], order=1, mode='grid-wrap'); a *= .5
    return (o / 1.3).reshape(bt)
# ---------- Bentuk kafan
TALI = [('lutut', .74), ('pinggang', 1.40), ('dada', 1.77), ('leher', 2.285), ('ujung', 2.765)]
_T = [(0, .34, .30), (.10, .215, .205), (.25, .160, .155), (.48, .147, .145), (.66, .138, .133), (.74, .122, .117), (.82, .142, .136), (1.0, .168, .155), (1.2, .188, .165), (1.32, .188, .156), (1.40, .170, .140), (1.48, .190, .153), (1.60, .208, .165), (1.70, .219, .167), (1.77, .211, .157), (1.84, .229, .167), (1.96, .245, .171), (2.07, .250, .162), (2.15, .200, .140), (2.22, .126, .108), (2.285, .078, .076), (2.35, .106, .108), (2.45, .148, .155), (2.56, .157, .172), (2.67, .113, .132), (2.73, .058, .062), (2.765, .034, .034), (2.80, .046, .044), (2.86, .058, .052), (2.93, .064, .056), (3.0, .062, .054)]
ZS, AS, BS = zip(*_T)
CX = PchipInterpolator([0, .7, 1.3, 1.9, 2.3, 2.6, 2.76, 3.0], [0, .012, -.018, .010, .0, .006, .0, -.115]); CY = PchipInterpolator([0, .7, 1.3, 1.9, 2.1, 2.3, 2.6, 2.76, 3.0], [0, -.02, .03, .045, .040, .012, -.012, .0, .125]); _a, _b = PchipInterpolator(ZS, AS), PchipInterpolator(ZS, BS)
sel = lambda a, b: (a - b + np.pi) % TAU - np.pi
def halus(th, z): # jari-jari tanpa lipatan
    a, b = _a(z), _b(z); p = 2.25; s, c = np.abs(np.sin(th)), np.abs(np.cos(th)); r = (np.power(s / a, p) + np.power(c / b, p)) ** (-1 / p)
    for sd in (1, -1):
        d = np.abs(sel(th, rad(84 * sd))); r = r + .027 * np.exp(-(d / .36) ** 2 - ((z - 1.60 - .03 * sd) / .105) ** 2) + .015 * np.exp(-(d / .34) ** 2) * sm(z, 1.55, 1.7) * (1 - sm(z, 1.98, 2.10)) # siku dan lengan atas
        t = np.clip(1 - np.abs(sel(th, 0)) / rad(80), 0, 1); r = r + .022 * np.exp(-((z - (1.62 + .16 * t + .02 * sd)) / .038) ** 2) * sm(t, 0, .25) * (np.sin(th) * sd > -.15) # lengan bersedekap
        r = r + .020 * np.exp(-(np.abs(sel(th, rad(24 * sd))) / .30) ** 2 - ((z - .90 - .02 * sd) / .07) ** 2) + .014 * np.exp(-(np.abs(sel(th, rad(90 * sd))) / .3) ** 2 - ((z - 2.07) / .05) ** 2)
    return r
def lipat(th, z): # lipatan yang terkumpul di ikatan, dan alur panjang di antaranya
    x = th / TAU * 64; A = 0
    for _, zt in TALI: w = np.where(z > zt, .13, .16); A = A + .21 * np.exp(-(np.abs(z - zt) / w) ** 1.25) * sm(np.abs(z - zt), .000, .03)
    n1 = np.abs(np.sin(11 * th + 1.7 * nz(x * .35, z * 2.2) + 2.0 * np.sin(z * 5))) ** .75 - .62; n2 = np.sin(5 * th + 2.2 * nz(x * .12, z * 1.1 + 9) + z * 2.4); r = halus(th, z)
    return r * (A * n1 * (1.25 + .5 * nz(x * .5, z + 3)) + .055 * n2 * (1 - np.clip(A * 4, 0, 1)) + .022 * nz(x * .4, z * 3 + 30))
def titik(th, z, d=0., k=1.):
    r = halus(th, z) + lipat(th, z) * k + d; return np.stack(np.broadcast_arrays(CX(z) + r * np.sin(th), CY(z) - r * np.cos(th), z), -1)
def cekik(z): # tebal tumpukan lembar mengecil di bawah tali
    q = 1.
    for _, zt in TALI: q = q - .82 * np.exp(-((z - zt) / .038) ** 2)
    return q
# ---------- Tulang
Z_ = [.04, .42, .76, 1.08, 1.40, 1.68, 1.92, 2.12]; SP = [(f'batang{i + 1}', z) for i, z in enumerate(Z_)] + [('kepala', 2.31), ('ujung', 2.765)]
TL = {'akar': ((0, 0, 0), None)}; ind = 'akar'
for n, z in SP: TL[n] = ((float(CX(z)), float(CY(z)), z), ind); ind = n
NSP = [n for n, _ in SP]
KF = [n.replace('batang', 'kafan') if n.startswith('batang') else 'kafan_' + n for n in NSP]
for n, k in zip(NSP, KF): TL[k] = (TL[n][0], n)
TL['wajah'] = ((float(CX(2.525)), float(CY(2.525)), 2.525), 'kepala')
ZT = np.array([(a + b) / 2 for a, b in zip([z for _, z in SP], [z for _, z in SP][1:] + [3.02])])
def wsp(z): # bobot tulang punggung menurut tinggi
    z = np.asarray(z, float); W = np.stack([np.interp(z, ZT, np.eye(len(ZT))[i]) for i in range(len(ZT))], -1); return {n: W[..., i] for i, n in enumerate(KF)}
def induk_z(z): return NSP[int(np.clip(np.searchsorted([q for _, q in SP], z) - 1, 0, len(SP) - 1))]
# ---------- Penampung jala
MAT = {'kertas': 0, 'tali': 1, 'alat': 2, 'mulut': 3}
class Jala:
    def __init__(s): s.V, s.F, s.UV, s.L, s.C, s.M, s.W, s.n, s.D = [], [], [], [], [], [], [], 0, {}
    def kisi(s, P, uv, L=None, C=(1, .3, .5, 1), w=None, mat='kertas', luar=None, delta=None, balik=None):
        """P (m,n,3); uv (m,n,2) v ke bawah; L koordinat lembar 0..1; C (AO, kotor, acak, tipis); w {tulang: (m,n)}; luar = arah muka."""
        m, n = P.shape[:2]; i = np.arange(m * n).reshape(m, n); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); Q = P.reshape(-1, 3)
        if balik is None and luar is not None: q = Q[f]; nr = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); a = luar if np.ndim(luar) == 1 else np.asarray(luar).reshape(-1, 3)[f[:, 0]]; balik = (nr * a).sum(-1).sum() < 0
        if balik: f = f[:, ::-1]
        s.tambah(Q, f, uv.reshape(-1, 2), None if L is None else L.reshape(-1, 2), C, w, mat, delta)
    def tambah(s, Q, f, uv, L, C, w, mat, delta=None):
        C = list(C); C[2] = (np.floor(np.clip(np.asarray(C[2], float), 0, .999) * 8) + .10 + .80 * (1. if np.ndim(C[0]) == 0 and C[0] == .12 else tumpah(np.asarray(Q)) if mat != 'mulut' else 0)) / 8 # acak per lembar (3 bit) + tinta tumpah; Godot menyimpan warna titik 8 bit, jadi sisakan jarak di batasnya
        k = len(Q); s.V.append(Q); s.F.append(np.asarray(f) + s.n); s.UV.append(uv); s.L.append(np.full((k, 2), .5) if L is None else L); s.C.append(np.stack([np.broadcast_to(np.asarray(c, float).reshape(-1) if np.ndim(c) else c, k) for c in C], -1)); s.M.append(np.full(len(f), MAT[mat])); s.W.append({a: np.broadcast_to(np.asarray(b, float).reshape(-1) if np.ndim(b) else b, k) for a, b in w.items()})
        for a, b in (delta or {}).items(): s.D.setdefault(a, []).append((s.n, b.reshape(-1, 3)))
        s.n += k
    def jadi(s):
        V = np.concatenate(s.V); W = np.zeros((s.n, len(NM))); o = 0
        for w, v in zip(s.W, s.V):
            for a, b in w.items(): W[o:o + len(v), NM.index(a)] = b
            o += len(v)
        u = np.argsort(-W, 1)[:, :4]; T = np.take_along_axis(W, u, 1); T[T < .01] = 0; T /= T.sum(1, keepdims=True); D = {}
        for a, l in s.D.items():
            q = np.zeros_like(V)
            for i, b in l: q[i:i + len(b)] += b
            D['D_' + a] = q
        return dict(V=V, F=np.concatenate(s.F), UV=np.concatenate(s.UV), L=np.concatenate(s.L), C=np.concatenate(s.C), M=np.concatenate(s.M), WI=u, WT=T, **D)
badan, muka = Jala(), Jala(); NM = []
# ---------- Rongga muka
OC = (2.525, .122, .168) # tinggi pusat, setengah lebar, setengah tinggi bukaan
def elips(P): return (P[..., 0] - CX(OC[0])) / OC[1], (P[..., 2] - OC[0]) / OC[2]
def lebar(P): # geseran blendshape 'rongga'
    ex, ez = elips(P); e = np.hypot(ex, ez) + 1e-6; depan = sm(-(P[..., 1] - .02), -.10, .04); f = np.where(e < 1, sm(e, .0, .9), np.exp(-((e - 1) / .75) ** 2)) * depan; bw = sm(-ez / e, 0, .8)
    return np.stack([ex / e * (.050 - .012 * bw) * f, -.020 * f * depan, ez / e * f * (.045 + .050 * bw)], -1)
def bibir_rongga(P, sisip=.0): # titik lembar yang masuk ke bukaan ditarik ke tepi dan digulung ke dalam
    ex, ez = elips(P); e = np.hypot(ex, ez) + 1e-6; a = np.arctan2(ez, ex); lim = 1.02 + .10 * nz(a * 5, a * 2 + 3) + sisip; m = (e < lim) & (P[..., 1] < .02); Q = P.copy(); k = lim / e; Q[..., 0] = np.where(m, CX(OC[0]) + ex * k * OC[1], P[..., 0]); Q[..., 2] = np.where(m, OC[0] + ez * k * OC[2], P[..., 2]); Q[..., 1] = np.where(m, P[..., 1] + np.minimum((lim - e), .5) * .11, P[..., 1]); return Q, m
def tumpah(P): # tinta hitam yang meluap dari rongga lalu mengalir di dada; anak-anak alirannya makin tipis ke bawah
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; dp = sm(-y, .0, .06); j = np.zeros(x.shape)
    for x0, lb, bw, k, f in ((.0, .055, .72, 1., 0.), (-.060, .026, 1.15, .95, 1.3), (.048, .030, .98, .95, 2.1), (.092, .016, 1.48, .8, 4.), (-.112, .017, 1.62, .8, .4), (.012, .022, .34, .85, 5.)):
        xc = x0 * (1 + .55 * sm(-z, -2.3, -1.6)) + .016 * np.sin(z * 9 + f) + .008 * np.sin(z * 23 + f * 2); w = lb * (.35 + .65 * sm(z, bw, 2.35)); j = np.maximum(j, k * np.exp(-((x - xc) / w) ** 2) * sm(z, bw - .02, bw + .22) * sm(-z, -2.47, -2.38))
    ex, ez = elips(P); e = np.hypot(ex, ez); return np.clip(np.maximum(j, .95 * np.exp(-(np.clip(np.abs(e - 1.0) - .03, 0, 9) / .16) ** 2) * sm(-ez, -.2, .55)) * dp, 0, 1)
KEP = 2.33 # di atas ini masuk jala muka (punya blendshape)
def taruh(P, uv, L, C, w, luar, **k):
    z = P[..., 2]
    if z.mean() > KEP: q, _ = bibir_rongga(P, k.pop('sisip', 0)); muka.kisi(q, uv, L, C, w, luar=luar, delta={'rongga': lebar(q)}, **k)
    else: badan.kisi(P, uv, L, C, w, luar=luar, **k)
def sel_uv(k, s, t): return np.stack([(k % 3 + s) / 3, (k // 3 % 2 + t) / 2], -1)
def kotor(P): # kotoran besar: basah di bawah, tinta di sekitar rongga dan ikatan
    z = P[..., 2]; x = P[..., 0] * 9; y = P[..., 1] * 9; q = .08 + .70 * sm(-z, -.55, -.02) + .20 * np.clip(nz(x + 5, z * 5 + y), 0, 2) * .7
    for _, zt in TALI: q = q + .35 * np.exp(-((z - zt + .02) / .035) ** 2)
    ex, ez = elips(P); e = np.hypot(ex, ez); q = q + (P[..., 1] < .03) * (.60 * np.exp(-(np.clip(e - 1, 0, 9) / .22) ** 2) + .50 * np.exp(-(ex / .55) ** 2) * sm(-z, -2.36, -2.2) * sm(z, 1.2, 2.2)); return np.clip(q, 0, 1)
# ---------- 1. Lapis dasar (lembar dijahit menjadi kain), berongga di belakang belahan depan
nt = 88; zz = np.unique(np.concatenate([np.linspace(.02, 2.93, 58)] + [zt + np.array([-.055, -.030, -.012, .012, .030, .055]) for _, zt in TALI])); th = np.linspace(-np.pi, np.pi, nt + 1); Tg, Zg = np.meshgrid(th, zz); P = titik(Tg, Zg)
u = (Tg / TAU + .5) * 5; v = Zg / .40; uv = np.stack([u / 3, -v / 2], -1); C = [1, kotor(P), .37, .15]
for a, b, J in ((0, np.searchsorted(zz, KEP), badan), (np.searchsorted(zz, KEP), len(zz) - 1, muka)):
    q = P[a:b + 1]; e = np.hypot(*elips(q)); lub = (e < .98) & (q[..., 1] < .03); ff = np.arange(q.shape[0] * q.shape[1]).reshape(q.shape[:2]); f = np.stack([ff[:-1, :-1], ff[:-1, 1:], ff[1:, 1:], ff[1:, :-1]], -1).reshape(-1, 4)
    if J is muka: f = f[~lub.reshape(-1)[f].all(1)]; q, _ = bibir_rongga(q)
    else: bel = (np.abs(Tg[a:b + 1]) < rad(13)) & (Zg[a:b + 1] > .92) & (Zg[a:b + 1] < 1.98); f = f[~bel.reshape(-1)[f].all(1)] # belahan depan: di dalamnya kosong
    J.tambah(q.reshape(-1, 3), f, uv[a:b + 1].reshape(-1, 2), None, [1, C[1][a:b + 1], .37, .15], {n: w for n, w in wsp(Zg[a:b + 1]).items()}, 'kertas', {'rongga': lebar(q)} if J is muka else None)
# ---------- 2. Lembar yang menempel di badan
def lembar(th0, z0, rot, w, h, nu, nv, dasar, angkat, ikal, bag=(0, 1, 0, 1), k=None, wfun=None, rap=.55, tipis=.75, gel=.006, sisip=0.):
    s = np.linspace(0, 1, nu + 1); t = np.linspace(0, 1, nv + 1); S, T = np.meshgrid(s, t); a, b = (S - .5) * w, (T - .5) * h; c, d = np.cos(rot), np.sin(rot); x, y = a * c - b * d, a * d + b * c; f = rng.uniform(0, 6, 4)
    r0 = halus(np.array(th0), np.array(np.clip(z0, .05, 2.95))); TH = th0 + x / max(float(r0), .085); Z = np.clip(z0 - y, .012, 2.99); lo = np.where(y > 0, 1, .25) if abs(rot) > 1.2 else 1
    angkat = angkat * .75; D = dasar + angkat * T ** 2.3 * lo + ikal * (np.abs(2 * S - 1) ** 3 * T ** 3 + .5 * np.abs(2 * S - 1) ** 5) + gel * (np.sin(S * 5 + f[0]) * np.sin(T * 4 + f[1]) + .7 * np.sin(S * 11 + T * 5 + f[2]) * T); P = titik(TH, Z, D * cekik(Z), rap); k = rng.integers(6) if k is None else k
    uv = sel_uv(k, bag[0] + (bag[1] - bag[0]) * S, bag[2] + (bag[3] - bag[2]) * T); arah = np.stack([np.sin(TH), -np.cos(TH), 0 * TH], -1); W = wsp(np.where(np.abs(Z - z0) < 9, Z * .75 + z0 * .25, z0)) if wfun is None else wfun(S, T, P); taruh(P, uv, np.stack([S, T], -1), [1, kotor(P), rng.random(), tipis], W, arah, sisip=sisip) if z0 > KEP else badan.kisi(P, uv, np.stack([S, T], -1), [1, kotor(P), rng.random(), tipis], W, luar=arah)
def sebar(jarak_z, jarak_x, z0=.12, z1=2.70):
    z = z0; b = 0
    while z < z1:
        kel = TAU * float((_a(z) + _b(z)) / 2); n = max(3, round(kel / jarak_x))
        for i in range(n): yield (i + .5 * (b % 2) + rng.normal(0, .16)) / n * TAU - np.pi, z + rng.normal(0, .03)
        z += jarak_z; b += 1
LB, TG = .245, .35; hitung = 0
di_muka = lambda th, z, m=1.0: abs(sel(th, 0)) < 1.35 and np.hypot(halus(np.array(th), np.array(z)) * np.sin(th) / OC[1], (z - OC[0]) / OC[2]) < m
for t0, z0 in sebar(.36, .34):
    if di_muka(t0, z0, .95): continue
    kc = .72 if z0 > 2.2 else 1.; lembar(t0, z0, rng.normal(0, .16) + (np.pi if rng.random() < .15 else 0), LB * kc * rng.uniform(.92, 1.08), TG * kc, 5, 6, .005 + .005 * rng.random(), rng.uniform(.002, .012), rng.uniform(0, .010), rap=.9); hitung += 1
print('lembar dalam', hitung)
for t0, z0 in sebar(.26, .42, .18, 2.72): # sobekan kecil dan serpih
    if di_muka(t0, z0, .9): continue
    w, h = rng.uniform(.05, .15), rng.uniform(.07, .20); s0, t_ = rng.uniform(0, 1 - w / LB * .9), rng.uniform(0, 1 - h / TG * .95); lembar(t0, z0, rng.normal(0, .5), w, h, 2, 3, .012 + .008 * rng.random(), rng.uniform(.006, .045), rng.uniform(0, .02), (s0, s0 + w / LB * .9, t_, t_ + h / TG * .95), gel=.004)
# ---------- 3. Lembar lepas: satu tulang masing-masing
LEPAS = []
cal = [(t, z) for t, z in sebar(.175, .25, .30, 2.70) if not di_muka(t, z, 1.25)]; rng.shuffle(cal)
for t0, z0 in cal[:76]:
    n = f'lepas{len(LEPAS) + 1}'; q = titik(np.array(t0), np.array(z0), .02, .5); TL[n] = (tuple(float(x) for x in q), induk_z(z0)); LEPAS.append(n); kc = .75 if z0 > 2.2 else 1.; I = induk_z(z0)
    lembar(t0, z0, rng.normal(0, .24), LB * kc * rng.uniform(.85, 1.1), TG * kc * rng.uniform(.8, 1.05), 4, 5, .013 + .006 * rng.random(), rng.uniform(.006, .040), rng.uniform(.0, .030), wfun=lambda S, T, P, n=n: {n: 1.}, tipis=1., rap=.75, sisip=.12)
print('lepas', len(LEPAS))
# ---------- 4. Sayap: dua belah kafan luar, 4 baris x 3 ruas tiap sisi
SAYAP = []
for sd, nm in ((1, 'ki'), (-1, 'ka')):
    for b, (z1, z0) in enumerate(((2.12, 1.66), (1.74, 1.30), (1.37, 1.00), (1.08, .60))):
        zm = (z0 + z1) / 2; ts = [158, 108, 56, 4 - 6 * sd]; I = induk_z(zm); jn = []
        for r in range(3): n = f'sayap_{nm}{b + 1}_{r + 1}'; q = titik(np.array(rad(ts[r]) * sd), np.array(zm), .02, .3); TL[n] = (tuple(float(x) for x in q), I); I = n; jn.append(n); SAYAP.append(n)
        def wf(U, jn=jn, sd=sd, ts=ts, zm=zm): # U 0 (belakang) .. 1 (depan)
            m = np.array([1 / 6, .5, 5 / 6]); W = np.stack([np.interp(U, m, np.eye(3)[i]) for i in range(3)], -1); akar_ = 1 - sm(U, .0, .10); D = {n: W[..., i] * (1 - akar_) for i, n in enumerate(jn)}; D[induk_z(zm)] = akar_; return D
        U, T = np.meshgrid(np.linspace(0, 1, 19), np.linspace(0, 1, 7)); TH = rad(ts[0] + (ts[3] - ts[0]) * U) * sd; Z = z1 + (z0 - z1) * T + .018 * nz(U * 9 + b * 7, U * 3 + sd * 5) * (T > .5) + .03 * np.sin(U * 4 + b) * T; D = .017 + .006 * b % .01 + .030 * T ** 2 + .010 * np.sin(U * 17 + b * 2) * T + .006 * U; P = titik(TH, Z, D * cekik(Z), .95)
        nk = 3; ku = U * nk; k = (np.floor(np.clip(ku, 0, nk - 1e-6)).astype(int) * 2 + b) # tiga lembar dijahit berdampingan
        uv = np.stack([(ku + b) / 3, (b % 2 + .02 + .96 * T) / 2], -1); badan.kisi(P, uv, np.stack([.5 + 0 * U, np.clip(T, .5, 1)], -1), [1, kotor(P), .2 + .1 * b, .9], wf(U), luar=np.stack([np.sin(TH), -np.cos(TH), 0 * TH], -1))
        for j in range(3): # lembar tambahan di atasnya
            u0, z_ = (j + rng.uniform(.2, .8)) / 3, zm + rng.uniform(-.10, .06); span = halus(np.array(rad(ts[1]) * sd), np.array(zm)) * rad(abs(ts[0] - ts[3])); w, h = LB * rng.uniform(.8, 1.05), TG * rng.uniform(.7, 1.); lembar(rad(ts[0] + (ts[3] - ts[0]) * u0) * sd, z_, rng.normal(0, .2), w, h, 4, 5, .026 + .01 * rng.random(), rng.uniform(.004, .035), rng.uniform(0, .025), wfun=lambda S, T, P, u0=u0, sd=sd, w=w, wf=wf, span=span: wf(np.clip(u0 - (S - .5) * w / float(span) * sd, 0, 1)), tipis=1., rap=.85)
# ---------- 5. Juntai: rantai lembar dari bahu sampai terseret di lantai
def pita(jalur, sisi, lebar_, nama, nrm, w, kotor_=None, acak=None, tipis=1., per=.33, nu=3, delta=None, J=None, ragam=True):
    """jalur (n,3), sisi (n,3) satuan; lembar-lembar berurutan yang saling menindih sedikit."""
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(jalur, axis=0), axis=1))]); pj = s[-1]; nb = max(1, round(pj / per)); J = J or badan
    for b in range(nb):
        t = np.linspace(max(0, b / nb - .02), min(1, (b + 1) / nb + .02), 7) * pj; S, T = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, 7)); at = lambda A: np.stack([np.interp(t, s, A[:, i]) for i in range(A.shape[1])], -1)[:, None]; g = rng.normal(0, .02); lb = lebar_(t / pj)[:, None] if callable(lebar_) else lebar_; f = rng.uniform(0, 6, 3)
        P = at(jalur) + at(sisi) * ((S - .5) * lb + g + rng.normal(0, .02) * (T - .5))[..., None] + at(nrm) * (.005 * (b % 2) + .012 * np.sin(S * 5 + f[0] + T * 3) + .020 * np.abs(2 * S - 1) ** 2 * np.sin(T * 4 + f[1]) + .006 * np.sin(S * 9 + T * 11 + f[2]))[..., None]; P[..., 2] = np.maximum(P[..., 2], .006 + .004 * rng.random()); k = rng.integers(6); bl = rng.random() < .3 and ragam
        J.kisi(P, sel_uv(k, S, 1 - T if bl else T), np.stack([S, T], -1), [1, kotor(P) if kotor_ is None else kotor_, rng.random(), tipis], w(t / pj, S, T), luar=np.broadcast_to(at(nrm), P.shape))
JUNTAI = []; DEF = [(88, 1.76, 2.45, .19), (-96, 1.76, 2.75, .21), (146, 1.76, 2.95, .23), (-150, 1.39, 2.35, .22), (36, 1.39, 1.75, .15), (-52, 1.39, 2.05, .17), (178, 2.275, 3.45, .24), (-24, .735, 1.15, .14)]
for i, (td, zt, pj, lb) in enumerate(DEF):
    t = rad(td); zs = np.linspace(zt, .10, 40); lengk = titik(np.full(40, t) + .10 * np.sin(zs * 3 + i), zs, .012 + .050 * sm(-zs, -zt, -zt + .30) + .02 * np.sin(zs * 7 + i) * sm(-zs, -zt + .1, -zt + .5), .25); arah = np.array([np.sin(t) * .8, -np.cos(t) * .55 + .75, 0]); arah /= np.linalg.norm(arah); n = 26; sisa = max(.25, pj - zt); lt = lengk[-1] + arah * np.linspace(.05, sisa, n)[:, None]; lt[:, 2] = .10 * np.exp(-np.linspace(0, 5, n)) + .012; lt[:, 0] += .05 * np.sin(np.linspace(0, 5, n) + i); jl = np.concatenate([lengk, lt])
    for _ in range(6): jl[1:-1] = jl[1:-1] * .5 + (jl[:-2] + jl[2:]) * .25
    tg = np.gradient(jl, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); luar = np.stack([np.full(len(jl), np.sin(t)), np.full(len(jl), -np.cos(t)), np.zeros(len(jl))], -1); luar[40:] = luar[40:] * .0 + [0, 0, 1]; luar = gaussian_filter1d(luar, 3, axis=0); si = np.cross(tg, luar); si /= np.linalg.norm(si, axis=1, keepdims=True); nr = np.cross(si, tg); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(jl, axis=0), axis=1))]); pu = (.55 * np.sin(s * 3.1 + i * 2) + .30 * np.sin(s * 7 + i)) * sm(s, .05, .5); si, nr = si * np.cos(pu)[:, None] + nr * np.sin(pu)[:, None], nr * np.cos(pu)[:, None] - si * np.sin(pu)[:, None]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(jl, axis=0), axis=1))]); s /= s[-1]; NR = 5; nm = []; I = induk_z(zt)
    for r in range(NR): q = [np.interp(r / NR, s, jl[:, c]) for c in range(3)]; n_ = f'lembar{i + 1}_{r + 1}'; TL[n_] = (tuple(map(float, q)), I); I = n_; nm.append(n_)
    TL[f'_ujung_lembar{i + 1}'] = (tuple(map(float, jl[-1])), I); JUNTAI.append(nm)
    def wj(tt, S, T, nm=nm, zt=zt): m = (np.arange(NR) + .5) / NR; W = np.stack([np.interp(tt, m, np.eye(NR)[r]) for r in range(NR)], -1); a = (1 - sm(tt, 0, .04)); D = {n: np.repeat((W[:, r] * (1 - a))[:, None], S.shape[1], 1) for r, n in enumerate(nm)}; D[induk_z(zt)] = np.repeat(a[:, None], S.shape[1], 1); return D
    pita(jl, si, lambda x, lb=lb, i=i: lb * (1 - .45 * x ** 3) * (.72 + .28 * sm(x, 0, .12) + .16 * np.sin(x * 17 + i * 3)), f'lembar{i + 1}', nr, wj)
# ---------- 6. Rok di kaki dan ekor gaun
def wrok(P): d = sm(np.hypot(P[..., 0], P[..., 1]), .30, .62); return {'kafan1': 1 - d, 'akar': d}
for i in range(34):
    a = (i + rng.uniform(-.3, .3)) / 34 * TAU; n = 7; S, T = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 1, n)); pj = rng.uniform(.30, .46); mul = rng.uniform(.10, .26); lb = LB * rng.uniform(.8, 1.1); d = T * pj; tegak = np.clip(mul - d, 0, None); f = rng.uniform(0, 6, 2); r = np.interp(d, [0, mul, 9], [0, .03, .03 + 9 - mul]); base = halus(np.array(a), np.array(.18)); R_ = base + .022 + r + .018 * rng.random(); an = a + (S - .5) * lb / np.maximum(R_, .2); P = np.stack([R_ * np.sin(an), -R_ * np.cos(an), tegak + .010 + .012 * rng.random() + .035 * np.abs(np.sin(S * 4 + f[0])) * np.exp(-((d - mul - .05) / .08) ** 2) + .016 * np.abs(2 * S - 1) ** 2 * T * rng.random()], -1); badan.kisi(P, sel_uv(rng.integers(6), S, T), np.stack([S, T], -1), [1, np.clip(kotor(P) + .1, 0, 1), rng.random(), .9], wrok(P), luar=np.stack([np.sin(an), -np.cos(an), .8 + 0 * an], -1))
EK = [.24, .72, 1.22, 1.74, 2.28, 2.84]; I = 'akar'; NE = []
for i, y in enumerate(EK): n = f'ekor{i + 1}'; TL[n] = ((0., y, .02), I); I = n; NE.append(n)
TL['_ujung_ekor'] = ((0., 3.4, .02), I); YM = np.array([(a + b) / 2 for a, b in zip(EK, EK[1:] + [3.4])])
def wekor(P): y = P[..., 1]; W = np.stack([np.interp(y, YM, np.eye(6)[i]) for i in range(6)], -1); a = 1 - sm(y, .10, .34); D = {n: W[..., i] * (1 - a) for i, n in enumerate(NE)}; D['akar'] = a; return D
for lap in range(3):
    y = .30
    while y < 3.15:
        hw = (.34 + .10 * np.sin(y * 2.2) - .05 * lap) * (1 if y < 2.3 else 1 - (y - 2.3) / 1.6); n = max(1, round(2 * hw / .23))
        for i in range(n):
            x0 = (i + .5) / n * 2 * hw - hw + rng.normal(0, .03); y0 = y + rng.normal(0, .06); rt = rng.normal(0, .35) + (np.pi if rng.random() < .3 else 0); S, T = np.meshgrid(np.linspace(0, 1, 5), np.linspace(0, 1, 6)); a, b = (S - .5) * LB, (T - .5) * TG; X, Y = x0 + a * np.cos(rt) - b * np.sin(rt), y0 + a * np.sin(rt) + b * np.cos(rt); f = rng.uniform(0, 6, 3); tp = (np.abs(2 * S - 1) * np.abs(2 * T - 1)) ** 2
            Z = .008 + .009 * lap + .006 * rng.random() + .020 * np.clip(np.sin(Y * 8 + f[0] * .3 + X * 3) + .3 * nz(X * 9, Y * 9), 0, 2) * (1 - .3 * lap) + tp * rng.uniform(0, .05) + .006 * (1 + np.sin(S * 7 + f[1]) * np.sin(T * 6 + f[2])); P = np.stack([X, Y, Z], -1); badan.kisi(P, sel_uv(rng.integers(6), S, T), np.stack([S, T], -1), [1, np.clip(.50 + .3 * nz(X * 4, Y * 4), .25, 1), rng.random(), .8], wekor(P), luar=np.array([0, 0, 1.]))
        y += .27
for i in range(30): # lembar berceceran di depan dan samping kaki, ikut terseret
    a_ = rng.uniform(-2.5, 2.5); r_ = rng.uniform(.50, .74) + .42 * rng.random() ** 2; x0, y0 = r_ * np.sin(a_), -r_ * np.cos(a_); rt = rng.uniform(0, TAU); S, T = np.meshgrid(np.linspace(0, 1, 4), np.linspace(0, 1, 5)); a, b = (S - .5) * LB, (T - .5) * TG; f = rng.uniform(0, 6, 3); tp = (np.abs(2 * S - 1) * np.abs(2 * T - 1)) ** 2
    P = np.stack([x0 + a * np.cos(rt) - b * np.sin(rt), y0 + a * np.sin(rt) + b * np.cos(rt), .008 + .008 * rng.random() + tp * rng.uniform(.01, .07) + .010 * (1 + np.sin(S * 5 + f[0]) * np.sin(T * 5 + f[1]))], -1); badan.kisi(P, sel_uv(rng.integers(6), S, T), np.stack([S, T], -1), [1, np.clip(.42 + .3 * nz(P[..., 0] * 4, P[..., 1] * 4), .2, 1), rng.random(), .9], {'akar': 1.}, luar=np.array([0, 0, 1.]))
# ---------- 7. Jambul di atas ikatan ujung
for i in range(13):
    a = i / 13 * TAU + rng.normal(0, .2); pj = rng.uniform(.10, .30); rb = rng.uniform(.8, 1.9) + .5 * np.cos(a - 2.2); S, T = np.meshgrid(np.linspace(0, 1, 3), np.linspace(0, 1, 6)); lb = rng.uniform(.05, .11); r = .030 + .02 * T + np.sin(T * rb * 1.4) * pj * .55; z = 2.755 + np.sin(np.clip(T * (1.3 + rb), 0, 3.0)) * pj * .62; an = a + (S - .5) * lb / np.maximum(r, .05) * (.45 + .55 * T); P = np.stack([CX(2.8) - .10 * T ** 1.5 + r * np.sin(an), CY(2.8) + .11 * T ** 1.5 - r * np.cos(an), z + .02 * np.sin(S * 6 + i) * T], -1); s0 = rng.uniform(0, .6); muka.kisi(P, sel_uv(rng.integers(6), s0 + .35 * S, T * .7), np.stack([S, .5 + T * .5], -1), [1, .35 + .2 * rng.random(), rng.random(), 1.], wsp(z), luar=np.stack([np.sin(an), -np.cos(an), .2 + 0 * an], -1), delta={'rongga': lebar(P) * .0})
# ---------- 8. Rongga: tepi kertas berlapis-lapis ke dalam, seperti sarang
wk = lambda P: {'kafan_kepala': 1.}; yd = float(CY(OC[0]) - halus(np.array(0.), np.array(OC[0]))) # permukaan depan muka
muka_y = lambda x, z: CY(OC[0]) - _b(np.clip(z, 2.36, 2.70)) * np.sqrt(np.clip(1 - ((x - CX(OC[0])) / _a(np.clip(z, 2.36, 2.70))) ** 2, .06, 1))
NL = 8; LAP = []
for l in range(NL):
    f_ = 1.10 - .098 * l; dl = yd + .012 + .027 * l; gx, gz = rng.normal(0, .010, 2) * (l > 0); fs = rng.uniform(0, 6, 4); LAP.append((f_, dl, gx, gz)); m = 9
    for i in range(m):
        a0 = (i + .5 * (l % 2) + rng.normal(0, .12)) / m * TAU; lb = TAU / m * rng.uniform(1.25, 1.7); S, T = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 1, 4)); a = a0 + (S - .5) * lb; tepi = f_ * (1 + .07 * np.sin(3 * a + fs[0]) + .05 * np.sin(7 * a + fs[1]) + .05 * nz(a * 6 + l * 9, a * 3 + i)); lr = 1.34 - .05 * l; q = lr + (tepi - lr) * T # T=1 tepi dalam
        ikal = rng.uniform(.008, .034); X_, Z_l = CX(OC[0]) + gx + np.cos(a) * q * OC[1], OC[0] + gz + np.sin(a) * q * OC[2]; ys = muka_y(X_, Z_l); y = ys * (1 - .09 * l) + yd * .09 * l + (dl - yd) + .012 * rng.random() - ikal * T ** 3 + .030 * (1 - T) + .006 * np.sin(S * 6 + i) * T; P = np.stack([X_, y, Z_l], -1); maks = halus(np.arctan2(P[..., 0], .16 + 0 * a), np.clip(P[..., 2], 2.31, 2.70)); rr = np.hypot(P[..., 0], P[..., 1] - CY(OC[0])); kp = np.minimum(1, (maks * .96) / np.maximum(rr, 1e-6)); P[..., 0] *= np.where(P[..., 1] > -.05, kp, 1)
        gl = np.clip(.22 + .085 * l + .15 * (1 - T), 0, 1); s0, t0 = rng.uniform(0, .45), rng.uniform(0, .55); muka.kisi(P, sel_uv(rng.integers(6), s0 + S * .5, t0 + T * .4), np.stack([.5 + 0 * S, .5 + .5 * T], -1), [1, gl, rng.random(), .8], wk(P), luar=np.array([0, -1., 0]), delta={'rongga': lebar(P)})
a = np.linspace(0, TAU, 17); A, T = np.meshgrid(a, np.linspace(0, 1, 4)); P = np.stack([CX(OC[0]) + np.cos(A) * (1.25 - 1.25 * T) * OC[1], yd + .235 + .05 * T, OC[0] + np.sin(A) * (1.25 - 1.25 * T) * OC[2]], -1); muka.kisi(P, sel_uv(0, .3 + .2 * T, .3 + .2 * T), None, [.12, 1., .5, 0.], wk(P), luar=np.array([0, -1., 0]), delta={'rongga': lebar(P) * .6})
# ---------- 9. Mulut
d = np.load(K + 'tmp/mulut.npz'); A0, A1, MF, MU = d['A0'].copy(), d['A1'].copy(), d['F'], d['UV']; PM = []; uj = (MU[:, 1] < .5); uj &= MU[:, 1] > MU[uj, 1].max() - 1e-3 # tutup ujung tenggorokan
for A in (A0, A1): A[uj] = A[uj].mean(0)

def mulut(l, sudut, f, sk, gulir, kel, buka=0., kepinggir=.35, y=None):
    f_, dl, gx, gz = LAP[l]; e = f; p = np.array([CX(OC[0]) + np.cos(sudut) * e * OC[1], muka_y(CX(OC[0]) + np.cos(sudut) * e * OC[1], OC[0] + np.sin(sudut) * e * OC[2]) * (1 - .09 * l) + yd * .09 * l + (dl - yd) + .004, OC[0] + np.sin(sudut) * e * OC[2]]); cg, sg = np.cos(gulir), np.sin(gulir); Rg = np.array([[cg, 0, sg], [0, 1, 0], [-sg, 0, cg]]); ke = np.array([-np.cos(sudut) * kepinggir, -1, -np.sin(sudut) * kepinggir]); ke /= np.linalg.norm(ke); yb = -ke; xb = np.cross(yb, [0, 0, 1.]); xb /= np.linalg.norm(xb); zb = np.cross(xb, yb); B = np.stack([xb, yb, zb], 1) @ Rg; tar = np.array([sk * rng.uniform(.94, 1.08), sk, sk * rng.uniform(.94, 1.1)])
    a0 = A0 + (A1 - A0) * buka; X0 = (a0 * tar) @ B.T + p; X1 = (A1 * tar) @ B.T + p; f2 = MF; q = X0[f2]; geser = np.broadcast_to(lebar(p[None])[0], X0.shape); muka.tambah(X0, f2, MU, None, [1, np.clip(.04 + .045 * l, 0, 1), rng.random(), 0.], {'wajah': 1.}, 'mulut', {'rongga': geser, kel: X1 - X0}); PM.append(p)
G = ('mulut_a', 'mulut_b', 'mulut_c')
mulut(6, rad(265), .18, 1.70, .10, G[0], .05, .1) # yang besar jauh di dalam
for i, (l, s_, f, sk, gl) in enumerate(((3, 62, .74, 1.05, .5), (3, 128, .74, .95, -.45), (4, 200, .66, 1.10, -1.1), (4, 338, .68, 1.00, 1.25), (2, 292, .86, 1.0, .25), (2, 238, .86, .90, -.3), (5, 92, .52, .95, .1), (1, 20, 1.02, .85, 1.45), (1, 166, 1.02, .92, -1.35), (1, 88, 1.04, .80, .05))): mulut(l, rad(s_), f, sk, gl, G[(i + 1) % 3], rng.uniform(0, .12))
# Dua mulut di luar rongga, terselip di antara lembar leher dan pelipis.
def mulut_luar(td, z, sk, gulir, kel):
    t = rad(td); p = titik(np.array(t), np.array(z), .020, .4); nb = f'mulut_luar{1 + (z < 2.4)}'; TL[nb] = (tuple(map(float, p)), induk_z(z)); yb = -np.array([np.sin(t), -np.cos(t), 0]); xb = np.cross(yb, [0, 0, 1.]); B = np.stack([xb, yb, [0, 0, 1.]], 1); cg, sg = np.cos(gulir), np.sin(gulir); B = B @ np.array([[cg, 0, sg], [0, 1, 0], [-sg, 0, cg]]); X0 = (A0 * sk) @ B.T + p; X1 = (A1 * sk) @ B.T + p; muka.tambah(X0, MF, MU, None, [1, .15, rng.random(), 0.], {nb: 1.}, 'mulut', {'rongga': X0 * 0, kel: X1 - X0}); PM.append(p)
mulut_luar(-60, 2.60, .95, .9, G[1]); mulut_luar(28, 2.17, 1.05, -.35, G[2])
print('mulut', len(PM))
# ---------- 10. Tali, benang, lakban, staples
def tabung(jl, r, w, ns=5, up=None, J=None, uvk=9., tutup=True):
    jl = np.asarray(jl); tg = np.gradient(jl, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); n = np.cross(tg, [0, 0, 1.] if up is None else up); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; b = np.cross(tg, n); a = np.linspace(0, TAU, ns + 1); rr = np.broadcast_to(r, len(jl))[:, None]; P = jl[:, None] + (n[:, None] * np.cos(a)[None, :, None] + b[:, None] * np.sin(a)[None, :, None]) * rr[..., None]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(jl, axis=0), axis=1))]); uv = np.stack(np.broadcast_arrays(a[None] / TAU, s[:, None] * uvk), -1); (J or badan).kisi(P, uv, None, [1, .4, .5, 0], {k: np.repeat(np.asarray(v)[:, None], ns + 1, 1) if np.ndim(v) else v for k, v in w.items()}, 'tali', luar=(P - jl[:, None]), delta=None if J is None else {'rongga': P * 0})
TALI_T = []
for i, (n, zt) in enumerate(TALI):
    lil = 2.3 if n != 'ujung' else 3.2; m = int(26 * lil); t = np.linspace(0, 1, m); a = rad(18) + t * lil * TAU; rt = .0125 if n != 'ujung' else .0095; z = zt + (t - .5) * rt * 2 * lil * 1.05 + .006 * np.sin(a * 1.0 + i); rmin = np.min(titik(np.linspace(-np.pi, np.pi, 80), np.full(80, zt), 0, 1.)[:, 0]) ; r = halus(a, z) + np.clip(lipat(a, np.full(m, zt)), -.004, .05) * .5 + rt * .9 + .010; jl = np.stack([CX(z) + r * np.sin(a), CY(z) - r * np.cos(a), z], -1); I = induk_z(zt + .01); q = (float(CX(zt)), float(CY(zt) + halus(np.array(np.pi), np.array(zt))), zt)
    for sd in ('ki', 'ka'): TL[f'tali_{n}_{sd}'] = (q, I); TALI_T.append(f'tali_{n}_{sd}')
    kir = np.sin(a) > 0; ptg = np.concatenate([[0], np.flatnonzero(np.diff(kir.astype(int))) + 1, [m - 1]]) # dua belahan terpisah supaya bisa putus tanpa menarik untaian
    for i0, i1 in zip(ptg[:-1], ptg[1:]):
        if i1 - i0 < 2: continue
        x_ = slice(i0, min(i1 + 1, m)); tabung(jl[x_], (rt * (1 + .12 * np.sin(np.arange(m) * 1.7)))[x_], {f"tali_{n}_{'ki' if kir[i0] else 'ka'}": 1.})
    p0 = jl[0]; ar = np.array([np.sin(a[0]), -np.cos(a[0]), 0]); sp = np.array([np.cos(a[0]), np.sin(a[0]), 0]) # simpul dan dua ujung terurai
    k = np.linspace(0, TAU * 1.15, 14); tabung(p0 + ar * (.016 + .010 * np.sin(k * 2 + .5))[:, None] + sp * (np.cos(k) * .020)[:, None] + np.array([0, 0, 1.]) * (np.sin(k) * .017 + .004)[:, None], rt * 1.05, {f'tali_{n}_ki': 1.}, 5, up=ar + [.1, .1, .3])
    for e, pj in ((-1, rng.uniform(.14, .24)), (1, rng.uniform(.22, .40))):
        if n == 'ujung': pj *= .7
        g = np.linspace(0, 1, 9); zz_ = p0[2] - g ** 1.15 * pj; h = p0 + sp * (e * (.018 + .035 * np.sin(g * 2.2)))[:, None] + ar * (.018 + .012 * np.sin(g * 5 + i))[:, None]; h[:, 2] = zz_; tabung(h, rt * np.interp(g, [0, .85, 1], [.9, .85, .25]), {f'tali_{n}_ki': 1.}, 4)
def jahit(p, q, nrm, w, r=.0028): # satu tusukan benang: pita melengkung
    g = np.linspace(0, 1, 4); c = p + (q - p) * g[:, None] + nrm * (np.sin(g * np.pi) * .007)[:, None]; tabung(c, r, w, 3, up=nrm, uvk=20)
def pada(th, z, d): return titik(np.array(th), np.array(z), d, .5)
# Jahitan silang besar menutup belahan depan, ikut sayap kiri supaya putus saat dibuka.
z = 2.02; i = 0
while z > .70:
    if min(abs(z - zt) for _, zt in TALI) > .04:
        b = int(np.clip(np.searchsorted([-1.70, -1.335, -1.04], -z), 0, 3)) + 1; nrm = np.array([0, -1., 0]); s_ = 'ki' if i % 2 else 'ka'; dz = rng.uniform(.018, .034); jahit(pada(rad(-12 + rng.normal(0, 1.5)), z, .034), pada(rad(12 + rng.normal(0, 1.5)), z - dz * (1 if i % 3 else -1), .034), nrm, {f'sayap_{s_}{b}_3': 1.}, .0034)
    z -= rng.uniform(.026, .046); i += 1
for i in range(60): # jahitan acak menyambung lembar
    td, z = rng.uniform(-170, 170), rng.uniform(.9, 2.2); 
    if min(abs(z - zt) for _, zt in TALI) < .06: continue
    a = rng.uniform(-.6, .6)
    for j in range(rng.integers(3, 7)): zj = z - j * .017 * np.cos(a); tj = rad(td) + j * .017 * np.sin(a) / .24; jahit(pada(tj - .045, zj, .020), pada(tj + .045, zj - .008, .020), np.array([np.sin(tj), -np.cos(tj), 0]), {KF[NSP.index(induk_z(z))]: 1.}, .0020)
def ALAT(k, S, T): return np.stack([(k % 2 + S) / 2, (k // 2 + T) / 2], -1) # 0 lakban cokelat, 1 lakban bening, 2 logam, 3 cadangan
for i in range(20):
    td, z = rng.uniform(-175, 175), rng.uniform(.5, 2.68)
    if di_muka(rad(td), z, 1.35) or min(abs(z - zt) for _, zt in TALI) < .05: continue
    pj, lb = rng.uniform(.10, .24), .046; rt = rng.uniform(-1.2, 1.2); S, T = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 3)); a, b = (S - .5) * pj, (T - .5) * lb; x, y = a * np.cos(rt) - b * np.sin(rt), a * np.sin(rt) + b * np.cos(rt); TH = rad(td) + x / float(halus(np.array(rad(td)), np.array(z))); D = .027 + .010 * sm(S, .8, 1) * rng.random() + .003 * np.sin(S * 9 + i); P = titik(TH, z - y, D, .5); (muka if z > KEP else badan).kisi(P, ALAT(rng.integers(2), S, T), None, [1, .3, rng.random(), 0.], wsp(z - y), 'alat', luar=np.stack([np.sin(TH), -np.cos(TH), 0 * TH], -1), delta={'rongga': lebar(P)} if z > KEP else None)
for i in range(70):
    td, z = rng.uniform(-175, 175), rng.uniform(.5, 2.7)
    if di_muka(rad(td), z, 1.3): continue
    t = rad(td); p = pada(t, z, .024); n = np.array([np.sin(t), -np.cos(t), 0]); a = rng.uniform(0, np.pi); e1 = np.array([np.cos(t), np.sin(t), 0]) * np.cos(a) + np.array([0, 0, 1.]) * np.sin(a); e2 = np.cross(n, e1); S, T = np.meshgrid([-1, -.96, .96, 1], [-1, 1.]); P = p + e1 * (S * .0062)[..., None] + e2 * (T * .0009)[..., None] + n * (np.where(np.abs(S) < .98, .0022, -.004))[..., None]; (muka if z > KEP else badan).kisi(P, ALAT(2, S * .5 + .5, T * .5 + .5), None, [1, .3, rng.random(), 0.], {KF[NSP.index(induk_z(z))]: 1.}, 'alat', luar=n, delta={'rongga': lebar(P)} if z > KEP else None)
# ---------- Simpan
NM += [n for n in TL if n[0] != '_']
h = {}
for n, J in (('badan', badan), ('muka', muka)): q = J.jadi(); print(n, 'titik', len(q['V']), 'segitiga', 2 * len(q['F']), 'per bahan', 2 * np.bincount(q['M'])); h.update({f'{n}_{a}': b for a, b in q.items()})
print('tulang', len(NM)); np.savez_compressed(K + 'tmp/daftar.npz', nama=np.array(list(TL)), pangkal=np.array([TL[n][0] for n in TL]), induk=np.array([TL[n][1] or '' for n in TL]), mulut=np.array(PM), **h)
