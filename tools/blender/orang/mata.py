"""Bola mata, gigi, lidah, rongga mulut (atlas <id>_mata) dan alis + bulu mata (atlas <id>_bulu)."""
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
from mh import *; import gbr; from derau import *; from kulit import lin, srg, u8, hexa; from pakaian_mh import *; import kepala as K_
RI = .0062 # jari-jari iris (m)
def bola(V, sisi, nr=13, ns=26):
    i = grup(f'helper-{sisi}-eye'); q = V[i]; c = (q.min(0) + q.max(0)) / 2; R = np.median(np.linalg.norm(q - c, axis=1)); ti = np.arcsin(RI / R); th = np.concatenate([[0], np.linspace(.18, 1, 6) * ti * 1.12, np.linspace(1.12 * ti, np.radians(105), nr - 6)[1:]]); P, U = [c + [0, 0, R + .0009]], [[.25, .25]]
    for t in th[1:]:
        for k in range(ns): a = 2 * np.pi * k / ns; r = R + .0009 * (1 - hl(.0, 1.12, t / ti)); d = np.array([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)]); P.append(c + r * d); w = .235 * t / np.radians(105); U.append([.25 + w * np.cos(a), .25 - w * np.sin(a)])
    F = [[0, 1 + k, 1 + (k + 1) % ns] for k in range(ns)]
    for j in range(len(th) - 2):
        for k in range(ns): a, b = 1 + j * ns + k, 1 + j * ns + (k + 1) % ns; F += [[a, a + ns, b + ns], [a, b + ns, b]]
    P, F = np.array(P), np.array(F); return P, F, np.array(U), gbr.normal(P, F), c, R
