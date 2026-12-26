import numpy as np
w = np.array([.373, -.0666, .8705]); m = np.array([.405, -.1156, .798])
def normal(P, F):
    n = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); N = np.zeros_like(P); [np.add.at(N, F[:, i], n) for i in range(4)]; return N / np.linalg.norm(N, axis=1, keepdims=True)
d = np.load('data/t3.npz'); P, F = d['P'].astype(float), d['F']; N = normal(P, F); Y = m - w; L = np.linalg.norm(Y); Y /= L
t = (P - w) @ Y; r = P - w - t[:, None] * Y; k = (t > .02) & (t < L * .95) & (N[:, 0] > .75) & (np.linalg.norm(r, axis=1) < .05); Z = N[k].mean(0); Z -= Z @ Y * Y; Z /= np.linalg.norm(Z); X = np.cross(Y, Z); print('n', k.sum(), 'Y', Y, 'Z', Z, 'X', X, L)
# tangan kiri tokoh: X kanan. Cerminkan supaya jadi tangan KANAN (jempol ke -X).
R = np.stack([-X, Y, Z]); np.savez('data/kanon.npz', R=R, w=w)
for lv in (1, 3):
    d = np.load(f'data/t{lv}.npz'); Q = (d['P'] - w) @ R.T; np.savez(f'data/k{lv}.npz', P=Q, F=d['F'][:, ::-1], UF=d['UF'][:, ::-1]); print(lv, Q.min(0).round(4), Q.max(0).round(4))
