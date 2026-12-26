"""Mulut pucat DAFTAR, dibangun dari rumus (python biasa): cincin sudut x jari dari kulit luar sampai rongga, gigi satu per satu, lidah.
Hasil: tmp/mulut.npz (A0 nyaris tertutup, A1 menganga, F, UV) dan tek/daftar_mulut_*.png"""
import numpy as np, os, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from scipy.interpolate import PchipInterpolator
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); rng = np.random.default_rng(4); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def kulit(phi, q, g):
    """phi sudut keliling (0 = sudut kanan, pi/2 = atas); q 0..1 dari kulit luar ke dalam; g bukaan 0..1. Kembali (…,3): x, y (minus = depan), z."""
    c, s = np.cos(phi), np.sin(phi); atas = s >= 0; w = .0262 * (1 - .20 * g); xn = np.sign(c) * np.abs(c) ** .92; e = np.clip(1 - np.abs(xn) ** 2.3, 0, 1); x = xn * w
    bow = .0024 * np.exp(-(x / .0040) ** 2) - .0014 * np.exp(-((np.abs(x) - .0078) / .0045) ** 2); zo = np.where(atas, .0092 * e ** .80 - bow * e, -.0118 * e ** .85); zi = np.where(atas, .0004 * e, -.0016 * e ** .8 - .0010 * e)
    bk = np.where(atas, .0070 * e ** .75, -.034 * e ** .62) * g; sudut = -.0085 * g * (1 - e); zi = zi + bk + sudut; zo = zo + bk * np.where(atas, .62, .90) + sudut
    # Titik kendali sepanjang q: 4 cincin kulit, batas bibir, tengah bibir, tepi dalam, masuk ke rongga.
    Q = [0, .16, .30, .42, .50, .60, .70, .80, .90, 1.]; nx, nz = c * .9, s; n = np.hypot(nx, nz); nx, nz = nx / n, nz / n; P = []
    for d, y in ((.028, .0190), (.0190, .0064), (.0098, .0016), (.0036, -.0008)):
        turun = -g * np.where(atas, -.002, .022) * e ** .5 * np.exp(-d / .028); lip = .0016 * np.exp(-((np.abs(phi % np.pi - np.pi / 2) - 1.18) / .16) ** 2) * (d < .02) * (~atas + .4)
        fil = np.where(atas, .0011 * (np.exp(-((x) / .0032) ** 2) - .6 * np.exp(-((np.abs(x) - .0058) / .0025) ** 2)), 0) * (d < .025); P.append((x + nx * d, y + lip + fil + np.abs(x) ** 2 * 9, zo + nz * d * np.where(atas, .8, 1.) + (turun - (zo - np.where(atas, .0092 * e ** .8 - bow * e, -.0118 * e ** .85))) * 0 + 0 * turun))
    tb = np.where(atas, .0046, .0062) * (e ** .6 * .85 + .15); P.append((x * 1.005, -.0014 - .3 * tb * e + np.abs(x) ** 2 * 9, zo)); P.append((x * .985, -.0008 - tb + np.abs(x) ** 2 * 9, zo * .52 + zi * .48)); P.append((x * .955, .0004 - tb * .72 + np.abs(x) ** 2 * 9, zo * .10 + zi * .90)); P.append((x * .93, .0045 + np.abs(x) ** 2 * 9, zi + np.where(atas, .0010, -.0010) * e))
    P.append((x * .95, .013, zi * 1.0 + np.where(atas, .006, -.007) * e)); P.append((x * .8, .030, zi * .85 + np.where(atas, .004, -.004) * e)); P = np.stack([np.stack(np.broadcast_arrays(*a), -1) for a in P], 0)
    return PchipInterpolator(np.array(Q), P, axis=0)(q) if np.ndim(q) else PchipInterpolator(np.array(Q), P, axis=0)([q])[0]
QL = np.array([0, .20, .36, .46, .51, .58, .65, .72, .80, 1.]); NA = 24; ph = np.linspace(0, 2 * np.pi, NA + 1)
def cincin(g): return kulit(ph, QL, g) # (jari, sudut, 3)
V0, V1, F, UV, J = [], [], [], [], []
def tambah(a0, a1, uv, jenis):
    """Kisi (m,n,3) menjadi segi empat; uv (m,n,2) dengan v ke bawah."""
    m, n = a0.shape[:2]; o = sum(len(v) for v in V0); V0.append(a0.reshape(-1, 3)); V1.append(a1.reshape(-1, 3)); i = np.arange(m * n).reshape(m, n) + o; f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); F.append(f); UV.append(uv.reshape(-1, 2)); J.append(np.full(len(f), jenis))
