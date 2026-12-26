"""Seruni: kulit pucat berurat, mata berselaput, rambut basah panjang, baju tidur basah. Semua buatan sendiri."""
from pakaian2 import *; import rambut as rb; from rambut import tumbuh, kartu, satukan, nr, singgung, _goreskan, NK
dgr = lambda a, b, t: a * (1 - t) + b * t
def urat(P, f, sd, lebar=.045, bengkok=.35): # garis nadi: punggungan derau yang dibengkokkan
    Q = P + bengkok / f * np.stack([fbm(P, f * .8, sd + 40 + k, 2) for k in range(3)], 1); a = np.abs(perlin(Q, f, sd)); b = np.abs(perlin(Q, f * 2.1, sd + 3)); return np.maximum(np.exp(-(a / lebar) ** 2), .55 * np.exp(-(b / (lebar * 1.3)) ** 2) * hl(.5, .1, a))
def tambah_normal(pt, n, h, kuat=1.):
    a = pt.normal(h, kuat); b = n.astype(np.float32) / 127.5 - 1; q = np.concatenate([b[..., :2] + a[..., :2] * np.maximum(b[..., 2:], .3), b[..., 2:]], 2); q /= np.maximum(np.linalg.norm(q, axis=2, keepdims=True), 1e-6); return u8(q * .5 + .5)
def dasar_pucat(c, W, rf, chroma=.16):
    lum = W @ [.30, .59, .11]; r = lum / rf; return hexa(c['pucat'])[None] * (np.clip(r, .004, 1.7) ** .85)[:, None] * ((1 - chroma) + chroma * W / np.maximum(lum, 1e-5)[:, None])
def hantu_kepala(w, n, o, pt, m, kp, c):
    P, N = pt.P, pt.N; sd = c['biji'] * 10 + 400; d = m.d; W = lin(w[pt.m] / 255.); O = o[pt.m] / 255.; ax = np.abs(P[:, 0]); fx = P[:, 0] / d; fy = (P[:, 1] - m.y0) / d; lh = kp.leher[pt.tid[pt.m]]; dp = hl(-.02, .03, P[:, 2] - m.pusat[2] - .02); gr = np.where(lh, -30, m.garis(P, c.get('dahi', 0), 0)); kulit_ = 1 - hl(-4, 2, gr); sk = pt.H / 2048.
    bibir = nd.gaussian_filter(pt.penuh(ambil(np.asarray(Image.open(D + 'textures/mpfb_lips.jpg').convert('L')) / 255., pt.u).astype(np.float32)), 5.5 * sk)[pt.m]; bibir = hl(.30, .92, bibir) * ~lh; wj = (gr < -8) & ~lh & (bibir < .1) & (N[:, 2] > .4); rf = np.median(W[wj] @ [.30, .59, .11]); B = dasar_pucat(c, W, rf); B = np.where((kulit_ > .02)[:, None], dgr(W * .16, B, kulit_[:, None]), W * .16); h = np.zeros(len(P))
    dekat = lambda q, sx, sy, sz: np.exp(-.5 * (((P[:, 0] - q[0]) / sx) ** 2 + ((P[:, 1] - q[1]) / sy) ** 2 + ((P[:, 2] - q[2]) / sz) ** 2)); dua = lambda q, *a: dekat(q, *a) + dekat(np.asarray(q) * [-1, 1, 1], *a)
    # lebam mayat: ungu kebiruan di pipi bawah, rahang, leher, telinga
    b1, b2 = fbm(P, 16, sd, 3), fbm(P, 60, sd + 1, 3); lb = hl(.0, .9, b1 + .35 * b2 + .55 * hl(m.bibir[1], m.dagu - .03, P[:, 1])) * .55 + .35 * hl(.3, .8, ambil(np.asarray(Image.open(D + 'textures/mpfb_ears.jpg').convert('L')) / 255., pt.u)) * ~lh + .30 * dekat(m.hidung, .010, .010, .016); B = B * np.exp(-(np.clip(lb, 0, 1) * kulit_)[:, None] * np.array([.40, .44, .32]))
    # lingkar mata: cekung gelap, tepi lembut
    r = np.hypot((ax - .97 * d) / .0205, (P[:, 1] - m.y0 + .006) / .0155); cek = dp * np.exp(-.5 * (r * 1.25) ** 2.6); dalam = dua([.50 * d, m.y0 - .003, m.ml[2] + .004], .007, .010, .014); bw = dp * np.exp(-.5 * ((ax - .95 * d) / .014) ** 2 - .5 * ((P[:, 1] - m.y0 + .0155) / .0055) ** 2); lm = np.clip(1.0 * cek + .5 * dalam + .55 * bw, 0, 1.5) * (1 + .35 * b2); B = B * np.exp(-lm[:, None] * np.array([.98, 1.18, 1.0]) * c.get('kuat_lingkar', 1))
    # urat: pelipis, dahi, bawah mata, pipi, leher
    pl = hl(1.35, 1.9, ax / d) * hl(-1.2, .6, fy) + .8 * bw + .45 * hl(.8, 2.2, fy) + .45 * hl(1.0, 1.7, ax / d) * hl(.3, -.8, fy) + .9 * lh + .35 * hl(m.bibir[1] - .012, m.dagu, P[:, 1]); pt_ = hl(-.25, .35, fbm(P, 22, sd + 5, 2)); u1 = urat(P * [1, .8, 1], 34, sd + 10, .040); u2 = urat(P, 95, sd + 20, .060); ur = np.clip(u1 * pl * pt_ + .55 * u2 * np.clip(pl, 0, 1) * hl(.0, .5, fbm(P, 45, sd + 6, 2)), 0, 1) * kulit_ * (1 - bibir) * (1 - .6 * cek); leb = pt.penuh(ur.astype(np.float32), n=4); leb = nd.gaussian_filter(leb, 3.2 * sk)[pt.m]; B = B * np.exp(-(.95 * leb + .36 * ur)[:, None] * np.array([.92, .62, .36])); h += .00007 * leb
    # bibir membiru retak
    gt = perlin(P * [1, .16, .16], 720, sd + 30); hal = perlin(P * [1, .3, .3], 1500, sd + 31); wk = worley(P * [1, .38, .38], 430, sd + 32); rt = hl(.10, .015, wk[:, 1] - wk[:, 0]) * hl(-.3, .3, gt + .2); sis = hl(.55, .8, wk[:, 2]) * hl(.10, .35, wk[:, 1] - wk[:, 0]); lum = np.clip(W @ [.3, .59, .11] / rf, .2, 1.3); Lb = hexa('6d7088')[None] * (lum ** .5)[:, None] * np.exp(.18 * hal + .12 * gt)[:, None]; dl = hl(.004, .0, np.abs(P[:, 1] - m.bibir[1] - .0005)) * hl(.024, .012, ax); Lb = Lb * np.exp(-(.9 * dl)[:, None] * [.8, 1., .8]); Lb = dgr(Lb, hexa('241720'), (.80 * rt)[:, None]); Lb = dgr(Lb, hexa('a9b0b2'), (.38 * sis * (1 - rt))[:, None]); B = dgr(B, Lb, (bibir * .92)[:, None]); h += bibir * (-.00028 * rt + .00010 * sis + .00003 * hal)
    # noda air dan karat tipis, butir air, lapisan basah
    ka = hl(.25, .75, fbm(P * [1.6, .5, 1.6], 26, sd + 50, 4)) * kulit_ * hl(.2, 1.3, ax / d + hl(m.dagu + .02, m.dagu - .03, P[:, 1])); B = B * np.exp(-(.34 * ka)[:, None] * np.array([.45, .8, 1.25])); pc = worley(P, 520, sd + 52); B = B * np.exp(-(.5 * hl(.22, .08, pc[:, 0]) * (pc[:, 2] > .93) * kulit_)[:, None] * [.8, 1., 1.1])
    bs = hl(-.45, .25, fbm(P * [1.4, .55, 1.4], 30, sd + 60, 3)); wk = worley(P * [1, .62, 1], 210, sd + 61); bt = hl(.30, .10, wk[:, 0]) * (wk[:, 2] > .90) * kulit_ * (1 - cek * .8) * (1 - bibir) * hl(-.2, .3, N[:, 2]); h += .00034 * bt; kx = O[:, 1]; kx = dgr(kx, .50 - .20 * bs, .85 * kulit_); kx = dgr(kx, .30 + .16 * rt, bibir * .8); kx = dgr(kx, .10, bt); B = B * (1 + .10 * bt)[:, None]
    O = np.stack([O[:, 0], np.clip(kx, .10, 1), O[:, 2]], 1); return u8(pt.penuh(srg(np.clip(B, 0, 1)).astype(np.float32), n=24)), tambah_normal(pt, n, h, 1.), u8(pt.penuh(O.astype(np.float32), n=24))
