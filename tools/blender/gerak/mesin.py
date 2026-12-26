"""Mesin klip: kunci pose per bagian, kurva PCHIP (tidak melampaui, jadi tahan dan sentakan utuh), jejak kaki, tambahan, ayunan, lalu matriks setempat."""
import copy, math, time, numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro
from kerangka import *; import glb, ayun
m2 = lambda *a: np.array(a, float) / K if len(a) > 1 else a[0] / K # meter -> satuan dasar
GRUP = dict(pinggul=('pel', 'Pelvis'), punggung=('Spine', 'Spine1', 'Spine2'), kepala=('kep', 'leher', 'leher_b'), rahang=('mulut',), mata=('mata',), rambut=('sibak', 'tutup', 'angin'))
for s in 'LR': GRUP['lengan' + s] = tuple(f'{s} {b}' for b in LENGAN + ['ikb', 'ikp', 'ikr', 'siku', 'lantai']); GRUP['jari' + s] = (f'{s} jari',); GRUP['kaki' + s] = tuple(f'{s} {b}' for b in ('kaki', 'ank', 'toe', 'lutut'))
def ubah(C, U):
    """Gabung bertingkat: ubah(POSE['biasa'], dict(lengan=dict(L=dict(atas=...))))."""
    C = copy.deepcopy(C)
    def g(a, b):
        for k, v in b.items():
            if isinstance(v, dict) and isinstance(a.get(k), dict): g(a[k], v)
            else: a[k] = copy.deepcopy(v)
    g(C, U); return C
def pose(C, **U): return dari(ubah(POSE[C] if isinstance(C, str) else C, U))
def bagian(S, *grup): return {n: S[n] for g in grup for n in GRUP[g]}
def antara(A, B, w): # campuran dua keadaan; w > 1 = melampaui
    o = {}
    for k in A: o[k] = (Ro.from_quat(A[k]) * Ro.from_rotvec((Ro.from_quat(A[k]).inv() * Ro.from_quat(B[k])).as_rotvec() * w)).as_quat() if k in QUAT else A[k] + (B[k] - A[k]) * w
    return o
def kurva(titik, T_=None): # kurva angka; T_ = panjang putaran untuk klip ulang
    t = np.array([a for a, _ in titik], float); v = np.array([b for _, b in titik], float)
    if T_: t = np.concatenate([t - T_, t, t + T_]); v = np.concatenate([v, v, v]); i = np.argsort(t, kind='stable'); t, v = t[i], v[i]; ok = np.r_[True, np.diff(t) > 1e-6]; t, v = t[ok], v[ok]
    f = PchipInterpolator(t, v, axis=0); return lambda x: f(np.clip(x, t[0], t[-1]))
def getar(benih, frek, T_, amp=1.): # derau halus yang berulang tiap T_
    r = np.random.default_rng(benih); n = max(2, int(round(frek * T_))); v = r.uniform(-1, 1, n) * amp; return kurva([(i * T_ / n, v[i]) for i in range(n)], T_)