uu, qq = np.meshgrid(np.linspace(0, 1, NA + 1), QL); G0 = .07; c0_, c1_ = cincin(G0), cincin(1.)
for c_, z_ in ((c0_, -.004), (c1_, -.016)): c_[-1] = c_[-1] * .15 + np.array([0, .040, z_]) * .85 # ujung rongga menutup
tambah(c0_, c1_, np.stack([uu, qq * .495], -1), 0)
# Gigi: lengkung rahang, tiap gigi kisi 4x4 menonjol, celah di antaranya; satu gigi hilang per baris.
def gigi(atas):
    lb = np.array([8.6, 6.6, 7.6, 7.0, 7.4] if atas else [5.4, 5.9, 6.8, 7.0, 7.6]) * .82e-3; tepi = np.concatenate([[0], np.cumsum(lb)]); hasil = []
    for sisi in (1, -1):
        for k in range(5):
            if (atas, sisi, k) in ((True, -1, 3), (False, 1, 1)): continue
            t = np.array([.03, .32, .68, .97]); a = (tepi[k] + t * lb[k]) * sisi; h = np.array([0, .8, 1.]); pj = (.0098 if atas else .0088) * (1.06 if k in (0, 2) else .94) * rng.uniform(.86, 1.06); mir = rng.normal(0, .10); R = .0235
            th = a / R; bx = R * np.sin(th); by = .0052 + (R * 1.25) * (1 - np.cos(th)); tj = .0021 * (1 - np.abs(2 * t - 1) ** 3); T, H = np.meshgrid(np.arange(4), h); bul = np.sin(np.clip(H, 0, 1) * np.pi * .8 + .5) * .0007
            keluar = np.stack([np.sin(th), -np.cos(th)], 1); X = bx[T] + keluar[T, 0] * (tj[T] + bul) ; Y = by[T] + keluar[T, 1] * (tj[T] * np.where(H > .97, .55, 1) + bul); sempit = 1 - .16 * (1 - H); cx = bx.mean(); X = cx + (X - cx) * sempit + mir * H * pj * .5; bul_u = .0012 * np.abs(2 * t[T] - 1) ** 2.5 * (H > .9)
            Z = (.0088 - H * pj + bul_u) if atas else (-.0148 + H * pj - bul_u); P = np.stack([X, Y, Z], -1); hasil.append((P, np.stack([(k + t[T]) / 5 * .5 * .98 + .005 + (.0 if sisi > 0 else 0), .5 + .25 * (0 if atas else 1) + .01 + H * .23], -1)))
    return hasil
for atas in (True, False):
    for P, uv in gigi(atas):
        r0 = np.array([0, 0, .0 if atas else -.0046 * G0 / .16 * .55]); r1 = np.array([0, .0015, .0028]) if atas else np.array([0, .0035, -.0285])
        if (P[-1, -1, 0] - P[-1, 0, 0]) * (1 if atas else -1) > 0: P, uv = P[:, ::-1], uv[:, ::-1]
        tambah(P + r0, P + r1, uv, 1)
# Gusi: pita di belakang akar gigi; lidah: gundukan gelap.
for atas in (True, False):
    a = np.linspace(-1.35, 1.35, 7); R = .0245; h = np.array([0, 1.]); T, H = np.meshgrid(a, h); X = R * np.sin(T); Y = .0050 + R * 1.25 * (1 - np.cos(T)) - .0012 * np.sin(H * np.pi) + H * 0; Z = (.0062 + H * .010) if atas else (-.0128 - H * .012); P = np.stack([X, Y - .0006, Z], -1); uv = np.stack([.5 + (T / 2.7 + .5) * .5, .5 + H * .2], -1)
    if not atas: P, uv = P[:, ::-1], uv[:, ::-1]
    tambah(P + ([0, 0, 0] if atas else [0, 0, -.0025]), P + ([0, .0015, .0028] if atas else [0, .0035, -.0285]), uv, 2)