def kulit_anak(w, n, o, pt, m, kp, c):
    """Kerutan dan garis senyum foto kulit dewasa dihaluskan; pori halus baru ditambahkan."""
    P = pt.P; d = m.d; W = lin(w[pt.m] / 255.); ax = np.abs(P[:, 0]) / d; fy = (P[:, 1] - m.y0) / d; gr = m.garis(P, 0, 0); lh = kp.leher[pt.tid[pt.m]]; dp = hl(-.01, .03, P[:, 2] - m.pusat[2]); mt = np.hypot((ax - 1) / .62, (fy + .02) / .42); mu = np.hypot(P[:, 0] / .030, (P[:, 1] - m.bibir[1]) / .013); al = np.hypot((ax - 1.05) / .85, (fy - .62) / .26); hd = np.hypot(P[:, 0] / .017, (P[:, 1] - m.hidung[1]) / .012); k = hl(.95, 1.35, mt) * hl(.95, 1.4, mu) * hl(.9, 1.3, al) * hl(.9, 1.3, hd) * hl(2, -4, gr) * dp * ~lh; k = np.clip(k, 0, 1); K_ = nd.gaussian_filter(pt.penuh(k.astype(np.float32)), 5)[pt.m]; sk = pt.H / 2048.
    lg = np.log(np.maximum(pt.penuh(W.astype(np.float32), n=30), 1e-4)); hs = np.stack([nd.gaussian_filter(lg[..., i], 17 * sk) for i in range(3)], 2)[pt.m]; hal = fbm(P, 900, c['biji'] + 5, 2) * .035 + fbm(P, 70, c['biji'] + 6, 3) * .05; W2 = np.exp(dgr(np.log(np.maximum(W, 1e-4)), dgr(np.log(np.maximum(W, 1e-4)), hs, .80) + hal[:, None], K_[:, None])); b = n[pt.m].astype(np.float32) / 127.5 - 1; b[:, :2] *= (1 - .72 * K_)[:, None]; b /= np.linalg.norm(b, axis=1, keepdims=True); N2 = pt.penuh((b * .5 + .5).astype(np.float32), n=24); O = o[pt.m] / 255.; O[:, 1] = np.clip(O[:, 1] + .05 * K_, 0, 1); return u8(pt.penuh(srg(np.clip(W2, 0, 1)).astype(np.float32), n=24)), tambah_normal(pt, u8(N2), .00002 * fbm(P, 1100, c['biji'] + 7, 2) * K_, 1.), u8(pt.penuh(O.astype(np.float32), n=24))
