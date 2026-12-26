"""Derau 3D (Perlin, Worley) untuk texel; semua koordinat dunia supaya tidak ada sambungan UV."""
import os; os.environ.setdefault('NUMBA_CACHE_DIR', 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/tmp/numba'); os.environ.setdefault('NUMBA_NUM_THREADS', '8')
import numpy as np, numba as nb
@nb.njit(inline='always')
def _h(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 974634777) & 0xffffffff; n = ((n ^ (n >> 13)) * 1103515245) & 0xffffffff; n = ((n ^ (n >> 16)) * 668265263) & 0xffffffff; return n ^ (n >> 15)
@nb.njit(inline='always')
def _g(h, x, y, z):
    h &= 15; u = x if h < 8 else y; v = y if h < 4 else (x if h == 12 or h == 14 else z); return (u if h & 1 == 0 else -u) + (v if h & 2 == 0 else -v)
@nb.njit(parallel=True, cache=True, fastmath=True)
def perlin(P, f, s):
    o = np.empty(len(P), np.float32)
    for n in nb.prange(len(P)):
        x, y, z = P[n, 0] * f + 100, P[n, 1] * f + 100, P[n, 2] * f + 100; i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); x -= i; y -= j; z -= k
        u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10)
        a = _g(_h(i, j, k, s), x, y, z) * (1 - u) + _g(_h(i + 1, j, k, s), x - 1, y, z) * u; b = _g(_h(i, j + 1, k, s), x, y - 1, z) * (1 - u) + _g(_h(i + 1, j + 1, k, s), x - 1, y - 1, z) * u
        c = _g(_h(i, j, k + 1, s), x, y, z - 1) * (1 - u) + _g(_h(i + 1, j, k + 1, s), x - 1, y, z - 1) * u; d = _g(_h(i, j + 1, k + 1, s), x, y - 1, z - 1) * (1 - u) + _g(_h(i + 1, j + 1, k + 1, s), x - 1, y - 1, z - 1) * u
        o[n] = (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
    return o
def fbm(P, f, s=0, n=4, g=.5):
    a, o, t = 1., 0., 0.
    for i in range(n): o = o + a * perlin(P, f * 2 ** i, s + i); t += a; a *= g
    return o / t * 1.6
@nb.njit(parallel=True, cache=True, fastmath=True)
def worley(P, f, s):
    """-> F1, F2 (satuan sel), id sel 0..1"""
    A = np.empty((len(P), 3), np.float32)
    for n in nb.prange(len(P)):
        x, y, z = P[n, 0] * f + 200, P[n, 1] * f + 200, P[n, 2] * f + 200; i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); d1 = 9.; d2 = 9.; q = 0
        for a in range(i - 1, i + 2):
            for b in range(j - 1, j + 2):
                for c in range(k - 1, k + 2):
                    h = _h(a, b, c, s); e = _h(a, b, c, s + 77); g = _h(a, b, c, s + 153); u = a + (h & 1023) / 1023. - x; v = b + (e & 1023) / 1023. - y; w = c + (g & 1023) / 1023. - z; d = u * u + v * v + w * w
                    if d < d1: d2 = d1; d1 = d; q = h
                    elif d < d2: d2 = d
        A[n, 0] = np.sqrt(d1); A[n, 1] = np.sqrt(d2); A[n, 2] = ((q >> 10) & 1023) / 1023.
    return A
def hl(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def gs(d, s): return np.exp(-(d / s) ** 2 * .5)
