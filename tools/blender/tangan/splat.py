"""Potret cepat tanpa Blender: raster titik-titik barisentrik dengan z-buffer. potret(P,F,warna,arah,pusat,ukuran,px) -> gambar uint8"""
import numpy as np; from PIL import Image, ImageDraw
def basis(a, up=(0, 0, 1.)):
    a = np.array(a, float); a /= np.linalg.norm(a); up = np.array(up, float)
    if abs(a @ up) > .95: up = np.array([0, 1., 0])
    r = np.cross(a, up); r /= np.linalg.norm(r); return np.stack([r, np.cross(r, a), -a])   # a = arah pandang
def segitiga(F): F = np.asarray(F); return F if F.shape[1] == 3 else np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
def potret(bagian, arah, pusat, uk, px=420, up=(0, 0, 1.), L=(-.5, .7, .6)):
    B = basis(arah, up); Z = np.full(px * px, -1e9); C = np.full((px * px, 3), .19); L = np.array(L, float); L /= np.linalg.norm(L)
    for P, F, w in bagian:
        T = segitiga(F); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
        for k in range(3): np.add.at(N, T[:, k], n)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-20; Q = (P - np.asarray(pusat)) @ B.T; NN = N @ B.T; s = px / uk
        e = np.max([np.linalg.norm(Q[T[:, i]][:, :2] - Q[T[:, (i + 1) % 3]][:, :2], axis=1) for i in range(3)], 0) * s; m = np.clip(np.ceil(e * 1.6).astype(int), 1, 200)
        for k in np.unique(m):
            t = T[m == k]; i, j = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); ok = i + j <= k; a, b = i[ok] / k, j[ok] / k; W = np.stack([1 - a - b, a, b], 1)
            q = np.einsum('sk,tkc->tsc', W, Q[t]).reshape(-1, 3); g = np.einsum('sk,tkc->tsc', W, NN[t]).reshape(-1, 3); x = (q[:, 0] * s + px / 2).astype(int); y = (px / 2 - q[:, 1] * s).astype(int); v = (x >= 0) & (x < px) & (y >= 0) & (y < px); x, y, q, g = x[v], y[v], q[v], g[v]
            o = np.argsort(q[:, 2]); id_ = (y * px + x)[o]; z = q[o, 2]; g = g[o]; bk = np.zeros(px * px, int) - 1; bk[id_] = np.arange(len(id_)); u = np.nonzero(bk >= 0)[0]; r = bk[u]; h = z[r] > Z[u]; u, r = u[h], r[h]; Z[u] = z[r]; gg = g[r] / (np.linalg.norm(g[r], axis=1, keepdims=True) + 1e-9); gg = np.where(gg[:, 2:] < 0, -gg * [1, 1, 1], gg); d = np.clip(gg @ L, 0, 1); f = .22 + .68 * d + .10 * gg[:, 2]; c = np.array(w)[None] * f[:, None]; C[u] = c
    return (np.clip(C, 0, 1) ** (1 / 1.6) * 255).astype('uint8').reshape(px, px, 3)
def lembar(G, kol, keluar, nama=None):
    h, w = G[0].shape[:2]; L = Image.new('RGB', (kol * w, -(-len(G) // kol) * h))
    for i, g in enumerate(G):
        im = Image.fromarray(g)
        if nama: ImageDraw.Draw(im).text((5, 4), nama[i], fill=(255, 230, 80))
        L.paste(im, (i % kol * w, i // kol * h))
    L.save(keluar, quality=90)
