"""Kulit tangan, lengan, betis, kaki dalam satu atlas 1K (kiri dan kanan berbagi, dicerminkan)."""
import numpy as np
from scipy import ndimage as nd
from PIL import Image
from mh import *; import kepala as K_, gbr; from kulit import *; from derau import *
def pilih(V, rg, W, lengan=0., betis=0., kaki=False):
    """Segitiga kulit yang terlihat. lengan: 0 = hanya tangan, 1 = sampai bahu; betis: 0..1 dari mata kaki ke pangkal paha."""
    T, U, K = [], [], []; t, u = K_.sudut_tri(K_.ts(K_.TANGAN)); T.append(t); U.append(u); K.append(np.zeros(len(t), int)); t, u = K_.sudut_tri(K_.ts(K_.TOR)); P = V[t].mean(1); s = np.where(P[:, 0] > 0, 1, -1)
    for sisi, a in (('L', 1), ('R', -1)):
        J = lambda n: rg.p[rg.ix[f'{sisi} {n}']]; h, e, b = J('Hand'), J('Forearm'), J('UpperArm'); w = W[t][:, :, [rg.ix[f'{sisi} {k}'] for k in ('UpperArm', 'Forearm', 'Hand')]].sum(2).mean(1); d1, d2 = np.linalg.norm(e - h), np.linalg.norm(b - e); q = P - h; s1 = q @ (e - h) / d1; z = np.where(s1 < d1, s1, d1 + (P - e) @ (b - e) / d2); m = (s == a) & (w > .5) & (z < (max(lengan, .22)) * (d1 + d2) + .02); T.append(t[m]); U.append(u[m]); K.append(np.ones(m.sum(), int))
        if betis > 0 or kaki: ak, pa = J('Foot')[1], J('Thigh')[1]; w = W[t][:, :, [rg.ix[f'{sisi} {k}'] for k in ('Thigh', 'Calf', 'Foot')]].sum(2).mean(1); m = (s == a) & (w > .5) & (P[:, 1] < ak + betis * (pa - ak)); T.append(t[m]); U.append(u[m]); K.append(np.full(m.sum(), 2))
    if kaki: t, u = K_.sudut_tri(K_.ts(K_.KAKI)); T.append(t); U.append(u); K.append(np.full(len(t), 3))
    return np.concatenate(T), np.concatenate(U), np.concatenate(K)
CER = [.562, .3805, .3805, .1945]; BLK = [(0, 0), (.5, 0), (0, .5), (.5, .5)]
def susun(V, T, U, K):
    uv = VT[U].copy(); ki = V[T][..., 0].mean(1) > 0; out = np.zeros_like(uv)
    for k in range(4):
        m = K == k
        if not m.any(): continue
        a = uv[m]; r = ~ki[m]; a[r, :, 0] = 2 * CER[k] - a[r, :, 0]; lo, hi = a.reshape(-1, 2).min(0), a.reshape(-1, 2).max(0); sk = .486 / (hi - lo).max(); q = (a - lo) * sk; q[..., 1] = .486 - q[..., 1] if False else ((hi - lo)[1] * sk - q[..., 1]); out[m] = q + np.array(BLK[k]) + .007
    return out, ki
def bagian(kp, T, uv, bahan):
    v, u, f = kp.las(T, uv); return dict(P=kp.V[v], N=kp.N[v], UV=u, F=f, W=kp.W[v], bahan=bahan)