def hantu_badan(w, n, o, pt, kk, kp, c, lantai):
    P, N = pt.P, pt.N; rg = kp.rg; sd = c['biji'] * 10 + 700; W = lin(w[pt.m] / 255.); O = o[pt.m] / 255.; msk = lambda f: hl(.3, .7, ambil(np.asarray(Image.open(D + f'textures/mpfb_{f}.jpg').convert('L')) / 255., pt.u)); kuku = np.maximum(msk('fingernails'), msk('toenails')); B = np.zeros_like(W)
    rf = np.median(W[kuku < .1] @ [.30, .59, .11]); B = dasar_pucat(c, W, rf, .14); h = np.zeros(len(P)); b1, b2 = fbm(P, 11, sd, 3), fbm(P, 60, sd + 1, 3)
    uj = [rg.p[rg.ix[f'L Finger{f}2']] for f in range(5)]; ujr = np.max([np.exp(-(np.linalg.norm(P - q, axis=1) / .017) ** 2) for q in uj], 0) * (kk == 0); y = P[:, 1] - lantai; lb = .5 * hl(-.1, .8, b1 + .3 * b2) + .60 * ujr + .55 * hl(.42, .02, y) * (kk >= 2) + .25 * (kk == 0); B = B * np.exp(-np.clip(lb, 0, 1.2)[:, None] * np.array([.46, .48, .36]))
    u1 = urat(P * [1, .6, 1], 26, sd + 10, .034); u2 = urat(P, 80, sd + 20, .055); pt_ = hl(-.3, .3, fbm(P, 15, sd + 5, 2)); ur = np.clip(u1 * pt_ + .5 * u2 * hl(0, .5, fbm(P, 34, sd + 6, 2)), 0, 1) * (1 - kuku) * (.55 + .45 * (kk != 0)); leb = nd.gaussian_filter(pt.penuh(ur.astype(np.float32), n=4), 1.6)[pt.m]; B = B * np.exp(-(.85 * leb + .30 * ur)[:, None] * np.array([.92, .62, .36])); h += .00012 * leb
    # ujung jari keriput karena air
    kr = np.abs(perlin(P * [1, .5, 1], 330, sd + 30)); h -= .00022 * hl(.22, 0, kr) * ujr * (1 - kuku); B = B * np.exp(-(.25 * hl(.2, 0, kr) * ujr)[:, None] * [.8, .7, .5])
    # kuku gelap, kotor di tepi
    Kk = hexa('2b2430')[None] * np.exp(.5 * fbm(P, 160, sd + 40, 3))[:, None]; B = dgr(B, Kk, (kuku * .93)[:, None]); tp = hl(.05, .4, kuku) * hl(.98, .6, kuku); B = B * np.exp(-(.6 * tp)[:, None])
    # karat dan lumut bak di kaki serta lengan
    ka = hl(.05, .75, fbm(P * [1.6, .4, 1.6], 20, sd + 50, 4) + .75 * hl(.30, .0, y) * (kk >= 2)); B = B * np.exp(-(.55 * ka)[:, None] * np.array([.45, .85, 1.35])); B = B * np.exp(-(.9 * hl(.012, .0, y) * (kk == 3))[:, None] * [.8, .9, 1.])
    bs = hl(-.45, .25, fbm(P * [1.4, .5, 1.4], 24, sd + 60, 3)); wk = worley(P * [1, .6, 1], 150, sd + 61); bt = hl(.34, .12, wk[:, 0]) * (wk[:, 2] > .88) * (1 - kuku); h += .0004 * bt; kx = .50 - .20 * bs - .14 * kuku; kx = dgr(kx, .10, bt); O = np.stack([O[:, 0], np.clip(kx, .1, 1), 0 * kx], 1); return u8(pt.penuh(srg(np.clip(B, 0, 1)).astype(np.float32), n=24)), tambah_normal(pt, n, h, 1.), u8(pt.penuh(O.astype(np.float32), n=24))