a, b = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 4)); P = np.stack([a * .0165 * (1 - .35 * (1 - b) ** 2), .011 + b * .034, -.0085 + .006 * np.sin(b * 2.2) - .004 * a ** 2 - .0015 * np.exp(-(a / .15) ** 2)], -1); tambah(P[:, ::1], P + [0, .004, -.0215], np.stack([.5 + (a * .5 + .5) * .5, .72 + b * .27], -1), 3)
V0, V1, F, UV, J = map(np.concatenate, (V0, V1, F, UV, J)); print('titik', len(V0), 'segitiga', 2 * len(F)); np.savez(K + 'tmp/mulut.npz', A0=V0, A1=V1, F=F, UV=UV, J=J)
if 'tekstur' in sys.argv:
    N = 1024; H = N // 2
    def derau(h, w, k, okt=5, kasar=.55, ar=(1, 1), putar=True):
        o = np.zeros((h, w)); a = 1.
        for i in range(okt):
            sy, sx = max(2, int(k * ar[0] * 2 ** i)) + 3, max(2, int(k * ar[1] * 2 ** i)); g = rng.normal(size=(sy, sx)); yy, xx = np.mgrid[0:h, 0:w]; o += a * map_coordinates(g, [1 + yy / h * (sy - 3), xx / w * sx], order=3 if i < 3 else 1, mode='grid-wrap'); a *= kasar
        return (o - o.mean()) / o.std()
    # Kulit + bibir di ruang (sudut, q).
    u = np.linspace(0, 1, N, endpoint=False) + .5 / N; q = (np.arange(H) + .5) / H; P = kulit(u * 2 * np.pi, q, .5); dq = np.linalg.norm(np.gradient(P, axis=0), axis=-1) + 1e-6; du = np.linalg.norm((np.roll(P, -1, 1) - np.roll(P, 1, 1)) / 2, axis=-1) + 1e-6; Q = np.repeat(q[:, None], N, 1); e = np.abs(np.cos(u * 2 * np.pi))[None]
    bibir = sm(Q + derau(H, N, 26, 4) * .008, .488, .515) * (1 - sm(Q, .80, .90)); dalam = sm(Q, .76, .90)
    ret = 1 - np.abs(derau(H, N, 44, 3, .6, (.10, 1.6))) ; ret = sm(ret, .72, .99) * bibir * sm(derau(H, N, 5, 3), -1.2, .6); ret2 = sm(1 - np.abs(derau(H, N, 90, 2, .6, (.16, 1.5))), .8, 1) * bibir; kelupas = sm(derau(H, N, 40, 4, .7), .6, 1.1) * bibir * (1 - ret)
    pori = sm(derau(H, N, 190, 1, .5, (.55, 1.3)), 1.0, 2.2) * (1 - bibir) * (1 - dalam); ker = sm(1 - np.abs(derau(H, N, 15, 4, .6, (.25, 2.2))), .7, 1.) * (1 - bibir) * sm(Q, .12, .48) * (.35 + .65 * sm(e, .5, .97)); bul = derau(H, N, 9, 5); hal = derau(H, N, 120, 3, .7)
    t = .00042 * bul * (1 - bibir) - .00055 * ker - .00016 * pori + .00006 * hal - .0011 * ret - .00035 * ret2 + .00045 * kelupas + .0005 * derau(H, N, 20, 3) * bibir
    gu = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) / 2 / du; gq = np.gradient(t, axis=0) / dq; n = np.stack([-gu, gq, np.ones_like(gu)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    C = lambda *c: np.array(c, float); mix = lambda a, b, m: a * (1 - m[..., None]) + b * m[..., None]
    col = np.zeros((H, N, 3)) + C(.63, .60, .575); col = mix(col, C(.47, .45, .455), sm(bul, -.3, 1.4) * .7); col = mix(col, C(.52, .38, .36), sm(derau(H, N, 14, 5), .5, 1.6) * .45); ur = sm(1 - np.abs(derau(H, N, 7, 4, .55)), .9, 1.) * (1 - bibir); col = mix(col, C(.33, .34, .42), ur * .5)
    col = mix(col, C(.38, .28, .27), pori * .22 + ker * .55); col = mix(col, C(.36, .235, .245), sm(Q, .36, .50) * .45 * (1 - bibir)); lb = np.zeros((H, N, 3)) + C(.42, .285, .29); lb = mix(lb, C(.285, .165, .19), sm(bul, -.6, 1.2) * .8); lb = mix(lb, C(.60, .50, .46), kelupas * .8); lb = mix(lb, C(.12, .020, .018), np.clip(ret * 1.1, 0, 1)); lb = mix(lb, C(.17, .05, .05), ret2 * .55); col = mix(col, lb, bibir)
    drh = sm(derau(H, N, 5, 5, .6) + sm(e, .75, 1) * 1.1, .9, 1.9) * sm(Q, .30, .52); col = mix(col, C(.13, .022, .016), drh * .8); col = mix(col, C(.075, .020, .020), dalam); kot = sm(derau(H, N, 6, 6, .65), .2, 1.5) * (1 - bibir * .7); col = mix(col, C(.20, .165, .12), kot * .55); col = mix(col, C(.16, .125, .09), sm(-Q, -.17, 0) * .85)
    r = np.clip(.60 + .06 * hal - .12 * bibir + .18 * kelupas - .22 * dalam - .20 * drh - .22 * sm(derau(H, N, 6, 4), .4, 1.4) * bibir, .2, .95); ao = np.clip(1 - .6 * ret - .35 * ker - .55 * dalam, .2, 1); A = [np.zeros((N, N, 3)) for _ in range(3)]; A[0][:H], A[1][:H], A[2][:H] = col, n * .5 + .5, np.stack([ao, r, 0 * r], -1)
    # Gigi (kiri bawah), gusi dan lidah (kanan bawah).
    h2 = H; w2 = N // 2; yy, xx = np.mgrid[0:h2, 0:w2] / np.array([h2, w2]).reshape(2, 1, 1); b = (yy * 2) % 1; k = (xx * 5) % 1; tep = np.abs(k - .5) * 2; d1 = derau(h2, w2, 9, 5); d2 = derau(h2, w2, 60, 3, .6, (.3, 2)); gg = np.zeros((h2, w2, 3)) + C(.66, .58, .42); gg = mix(gg, C(.40, .28, .13), np.clip(sm(-b, -.45, 0) * .8 + sm(tep, .6, 1) * .7 + sm(d1, .2, 1.6) * .5, 0, 1)); gg = mix(gg, C(.09, .055, .035), np.clip(sm(tep, .86, 1.) + sm(d1, 1.2, 1.9) * .8 + sm(-b, -.12, 0) * .6, 0, 1)); retak = sm(1 - np.abs(derau(h2, w2, 13, 3, .5, (.2, 2))), .95, 1.); gg = mix(gg, C(.2, .13, .07), retak * .6)
    zt = .4 * d2 - 2.5 * retak + .5 * d1; ng = np.stack([-(np.roll(zt, -1, 1) - np.roll(zt, 1, 1)) * .5, np.gradient(zt, axis=0) * .5, np.full_like(zt, 3.)], -1); ng /= np.linalg.norm(ng, axis=-1, keepdims=True); A[0][H:, :w2], A[1][H:, :w2], A[2][H:, :w2] = gg, ng * .5 + .5, np.stack([1 - .6 * sm(tep, .7, 1), .30 + .12 * sm(d1, 0, 1.5), 0 * d1], -1)
    d1 = derau(h2, w2, 8, 5); d2 = derau(h2, w2, 60, 3, .7); gl = np.zeros((h2, w2, 3)) + C(.25, .115, .115); gl = mix(gl, C(.10, .035, .045), sm(d1, -.4, 1.3)); gl = mix(gl, C(.05, .012, .014), sm(yy, .1, .4) * (yy < .43)); lid = sm(yy, .43, .45); gl = mix(gl, mix(np.zeros_like(gl) + C(.24, .12, .125), C(.10, .035, .04), np.clip(sm(yy, .5, .95) + sm(d1, .2, 1.6) * .5, 0, 1)), lid); zt = 1.0 * d2 + d1; ng = np.stack([-(np.roll(zt, -1, 1) - np.roll(zt, 1, 1)) * .4, np.gradient(zt, axis=0) * .4, np.full_like(zt, 2.)], -1); ng /= np.linalg.norm(ng, axis=-1, keepdims=True); A[0][H:, w2:], A[1][H:, w2:], A[2][H:, w2:] = gl, ng * .5 + .5, np.stack([np.full_like(d1, .7), .32 + .05 * d1, 0 * d1], -1)
    for a, nm in zip(A, ('warna', 'normal', 'orm')): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(K + f'tek/daftar_mulut_{nm}.png')
