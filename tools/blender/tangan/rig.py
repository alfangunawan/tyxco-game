"""Bobot panas, luruskan jari, skala -> data/diam{1,3}.npz (ruang tangan kanan, meter) + data/rangka.json"""
from alat import *; import scipy.sparse as sp; from scipy.sparse.linalg import splu
H = json.load(open('data/sendi.json')); d3, d1 = np.load('data/k3.npz'), np.load('data/k1.npz'); P, F = d3['P'] * 100, d3['F']; N = normal(P, F); O = np.array([.30, 1.2, .30])
H['manis'][1] = [3.68, 12.2, 1.60]; H['manis'][2] = [4.26, 14.2, .72]
ROLL = {'telunjuk': -7, 'tengah': -3, 'manis': 4, 'kelingking': 12}; KIPAS = {'telunjuk': -5, 'tengah': 0, 'manis': 5.5, 'kelingking': 13}
S = np.array([1.04, 1.12, 1.04]) / 100
Ka, Kd = {}, {}  # rangka asal dan diam (posisi cm)
sikuA = np.array([-1.83, -11.6, .28]); Ka['siku'] = T(kerangka(O - sikuA, [0, 0, 1]), O); Kd['siku'] = T(np.eye(3), O); Ka['tangan'] = Kd['tangan'] = T(np.eye(3), O); seg = {'siku': [(sikuA * 1.3, O)], 'tangan': []}; panjang = {}
for j in JARI:
    J = np.array(H[j]); L = np.linalg.norm(np.diff(J, axis=0), axis=1); panjang[j] = L
    if j == 'jempol':
        zr = np.array([-.93, 0, .36]); Y0 = satuan(J[2] - J[1]); zr = kerangka(Y0, zr) @ ry(np.radians(-17)) @ np.array([0, 0, 1.]); Y = [satuan(J[i + 1] - J[i]) for i in range(3)]; ydiam = [Y[0], satuan(Y[1] * .75 + Y[0] * .25), None]; ydiam[2] = satuan(ydiam[1] + .0 * Y[2]); p = J[0].copy()
        for i in range(3): Ka[f'{j}{i+1}'] = T(kerangka(Y[i], zr), J[i]); Kd[f'{j}{i+1}'] = T(kerangka(ydiam[i], zr), p); p = p + ydiam[i] * L[i]
    else:
        a = np.radians(KIPAS[j]); y = np.array([np.sin(a), np.cos(a), 0]); r = np.radians(ROLL[j]); zr = np.array([np.sin(r), 0, np.cos(r)]); p = J[0].copy()
        for i in range(3): Ka[f'{j}{i+1}'] = T(kerangka(J[i + 1] - J[i], zr), J[i]); Kd[f'{j}{i+1}'] = T(kerangka(y, zr), p); p = p + y * L[i]
    for i in range(3): seg[f'{j}{i+1}'] = [(J[i], J[i + 1] - (0 if i < 2 else satuan(J[3] - J[2]) * .35))]
    seg['tangan'].append((O, J[0] - satuan(J[0] - O) * .25))
seg['tangan'] += [(np.array(H['telunjuk'][0]) - [0, .3, 0], np.array(H['kelingking'][0]) - [0, .3, 0]), (np.array([-.5, 3, .3]), np.array([3.2, 3, .3]))]
def jarak(a, b): ab = b - a; t = np.clip((P - a) @ ab / (ab @ ab), 0, 1); q = a + t[:, None] * ab; v = P - q; dd = np.linalg.norm(v, axis=1); return dd + np.where((v * N).sum(1) < 0, 1.2, 0)
Dm = np.stack([np.min([jarak(*s) for s in seg[b]], axis=0) for b in TULANG], 1); m = Dm.argmin(1); dmin = Dm.min(1); L, ar = laplace(P, F)
CJ = {'siku': 1.2, 'tangan': 1.6}; c = np.array([CJ.get(b, 3.2 if b[-1] != '1' else (2.2 if b[:-1] != 'jempol' else 1.3)) for b in TULANG])[m]
h = c / np.maximum(dmin, .15) ** 2 * ar; lu = splu((L + sp.diags(h)).tocsc()); W = np.stack([lu.solve(h * (m == i)) for i in range(len(TULANG))], 1); W = np.clip(W, 0, 1)
def batas(W, k=4): i = np.argsort(-W, 1)[:, k:]; W = W.copy(); a = -np.sort(-W, 1)[:, k:k + 1]; W = np.maximum(W - np.maximum(a, .012), 0); return W / W.sum(1, keepdims=True)
W4 = batas(W); M = np.stack([Kd[b] @ np.linalg.inv(Ka[b]) for b in TULANG]); Q = dqs(P, W / W.sum(1, keepdims=True), M); Q = (Q - O) * S
A = sp.coo_matrix((np.ones(4 * len(F)), (np.r_[F[:, 0], F[:, 1], F[:, 2], F[:, 3]], np.r_[F[:, 1], F[:, 2], F[:, 3], F[:, 0]])), shape=(len(P),) * 2).tocsr(); A = A + A.T; A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; H1 = Q.copy()
for _ in range(60): H1 = .5 * H1 + .5 * (A @ H1)
beda = Q - H1; punggung = np.clip((normal(Q, F)[:, 2] + .2) / .6, 0, 1)[:, None]; tepi = np.clip((Q[:, 1:2] + .19) / .02, 0, 1); ujungjari = np.clip(W[:, [i for i, b in enumerate(TULANG) if b.endswith('3')]].sum(1, keepdims=True) * 1.5, 0, 1); Q = Q + beda * (.12 + .38 * punggung) * tepi * (1 - ujungjari)
R = {}
for b in TULANG:
    K = Kd[b]; p = (K[:3, 3] - O) * S; y = K[:3, 1] * S; z = K[:3, 2] / S; R[b] = T(kerangka(y, z), p)
ujung = {j: ((Kd[j + '3'][:3, 3] + Kd[j + '3'][:3, 1] * panjang[j][2] - O) * S).tolist() for j in JARI}
from scipy.spatial import cKDTree
u1 = cKDTree(d3['P']).query(d1['P'])[1]; np.savez('data/diam3.npz', P=Q, F=F, UF=d3['UF'], W=W4, Wh=W); np.savez('data/diam1.npz', P=Q[u1], F=d1['F'], UF=d1['UF'], W=W4[u1]); json.dump({'tulang': {b: R[b].tolist() for b in TULANG}, 'ujung': ujung}, open('data/rangka.json', 'w'))
print('kotak', Q.min(0).round(4), Q.max(0).round(4), 'ujung', {k: np.round(v, 4).tolist() for k, v in ujung.items()})
for b in TULANG: print(b, R[b][:3, 3].round(4), 'Y', R[b][:3, 1].round(3), 'Z', R[b][:3, 2].round(3))
