"""Pratinjau cepat tanpa Blender: segitiga dicuplik jadi titik, disorot arah normal. gambar([(V,F,warna)], arah, f)"""
import numpy as np
from PIL import Image
def _titik(V, F, w, n):
    F = np.asarray(F); T = F if F.shape[1] == 3 else np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; N = np.cross(b - a, c - a); L = np.linalg.norm(N, axis=1); m = np.maximum(1, (L * .5 * n).astype(int)); i = np.repeat(np.arange(len(T)), m); r = np.random.default_rng(1).random((len(i), 2)); s = r.sum(1) > 1; r[s] = 1 - r[s]; P = a[i] + (b - a)[i] * r[:, :1] + (c - a)[i] * r[:, 1:]; w = np.asarray(w, float)
    if w.ndim == 2: C = w[T[i, 0]] * (1 - r.sum(1))[:, None] + w[T[i, 1]] * r[:, :1] + w[T[i, 2]] * r[:, 1:]
    else: C = np.broadcast_to(w, (len(i), 3))
    return P, (N / (L[:, None] + 1e-12))[i], C
def satu(O, yaw, pitch=0, uk=(420, 720), pusat=(0, 0, .85), tinggi=1.9, rapat=3.):
    y, p = np.radians(yaw), np.radians(pitch); f = np.array([-np.sin(y) * np.cos(p), np.cos(y) * np.cos(p), -np.sin(p)]); r = np.array([np.cos(y), np.sin(y), 0]); u = np.cross(r, f); s = uk[1] / tinggi; I = np.full((uk[1], uk[0], 3), .16); Z = np.full(uk[0] * uk[1], 1e9); PP, NN, CC = [], [], []
    for V, F, w in O: a, b, c = _titik(V, F, w, rapat * s * s); PP.append(a); NN.append(b); CC.append(c)
    P, N, C = map(np.concatenate, (PP, NN, CC)); d = P - np.array(pusat); x = (uk[0] / 2 + d @ r * s).astype(int); z = (uk[1] / 2 - d @ u * s).astype(int); k = (x >= 0) & (x < uk[0]) & (z >= 0) & (z < uk[1]); q = (z * uk[0] + x)[k]; dl = (d @ f)[k]; o = np.argsort(-dl); L = np.array([-.45, -.6, .66]); L = r * -.45 - f * .62 + u * .64; nn = N[k]; nn = nn * np.sign(-(nn @ f))[:, None]; sh = .18 + .82 * np.clip(nn @ L, 0, 1); I.reshape(-1, 3)[q[o]] = (C[k] * sh[:, None])[o]; return I
def gambar(daftar, sudut, f, kolom=None, **k):
    G = [satu(O, *(a if np.ndim(a) else (a,)), **k) for O in daftar for a in sudut]; kolom = kolom or len(sudut); G += [G[0] * 0] * (-len(G) % kolom); I = np.concatenate([np.concatenate(G[i:i + kolom], 1) for i in range(0, len(G), kolom)]); Image.fromarray((np.clip(I, 0, 1) ** .8 * 255).astype(np.uint8)).save(f, quality=90)