def hantu_mata(w, n, o, c, R_=.0164):
    """Selaput putih tipis di kornea, putih mata kusam, daging mulut membiru."""
    import mata as mt; W = lin(w / 255.); H = W.shape[0]; k = H // 2; y, x = np.mgrid[0:k, 0:k] + .5; px, py = (x / k - .5) / .47, -(y / k - .5) / .47; r = np.hypot(px, py); a = np.arctan2(py, px); q = r * np.radians(105) / np.arcsin(mt.RI / R_); P = np.stack([px.ravel(), py.ravel(), np.zeros(k * k)], 1); f = lambda *b: fbm(P, *b).reshape(k, k); aw = f(16, 3, 4); aw2 = f(50, 7, 3)
    s = hl(1.35, .85, q) * (.27 + .16 * hl(.35, 1., q) + .20 * aw + .06 * aw2) + .16 * hl(1.0, 1.25, q) * 0; s = np.clip(s, 0, .74)[..., None]; A = W[:k, :k]; se = hl(.95, 1.1, q)[..., None]; A = A * dgr(1, np.array([.62, .65, .66]) * np.exp(-.25 * np.clip(f(4, 21, 3), 0, 1))[..., None], se); A = dgr(A, hexa('87918f') * np.exp(.12 * aw)[..., None] * (1 - .28 * hl(.0, .5, np.abs(px)))[..., None], s); W[:k, :k] = A; l = W[:k, k:]; lm = (l @ [.3, .59, .11])[..., None]; W[:k, k:] = lm * np.array([.95, .82, 1.02]) * .62; g = W[k:]; lg = (g @ [.3, .59, .11])[..., None]; W[k:] = dgr(g, lg * np.array([1.0, .95, .86]), .55) * .82; return u8(srg(np.clip(W, 0, 1))), n, o
# ---------- rambut basah ----------
class Tubruk:
    """Titik + normal badan dan baju pada pose lengan turun (ruang ikat kepala/badan)."""
    def __init__(s, kp, L, wan, q=.8):
        rg = kp.rg; M, T = matriks(rg, pose_sim(rg, wan, q)); s.g = T[rg.ix['Head']]; a, b, w = tubruk_badan(kp, True, False); X = ke_pose(a, w, M, T) - s.g; N = gbr.normal(X, b); Ps, Ns, Ws = [X], [N], [w]
        for l in L: k = l['tg']; Y = getattr(k, 'Vs', None); Y = (ke_pose(k.V, k.W, M, T) if Y is None else Y) - s.g; Ps.append(Y); Ns.append(gbr.normal(Y, k.tri()[0])); Ws.append(k.W)
        s.P, s.N, s.W = np.concatenate(Ps), np.concatenate(Ns), np.concatenate(Ws); s.t = cKDTree(s.P)
    def jarak(s, p, k=4): d, i = s.t.query(p.reshape(-1, 3), k); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); c = (s.P[i] * w[..., None]).sum(1); n = nr((s.N[i] * w[..., None]).sum(1)); return ((p.reshape(-1, 3) - c) * n).sum(1).reshape(p.shape[:-1]), n.reshape(p.shape), d[:, 0].reshape(p.shape[:-1])
    def luar(s, p, h, dalam=.05): sd, n, d = s.jarak(p); return p + n * np.where((sd < h) & (sd > -dalam) & (d < .06), h - sd, 0)[..., None], n, sd
def jatuh(G, L, tb, h, iter=90, kaku=2, g=.0016, gesek=.55):
    """Untai pemandu: rantai titik jatuh oleh berat, ditahan panjang ruas dan permukaan. h: tinggi di atas kulit per untai."""
    X = G.copy(); Xl = X.copy(); m = X.shape[1]; st = L / (m - 1); hh = np.broadcast_to(np.asarray(h)[:, None], X.shape[:2])
    for it in range(iter):
        v = (X - Xl) * .90; Xl = X.copy(); X[:, kaku:] += v[:, kaku:] + np.array([0, -g, 0])
        for _ in range(3):
            for j in range(kaku, m): d = X[:, j] - X[:, j - 1]; X[:, j] = X[:, j - 1] + nr(d) * st[:, None]
            Y, n, sd = tb.luar(X, hh); kn = (sd < hh)[..., None]; X[:, kaku:] = Y[:, kaku:]; X[:, 1:-1] = np.where(np.arange(1, m - 1)[None, :, None] >= kaku, .86 * X[:, 1:-1] + .07 * (X[:, :-2] + X[:, 2:]), X[:, 1:-1])
        X = np.where(kn & (np.arange(m)[None, :, None] >= kaku), dgr(X, Xl, gesek * .5), X)
    return tb.luar(X, hh)[0]
