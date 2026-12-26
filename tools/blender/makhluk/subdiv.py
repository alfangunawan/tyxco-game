"""Catmull-Clark untuk jala segi empat dengan tepi terbuka. Titik asli tetap di awal: V baru = [titik, tepi, muka]."""
import numpy as np
def tepi(F):
    e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, i = np.unique(e, axis=0, return_inverse=True); return u, i.reshape(-1).reshape(F.shape)
def topologi(F, n):
    E, fe = tepi(F); i = np.arange(len(F)); e = n + fe; f = n + len(E) + i; return np.concatenate([np.stack([F[:, k], e[:, k], f, e[:, k - 1]], 1) for k in range(4)]), E, fe
def halus(V, F, licin=True): # licin False: hanya bagi dua (linear)
    n = len(V); F2, E, fe = topologi(F, n); fp = V[F].mean(1); em = V[E].mean(1); cnt = np.bincount(fe.reshape(-1), minlength=len(E)); fs = np.zeros_like(em); np.add.at(fs, fe.reshape(-1), np.repeat(fp, 4, 0)); dalam = cnt == 2
    if not licin: return np.concatenate([V, em, fp]), F2
    ep = np.where(dalam[:, None], (em * 2 + fs) / 4, em); vf = np.zeros_like(V); nf = np.bincount(F.reshape(-1), minlength=n); np.add.at(vf, F.reshape(-1), np.repeat(fp, 4, 0)); ve = np.zeros_like(V); ne = np.bincount(E.reshape(-1), minlength=n); np.add.at(ve, E.reshape(-1), np.repeat(em, 2, 0)); b = np.zeros(n, bool); b[E[~dalam].reshape(-1)] = True; bt = np.zeros_like(V); nb = np.bincount(E[~dalam].reshape(-1), minlength=n); np.add.at(bt, E[~dalam].reshape(-1), np.repeat(em[~dalam], 2, 0))
    m = np.maximum(nf, 1)[:, None]; W = (vf / m + 2 * ve / np.maximum(ne, 1)[:, None] + (m - 3) * V) / m; W = np.where(b[:, None], np.where(nb[:, None] == 2, bt / 4 + V / 2, V), W); return np.concatenate([W, ep, fp]), F2
def bobot(W, F): return halus(W, F, False)[0]
def normal(V, F):
    n = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]]); N = np.zeros_like(V)
    for k in range(4): np.add.at(N, F[:, k], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