def tekstur(kp, c, T, U, K, uv, ki, H=1024):
    V, rg = kp.V, kp.rg; pt = Peta(V, T[ki], uv[ki], kp.N, H, VT[U][ki]); P, N = pt.P, pt.N; sd = c['biji'] * 10 + 3; im = lin(np.asarray(Image.open(S + 'skins/textures/' + c['kulit']).convert('RGB')) / 255.).astype(np.float32); lg = np.log(np.clip(ambil(im, pt.u), .004, 1)); kk = pt.penuh(K[ki][pt.tid[pt.m]].astype(np.float32), n=0)[pt.m].round().astype(int)
    for k in range(4):
        m = kk == k
        if m.any(): lg[m] -= np.median(lg[m], 0)
    G = pt.penuh(lg.astype(np.float32)); wt = nd.gaussian_filter(pt.m.astype(np.float32), 18) + 1e-4; kas = np.stack([nd.gaussian_filter(G[..., k] * pt.m, 18) / wt for k in range(3)], 2)[pt.m]; L = kas * .45 + (lg - kas) * .95; kuku = ambil(np.asarray(Image.open(D + 'textures/mpfb_fingernails.jpg').convert('L')) / 255., pt.u); kuku = hl(.3, .7, kuku)
    dm = .10 * fbm(P, 60, sd, 3) + .10 * fbm(P, 220, sd + 1, 4) + .07 * fbm(P, 800, sd + 2, 3); dh = .16 * fbm(P, 70, sd + 3, 3) + .10; h = .00010 * fbm(P, 260, sd + 4, 4)
    sen = [rg.p[rg.ix['L ' + n]] for n in ('Finger1', 'Finger11', 'Finger12', 'Finger2', 'Finger21', 'Finger22', 'Finger3', 'Finger31', 'Finger32', 'Finger4', 'Finger41', 'Finger42', 'Finger01', 'Finger02')]; tl = V[F[K_.ts(K_.TANGAN)]].reshape(-1, 3); pn = np.cross(rg.p[rg.ix['L Finger1']] - rg.p[rg.ix['L Hand']], rg.p[rg.ix['L Finger4']] - rg.p[rg.ix['L Hand']]); pn /= np.linalg.norm(pn); pn = pn if pn[1] > 0 else -pn; pung = hl(-.1, .5, N @ pn) # punggung tangan
    for q in sen: e = np.linalg.norm(P - q, axis=1); g = np.exp(-(e / .0085) ** 2) * pung; dm += .42 * g; dh += .28 * g; h -= g * .00024 * (.35 + .65 * hl(-.1, .3, fbm(P, 380, sd + 16, 2))) * np.abs(np.sin(1.6 * fbm(P, 210, sd + 17, 2) + (P - q) @ (rg.p[rg.ix['L Finger2']] - rg.p[rg.ix['L Hand']]) / .09 / .0011 * 1.0))
    tel = (1 - pung) * (kk == 0); dm -= .32 * tel; dh += .22 * tel; dm += .10 * (kk != 0) + .22 * hl(.02, .0, P[:, 1] - V[:NB, 1].min()) * (kk == 3)
    for n in ('Forearm',): e = np.linalg.norm(P - rg.p[rg.ix['L ' + n]], axis=1); dm += .30 * np.exp(-(e / .035) ** 2) * hl(.2, -.6, N[:, 2])
    if (kk >= 2).any(): e = np.linalg.norm(P - rg.p[rg.ix['L Calf']], axis=1); dm += .30 * np.exp(-(e / .05) ** 2) * hl(-.2, .6, N[:, 2])
    ur = np.abs(fbm(P * [1, .5, 1], 38, sd + 8, 2)); g = (hl(.20, 0, ur) * pung * (kk == 0) + .6 * hl(.16, 0, ur) * (kk == 1)) * hl(-.2, .4, fbm(P, 30, sd + 14, 2)); h += .00009 * g; dm += .05 * g; dh -= .06 * g
    a0 = rg.p[rg.ix['L Hand']] # urat punggung tangan ke tiap buku jari
    for f_ in ('Finger1', 'Finger2', 'Finger3', 'Finger4'): b0 = rg.p[rg.ix['L ' + f_]]; ar = b0 - a0; pj = np.linalg.norm(ar); ar = ar / pj; t_ = (P - a0) @ ar / pj; sm = np.cross(pn, ar); sm /= np.linalg.norm(sm); g = np.exp(-(((P - a0) @ sm) / .0022) ** 2) * hl(.25, .5, t_) * hl(1.05, .85, t_) * pung * (kk == 0); h += .00028 * g; lk = np.exp(-((np.abs((P - a0) @ sm) - .0095) / .004) ** 2) * hl(.4, .7, t_) * hl(1., .9, t_) * pung * (kk == 0); h -= .00010 * lk; dm += .06 * lk
    lip = np.abs(perlin(P * [1, 1, .35], 520, sd + 15)); h -= .00005 * hl(.18, 0, lip) * (kk == 0); dm += (.10 * (kk == 0) + .06 * hl(.18, 0, lip)) * pung
    w2 = worley(P, 1100, sd + 31); h += .00002 * hl(0, .5, w2[:, 1] - w2[:, 0]); lb = hl(.3, .05, w2[:, 0]) * (kk == 1) * (w2[:, 2] > .55); dm += .22 * lb; kot = hl(.15, .8, fbm(P, 130, sd + 12, 4)) * (kk == 3) * .3; dm += kot
    dm = dm * (1 - kuku) - .25 * kuku; dh = dh * (1 - kuku) + .05 * kuku; W = np.exp(np.log(hexa(c['nada'])) + L - (dm * c.get('kuat_m', 1))[:, None] * MEL - dh[:, None] * HEM); kx = .60 - .27 * kuku + .05 * fbm(P, 200, sd + 9, 3) - .06 * tel; ao = np.ones(len(P)) if c.get('ao') is None else c['ao'](pt); n = pt.normal(h, 1.)
    return u8(pt.penuh(srg(W).astype(np.float32), n=24)), u8(n * .5 + .5), u8(pt.penuh(np.stack([ao, kx, np.zeros(len(P))], 1).astype(np.float32), n=24)), pt
