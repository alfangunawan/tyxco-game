"""Rasterisasi UV dan pratinjau 3D cepat (numba)."""
import os; os.environ.setdefault('NUMBA_CACHE_DIR', 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/tmp/numba'); os.environ.setdefault('NUMBA_NUM_THREADS', '8')
import numpy as np, numba as nb
@nb.njit(cache=True)
def _raster(P, H, W, tid, ba, z):
    for t in range(P.shape[0]):
        x0, y0, z0 = P[t, 0]; x1, y1, z1 = P[t, 1]; x2, y2, z2 = P[t, 2]
        d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(d) < 1e-12: continue
        a = max(0, int(np.floor(min(x0, x1, x2) - .5))); b = min(W - 1, int(np.ceil(max(x0, x1, x2) - .5)))
        c = max(0, int(np.floor(min(y0, y1, y2) - .5))); e = min(H - 1, int(np.ceil(max(y0, y1, y2) - .5)))
        for j in range(c, e + 1):
            for i in range(a, b + 1):
                px = i + .5; py = j + .5
                w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / d; w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / d; w0 = 1 - w1 - w2
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                q = w0 * z0 + w1 * z1 + w2 * z2
                if q > z[j, i]: z[j, i] = q; tid[j, i] = t; ba[j, i, 0] = w0; ba[j, i, 1] = w1; ba[j, i, 2] = w2
def raster(P, H, W):
    """P (T,3,3): x,y piksel, z besar = depan. -> id segitiga (-1 kosong), barisentrik, z"""
    tid = np.full((H, W), -1, np.int32); ba = np.zeros((H, W, 3), np.float32); z = np.full((H, W), -1e9, np.float64); _raster(np.ascontiguousarray(P, np.float64), H, W, tid, ba, z); return tid, ba, z
def uv_raster(UV, FT, H, W=None):
    """v=0 di atas gambar (gaya glTF)."""
    W = W or H; p = np.zeros((len(FT), 3, 3)); p[..., 0] = UV[FT, 0] * W; p[..., 1] = UV[FT, 1] * H; return raster(p, H, W)[:2]
def isi(a, F, tid, ba):
    """Interpolasi atribut titik a[F] ke piksel."""
    m = tid >= 0; h = np.zeros(tid.shape + a.shape[1:], np.float32); h[m] = np.einsum('ij,ij...->i...', ba[m], a[F[tid[m]]]); return h
@nb.njit(cache=True)
def _lebar(img, m, n):
    H, W, C = img.shape
    for _ in range(n):
        m2 = m.copy(); im = img
        for y in range(H):
            for x in range(W):
                if m[y, x]: continue
                k = 0; s = np.zeros(C, img.dtype)
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        j = y + dy; i = x + dx
                        if 0 <= j < H and 0 <= i < W and m[j, i]: s += im[j, i]; k += 1
                if k: img[y, x] = s / k; m2[y, x] = True
        m = m2
def lebarkan(img, m, n=8):
    b = np.ascontiguousarray(img if img.ndim == 3 else img[..., None], np.float32).copy(); _lebar(b, m.copy(), n); return b if img.ndim == 3 else b[..., 0]
def normal(V, F):
    n = np.zeros_like(V); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, F[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def potret(V, F, arah=0, ke=None, tinggi=2., res=700, warna=None, atas=0, UV=None, FT=None, gambar=None, rasio=1.):
    """Render ortografik cepat untuk melihat bentuk. arah: derajat keliling Y (0 = dari depan)."""
    a, b = np.radians(arah), np.radians(atas); f = np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)]); r = np.array([np.cos(a), 0, -np.sin(a)]); u = np.cross(f, r)
    ke = np.array(ke if ke is not None else (V.max(0) + V.min(0)) / 2); s = res / tinggi; W = int(res * rasio); Q = V - ke; P = np.stack([Q @ r * s + W / 2, res / 2 - Q @ u * s, Q @ f], 1); N = normal(V, F); tid, ba, _ = raster(P[F], res, W); m = tid >= 0
    n = isi(N, F, tid, ba); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); L = np.array([[.5, .6, .7], [-.8, .1, .35], [0, .2, -1.]]); L /= np.linalg.norm(L, axis=1, keepdims=True); L = L @ np.stack([r, u, f]); c = np.array([[1, .95, .88], [.25, .3, .42], [.1, .1, .12]])
    al = np.full((res, W, 3), .55, np.float32)
    if warna is not None: al = isi(warna, F, tid, ba)
    if gambar is not None:
        uv = isi(UV, FT, tid, ba); g = gambar; al = g[np.clip((uv[..., 1] % 1 * g.shape[0]).astype(int), 0, g.shape[0] - 1), np.clip((uv[..., 0] % 1 * g.shape[1]).astype(int), 0, g.shape[1] - 1)]; al = np.where(al < .04, al / 12.92, ((al + .055) / 1.055) ** 2.4)
    h = np.zeros((res, W, 3)) + .03
    li = (np.maximum(n @ L.T, 0) @ c) + .08; h[m] = (al * li)[m]; h = np.clip(h, 0, 1); return (np.where(h < .0031, h * 12.92, 1.055 * h ** (1 / 2.4) - .055) * 255).astype(np.uint8)
def simpan(f, *g):
    from PIL import Image; h = max(x.shape[0] for x in g); Image.fromarray(np.concatenate([np.pad(x, ((0, h - x.shape[0]), (0, 0), (0, 0))) for x in g], 1)).save(f, quality=88)