class Klip:
    def __init__(s, nama, detik, ulang=False, laju=0., tanda=None): s.nama, s.N, s.ulang, s.laju = nama, int(round(detik * 30)), ulang, laju; s.T = s.N / 30; s.k = {}; s.lag = {}; s.tambah = []; s.akhir = []; s.kaki_f = {}; s.angin = None; s.ket = tanda or ''; s.laju_f = None
    def kunci(s, t, S, *grup): # kunci seluruh keadaan atau grup tertentu
        for n, v in (bagian(S, *grup) if grup else S).items(): s.k.setdefault(n, []).append((t, np.array(v, float)))
        return s
    def tahan(s, t0, t1, S, *grup): s.kunci(t0, S, *grup); return s.kunci(t1, S, *grup)
    def telat(s, **g):
        for k, v in g.items():
            for n in GRUP[k]: s.lag[n] = v
        return s
    def siapkan(s):
        s.f = {}
        for n, kk in s.k.items():
            kk = sorted(kk, key=lambda a: a[0]); t = np.array([a for a, _ in kk]); v = np.stack([b for _, b in kk]); ok = np.r_[True, np.diff(t) > 1e-6]; t, v = t[ok], v[ok]
            if n in QUAT:
                for i in range(1, len(v)): v[i] *= -1 if np.dot(v[i], v[i - 1]) < 0 else 1
            if s.ulang:
                a, z = v, v
                if n in QUAT and np.dot(v[0], v[-1]) < 0: a = -v; z = -v
                t = np.concatenate([t - s.T, t, t + s.T]); v = np.concatenate([a, v, z]); ok = np.r_[True, np.diff(t) > 1e-6]; t, v = t[ok], v[ok]
            s.f[n] = (t, (lambda c: (lambda x: c)) (v[0]) if len(t) == 1 else PchipInterpolator(t, v, axis=0))
    def pada(s, t):
        S = {}
        for n, (tt, f) in s.f.items(): x = t - s.lag.get(n, 0.); x = x if s.ulang else np.clip(x, tt[0], tt[-1]); v = np.array(f(np.clip(x, tt[0], tt[-1]))); S[n] = v / np.linalg.norm(v) if n in QUAT else v
        for sd, f in s.kaki_f.items(): S.update(f(t))
        for f in s.tambah: f(t, S)
        return S
    def jadi(s):
        s.siapkan(); w0 = time.time(); ing = Ingat(); s.S, s.M, s.RP, s.lebih = [], [], [], []
        if s.ulang:
            for i in range(0, s.N): jalan_fk(s.pada(i / 30), ing) # hangatkan puntir lengan
        else: # pilih cabang puntir lengan bawah supaya berakhir di rentang wajar
            uj = Ingat(); [jalan_fk(s.pada(i / 30), uj) for i in range(s.N + 1)]; ing.awal = {q: -360. * round(uj.pu[q] / 360) for q in ('L ', 'R ') if q in uj.pu and round(uj.pu[q] / 360)}
        for i in range(s.N + 1):
            S = s.pada((i % s.N if s.ulang else i) / 30); R, P = jalan_fk(S, ing); s.S.append(S); s.RP.append((R, P)); s.M.append(tulang_game(S, R, P)); s.lebih.append(dict(ing.catat))
        ju = ayun.ayunkan(s.M, s.S, s.ulang, s.laju, s.angin, 2 if s.N > 110 else 3, getattr(s, 'meja', None)); s.M = [{**a, **b} for a, b in zip(s.M, ju)]
        if s.ulang: # tutup sisa beda juntai supaya bingkai akhir = awal
            nb = 6; B = s.M[0]
            for i in range(nb + 1):
                w = (i / nb); k = s.N - nb + i
                for n in ju[0]:
                    R, P = s.M[k][n]; R = slerp(R, B[n][0], w ** 2 * (3 - 2 * w)) if w < 1 else B[n][0]; i = T[n][1]
                    if i in ju[0]: Ri, Pi = s.M[k][i]; P = Pi + Ri @ (T[n][0] - T[i][0])
                    s.M[k][n] = (R, P)
        s.W = np.stack([glb.dunia(M) for M in s.M]); s.L = np.stack([glb.setempat(W) for W in s.W])
        for f in s.akhir: f(s)
        s.lama = time.time() - w0; return s
def tb_(S, n, p=0, r=0, y=0): # tambahan putaran di sumbu tulang sendiri (punggung, kepala dunia)
    S[n] = (Ro.from_quat(S[n]) * Ro.from_matrix(eul(p, r, y))).as_quat()
def ti_(S, n, p=0, r=0, y=0): # tambahan putaran di sumbu induk (lengan: p - = ke depan, r + = ke +X)
    S[n] = (Ro.from_matrix(eul(p, r, y)) * Ro.from_quat(S[n])).as_quat()
# Jejak kaki -------------------------------------------------------------
TUMIT = {s: J[s + 'Foot'] + np.array([0, .056, 0]) * 1. for s in ('L ', 'R ')}
for s in TUMIT: TUMIT[s][2] = .0
def telapak(s, bola, arah, jinjit, jari=1.):
    Rk, mk, lt = kaki_R(s, arah, jinjit); ank = np.asarray(bola, float) + Rk @ (J[s + 'Foot'] - J[s + 'Toe0']); return {s + 'ank': ank, s + 'kaki': q_(Rk), s + 'toe': np.array([-min(max(jinjit, 0), 55) * jari])}
