"""Tekstur tali tambang (berulang) dan atlas alat: lakban cokelat, lakban bening, logam staples."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter as gf
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tek', ''); rng = np.random.default_rng(9); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def derau(h, w, k, okt=4, kasar=.55, ar=(1, 1)):
    o = 0; a = 1.
    for i in range(okt): sy, sx = max(1, int(k * ar[0] * 2 ** i)), max(1, int(k * ar[1] * 2 ** i)); g = rng.normal(size=(sy, sx)); yy, xx = np.mgrid[0:h, 0:w]; o = o + a * map_coordinates(g, [yy / h * sy, xx / w * sx], order=1, mode='grid-wrap'); a *= kasar
    return (o - o.mean()) / o.std()
def simpan(n, c, t, r, m=0., ku=1.):
    gx = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) * ku; gy = (np.roll(t, -1, 0) - np.roll(t, 1, 0)) * ku; q = np.stack([-gx, gy, np.ones_like(gx)], -1); q /= np.linalg.norm(q, axis=-1, keepdims=True); f = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); f(c).save(K + n + '_warna.png'); f(q * .5 + .5).save(K + n + '_normal.png'); f(np.stack(np.broadcast_arrays(np.clip(1 - 2 * (gf(t, 6, mode='wrap') - t), .4, 1), r, m), -1)).save(K + n + '_orm.png')
H, W = 512, 256; yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / W, yy / H; f = (u * 1 + v * 4) * 3; ph = (f % 1) - .5; unt = np.sqrt(np.clip(1 - (ph * 2) ** 2, 0, 1)); serat = np.sin((u * 7 - v * 9) * 2 * np.pi * 3 + derau(H, W, 6) * 1.6) * .5 + derau(H, W, 40, 3, .7); t = unt * 9 + serat * .5; col = np.array([.50, .43, .31])[None, None] * (.55 + .45 * unt[..., None]) * (1 + .10 * serat[..., None]); g = sm(derau(H, W, 4), -.2, 1.6)[..., None]; col = col * (1 - .55 * g) + np.array([.10, .075, .05]) * .55 * g; simpan('daftar_tali', col, t, .86 + .05 * serat, 0, .35)
N = 512; h = N // 2; C = np.zeros((N, N, 3)); T = np.zeros((N, N)); Rr = np.zeros((N, N)); M = np.zeros((N, N))
for i, (w, r) in enumerate((((.34, .20, .085), .30), ((.52, .49, .40), .22), ((.40, .37, .34), .42), ((.2, .2, .2), .6))):
    y, x = np.mgrid[0:h, 0:h] / h; d = derau(h, h, 5, 5); kr = derau(h, h, 14, 3, .6, (.3, 1.6)); s = np.s_[i // 2 * h:(i // 2 + 1) * h, i % 2 * h:(i % 2 + 1) * h]; c = np.zeros((h, h, 3)) + w; gel = sm(derau(h, h, 9, 4), .6, 1.4)[..., None]; c = c * (1 + .12 * d[..., None]); c = c * (1 - .5 * gel) + np.array([.55, .48, .36]) * .5 * gel if i < 2 else c; tp = sm(np.abs(y - .5), .36, .5)[..., None]; c = c * (1 - .6 * tp) + np.array([.12, .09, .06]) * .6 * tp if i < 2 else c
    if i == 2: ka = sm(derau(h, h, 12, 4, .7), .0, 1.)[..., None]; c = c * (1 - ka) + np.array([.22, .09, .035]) * ka; M[s] = 1 - ka[..., 0]
    C[s] = c; T[s] = kr * 1.2 + d * .4; Rr[s] = r + .10 * np.abs(d) + .25 * gel[..., 0]
simpan('daftar_alat', C, T, np.clip(Rr, .1, 1), M, .5)
