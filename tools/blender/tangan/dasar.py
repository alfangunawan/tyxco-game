"""Potong tangan dari badan, selaraskan ke ruang tangan kanan (asal = pergelangan, Y ke jari, Z ke punggung)."""
import numpy as np
d = np.load('data/badan.npz'); P0, L0, N0 = d['P0'], d['L0'], d['N0']; P1, P3 = d['P1'], d['P3']
nV = len(P0); start = np.r_[0, np.cumsum(N0)]
def pilih_muka(P, L, N, z=1.0):
    s = np.r_[0, np.cumsum(N)]; F = [L[s[i]:s[i + 1]] for i in range(len(N))]; return F
def potong(lv, z0=.995):
    P, L, N, U = d[f'P{lv}'], d[f'L{lv}'], d[f'N{lv}'], d[f'U{lv}']; assert lv == 0 or (N == 4).all()
    if lv == 0: return None
    F = L.reshape(-1, 4); UF = U.reshape(-1, 4, 2); C = P[F].mean(1); k = (C[:, 0] > .24) & (C[:, 2] < z0) & (C[:, 2] > .69); F = F[k]; UF = UF[k]
    # komponen terbesar yang memuat ujung jari
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]); g = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), shape=(len(P),) * 2); _, lab = connected_components(g, False)
    t = lab[np.argmin(np.where(P[:, 0] > .3, np.abs(P - np.array([.43, -.1, .73])).sum(1), 9))]; k = lab[F[:, 0]] == t; return P, F[k], UF[k]
# peta titik tingkat 1 -> tingkat 3
E0 = None
if __name__ == '__main__':
    for lv in (1, 2, 3):
        P, F, UF = potong(lv); u = np.unique(F); print(lv, 'muka', len(F), 'titik', len(u), P[u].min(0).round(3), P[u].max(0).round(3), 'uv', UF.min((0, 1)).round(3), UF.max((0, 1)).round(3)); np.savez(f'data/t{lv}.npz', P=P[u], F=np.searchsorted(u, F), UF=UF, asal=u)
    a, b = np.load('data/t1.npz'), np.load('data/t3.npz'); from scipy.spatial import cKDTree
    D, _ = cKDTree(b['P']).query(a['P']); print('jarak tingkat1->3 maks', D.max(), D.mean())
