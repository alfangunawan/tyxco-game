"""Rambut, juntai kain, dan kabel: rantai butir dengan berat, redaman, angin, dan benturan ke badan. Hasilnya dipanggang ke klip."""
import math, numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from kerangka import *; import glb
G_ = 9.81 / K; _q = glb.BAG['kulit']; _w = (_q['W'] * (_q['S'] == glb.NI['Head'])).sum(1); PIL = np.nonzero(_w > .5)[0]; PIL = PIL[np.random.default_rng(7).permutation(len(PIL))[:3500]]
def permukaan(W): P, N = glb.kulit(W, 'kulit', PIL, True); return (P @ glb.CB) / K, N @ glb.CB # kulit kepala, sumbu Blender, satuan dasar
# Badan diwakili kapsul (tulang, a, b, jari-jari a, b) di pose ikat; dicocokkan ke jala lewat tes_kapsul.py. Lebih tenang daripada titik jala.
KAP = [('Spine2', (-.075, .012, 1.50), (-.060, .020, 1.585), .092, .058), ('Spine2', (.075, .012, 1.50), (.060, .020, 1.585), .092, .058), ('Spine2', (0, .0, 1.50), (0, .02, 1.60), .098, .062), ('Spine2', (-.09, .018, 1.575), (-.19, .020, 1.572), .052, .052), ('Spine2', (.09, .018, 1.575), (.19, .020, 1.572), .052, .052), ('Spine1', (-.06, .01, 1.34), (-.07, .01, 1.48), .092, .092), ('Spine1', (.06, .01, 1.34), (.07, .01, 1.48), .092, .092), ('Spine1', (0, .035, 1.34), (0, .040, 1.50), .080, .075), ('Neck', J['Neck'] - [0, -.01, .05], J['Head'] + [0, .012, 0], .055, .052)]
for _s in ('L ', 'R '): KAP += [(_s + 'UpperArm', J[_s + 'UpperArm'], J[_s + 'Forearm'], .048, .034), (_s + 'Thigh', J[_s + 'Thigh'], J[_s + 'Calf'], .078, .052), (_s + 'Calf', J[_s + 'Calf'], J[_s + 'Foot'], .050, .035)]
def kapsul(M): return [(M[NG[b]][1] + M[NG[b]][0] @ (np.asarray(a) - J[b]), M[NG[b]][1] + M[NG[b]][0] @ (np.asarray(c) - J[b]), r0, r1) for b, a, c, r0, r1 in KAP]
def dorong_kapsul(q, kp, off):
    dm = np.full(len(q), 9.); g = np.zeros_like(q)
    for a, c, r0, r1 in kp: ac = c - a; t = np.clip(((q - a) @ ac) / (ac @ ac), 0, 1); v = q - a - t[:, None] * ac; L = np.linalg.norm(v, axis=1) + 1e-9; d = L - (r0 + (r1 - r0) * t); m = d < dm; dm = np.where(m, d, dm); g = np.where(m[:, None], v / L[:, None], g)
    return q + g * np.clip(off - dm, 0, .05)[:, None]