def rambut_basah(b, c, rs, tb, rg):
    m = b.m; q = c['rambut']; C, at, d = m.pusat, m.puncak, m.d; g_, p_ = c.get('dahi', 0), c.get('pelipis', 0); x0 = q.get('belah', .021); yp = rg.p[rg.ix['Pelvis'], 1] + q.get('ujung', .10); yn = rg.p[rg.ix['Neck'], 1]; h = []; m1 = 15; seb = q.get('jumlah', 272)
    R = b.akar(seb, rs, .4, 99, g_, p_, lambda p: 1 + 1.6 * hl(at - .05, at - .025, p[:, 1]) * hl(C[2] - .02, C[2] + .02, p[:, 2])); gr = m.garis(R, g_, p_); z = R[:, 2] - C[2]; muka = (z > .030) & (R[:, 0] < x0 + .002) & (R[:, 0] > -.052) & (gr < 15); smp = ~muka & (z > -.012) & (np.abs(R[:, 0] - x0 * (R[:, 0] > 0)) > .02); kl = np.where(muka, 0, np.where(smp, np.where(R[:, 0] > x0, 1, 2), 3))
    for k, nc in ((0, 6), (1, 8), (2, 10), (3, 24)):
        r = R[kl == k]
        if len(r) < nc: nc = max(1, len(r))
        i = [int(np.argmin(r[:, 1]))]; dd = np.linalg.norm(r - r[i[0]], axis=1)
        while len(i) < nc: j = int(np.argmax(dd)); i.append(j); dd = np.minimum(dd, np.linalg.norm(r - r[j], axis=1))
        A = r[i]; own = cKDTree(A).query(r)[1]; n = len(A); sg = np.sign(A[:, 0] - x0 + 1e-6)[:, None]
        if k == 0: # tirai separuh wajah kanan: lurus ke bawah lewat dahi
            si = lambda p, nv, s: nr(np.stack([np.full(len(p), -.42 * (1 - s)), np.full(len(p), -1.), np.full(len(p), .55 * (1 - s))], 1)); Lg = (A[:, 1] - yp) * rs.uniform(.62, 1.0, n); hg = rs.uniform(.004, .010, n)
        elif k in (1, 2): # samping: turun ke depan bahu
            si = lambda p, nv, s: nr(np.concatenate([sg * (.9 - .7 * s), np.full((len(p), 1), -1.), np.full((len(p), 1), .04 + .30 * s)], 1)); Lg = (A[:, 1] - yp) * rs.uniform(.90, 1.12, n); hg = rs.uniform(.004, .013, n)
        else:
          sf = hl(.036, .058, np.abs(A[:, :1])); si = lambda p, nv, s: nr(np.concatenate([np.clip(A[:, :1] * 9, -.5, .5) * (1 - s), np.full((len(p), 1), -.55), -.75 * (1 - s) * (1 - .95 * sf)], 1)); Lg = (A[:, 1] - yp) * rs.uniform(1.02, 1.22, n) + .02; hg = rs.uniform(.004, .013, n)
        G, _ = tumbuh(b, A, si, Lg, m1 - 1, rs, angkat=(.002, .006), kaku=.45, peluk=.5, acak=.05, berat=.7, tegak=.10); 
        if k in (1, 2): t = np.linspace(0, 1, m1)[None, :, None]; G = G + np.array([0, 0, 1.]) * (.058 * hl(.22, .42, t)) * hl(-.016, .030, A[:, 2] - C[2])[:, None, None] # didorong ke depan bahu
        if k == 3: t = np.linspace(0, 1, m1)[None, :, None]; G = G - np.array([0, 0, 1.]) * (.045 * hl(.20, .40, t)) * hl(-.012, -.060, A[:, 2] - C[2])[:, None, None] * (1 - sf)[:, None]
        G = jatuh(G, Lg, tb, hg, kaku=2 if k else 3)
        s = np.linspace(0, 1, m1)[None, :, None]; of = r - A[own]; rap = q.get('gumpal', .93) * (hl(.03, .42, s) if k else hl(.0, .30, s)); f = rs.uniform(0, 6.28, len(r)); e = np.stack([np.cos(f), 0 * f, np.sin(f)], 1)[:, None] * rs.uniform(.2, 1., len(r))[:, None, None]; ombak = .0035 * np.sin(s * rs.uniform(6, 13, len(r))[:, None, None] + f[:, None, None]) * hl(.1, .4, s); P = G[own] + of[:, None] * (1 - rap) + e * (.0055 * hl(.05, .3, s) * (1 - .5 * s) + ombak)
        tp_ = hl(0, 9, m.garis(r, g_, p_)) * .55 + .45; pj = rs.uniform(.80, 1.0, len(r)); sj = np.linspace(0, 1, m1); P = np.stack([np.stack([np.interp(sj * pj[a_], sj, P[a_, :, b_]) for b_ in range(3)], 1) for a_ in range(len(r))]); hr_ = rs.uniform(.0016, .0095 if k else .007, len(r)); P, nv, _ = tb.luar(P, np.broadcast_to(hr_[:, None], P.shape[:2]) * np.minimum(np.linspace(0, 1, m1) * 3.5 + .08, 1)[None]); P[:, 1:-1] = .6 * P[:, 1:-1] + .2 * (P[:, :-2] + P[:, 2:]); _, nv, _ = tb.jarak(P); nv = nd.gaussian_filter1d(nv, 1.2, axis=1, mode='nearest'); nv = nr(nv)
        h.append(kartu(P, nv, rs.uniform(.017, .026, len(r)) * (1 if k else .78) * tp_, rb.kol(rs, len(r), 0, 5), rs, uj=.42, putar=.35 if k else .22))
        # helai lepas di tepi gumpalan
        nl = int(len(r) * .22); j = rs.choice(len(r), nl); Pl = P[j] + rs.normal(0, .006, (nl, 1, 3)) * hl(.05, .5, s); Pl, nv, _ = tb.luar(Pl, np.full(Pl.shape[:2], .004)); h.append(kartu(Pl, nr(nv), rs.uniform(.007, .013, nl), rb.kol(rs, nl, 6, 7), rs, uj=.6, putar=.6))
    # deret akar rapat di garis belahan supaya kulit kepala tidak menganga
    for sg_ in (-1, 1):
        A = b.akar(24, rs, 6, 99, g_, p_, lambda p: hl(.016, .009, np.abs(p[:, 0] - x0 - sg_ * .003)) * hl(at - .085, at - .06, p[:, 1])).copy(); A[:, 0] = x0 + sg_ * rs.uniform(-.0010, .0022, len(A)); hh, nv = b.dekat(A); A = A - nv * np.asarray(hh)[:, None]; G, N = tumbuh(b, A, lambda p, nn, s: nr(np.stack([np.full(len(p), sg_ * 1.), np.full(len(p), -.5), np.full(len(p), -.15)], 1)), rs.uniform(.07, .11, len(A)), 5, rs, angkat=(.0022, .0065), tegak=.08, acak=.05, berat=.2, kaku=.4); h.append(kartu(G, N, .026, rb.kol(rs, len(A), 0, 2), rs, uj=.7, putar=.1))
    # helai tipis yang menempel di dahi, pipi kiri, dan pelipis
    A = np.concatenate([b.akar(9, rs, -.4, 5, g_, p_, lambda p: hl(C[2] + .035, C[2] + .06, p[:, 2]) * hl(x0 - .004, x0 + .012, p[:, 0])), b.akar(12, rs, -.4, 5, g_, p_, lambda p: hl(C[2] + .03, C[2] + .05, p[:, 2]) * hl(x0, x0 - .012, p[:, 0]))]); G, N = tumbuh(b, A, lambda p, nn, s: nr(np.stack([np.sign(p[:, 0] - x0) * (.95 - .55 * s), np.full(len(p), -1.), np.full(len(p), .0)], 1)), rs.uniform(.05, .125, len(A)), 9, rs, angkat=(.0010, .0014), kaku=.55, peluk=.95, acak=.30, min_h=.0009, ikal=.10, ikal_f=11); h.append(kartu(G, N, rs.uniform(.0035, .0065, len(A)), rb.kol(rs, len(A), 6, 7), rs, uj=.5, putar=.05))
    r = satukan(h); r['W'] = bobot_rambut(r['P'], tb, rg, m); return r