def bola_tumit(s, bola, arah, jinjit): # jinjit < 0: berputar di tumit; mengembalikan letak bola
    R0, _, _ = kaki_R(s, arah, 0); R1, _, _ = kaki_R(s, arah, jinjit); tm = np.asarray(bola, float) + R0 @ (TUMIT[s] - J[s + 'Toe0']); return tm + R1 @ (J[s + 'Toe0'] - TUMIT[s])
class Langkah:
    """Jejak satu kaki yang berulang. tapak: daftar dict(t, lama, y, x, arah, tumit=-12, turun=.08, naik=.2, jinjit=50); ayun: kunci (bagian, dz, dx, jinjit) antar tapak."""
    def __init__(s, sisi, T_, laju, tapak, lutut=None): s.s, s.T, s.v, s.tp, s.lt = sisi + ' ', T_, laju / K, sorted(tapak, key=lambda a: a['t']), lutut; s._ayun()
    def diam(s, a, u): # u detik sejak menapak
        tm, tr, nk, jj = a.get('tumit', -12.), a.get('turun', .08), a.get('naik', .2), a.get('jinjit', 50.); b = np.array([a['x'], a['y'] + s.v * u, .018]); L = a['lama']
        if u < tr and tm: w = 1 - u / tr; j = tm * w * w * (3 - 2 * w); return bola_tumit(s.s, b, a['arah'], j), a['arah'], j
        if u > L - nk: w = (u - L + nk) / nk; return b, a['arah'], jj * (w ** 1.6)
        return b, a['arah'], 0.
    def _ayun(s):
        s.fa = []
        for i, a in enumerate(s.tp):
            c = s.tp[(i + 1) % len(s.tp)]; t0, t1 = a['t'] + a['lama'], c['t'] + (s.T if i + 1 == len(s.tp) else 0); p0, r0, j0 = s.diam(a, a['lama']); p1, r1, j1 = s.diam(c, 0.); d = t1 - t0; kk = [(0., p0, r0, j0)]; e = 1 / 60
            for q in a.get('ayun', ((.35, .09, 0, 62), (.72, .07, 0, 8))): f, dz, dx, jj = q[:4]; fy = q[4] if len(q) > 4 else f * f * (3 - 2 * f); kk.append((f, p0 + (p1 - p0) * fy + [dx, 0, dz], r0 + (r1 - r0) * f, jj))
            kk.append((1., p1, r1, j1)); t = np.array([k[0] for k in kk]) * d + t0; v = np.array([[*k[1], k[2], k[3]] for k in kk])
            # kecepatan ujung disamakan dengan tapak supaya tidak tersentak
            from scipy.interpolate import CubicHermiteSpline; m = PchipInterpolator(t, v).derivative()(t); m[0, 1] = s.v; m[-1, 1] = s.v * .6; s.fa.append((t0, t1, CubicHermiteSpline(t, v, m), a.get('jari', 1.), c.get('jari', 1.)))
    def __call__(s, t):
        t = t % s.T
        for a in s.tp:
            for o in (0, s.T):
                u = t + o - a['t']
                if 0 <= u < a['lama']: b, r, j = s.diam(a, u); s.napak = a.get('turun', .08) <= u <= a['lama'] - a.get('naik', .2); S = telapak(s.s, b, r, j); break
            else: continue
            break
        else:
            s.napak = False
            for t0, t1, f, j0, j1 in s.fa:
                x = t if t0 <= t < t1 + 1e-9 else t + s.T if t0 <= t + s.T < t1 + 1e-9 else None
                if x is None: continue
                v = f(x); v[2] = max(v[2], .018); S = telapak(s.s, v[:3], v[3], v[4]); r = v[3]; break
        mk = np.array([math.sin(math.radians(r)), -math.cos(math.radians(r)), 0]); S[s.s + 'lutut'] = mk if s.lt is None else np.asarray(s.lt, float); S['_napak' + s.s[0]] = s.napak; return S