def atlas(c, R=.0164, H=1024):
    """Kiri atas bola mata, kanan atas daging mulut, bawah gigi."""
    rs = np.random.RandomState(c['biji'] + 5); W = np.zeros((H, H, 3), np.float32) + hexa('5a2420'); kas = np.full((H, H), .35, np.float32); hg = np.zeros((H, H), np.float32); n = H // 2; y, x = np.mgrid[0:n, 0:n] + .5; px, py = (x / n - .5) / .47, -(y / n - .5) / .47; r = np.hypot(px, py); a = np.arctan2(py, px); th = r * np.radians(105); ti = np.arcsin(RI / R); q = th / ti; P = np.stack([px.ravel(), py.ravel(), np.zeros(n * n)], 1); f = lambda *b: fbm(P, *b).reshape(n, n); m = c.get('mata_merah', .4)
    s = hexa(c.get('putih', 'bfb09d')) * np.exp(-(.10 * f(3, 1, 3) + .16 * hl(.3, .95, r))[..., None] * [.3, .6, 1.1]); ur = np.zeros((n, n))
    for k in range(int(26 + 60 * m)): # pembuluh darah: jalan acak dari tepi ke iris
        b = rs.uniform(0, 2 * np.pi); rr = rs.uniform(.75, 1.0); u = Image.new('L', (n * 2, n * 2)); dr = ImageDraw.Draw(u) if False else None; t = []; ar = b
        while rr > rs.uniform(.36, .6) and len(t) < 40: t.append((rr * np.cos(ar), rr * np.sin(ar))); rr -= .018; ar += rs.normal(0, .045)
        t = np.array(t)
        if len(t) < 3: continue
        X = ((t[:, 0] * .47 + .5) * n); Y = ((-t[:, 1] * .47 + .5) * n); im = Image.new('L', (n, n)); ImageDraw.Draw(im).line([tuple(z) for z in np.stack([X, Y], 1)], fill=int(rs.uniform(60, 170)), width=1); ur = np.maximum(ur, np.asarray(im) / 255.)
    ur = nd.gaussian_filter(ur, .8) * 1.5; s = s * np.exp(-(ur * (.5 + 1.0 * m) + .22 * m * hl(.35, .9, r) + .10 * f(5, 3, 3).clip(0))[..., None] * np.array([.12, .95, .85])); s *= np.exp(-1.7 * np.exp(-(((px - (-.0)) / .9) ** 2 + ((r - 1) / .2) ** 2)))[..., None] ** .35
    se = fbm(np.stack([np.cos(a).ravel() * 3.2, np.sin(a).ravel() * 3.2, r.ravel() * 1.1], 1), 5, 7, 4).reshape(n, n); se2 = fbm(np.stack([np.cos(a).ravel() * 9, np.sin(a).ravel() * 9, r.ravel() * 2], 1), 4, 9, 3).reshape(n, n); d = c.get('iris', ('1e0f07', '4a2712')); g = hl(.42, .62, q + .05 * se) ; ir = hexa(d[0]) * (1 - g[..., None]) * 1.0 + hexa(d[1]) * g[..., None]; ir = ir * np.exp((.75 * se + .45 * se2))[..., None]; ir = ir * (1 - .86 * hl(.80, 1.0, q))[..., None]; pu = c.get('pupil', .40); ir = ir * hl(pu - .04, pu + .05, q + .02 * se)[..., None] + .0015; ir *= (.62 + .75 * hl(.6, -.9, py / (np.sin(ti) if False else r.max()) * 3.2))[..., None] # cahaya jatuh ke dasar iris
    mix = hl(1.06, .93, q)[..., None]; W[:n, :n] = s * (1 - mix) + ir * mix; bay = (1 - .62 * hl(-.03, .15, py)) * (1 - .22 * hl(-.06, -.17, py)) * (1 - .42 * hl(.20, .50, np.abs(px))); W[:n, :n] *= np.clip(bay, .12, 1)[..., None]; kas[:n, :n] = .10 + .06 * (1 - mix[..., 0]); 
    # daging
    y, x = np.mgrid[0:n, 0:n]; Q = np.stack([x.ravel() / n, y.ravel() / n, np.zeros(n * n)], 1); v = fbm(Q, 8, 31, 5).reshape(n, n); W[:n, n:] = hexa('7a332d') * np.exp(-(.5 * v)[..., None] * [.4, 1., .9]); hg[:n, n:] = v * .6 + worley(Q, 60, 4)[:, 0].reshape(n, n) * .5; kas[:n, n:] = .32
    # gigi: dua baris (atas lalu bawah)
    y, x = np.mgrid[0:n, 0:H]; 
    for b in range(2):
        yy = np.arange(n // 2) / (n // 2); X = np.arange(H) / H; lb = np.array([.105, .098, .088, .080, .074] if False else [1.18, 1.0, 1.06, .98, .98, 1.25, 1.2, 1.0]) if b == 0 else np.array([.8, .86, .98, 1., 1., 1.3, 1.25, 1.]); cum = np.r_[0, np.cumsum(lb)] / lb.sum(); u = np.abs(X - .5) * 2; k = np.clip(np.searchsorted(cum, u) - 1, 0, 7); lo = (u - cum[k]) / (cum[k + 1] - cum[k]); sis = (X > .5); al = np.array([[.98, .92, .97, .86, .84, .82, .8, .78], [.88, .9, .95, .86, .84, .82, .8, .78]][b])[k]; tn = rs.uniform(-1, 1, 16)[k + 8 * sis]
        e = 1 - np.abs(lo - .5) * 2; G = hl(.02, .16, e)[None, :]; pan = al * (1 - .10 * (1 - e) ** 3) + .02 * tn; Yg = yy[:, None]; mahk = hl(.25, .30, Yg - .035 * np.sin(lo * np.pi)[None] * -1) * hl(pan[None] + .008, pan[None] - .012, Yg); wg = hexa(c.get('gigi', 'cfc09f')) * np.exp(-((.10 * tn)[None, :, None] + .45 * (1 - hl(.25, .5, Yg))[..., None] + .35 * (1 - G)[..., None]) * [.35, .6, 1.]); gus = hexa('7d3a35') * (1 - .3 * hl(.0, .3, .3 - Yg))[..., None]; z = (mahk * (.35 + .65 * G))[..., None]; gl = hexa('140807'); bl = np.where((Yg < .3 + .035 * np.sin(lo * np.pi)[None])[..., None], gus, gl); im = bl * (1 - z) + wg * z
        if b: im = im[::-1]
        ys = n + b * n // 2; W[ys:ys + n // 2] = im; kas[ys:ys + n // 2] = .22; tt = (mahk * G * .6 * np.sqrt(np.clip(e, 0, 1))); hg[ys:ys + n // 2] = tt[::-1] if b else tt
    gx, gy = nd.sobel(hg, 1) / 8, nd.sobel(hg, 0) / 8; N = np.stack([-gx * 5, gy * 5, np.ones_like(gx)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True); return u8(srg(np.clip(W, 0, 1))), u8(N * .5 + .5), u8(np.stack([np.ones_like(kas), kas, np.zeros_like(kas)], 2))
def bagian_mata(kp, bahan):
    """Bola mata, gigi, lidah, rongga mulut, sisi dalam kelopak -> list bagian."""
    V, W, rg = kp.V, kp.W, kp.rg; B = K_.BENTUK; h = []; nol = lambda n: {b: np.zeros((n, 3)) for b in B}
    for s in 'lr': P, f, U, N, c, R = bola(V, s); w = np.zeros((len(P), rg.n)); w[:, rg.ix[s.upper() + 'Eye']] = 1; h.append(dict(P=P, N=N, UV=U * [1, 1], F=f, W=w, bahan=bahan, M=nol(len(P)), MN=nol(len(P))))
    def dari(ti, uv, w=None, tmbh=None): # jala helper
        T = segitiga(F[ti]); v, iv = np.unique(T, return_inverse=True); f = iv.reshape(-1, 3); P = V[v]; N = gbr.normal(P, f); wv = W[v] if w is None else np.tile(w, (len(v), 1)); h.append(dict(P=P, N=N, UV=uv(P), F=f, W=wv, bahan=bahan, M={b: kp.M[b][v] for b in B}, MN={b: gbr.normal(P + kp.M[b][v], f) - N for b in B}))
    jw, hd = np.zeros(rg.n), np.zeros(rg.n); jw[rg.ix['MJaw']] = 1; hd[rg.ix['Head']] = 1
    for g, w, b in (('helper-upper-teeth', hd, 0), ('helper-lower-teeth', jw, 1)):
        i = grup(g); ti = np.where(np.isin(F, i).all(1))[0]; q = V[i]; c = q.mean(0) * [0, 1, 1]; c[2] = q[:, 2].min(); y0, y1 = q[:, 1].min(), q[:, 1].max()
        def uv(P): a = np.arctan2(P[:, 0], P[:, 2] - c[2]) / (np.pi / 2); t = np.clip((y1 - P[:, 1]) / (y1 - y0), .01, .99); return np.stack([.5 + .49 * a, .5 + .25 * b + .25 * t], 1)
        dari(ti, uv, w)
    dg = lambda P: np.stack([.75 + (P[:, 0]) * 4, np.clip(.25 - (P[:, 2] - P[:, 2].mean()) * 4, .01, .49)], 1)
    dari(np.where(np.isin(F, grup('helper-tongue')).all(1))[0], dg, .85 * jw + .15 * hd); dari(K_.ts(K_.MUL), dg)
    for q, s in ((K_.MTL, 'l'), (K_.MTR, 'r')): # tepi dalam kelopak: hanya cincin depan
        t = K_.ts(q); z = V[F[t]][..., 2].mean(1); c = V[grup(f'helper-{s}-eye')]; c = (c.min(0) + c.max(0)) / 2; dari(t[z > c[2] + .003], dg)
    return h
def atlas_bulu(c, H=512):
    """Kiri alis, kanan bulu mata. RGBA."""
    o = np.zeros((H, 2 * H, 4), np.float32); a = np.asarray(Image.open(S + f"eyebrows/eyebrow{c['alis']:03d}/eyebrow{c['alis']:03d}.png").convert('RGBA')) / 255.; l = np.asarray(Image.open(S + f"eyelashes/eyelashes0{c.get('bulumata', 1)}/eyelashes0{c.get('bulumata', 1)}.png").convert('RGBA')) / 255.; o[:, :H, 3] = np.clip(a[..., 3] * c.get('tebal_alis', 1.15), 0, 1); o[:, H:, 3] = l[..., 3]; o[..., :3] = srg(hexa(c.get('rambut_warna', '15110f'))); return u8(o)
def _pohon(kp):
    from scipy.spatial import cKDTree
    return cKDTree(kp.V[np.unique(F[K_.ts(K_.KEP)])])
def bagian_bulu(kp, c, bahan):
    h = []
    for j, x0, off in ((f"eyebrows/eyebrow{c['alis']:03d}/eyebrow{c['alis']:03d}", 0, .0004), (f"eyelashes/eyelashes0{c.get('bulumata', 1)}/eyelashes0{c.get('bulumata', 1)}", .5, 0)):
        m = Mhclo(j); P = m.pasang(kp.V); k = np.concatenate([m.F.reshape(-1, 1), m.FT.reshape(-1, 1)], 1); u, iv = np.unique(k, axis=0, return_inverse=True); f = iv.reshape(-1, 3); v = u[:, 0]; N = gbr.normal(P, m.F); W = m.pindah(kp.W); M = {b: m.pindah(kp.M[b])[v] for b in K_.BENTUK}
        if x0 and c['makro']['cowok'] > .5: # bulu mata cowok: pendek
            d_, a_ = _pohon(kp).query(P); q_ = kp.V[np.unique(F[K_.ts(K_.KEP)])][a_]; bw = P[:, 1] < kp.V[grup('helper-l-eye')][:, 1].mean(); P = q_ + (P - q_) * np.where(bw, .30, .62)[:, None]
        if x0 == 0 and c.get('alis_putar'): # ujung dalam naik: raut lembut/capai
            ax = np.abs(P[:, 0]); t_, a_ = _pohon(kp).query(P); q0 = kp.V[np.unique(F[K_.ts(K_.KEP)])]; z0 = P[:, 2] - q0[a_, 2]; P = P.copy(); P[:, 1] += c['alis_putar'] * (ax.min() * .35 + ax.max() * .65 - ax); a2 = _pohon(kp).query(P)[1]; P[:, 2] += q0[a2, 2] - q0[a_, 2]; P[:, 2] = np.maximum(P[:, 2], q0[a2, 2] + z0.clip(.0006))
        if x0 == 0 and N[:, 2].mean() < 0: f = f[:, ::-1]; N = -N
        U = m.UV[u[:, 1]].copy(); U[:, 0] = np.clip(U[:, 0], 0, 1) * .5 + x0; h.append(dict(P=P[v] + N[v] * off, N=N[v], UV=U, F=f, W=W[v], bahan=bahan, M=M, MN={b: np.zeros((len(v), 3)) for b in K_.BENTUK}))
    return h