def bobot_rambut(P, tb, rg, m):
    y = P[:, 1]; ix = rg.ix; W = np.zeros((len(P), rg.n)); J = lambda n: rg.p[ix[n], 1]; yk = m.dagu; k = hl(J('Neck') + .015, yk + .015, y); jr = [('Neck', J('Neck') + .01), ('Spine2', J('Spine2') + .02), ('Spine1', J('Spine1')), ('Spine', J('Spine')), ('Pelvis', J('Pelvis'))]; X = np.zeros((len(P), len(jr)))
    ys = np.array([a for _, a in jr])
    for i in range(len(jr)): e = np.zeros(len(jr)); e[i] = 1; X[:, i] = np.interp(-y, -ys, e)
    for i, (nm, _) in enumerate(jr): W[:, ix[nm]] = X[:, i]
    d, i = tb.t.query(P, 8); w = np.exp(-(d / (d[:, :1] + .012)) ** 2); w /= w.sum(1, keepdims=True); B = np.einsum('ij,ijk->ik', w, tb.W[i])
    for a in 'LR': # lengan tidak menarik rambut; bahu ikut belikat
        for nm in ('UpperArm', 'Forearm', 'Hand'): B[:, ix[f'{a} {nm}']], v = 0, B[:, ix[f'{a} {nm}']].copy(); B[:, ix[f'{a} Clavicle']] += .45 * v; B[:, ix['Spine2']] += .55 * v
        for nm in ('Thigh', 'Calf'): B[:, ix['Pelvis']] += B[:, ix[f'{a} {nm}']]; B[:, ix[f'{a} {nm}']] = 0
    boleh = [ix[n] for n in ('Head', 'Neck', 'Spine2', 'Spine1', 'Spine', 'Pelvis', 'L Clavicle', 'R Clavicle')]; lain = np.setdiff1d(np.arange(rg.n), boleh); B[:, ix['Head']] += B[:, lain].sum(1); B[:, lain] = 0; dk = (hl(.05, .012, d[:, 0]) * .75 * hl(yk, yk - .05, y))[:, None]; W = W * (1 - dk) + B * dk; hd = np.zeros(rg.n); hd[ix['Head']] = 1; W = W * (1 - k[:, None]) + hd * k[:, None]; return W / W.sum(1, keepdims=True)
