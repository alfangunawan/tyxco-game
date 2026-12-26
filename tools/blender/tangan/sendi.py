"""Cari pusat sendi dari irisan jari (ruang kanon, cm)."""
import numpy as np, json
from scipy.sparse.csgraph import dijkstra; import scipy.sparse as sp
d = np.load('data/k3.npz'); P, F = d['P'] * 100, d['F']
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); W = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); G = sp.coo_matrix((W, (E[:, 0], E[:, 1])), shape=(len(P),) * 2).tocsr()
# tebakan awal (x, y) tampak punggung; z dari irisan
T = {'telunjuk': [(-2.0, 8.3), (-1.85, 12.7), (-1.6, 14.75), (-1.4, 17.0)], 'tengah': [(.5, 8.7), (.85, 13.1), (1.35, 15.4), (1.9, 18.1)], 'manis': [(2.75, 8.1), (3.55, 12.2), (4.2, 14.2), (4.75, 16.65)], 'kelingking': [(4.35, 7.0), (6.35, 10.1), (7.4, 11.6), (8.6, 13.35)], 'jempol': [(-2.4, 2.2), (-4.35, 5.3), (-4.75, 8.4), (-5.7, 10.85)]}
H = {}; ruas = {}
for n, t in T.items():
    t = np.array(t); z0 = -3.4 if n == 'jempol' else 0.; tip = np.argmin(np.linalg.norm(P[:, :2] - t[3], axis=1) + (0 if n == 'jempol' else 0) * 1); D = dijkstra(G, False, tip); ruas[n] = D
    J = np.c_[t, np.full(4, z0)]; J[3] = P[tip]
    if n == 'jempol': J[0, 2] = -.6; J[1, 2] = -2.0; J[2, 2] = -2.9
    for it in range(12):
        for i in (range(0, 3) if n != 'jempol' else (1, 2)):
            a = J[i - 1] if i else J[0] - (J[1] - J[0]) * .5; u = J[i + 1] - a; u /= np.linalg.norm(u); q = P - J[i]; s = q @ u; r = np.linalg.norm(q - s[:, None] * u, axis=1); mx = np.linalg.norm(J[3] - J[i]) * 1.0
            k = (abs(s) < .12) & (r < (1.35 if i or n == 'jempol' else 1.5)) & (D < mx * 1.35 + 1.2)
            if i == 0 and n != 'jempol':  # pangkal jari: hanya tinggi z yang diambil dari irisan
                kk = (abs(P[:, 0] - J[0, 0]) < .3) & (abs(P[:, 1] - J[0, 1]) < .3); J[0, 2] = (np.percentile(P[kk, 2], 97) * .60 + np.percentile(P[kk, 2], 3) * .40); continue
            z = np.array([0, 0, 1.]) if n != 'jempol' else np.array([-1., 0, 0]); z = z - z @ u * u; z /= np.linalg.norm(z); x = np.cross(u, z); c = P[k]
            J[i] += x * ((c - J[i]) @ x).min() * .5 + x * ((c - J[i]) @ x).max() * .5; h = (c - J[i]) @ z; J[i] += z * (h.max() * .57 + h.min() * .43)
    H[n] = J.round(3).tolist(); print(n, J.round(2).tolist(), 'ruas', np.linalg.norm(np.diff(J, axis=0), axis=1).round(2))
k = abs(P[:, 1] - 1.2) < .15; print('pergelangan', P[k].min(0), P[k].max(0)); k = P[:, 1] < -9; print('siku arah', P[k].mean(0)); k = abs(P[:, 1] + 6) < .15; print(P[k].min(0), P[k].max(0))
H['pergelangan'] = [.35, 1.2, .35]; json.dump(H, open('data/sendi.json', 'w'))