E_ = np.array([.0315, TB['L_Eye'][0][1], TB['L_Eye'][0][2]]); DEPAN = sorted((TB[f'Rambut{i}a'][0][1], i) for i in range(10) if TB[f'Rambut{i}a'][0][0] < 0)[0][1]
class Untai:
    """Sekumpulan rantai dengan jumlah ruas sama. Arah tiap ruas berupa pegas teredam menuju arah jatuh (rumus rantai() di rangka.py: kekakuan pangkal + berat semu + angin), lalu didorong keluar dari badan."""
    def __init__(s, tl, n1_, n2, kaku, offs, w=(13., 7.5), z=.42, lt=.006, landai=.3):
        s.tl = tl; s.n = (n1_, n2); A = np.stack([TB[t[0]][0] for t in tl]); B = np.stack([TB[t[0]][1] for t in tl]); s.A, s.B = A, B; s.ind = [TB[t[0]][2] for t in tl]; s.la = np.linalg.norm(B - A, axis=1)
        s.d0 = B - A; pj = [np.repeat(s.la[:, None] / n1_, n1_, 1)]
        if n2: s.Dd = np.stack([TB[t[1]][1] for t in tl]) - B; pj.append(np.repeat(np.linalg.norm(s.Dd, axis=1)[:, None] / n2, n2, 1))
        s.pj = np.concatenate(pj, 1); m = s.pj.shape[1]; f = np.arange(m) / max(1, m - 1); s.w = w[0] + (w[1] - w[0]) * f; s.z = z; s.off = offs; s.lt = lt; s.cepat = math.radians(8.5); s.U = None
        bb = np.concatenate([np.minimum(1, (np.arange(q) + 1) / (q * landai)) for q in (n1_, n2) if q]); kk = np.concatenate([np.full(q, k) for q, k in zip((n1_, n2), kaku) if q]); s.k1 = kk * (1 - .5 * bb); s.k2 = .22 + .36 * bb
    def pangkal(s, M): R = np.stack([M[i][0] for i in s.ind]); P = np.stack([M[i][1] + M[i][0] @ (a - T[i][0]) for i, a in zip(s.ind, s.A)]); return P, np.einsum('cij,cj->ci', R, s.d0) / s.la[:, None], R
    def maju(s, M, pohon, angin, tarik=None, sub=3, meja=None):
        P1, d1, _ = s.pangkal(M); h = 1 / 30 / sub
        if s.U is None: s.U = np.repeat((d1 * .3 + [0, 0, -.7])[:, None], s.pj.shape[1], 1); s.U /= np.linalg.norm(s.U, axis=2, keepdims=True); s.V = np.zeros_like(s.U); s.pr = (P1, d1); s.vP = np.zeros_like(P1); s.ac = np.zeros_like(P1); s.X = np.zeros((len(P1), s.pj.shape[1] + 1, 3))
        P0, d0 = s.pr; vP = (P1 - P0) * 30; ac = (vP - s.vP) * 30 / G_; ac *= np.minimum(1, 2.2 / (np.linalg.norm(ac, axis=1, keepdims=True) + 1e-9)); s.vP = vP
        for u in range(1, sub + 1):
            f = u / sub; P = P0 + (P1 - P0) * f; d = d0 + (d1 - d0) * f; ar = d / np.linalg.norm(d, axis=1, keepdims=True); s.ac += (ac - s.ac) * .35; X = [P]
            for j in range(s.pj.shape[1]):
                q0 = X[-1]; g = np.array([0, 0, -1.]) - s.ac + angin * 1.6; t = ar * s.k1[j] + g * s.k2[j] + (tarik(q0) if tarik else 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
                s.V[:, j] += h * (s.w[j] ** 2 * (t - s.U[:, j]) - 2 * s.z * s.w[j] * s.V[:, j]); r = s.U[:, j] + h * s.V[:, j]; r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9; lg = s.pj[:, j:j + 1]; q = q0 + r * lg
                kd, kp = pohon
                if kd is not None:
                    kd, SP, SN = kd; ds, ix = kd.query(q, distance_upper_bound=.06); ok = np.isfinite(ds)
                    if ok.any(): e = s.off - ((q[ok] - SP[ix[ok]]) * SN[ix[ok]]).sum(1); e = np.clip(np.where(ds[ok] < .05, e, 0), 0, .05); q[ok] += SN[ix[ok]] * e[:, None]
                q = dorong_kapsul(q, kp, s.off)
                if True:
                    if meja: di = (q[:, 1] < meja[1]) & (q[:, 2] < meja[0] + .008) & (q[:, 2] > meja[0] - .30); q[di, 2] = meja[0] + .008 # kabel tergeletak di meja
                    q[:, 2] = np.maximum(q[:, 2], s.lt); r2 = q - q0; L = np.linalg.norm(r2, axis=1, keepdims=True); r2 = np.where(L > lg * .2, r2 / (L + 1e-9), r); q = q0 + r2 * lg
                c_ = np.clip((r2 * s.U[:, j]).sum(1), -1, 1); an = np.arccos(c_); f_ = np.minimum(1, s.cepat / (an + 1e-9))[:, None]; r2 = s.U[:, j] * (1 - f_) + r2 * f_; r2 /= np.linalg.norm(r2, axis=1, keepdims=True) + 1e-9; q = q0 + r2 * lg # sentakan benturan dibatasi
                lepas = (r2 - r); s.V[:, j] = np.where(np.linalg.norm(lepas, axis=1, keepdims=True) > 1e-3, s.V[:, j] * .6, s.V[:, j])
                s.U[:, j] = r2; ar = r2; X.append(q)
            s.X = np.stack(X, 1)
        s.pr = (P1, d1)
    def hasil(s, M):
        P, d, R = s.pangkal(M); o = {}
        for c, t in enumerate(s.tl):
            e = s.X[c, s.n[0]] - s.X[c, 0]; La = s.la[c]; e = e + max(0, 1 - np.linalg.norm(e) / La) * La * n1(d[c]) # ruas yang terlipat mengikuti induknya, supaya arahnya tidak melompat
            Ra = kecil(d[c], e) @ R[c]; o[t[0]] = (Ra, P[c])
            if s.n[1]: pb = P[c] + Ra @ (s.B[c] - s.A[c]); eb = s.X[c, -1] - s.X[c, s.n[0]]; Lb = s.pj[c, s.n[0]:].sum(); eb = eb + max(0, 1 - np.linalg.norm(eb) / Lb) * Lb * n1(e); o[t[1]] = (kecil(Ra @ n1(s.Dd[c]), eb) @ Ra, pb)
        return o
def kecil(a, b): # putaran terkecil a -> b
    a, b = n1(a), n1(b); v = np.cross(a, b); c = np.dot(a, b); sn = np.linalg.norm(v)
    return I3 if sn < 1e-8 else Ro.from_rotvec(v / sn * math.atan2(sn, c)).as_matrix()
def ayunkan(daftar, S_list, ulang, laju=0., angin_tambah=None, putar=3, meja=None):
    """daftar: [M tanpa juntai] tiap bingkai (untuk klip ulang: bingkai terakhir = pertama). Mengembalikan [M juntai]."""
    rb = Untai([(f'Rambut{i}a', f'Rambut{i}b') for i in range(10)], 5, 6, (.55, .45), .013); jt = Untai([(f'Juntai{i}',) for i in range(4)], 4, 0, (.25,), -.004, (16., 11.), .4, .055); kb = Untai([('Kabel0a', 'Kabel0b')], 8, 8, (.30, .55), .006, (10., 6.5), .95); F = len(daftar)
    nol = {x: (I3, np.zeros(3)) for x in glb.NM}; pohon = []
    for M in daftar: SP, SN = permukaan(glb.dunia({**nol, **M})); kp = kapsul(M); pohon.append((((cKDTree(SP), SP, SN), kp), (None, [x for x, y in zip(kp, KAP) if 'Thigh' in y[0] or 'Calf' in y[0]])))
    ur = list(range(F - 1)) * putar + [F - 1] if ulang else [0] * (240 if meja else 45) + list(range(F)); keluar = [None] * F; v = laju / 3.6
    for no, k in enumerate(ur):
        M, S = daftar[k], S_list[k]; RK, HP = M['Head']; lim = .046 * float(S['sibak'][0]); tt = float(S['tutup'][0]); ag = np.array([0, 1.55 * v ** 1.6, .75 * v ** 2]) + (angin_tambah(k) if angin_tambah else 0)
        def tarik(q):
            x = (q - HP) @ RK + J['Head']; a = np.zeros_like(q); m = (x[:, 1] < -.05) & (x[:, 2] > E_[2] - .2) & (x[:, 2] < E_[2] + .045) & (np.abs(x[:, 0]) < lim); a[:, 0] = np.where(m, np.copysign((lim - np.abs(x[:, 0])) * 26, x[:, 0]), 0)
            if tt > 0 and x[DEPAN, 2] > E_[2] - .16: a[DEPAN] = a[DEPAN] * (1 - tt) + tt * np.array([(-E_[0] * .9 - x[DEPAN, 0]) * 14, (E_[1] - .035 - x[DEPAN, 1]) * 14, 0])
            return a @ RK.T
        seret = lambda q: np.where(q[:, 2:] < .05, 1., 0.) * np.array([-.35, .45 + laju * .5, 0])
        seret_m = lambda q: np.where(q[:, 2:] > (meja[0] - .02), 1., 0.) * np.array([-.22, -.60, 0])
        rb.maju(M, pohon[k][0], ag, tarik); jt.maju(M, pohon[k][1], ag * .5); kb.maju(M, pohon[k][1], ag * .15, seret_m if meja else seret, 3, meja)
        if no >= len(ur) - F: keluar[no - (len(ur) - F)] = {**rb.hasil(M), **jt.hasil(M), **kb.hasil(M)}
    return keluar