def atlas_basah(c, H=1024):
    """Atlas helai basah: gumpalan lebih rapat dan meruncing, kilap air. Kolom sama dengan rambut.atlas."""
    rs = np.random.RandomState(90 + c['biji']); SS = 2; W = H * SS; tg = np.zeros((W, W), np.float32) - 1; al = np.zeros((W, W), np.float32); ket = np.zeros((W, W), np.float32); lw = W // NK; ys = np.arange(W); t = ys / W
    for k in range(NK):
        n = [150, 130, 120, 96, 84, 70, 26, 9][k]; x0 = k * lw; nc = [5, 4, 5, 3, 4, 3, 2, 3][k]; pc = np.linspace(.16, .84, nc) + rs.normal(0, .03, nc); pj_c = rs.uniform(.80, 1.0, nc); go = rs.normal(0, .06, nc); fg = rs.uniform(0, 6.28, nc)
        for i in range(n):
            g = rs.randint(nc); mid = np.clip(pc[g] + rs.normal(0, .070 if k < 6 else .03), .05, .95); uj = np.clip(pc[g] + go[g] + rs.normal(0, .009), .06, .94); x = mid + (uj - mid) * np.clip(t * 1.35, 0, 1) ** .9 + .016 * np.sin(t * 9 + fg[g]) * t + rs.uniform(.001, .006) * np.sin(2 * np.pi * (rs.uniform(.6, 1.8) * t + rs.rand())) * t ** .6; pj = np.clip(pj_c[g] - np.abs(rs.normal(0, .09 if k < 6 else .2)), .35, 1.); leb = rs.uniform(1.4, 2.9) * SS; z = rs.rand(); br = rs.uniform(0, 1); aw = rs.uniform(0, 1) ** 1.3 * .085; w = leb * np.clip((pj - t) / .16, 0, 1) ** .7 * np.clip((t - aw) / .012 + .3, 0, 1); _goreskan(x * lw, w.astype(np.float64), z, br, x0, lw, SS, tg, ket, al)
    kc = lambda a: a.reshape(H, SS, H, SS).mean((1, 3)); mk = al > .3; hz = np.where(mk, tg, 0); kt = gbr.lebarkan(np.where(mk, ket, .5), mk, 10); hz2 = gbr.lebarkan(hz, mk, 10); A = kc(al); v = (np.arange(H) + .5)[:, None] / H; br, hz = kc(kt), kc(hz2); dalam = np.clip((hz - .15) / .9, 0, 1); ku = (.35 + .85 * dalam) * (.70 + .60 * br) * (.62 + .38 * hl(0, .3, v)); wr = hexa(c.get('rambut_warna', '0b0b0d')) * ku[..., None] * 1.15; A = np.clip((A - .06) * 1.35, 0, 1); gx = nd.sobel(nd.gaussian_filter(hz, .6), 1) / 8; N = np.stack([-gx * 3.6, np.zeros_like(gx), np.ones_like(gx)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True); orm = np.stack([.30 + .70 * dalam * hl(-.12, .35, v), .22 + .16 * (1 - br) + .14 * (1 - dalam), np.zeros_like(A)], 2); return u8(np.concatenate([srg(np.clip(wr, 0, 1)), A[..., None]], 2)), u8(N * .5 + .5), u8(orm)
# ---------- baju tidur ----------
def baju_tidur(pk, u, c):
    """Katun gading basah: bunga kecil pudar, renda di tepi, belahan berkancing, noda karat naik dari bawah."""
    sd = c['biji']; P = pk.P0; f = lengkung(pk); g = benang(pk, sd); wl, ba, le = tepi_jenis(pk, u); y0, y1 = P[:, 1].min(), u.J('Neck')[1]; b = hexa(c['warna']) * np.exp(.08 * g + .16 * f + .10 * fbm(P, 9, sd + 1, 3))[:, None]; h = .00005 * g; kx = np.full(len(P), .80)
    # bunga kecil pudar
    s = .034; X, Y = pk.x / s, pk.y / s; ix, iy = np.floor(X), np.floor(Y); rn = lambda a: np.modf(np.abs(np.sin(ix * 12.9898 + iy * 78.233 + a * 37.7) * 43758.5453))[0]; px, py = X - ix - .5 - .28 * (rn(1) - .5), Y - iy - .5 - .28 * (rn(2) - .5); th = np.arctan2(py, px) + 6.28 * rn(3); r = np.hypot(px, py); bg = hl(1.05, .85, r / (.13 * (.62 + .38 * np.abs(np.cos(2.5 * th))))) * (rn(4) > .35); ps = hl(.045, .03, r) * (rn(4) > .35); dn = hl(1.1, .8, np.hypot((px - .16) / .085, (py + .13) / .035)) * (rn(4) > .35); pd = .30 + .25 * fbm(P, 14, sd + 2, 2); b = dgr(b, hexa('7d5f66') * np.exp(.1 * g)[:, None], (bg * pd)[:, None]); b = dgr(b, hexa('6b6a55'), (dn * pd * .9)[:, None]); b = dgr(b, hexa('8a7440'), (ps * pd)[:, None])
    # renda tepi: lubang bordir + gelombang
    dt = pk.dt; rd = hl(.0300, .0285, dt) * ~le + hl(.0165, .0155, dt) * le; tg = np.where(wl, u.lengan(P)[2] * .07, np.where(le, np.arctan2(P[:, 0], P[:, 2] - .01) * .10, np.arctan2(P[:, 0], P[:, 2] - .01) * .22)); lbg = hl(.0032, .0022, np.hypot((tg / .011 % 1 - .5) * .011, dt - .014)) * ~le; h += rd * (.0004 + .0002 * np.sin(tg / .0055 * 6.2832)) - .0009 * lbg - .0006 * gs(dt - .0305, .0012) * ~le - .0006 * gs(dt - .017, .001) * le; b = b * (1 - .62 * lbg)[:, None] * (1 - .20 * gs(dt - .0305, .0016))[:, None]; h -= .0006 * gs(pk.d, .0012) * (dt > .004)
    # belahan depan dan kancing
    dp = (P[:, 2] > .02) & ~wl; yb = y1 - .30; pl = dp * hl(yb - .004, yb, P[:, 1]) * hl(.0165, .0155, np.abs(P[:, 0])); tpi = dp * hl(yb - .004, yb, P[:, 1]) * gs(np.abs(P[:, 0]) - .016, .0011); h += .0006 * pl - .0007 * tpi; b = b * (1 - .28 * tpi)[:, None]; kc = np.zeros(len(P))
    for yq in np.linspace(yb + .03, y1 - .105, 4): e = np.hypot(P[:, 0], P[:, 1] - yq); kc = np.maximum(kc, dp * hl(.0056, .0048, e)); h += dp * (.0015 * hl(.0056, .0047, e) - .0012 * hl(.0013, .0007, np.abs(np.hypot(np.abs(P[:, 0]) - .0012, np.abs(P[:, 1] - yq) - .0012))))
    b = dgr(b, hexa('a59c86'), (kc * .9)[:, None]); kx = dgr(kx, .3, kc)
    for s_ in (-1, 1): # lipit kecil di dada
        for q in (.026, .034, .042): e = dp * hl(yb + .01, yb + .03, P[:, 1]) * gs(P[:, 0] - s_ * q, .0009); h -= .0005 * e; b = b * (1 - .16 * e)[:, None]
    # basah: lebih gelap dan mengilap, terutama bawah, bahu (tetes rambut), dan acak
    t = (P[:, 1] - y0) / (y1 - y0); bs = np.clip(hl(.70, .10, t) + .8 * hl(.72, .98, t) + .75 * fbm(P * [1.5, .55, 1.5], 7, sd + 5, 4) + .15 + .55 * np.exp(-(P[:, 0] / .30) ** 2 - ((P[:, 1] - u.J('Pelvis')[1] - .02) / .22) ** 2), 0, 1); bs = hl(.12, .80, bs); b = b * np.exp(-(.50 * bs)[:, None] * np.array([.80, .84, .92])); kx = dgr(kx, .36 + .08 * f, bs * (1 - kc)); lp = fbm(P * [1.25, .16, 1.25], 15, sd + 14, 3); lp2 = fbm(P * [1.2, .35, 1.2] + .02 * fbm(P, 6, sd + 15, 2)[:, None], 28, sd + 16, 2); h += (.0032 * lp + .0014 * np.abs(lp2)) * (.35 + .65 * bs); krt = np.abs(fbm(P * [1.6, .45, 1.6], 34, sd + 6, 3)); h -= .00055 * hl(.16, 0, krt) * bs; b = b * (1 - .10 * hl(.14, 0, krt) * bs)[:, None]
    # karat: naik dari keliman dengan batas air bertingkat, lalu lelehan
    ty = P[:, 1] - y0 + .055 * fbm(P * [1, .15, 1], 9, sd + 7, 4) + .02 * fbm(P * [1, .2, 1], 40, sd + 8, 3); kr = .85 * hl(.24, .0, ty) + .45 * hl(.40, .10, ty) * hl(-.2, .5, fbm(P, 16, sd + 9, 4)); 
    for q, a in ((.115, .5), (.205, .38), (.31, .28)): kr = kr + a * gs(ty - q, .0045) * hl(-.35, .3, fbm(P, 20, sd + 11, 2)) + .25 * a * hl(q + .001, q - .035, ty) * (ty < q)
    le_ = hl(.30, .75, fbm(P * [3.2, .22, 3.2], 13, sd + 12, 3)) * hl(.95, .25, t) * .35; kr = np.clip(kr + le_, 0, 1.25); b = b * np.exp(-kr[:, None] * np.array([.66, 1.14, 1.72]) * c.get('karat', 1)); aman_ = 1 - np.exp(-(P[:, 0] / .16) ** 2 - ((P[:, 1] - u.J('Pelvis')[1] + .10) / .20) ** 2); hj = hl(.35, .85, fbm(P, 13, sd + 13, 4)) * hl(.24, .0, t) * aman_; b = b * np.exp(-(.55 * hj)[:, None] * [1.05, .75, 1.]); k = dekil(pk, u, sd + 5, .9) * aman_; b = b * (1 - .40 * k[:, None]) + hexa('4d463a') * .30 * k[:, None]; kx = kx + .10 * np.clip(kr, 0, 1) * (1 - bs); return dict(warna=b, h=h, kasar=kx)
def b_seruni(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]; hem = u.J('L Calf')[1] - .055; k = pola_kaus(u, hem, .010, .205, cewek=True); k.W = bobot_rok(u, k.V, k.W, p + .04); t = hl(p + .14, hem, k.V[:, 1]); k.V[:, 0] *= 1 + .26 * t; k.V[:, 2] = .005 + (k.V[:, 2] - .005) * (1 + .62 * t)
    return [dict(lapis('daster', k, (baju_tidur, dict(warna='c3bda8', biji=212, versi=VERSI['baju_tidur'])), 2048, 3700, longgar=lambda X, N: .015 + .010 * hl(yn - .1, yn - .4, X[:, 1]), pin=pin_leher(u), massa=.6, lentur=.06, bingkai=80, riak=.034, halus=1, tarik=9.), sisa=.05)]
import inspect
VERSI = {n: hashlib.md5(inspect.getsource(f).encode()).hexdigest()[:8] for n, f in list(globals().items()) if inspect.isfunction(f) and f.__module__ == __name__}
BUSANA.update(seruni=b_seruni)
