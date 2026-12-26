"""Penyangga per teksel dari permukaan tingkat 3 (tanpa tembak sinar: tiap segiempat tingkat 1 = kisi 5x5 tingkat 3)."""
import sys; from alat import *
UK = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
b = np.load('data/badan.npz'); N0 = b['N0']; t1, t3 = np.load('data/t1.npz'), np.load('data/t3.npz'); a = np.load('data/atlas.npz'); d1, d3 = np.load('data/diam1.npz'), np.load('data/diam3.npz')
o1 = np.r_[0, np.cumsum(N0)]; o3 = np.r_[0, np.cumsum(np.where(N0 == 4, 64, 48))]; L3 = b['L3'].reshape(-1, 4); L1 = b['L1'].reshape(-1, 4)
# indeks muka asal tiap muka t1
kunci = {tuple(sorted(f)): i for i, f in enumerate(L1)}; g1 = t1['asal'][t1['F']][a['idx']]; fid = np.array([kunci[tuple(sorted(f))] for f in g1]); base = np.searchsorted(o1, fid, 'right') - 1; assert (N0[base] == 4).all()
f3 = L3[o3[base][:, None] + np.arange(64)]  # (n, 64, 4)
letak = [(r, c) for r in range(1, 7) for c in range(1, 7)] + [(0, c) for c in range(8)] + [(r, 7) for r in range(1, 8)] + [(7, c) for c in range(6, -1, -1)] + [(r, 0) for r in range(6, 0, -1)]
isi = [{} for _ in range(81)]; tabel = [None] * 81; f = f3[0]
milik = {}  # simpul -> himpunan muka kisi
for i, (r, c) in enumerate(letak):
    for q in range(4): milik.setdefault(f[i, q], []).append((r, c, i, q))
for v, l in milik.items():
    rr, cc = [x[0] for x in l], [x[1] for x in l]
    if len(l) == 4: n9 = (max(rr), max(cc))
    elif len(l) == 2: n9 = (max(rr), 0 if cc[0] == 0 else 8) if cc[0] == cc[1] and rr[0] != rr[1] else (0 if rr[0] == 0 else 8, max(cc))
    else: n9 = (0 if rr[0] == 0 else 8, 0 if cc[0] == 0 else 8)
    assert tabel[n9[0] * 9 + n9[1]] is None; tabel[n9[0] * 9 + n9[1]] = l[0][2:]
tb = np.array(tabel); G = f3[:, tb[:, 0], tb[:, 1]].reshape(-1, 9, 9)
cek = [set(map(tuple, np.sort(np.stack([G[k][:8, :8], G[k][:8, 1:], G[k][1:, 1:], G[k][1:, :8]], -1).reshape(-1, 4), 1))) == set(map(tuple, np.sort(f3[k], 1))) for k in range(0, len(G), 37)]; print('kisi cocok', all(cek), len(cek)); assert all(cek)
P3g = b['P3'].astype(float); P1g = b['P1'].astype(float)
sudut = P1g[g1]; simpul = P3g[G[:, ::4, ::4]]  # (n,3,3,3)
D = np.linalg.norm(sudut[:, :, None, None] - simpul[:, None], axis=-1).reshape(len(base), 4, 9); k = D.argmin(2); print('cocok maks', D.min(2).max()); r, c = k // 3 * 4, k % 3 * 4
s = np.linspace(0, 1, 5); st = np.array([[(1 - v) * (1 - u), (1 - v) * u, v * u, v * (1 - u)] for v in s for u in s]).reshape(5, 5, 4)  # bobot sudut 0..3 pada (v,u)
R = np.rint(np.einsum('nk,vuk->nvu', r, st)).astype(int); Cc = np.rint(np.einsum('nk,vuk->nvu', c, st)).astype(int); K = G[np.arange(len(base))[:, None, None], R, Cc]  # simpul global tingkat 3
u3 = t3['asal']; Kl = np.searchsorted(u3, K); assert (u3[Kl] == K).all()
Q = d3['P']; NN = normal(Q, d3['F'])

import scipy.sparse as sp
F3 = d3['F']; A = sp.coo_matrix((np.ones(4 * len(F3)), (F3.ravel(), np.roll(F3, -1, 1).ravel())), shape=(len(Q),) * 2).tocsr(); A = A + A.T; A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; CV = []; H = Q.copy()
for k in range(24):
    H = .4 * H + .6 * (A @ H)
    if k in (2, 23): CV.append(((H - Q) * NN).sum(1) * 1000)
CV = np.stack(CV, 1)
# rasterkan segitiga
n = len(base); T3, U3, fi, sd = a['T3'], a['U3'], a['fi'], a['sudut']; pas = np.full((UK, UK), -1); bar = np.zeros((UK, UK, 3), 'f')
for i in range(len(T3)):
    uv = U3[i] * UK - .5; lo = np.maximum(np.floor(uv.min(0)).astype(int), 0); hi = np.minimum(np.ceil(uv.max(0)).astype(int), UK - 1); X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); e1, e2 = uv[1] - uv[0], uv[2] - uv[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
    if abs(det) < 1e-9: continue
    dx, dy = X - uv[0, 0], Y - uv[0, 1]; b1 = (dx * e2[1] - dy * e2[0]) / det; b2 = (dy * e1[0] - dx * e1[1]) / det; m = (b1 >= -1e-4) & (b2 >= -1e-4) & (b1 + b2 <= 1.0001); yy, xx = Y[m], X[m]; pas[yy, xx] = i; bar[yy, xx] = np.stack([1 - b1 - b2, b1, b2], -1)[m]
yy, xx = np.nonzero(pas >= 0); t = pas[yy, xx]; B = bar[yy, xx].astype(float); print('teksel', len(t), len(t) / UK / UK)
kiri = fi[t] >= n; qf = np.where(kiri, fi[t] - n, fi[t]); sk = sd[t]; sk = np.where(kiri[:, None], sk, 3 - sk)  # muka kiri dibalik urutannya
su = np.array([0, 1, 1, 0])[sk]; sv = np.array([0, 0, 1, 1])[sk]; u = (su * B).sum(1) * 4; v = (sv * B).sum(1) * 4; iu = np.clip(u.astype(int), 0, 3); iv = np.clip(v.astype(int), 0, 3); fu, fv = (u - iu)[:, None], (v - iv)[:, None]
def ambil(A): return (A[Kl[qf, iv, iu]] * (1 - fu) + A[Kl[qf, iv, iu + 1]] * fu) * (1 - fv) + (A[Kl[qf, iv + 1, iu]] * (1 - fu) + A[Kl[qf, iv + 1, iu + 1]] * fu) * fv
PT = ambil(Q); NT = satuan(ambil(NN)); WT = ambil(d3['Wh']); CT = ambil(CV)
e = lambda A: (A[t] * B[..., None]).sum(1)
np.savez('data/teksel.npz', yy=yy, xx=xx, kiri=kiri, P=PT.astype('f'), N=NT.astype('f'), W=WT.astype('f'), C=CT.astype('f'), LT=e(a['T']).astype('f'), LN=e(a['N']).astype('f'), LS=a['S'][t, 0], pulau=t, UK=UK)
LP = e(a['P'][T3]) * np.where(kiri, -1, 1)[:, None] ** np.array([1, 0, 0]); j = np.linalg.norm(LP - PT, axis=1) * 1000; print('jarak tinggi-rendah mm: rata', j.mean().round(3), 'p99', np.percentile(j, 99).round(3), 'maks', j.max().round(3))
