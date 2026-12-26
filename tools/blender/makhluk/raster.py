"""Rasterisasi segitiga ke ruang piksel (vektor penuh). segi(P2 (T,3,2) piksel, A (T,3,k), (h,w), zkey=None, lipat=False) -> (h,w,k), topeng"""
import numpy as np
from scipy.ndimage import distance_transform_edt
def segi(P, A, uk, z=None, lipat=False, blok=400000):
    h, w = uk; k = A.shape[-1]; B = np.zeros((h * w, k), np.float32); M = np.zeros(h * w, bool); Z = np.full(h * w, -1e18); P = P.astype(np.float64); d = (P[:, 1, 0] - P[:, 0, 0]) * (P[:, 2, 1] - P[:, 0, 1]) - (P[:, 2, 0] - P[:, 0, 0]) * (P[:, 1, 1] - P[:, 0, 1]); ok = np.abs(d) > 1e-9; P, A, d = P[ok], A[ok], d[ok]; z = None if z is None else z[ok]; lo = np.floor(P.min(1) - .5).astype(int); hi = np.ceil(P.max(1) - .5).astype(int); bw = hi - lo + 1; kel = 2 ** np.ceil(np.log2(np.maximum(bw.max(1), 1))).astype(int)
    for b in np.unique(kel):
        s_ = np.flatnonzero(kel == b); n = max(1, blok // int(b * b)); oy, ox = np.mgrid[0:b, 0:b]; ox, oy = ox.reshape(-1), oy.reshape(-1)
        for i in range(0, len(s_), n):
            s = s_[i:i + n]; X = lo[s, 0][:, None] + ox; Y = lo[s, 1][:, None] + oy; px, py = X + .5, Y + .5; a, b1, c = P[s, 0], P[s, 1], P[s, 2]; D = d[s][:, None]; w1 = ((px - a[:, :1]) * (c[:, 1:] - a[:, 1:]) - (c[:, :1] - a[:, :1]) * (py - a[:, 1:])) / D; w2 = ((b1[:, :1] - a[:, :1]) * (py - a[:, 1:]) - (px - a[:, :1]) * (b1[:, 1:] - a[:, 1:])) / D; w0 = 1 - w1 - w2; e = -1e-6; m = (w0 >= e) & (w1 >= e) & (w2 >= e) & (Y >= 0) & (Y < h)
            if lipat: X = X % w
            else: m &= (X >= 0) & (X < w)
            t, j = np.nonzero(m); q = Y[t, j] * w + X[t, j]; W = np.stack([w0[t, j], w1[t, j], w2[t, j]], -1); v = np.einsum('ni,nik->nk', W, A[s[t]])
            if z is None: B[q] = v; M[q] = True
            else:
                zz = (W * z[s[t]]).sum(1); o = np.argsort(zz); q, v, zz = q[o], v[o], zz[o]; m2 = zz > Z[q]; q, v, zz = q[m2], v[m2], zz[m2]; B[q] = v; Z[q] = zz; M[q] = True
    return B.reshape(h, w, k), M.reshape(h, w)
def isi(B, M, jarak=None): # perluas ke luar pulau supaya mipmap bersih
    d, i = distance_transform_edt(~M, return_indices=True); R = B[i[0], i[1]]
    if jarak is not None: R = np.where((d <= jarak)[..., None], R, B)
    return R
def tri(F): return np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
