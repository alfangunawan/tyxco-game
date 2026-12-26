"""Benda kecil: kacamata, kamera, sandal, kupluk, tudung. Semua geometri sendiri."""
import numpy as np; from baju import *; from kulit import lin, srg, hexa, u8; from scipy import ndimage as nd
def _n(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def tabung(P, r, sisi=6, tutup=True, ga=1., datar=None):
    """Tabung sepanjang titik P. r skalar/larik; datar=(lebar,tebal,arah normal) untuk pita."""
    P = np.asarray(P, float); n = len(P); t = _n(np.gradient(P, axis=0)); r = np.broadcast_to(r, n); a = np.array([0, 1., 0]) if abs(t[0][1]) < .9 else np.array([1., 0, 0]); U = np.zeros_like(P); u = _n(np.cross(t[0], a))
    for i in range(n): u = _n(u - t[i] * (u @ t[i])); U[i] = u
    V_ = np.cross(t, U); th = np.arange(sisi) / sisi * 2 * np.pi; c, s = np.cos(th), np.sin(th); X = P[:, None] + (U[:, None] * c[None, :, None] + V_[:, None] * s[None, :, None]) * r[:, None, None]; X = X.reshape(-1, 3); uv = np.stack(np.meshgrid(np.arange(sisi) / sisi, np.linspace(0, 1, n)), 2).reshape(-1, 2); F_ = []
    for i in range(n - 1):
        for j in range(sisi): a_, b_ = i * sisi + j, i * sisi + (j + 1) % sisi; F_ += [[a_, a_ + sisi, b_], [b_, a_ + sisi, b_ + sisi]]
    F_ = np.array(F_)
    if tutup: m = len(X); X = np.concatenate([X, P[[0, -1]]]); uv = np.concatenate([uv, [[.5, 0], [.5, 1]]]); F_ = np.concatenate([F_, [[m, j, (j + 1) % sisi] for j in range(sisi)], [[m + 1, (n - 1) * sisi + (j + 1) % sisi, (n - 1) * sisi + j] for j in range(sisi)]])
    return X, F_, uv
def pita(P, N, lebar, tebal=.0015):
    """Pita datar tebal: P titik, N normal permukaan."""
    P = np.asarray(P, float); N = _n(np.asarray(N, float)); t = _n(np.gradient(P, axis=0)); b = _n(np.cross(t, N)); n = len(P); X = np.stack([P - b * lebar / 2, P + b * lebar / 2, P + b * lebar / 2 + N * tebal, P - b * lebar / 2 + N * tebal], 1).reshape(-1, 3); uv = np.stack(np.meshgrid([0, 1, 1, 0], np.linspace(0, 1, n)), 2).reshape(-1, 2); F_ = []
    for i in range(n - 1):
        for j in range(4): a, c = i * 4 + j, i * 4 + (j + 1) % 4; F_ += [[a, a + 4, c], [c, a + 4, c + 4]]
    return X, np.array(F_)[:, ::-1], uv
def kotak(c, d, R=np.eye(3), tumpul=.12):
    """Kotak bersudut tumpul: bola super dari kisi kubus."""
    g = np.linspace(-1, 1, 4); X, F_, uv = [], [], []
    for ax in range(3):
        for s in (-1, 1):
            k = len(X) * 16; q = np.zeros((16, 3)); a, b = [i for i in range(3) if i != ax]; q[:, ax] = s; q[:, a] = np.repeat(np.array([-1, -1 + tumpul, 1 - tumpul, 1]), 4); q[:, b] = np.tile(np.array([-1, -1 + tumpul, 1 - tumpul, 1]), 4); X.append(q); uv.append(q[:, [a, b]] * .5 + .5); fl = (s > 0) == (ax != 1)
            for i in range(3):
                for j in range(3): e = k + i * 4 + j; t = [[e, e + 4, e + 1], [e + 1, e + 4, e + 5]]; F_ += t if fl else [x[::-1] for x in t]
    X = np.concatenate(X); d = np.asarray(d, float) / 2; r = tumpul * d.min(); A = np.clip(np.abs(X) * d, 0, None); inn = np.maximum(A, 0); cor = d - r; ex = np.clip(inn - cor, 0, None); L = np.linalg.norm(ex, axis=1, keepdims=True); m = (ex > 0).sum(1, keepdims=True) > 1; inn = np.where(m, np.minimum(inn, cor) + ex / np.maximum(L, 1e-9) * r, inn); return (np.sign(X) * inn) @ R.T + c, np.array(F_), np.concatenate(uv)
SEL = 4 # petak atlas 4x4
def ke_sel(uv, s): return (np.clip(np.asarray(uv), 0, 1) * .84 + .08 + np.array([s % SEL, s // SEL])) / SEL
def atlas(palet, sd=1, H=512):
    """palet: list (warna, kasar, logam, butir)"""
    from derau import fbm, worley, hl
    y, x = np.mgrid[0:H, 0:H]; P = np.stack([x, y, np.zeros_like(x)], 2).reshape(-1, 3) / H; q = H // SEL; w = np.zeros((H, H, 3), np.float32); o = np.zeros((H, H, 3), np.float32); o[..., 0] = 1; hh = np.zeros((H, H), np.float32); a = fbm(P, 40, sd, 4).reshape(H, H); b = fbm(P, 14, sd + 3, 4).reshape(H, H); c = np.abs(fbm(P * [1, .12, 1], 90, sd + 5, 2)).reshape(H, H)
    for i, (wr, ks, lg, bt) in enumerate(palet): s = (slice(i // SEL * q, i // SEL * q + q), slice(i % SEL * q, i % SEL * q + q)); g = hl(.05, .0, c[s]) * bt; w[s] = hexa(wr) * np.exp(bt * (.5 * a[s] + .4 * b[s]))[..., None] * (1 + 1.2 * g)[..., None]; o[s][..., 1] = np.clip(ks + .25 * bt * a[s] + .2 * hl(0, .5, b[s]) * bt, .05, 1); o[s][..., 2] = lg; hh[s] = a[s] * bt
    gx, gy = nd.sobel(hh, 1), nd.sobel(hh, 0); n = np.stack([-gx * .12, gy * .12, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); return u8(srg(np.clip(w, 0, 1))), u8(n * .5 + .5), u8(o)
class Kumpul:
    """Kumpulan bentuk satu bahan."""
    def __init__(s): s.L = []
    def tambah(s, g, W, sel=0, halus=True):
        X, F_, uv = g; W = np.tile(W, (len(X), 1)) if W.ndim == 1 else W
        if not halus: X = X[F_.reshape(-1)]; uv = np.asarray(uv)[F_.reshape(-1)]; W = W[F_.reshape(-1)]; F_ = np.arange(len(X)).reshape(-1, 3)
        s.L.append((X, F_, ke_sel(uv, sel) if sel is not None else np.asarray(uv), W, gbr.normal(X, F_))); return s
    def bagian(s, bahan): n = np.cumsum([0] + [len(x[0]) for x in s.L]); return dict(P=np.concatenate([x[0] for x in s.L]), F=np.concatenate([x[1] + n[i] for i, x in enumerate(s.L)]), UV=np.concatenate([x[2] for x in s.L]), W=np.concatenate([x[3] for x in s.L]), N=np.concatenate([x[4] for x in s.L]), bahan=bahan)
def satu(rg, *isi): w = np.zeros(rg.n); [w.__setitem__(rg.ix[n], v) for n, v in isi]; return w / w.sum()
def tinggi_depan(V, F_, x, y, arah=1): # z terdepan permukaan pada (x,y)
    s = 1500; H = 1400; y = np.asarray(y, float); oy = (y.min() + y.max()) / 2; y = y - oy; P = np.stack([V[:, 0] * s + H / 2, (V[:, 1] - oy) * s + H / 2, V[:, 2] * arah], 1); z = gbr.raster(P[F_], H, H)[2]; z = nd.maximum_filter(z, 5); i = np.clip((np.asarray(x) * s + H / 2).astype(int), 0, H - 1); j = np.clip((np.asarray(y) * s + H / 2).astype(int), 0, H - 1); return z[j, i] * arah
def kacamata(kp, m, K1, K2, wd=.0265, ht=.0185):
    """K1: Kumpul rangka, K2: Kumpul kaca"""
    V, rg = kp.V, kp.rg; W = satu(rg, ('Head', 1)); fr = V[:NB]; ey = V[grup('helper-l-eye')]; ze = ey[:, 2].max() + .0125; xe = m.d; y0 = m.y0 - .003; X0 = (m.ml[0] + m.mr[0]) / 2
    q = np.linspace(0, 2 * np.pi, 29)[:-1]; e = 3.2; sp = lambda a: np.sign(a) * np.abs(a) ** (2 / e); L = []
    for s in (1, -1): x = X0 + s * (xe + .0012) + sp(np.cos(q)) * wd; y = y0 + sp(np.sin(q)) * ht - .0015 * (np.sin(q) < 0) * np.abs(np.sin(q)); z = ze - (np.abs(x - X0) / .075) ** 2 * .009; c = np.stack([x, y, z], 1); P = np.concatenate([c, c[:2]]); K1.tambah(tabung(P, .0016, 6, False), W, 0); L.append(c); o = np.concatenate([c, [c.mean(0) + [0, 0, .001]]]); f = np.array([[28, i, (i + 1) % 28] for i in range(28)]); K2.tambah((o, f, np.full((29, 2), .5)), W, None)
    a = X0 + (xe - wd + .0008); K1.tambah(tabung([[X0 + (a - X0) * t, y0 + .005 + .0035 * (1 - t * t), ze + .0008] for t in np.linspace(-1, 1, 7)], .0017), W, 0)
    te = V[grup('joint-head')].mean(0) if False else None; tl = max(fr[:, 0]); telinga = {}
    for s in (1, -1):
        u = fr[(fr[:, 0] * s > 0) & (np.abs(fr[:, 1] - y0) < .012)]; zt = u[np.argsort(-np.abs(u[:, 0]))[:12]]; pt = zt.mean(0); lx = np.abs(pt[0] - X0) - .006; xs = X0 + s * (xe + wd + .001); P = np.array([[xs, y0 + .007, ze - (np.abs(xs - X0) / .075) ** 2 * .009], [X0 + s * (np.abs(xs - X0) + .004), y0 + .0075, ze - .016], [X0 + s * (lx + .002), y0 + .010, pt[2] + .030], [X0 + s * lx, y0 + .011, pt[2] + .008], [X0 + s * (lx - .004), y0 + .000, pt[2] - .012], [X0 + s * (lx - .008), y0 - .016, pt[2] - .020]]); from scipy.interpolate import make_interp_spline; t = np.linspace(0, 1, 6); K1.tambah(tabung(make_interp_spline(t, P, 2)(np.linspace(0, 1, 14)), .0014), W, 0)
def sandal(kp, K_, sel_alas=1, sel_tali=2, tebal=.015):
    from scipy.spatial import ConvexHull
    V, rg = kp.V, kp.rg; y0 = V[:NB, 1].min()
    for a, s in (('L', 1), ('R', -1)):
        ft = V[:NB][(V[:NB, 0] * s > 0) & (V[:NB, 1] < y0 + .035)]; h = ft[:, [0, 2]]; h = h[ConvexHull(h).vertices]; c = h.mean(0); n = 40; q = np.linspace(0, 2 * np.pi, n, endpoint=False); dv = np.stack([np.cos(q), np.sin(q)], 1); nx = _n(np.roll(h, -1, 0) - h); nn = np.stack([nx[:, 1], -nx[:, 0]], 1); nn *= np.sign(((h - c) * nn).sum(1))[:, None]; dh = ((h - c) * nn).sum(1) + .007; r = (dh[None] / np.maximum(dv @ nn.T, 1e-6)); r = np.where(dv @ nn.T > 1e-4, r, 9).min(1); r = nd.gaussian_filter1d(r, 1.0, mode='wrap'); o = c + dv * r[:, None]; zf = rg.p[rg.ix[f'{a} Toe0']][2]; w = np.zeros((n, rg.n)); t = np.clip((o[:, 1] - zf + .02) / .04, 0, 1); w[:, rg.ix[f'{a} Foot']] = 1 - t; w[:, rg.ix[f'{a} Toe0']] = t; lv = [(0, .98), (.003, 1.), (tebal - .003, 1.0), (tebal, .975)]; X = [np.stack([c[0] + (o[:, 0] - c[0]) * k, np.full(n, y0 + .0015 - d), c[1] + (o[:, 1] - c[1]) * k], 1) for d, k in lv]; m = 4 * n; X = np.concatenate(X + [[[c[0], y0 + .0015, c[1]], [c[0], y0 + .0015 - tebal, c[1]]]]); wc = np.zeros((2, rg.n)); wc[:, rg.ix[f'{a} Foot']] = 1; W = np.concatenate([w] * 4 + [wc]); uv = np.concatenate([np.stack([q / 6.3, np.full(n, k / 4)], 1) for k in range(4)] + [[[.5, .5], [.5, .5]]]); uv[:n] = (o - o.min(0)) / (o.max(0) - o.min(0)); F_ = []
        for k in range(3):
            for j in range(n): i0, i1 = k * n + j, k * n + (j + 1) % n; F_ += [[i0, i0 + n, i1], [i1, i0 + n, i1 + n]]
        F_ += [[m, j, (j + 1) % n] for j in range(n)] + [[m + 1, 3 * n + (j + 1) % n, 3 * n + j] for j in range(n)]; F_ = np.array(F_)
        if (np.cross(X[F_[:, 1]] - X[F_[:, 0]], X[F_[:, 2]] - X[F_[:, 0]])[3 * n * 2] @ [0, 1, 0]) < 0: F_ = F_[:, ::-1]
        K_.tambah((X, F_, uv), W, sel_alas, halus=False); kk = V[:NB][(V[:NB, 0] * s > 0) & (V[:NB, 1] < y0 + .12)]; Tk = segitiga(F[(F < NB).all(1)]); Tk = Tk[(V[Tk][:, :, 0].mean(1) * s > 0) & (V[Tk][:, :, 1].mean(1) < y0 + .13)]; sg = 2500; P2 = np.stack([(V[:, 0] - c[0]) * sg + 400, (V[:, 2] - c[1]) * sg + 600, V[:, 1]], 1); top = gbr.raster(P2[Tk], 1200, 800)[2]; atas = lambda x, z: top[np.clip(((z - c[1]) * sg + 600).astype(int), 0, 1199), np.clip(((x - c[0]) * sg + 400).astype(int), 0, 799)]
        z1 = h[:, 1].max(); x_in = lambda z: (ft[np.abs(ft[:, 2] - z) < .012, 0] * s).min(); x_out = lambda z: (ft[np.abs(ft[:, 2] - z) < .012, 0] * s).max(); zj = z1 - .048; xj = s * (x_in(zj) + .30 * (x_out(zj) - x_in(zj))); zs = z1 - .135
        for xs in (s * (x_in(zs) - .001), s * (x_out(zs) + .001)):
            t = np.linspace(0, 1, 12); x = xj + (xs - xj) * t ** .8; z = zj + (zs - zj) * t; y = atas(x, z); y = np.where(y < -5, y0 + .004, y) + .0035; y = np.maximum(y, y0 + .004); y[-1] = y0 + .001; y[0] = max(y[0], y0 + .012); y[1:-1] = np.maximum(y[1:-1], nd.gaussian_filter1d(y, 1.2)[1:-1]); P = np.stack([x, y, z], 1); w = np.zeros((12, rg.n)); w[:, rg.ix[f'{a} Foot']] = 1; w[0] = 0; w[0, rg.ix[f'{a} Foot']] = .5; w[0, rg.ix[f'{a} Toe0']] = .5; g = tabung(P, np.linspace(.0036, .0052, 12), 6, False); K_.tambah(g, np.repeat(w, 6, 0), sel_tali)
        K_.tambah(tabung([[xj, y0 + .001, zj], [xj, y0 + .014, zj]], .003, 6), satu(rg, (f'{a} Toe0', 1)), sel_tali)
def kupluk(kp, m, lipat=.045, tebal=.007, tinggi=.022):
    """Kupluk rajut -> dict jala (P,F,UV,W) dengan lipatan tepi; UV u keliling, v naik."""
    V, rg = kp.V, kp.rg; hd = V[:NB][V[:NB, 1] > m.y0 - .03]; cx = np.array([0, m.y0 + .035, (hd[:, 2].max() + hd[:, 2].min()) / 2 - .008]); Th = segitiga(F[(F < NB).all(1)]); Th = Th[V[Th][:, :, 1].mean(1) > m.y0 - .06]; nu, nv = 48, 15; th = np.linspace(0, 2 * np.pi, nu + 1); ph = np.linspace(-.12, 1, nv)
    D = np.stack([np.sin(th)[None] * np.cos(ph * np.pi / 2)[:, None], np.repeat(np.sin(ph * np.pi / 2)[:, None], nu + 1, 1), np.cos(th)[None] * np.cos(ph * np.pi / 2)[:, None]], 2); telinga = np.unique(F[np.abs(V[F][:, :, 0]).mean(1) > 0]); Q = hd - cx; r0 = np.linalg.norm(Q, axis=1); u = Q / r0[:, None]; te = (np.abs(hd[:, 0]) > .072) & (np.abs(hd[:, 1] - m.y0 + .005) < .045); u, r0 = u[~te], r0[~te]; dd, ii = cKDTree(u).query(D.reshape(-1, 3), 8); w = np.exp(-(dd / .10) ** 2) + 1e-9; r = ((r0[ii] * w).sum(1) / w.sum(1)).reshape(nv, nu + 1); r[:, -1] = r[:, 0]; r = nd.gaussian_filter(r, (0.7, 1), mode=('nearest', 'wrap')); X = cx + D * (r + tebal + tinggi * (1 - (1 - np.clip(ph, 0, 1)[:, None]) ** 2))[..., None]
    miring = .018 * np.cos(th)[None] * (1 - np.clip(ph, 0, 1))[:, None] ** 2; X[..., 1] += miring + .010; k = (1 - (1 - np.clip(ph, 0, 1)[:, None]) ** 2) ** 2; X[..., 2] -= .022 * k; X[..., 1] -= .006 * k * np.cos(3 * th + 1)[None] * (1 - k); return X, th, ph
