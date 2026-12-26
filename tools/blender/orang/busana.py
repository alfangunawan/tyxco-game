"""Perakit busana: kemas UV, bake lipatan, jahitan, dan cat kain prosedural."""
from baju import *; from scipy import ndimage as nd; from kulit import lin, srg, hexa, u8, ambil; from PIL import Image
def pulau_uv(k):
    """id pulau UV tiap sisi"""
    idx = {}; F = []
    for f, u in zip(k.F.tolist(), np.round(k.U[..., :2] * 20000).astype(int).tolist()): F.append([idx.setdefault((a, b[0], b[1]), len(idx)) for a, b in zip(f, u) if a >= 0])
    ind = np.arange(len(idx))
    def c(i):
        while ind[i] != i: ind[i] = ind[ind[i]]; i = ind[i]
        return i
    for f in F:
        for x in f[1:]: ind[c(x)] = c(f[0])
    return np.array([c(f[0]) for f in F])
def kemas(k, pad=.008):
    """U -> 4 kolom: uv baru rapat (kerapatan texel rata) + uv asli."""
    p = pulau_uv(k); u = np.unique(p); U0 = k.U[..., :2]; N = np.zeros_like(U0); kot = []; T = k.F
    for x in u:
        m = p == x; f = T[m]; a = U0[m]; P = k.V[f]; ar3 = .5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1).sum(); d1, d2 = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; aru = .5 * np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum(); s = np.sqrt(ar3 / max(aru, 1e-12)); isi = f >= 0; q = a * s; lo = q[isi].min(0); hi = q[isi].max(0); kot.append((x, m, q - lo, hi - lo))
    kot.sort(key=lambda z: -z[3][1]); best = None
    for lebar in np.linspace(.35, 2.6, 90):
        x = y = h = w = 0; L = []
        for _, _, _, d in kot:
            if x + d[0] > lebar and x > 0: x = 0; y += h; h = 0
            L.append((x, y)); x += d[0] + pad * 1.2; h = max(h, d[1] + pad * 1.2); w = max(w, x)
        S_ = max(w, y + h)
        if best is None or S_ < best[0]: best = (S_, L)
    S_, L = best; S_ += pad
    for (x, m, q, d), l in zip(kot, L): N[m] = (q + np.array(l) + pad * .7) / S_
    return Kain(k.V, k.F, np.concatenate([N, U0], 2), k.W), S_
class PetaKain:
    """Peta texel hasil bake jala rapat (tg) ke jala ringan (rn)."""
    def __init__(s, tg, rn, H, pulau_tepi=None):
        s.H = H; T, U = tg.tri(); c = np.arange(3 * len(T)).reshape(-1, 3); uv = U.reshape(-1, U.shape[2]); s.tid, s.ba = gbr.uv_raster(uv[:, :2], c, H); s.m = s.tid >= 0; tid, ba = s.tid, s.ba; N = gbr.normal(tg.V, T); V0 = getattr(tg, 'V0', tg.V); at = lambda a: gbr.isi(a[T].reshape(-1, a.shape[1]), c, tid, ba)
        s.Pm, s.P0m, s.Nm = at(tg.V), at(V0), at(N); s.u0m = gbr.isi(uv[:, 2:4], c, tid, ba) if uv.shape[1] > 2 else np.zeros((H, H, 2)); s.P, s.P0, s.N, s.u0 = s.Pm[s.m].astype(float), s.P0m[s.m].astype(float), s.Nm[s.m], s.u0m[s.m]
        A = np.linalg.norm(np.cross(V0[T[:, 1]] - V0[T[:, 0]], V0[T[:, 2]] - V0[T[:, 0]]), axis=1).sum(); e1, e2 = U[:, 1, :2] - U[:, 0, :2], U[:, 2, :2] - U[:, 0, :2]; s.g = np.sqrt(A / np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum()) / H # meter per piksel
        s.pw = np.where(nd.binary_closing(np.pad(s.m, 4), iterations=2)[4:-4, 4:-4], 1, 0); s.dm = nd.distance_transform_edt(np.pad(s.pw, 1))[1:-1, 1:-1] * s.g
        te, e = tg.tepi(); es = set(map(tuple, np.sort(e, 1).tolist())); g = np.ones((H, H), bool)
        for i, j in ((0, 1), (1, 2), (2, 0)):
            a, b = T[:, i], T[:, j]; q = np.array([(x, y) in es if x < y else (y, x) in es for x, y in zip(a.tolist(), b.tolist())]); pa, pb = U[q][:, i, :2] * H, U[q][:, j, :2] * H
            for t in np.linspace(0, 1, 12): z = np.clip((pa * (1 - t) + pb * t).astype(int), 0, H - 1); g[z[:, 1], z[:, 0]] = False
        s.dtm = nd.distance_transform_edt(g) * s.g if (~g).any() else np.full((H, H), 9.); s.d, s.dt = s.dm[s.m], s.dtm[s.m]; j, i = np.nonzero(s.m); s.x, s.y = i * s.g, j * s.g
        # jala ringan: titik unik (titik, uv), normal, tangen
        k = np.concatenate([rn['F'].reshape(-1, 1), np.round(rn['U'].reshape(-1, 2) * 30000).astype(int)], 1); u, fi, iv = np.unique(k, axis=0, return_index=True, return_inverse=True); F2 = iv.reshape(-1, 3); LP = rn['V'][u[:, 0]]; LU = rn['U'].reshape(-1, 2)[fi]; LN = gbr.normal(rn['V'], rn['F'])[u[:, 0]]; d1, d2 = LP[F2[:, 1]] - LP[F2[:, 0]], LP[F2[:, 2]] - LP[F2[:, 0]]; a, b = LU[F2[:, 1]] - LU[F2[:, 0]], LU[F2[:, 2]] - LU[F2[:, 0]]; de = a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]; sg = np.sign(de)[:, None]; tu = (d1 * b[:, 1:] - d2 * a[:, 1:]) * sg; tv = (d2 * a[:, :1] - d1 * b[:, :1]) * sg; Tn, Bn = np.zeros_like(LP), np.zeros_like(LP)
        for q in range(3): np.add.at(Tn, F2[:, q], tu); np.add.at(Bn, F2[:, q], tv)
        Tn -= LN * (Tn * LN).sum(1, keepdims=True); Tn /= np.maximum(np.linalg.norm(Tn, axis=1, keepdims=True), 1e-9); hd = np.where((np.cross(LN, Tn) * -Bn).sum(1) > 0, 1., -1.)[:, None]; Bb = np.cross(LN, Tn) * hd
        s.ringan = dict(P=LP, N=LN, UV=LU, F=F2, W=rn['W'][u[:, 0]]); t2, b2 = gbr.uv_raster(LU, F2, H); m2 = t2 >= 0; q = lambda a: gbr.isi(a, F2, t2, b2)[s.m]; nl, tl, bl = q(LN), q(Tn), q(Bb); z = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-6); nl, tl, bl = z(nl), z(tl), z(bl); nt = np.stack([(s.N * tl).sum(1), (s.N * bl).sum(1), (s.N * nl).sum(1)], 1); r_ = np.hypot(nt[:, 0], nt[:, 1]); t_ = r_ / np.maximum(nt[:, 2], .08); t2_ = .65 * np.tanh(t_ / .65); nt = np.stack([nt[:, 0] / np.maximum(r_, 1e-6) * t2_, nt[:, 1] / np.maximum(r_, 1e-6) * t2_, np.ones(len(nt))], 1); nt[~m2[s.m]] = [0, 0, 1]; s.nt = z(nt) # miring dibatasi ~33 derajat: jala ringan tak punya siluet lipatan, lebih dari itu jadi bercak hitam
    def penuh(s, a, n=12):
        o = np.zeros((s.H, s.H) + a.shape[1:], np.float32); o[s.m] = a; return gbr.lebarkan(o, s.m, n)
    def halus(s, a, sg):
        w = nd.gaussian_filter(s.m.astype(np.float32), sg) + 1e-4; f = s.penuh(a, 0); return (nd.gaussian_filter(f, sg) / w)[s.m]
    def asal(s, nama, jenis): return ambil(np.asarray(Image.open(S + f'clothes/{nama}/{nama}_{jenis}.png').convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float32) / 255., np.stack([s.u0[:, 0], 1 - s.u0[:, 1]], 1))
    def garis(s, d, a, lebar=.0011, jarak=.0034):
        """Jahitan putus-putus pada jarak a dari tepi (d = peta jarak penuh)."""
        gx, gy = nd.sobel(nd.gaussian_filter(d, 2), 1), nd.sobel(nd.gaussian_filter(d, 2), 0); q = np.arctan2(gy, gx)[s.m]; f = (-np.sin(q) * s.x + np.cos(q) * s.y) / jarak; return hl(lebar, lebar * .35, np.abs(d[s.m] - a)) * hl(.12, .28, np.abs((f % 1) - .5) * -1 + .5)
def tekstur(pk, warna, h, kasar, logam=None, ao=None, asli=None, kuat_asli=.7, kuat=1.):
    """warna linear (n,3), h tinggi (m), kasar -> warna, normal, orm uint8"""
    H = pk.penuh(h.astype(np.float32)); gx, gy = nd.sobel(H, 1) / 8 / pk.g, nd.sobel(H, 0) / 8 / pk.g; n = pk.nt.copy(); xy = np.stack([-gx, gy], 2)[pk.m] * kuat
    if asli is not None: xy = xy + (asli[:, :2] * 2 - 1) * kuat_asli
    n = np.concatenate([n[:, :2] + xy * n[:, 2:], n[:, 2:]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); ao = np.ones(len(h)) if ao is None else ao; orm = np.stack([ao, np.clip(kasar, .05, 1), np.zeros(len(h)) if logam is None else logam], 1).astype(np.float32); nn = pk.penuh(n.astype(np.float32)); nn[~nd.binary_dilation(pk.m, iterations=12)] = [0, 0, 1]; return u8(pk.penuh(srg(np.clip(warna, 0, 1)).astype(np.float32))), u8(nn * .5 + .5), u8(pk.penuh(orm))
def keliman(rn, tebal=.004):
    """Tepi terbuka jala ringan dilipat ke dalam supaya kain tampak tebal."""
    F, V, U, W = rn['F'], rn['V'], rn['U'], rn['W']; N = gbr.normal(V, F); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); ue = np.concatenate([U[:, [0, 1]], U[:, [1, 2]], U[:, [2, 0]]]); op = np.concatenate([F[:, 2], F[:, 0], F[:, 1]]); s = np.sort(e, 1); _, iv, c = np.unique(s, axis=0, return_inverse=True, return_counts=True); m = c[iv.reshape(-1)] == 1; e, ue, op = e[m], ue[m], op[m]
    if not len(e): return rn
    t = np.unique(e); dl = np.zeros_like(V); ct = np.zeros(len(V)); d = V[op] - (V[e[:, 0]] + V[e[:, 1]]) / 2; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    for q in (0, 1): np.add.at(dl, e[:, q], d); np.add.at(ct, e[:, q], 1)
    dl /= np.maximum(np.linalg.norm(dl, axis=1, keepdims=True), 1e-9); r = np.full(len(V), -1); r[t] = np.arange(len(t)) + len(V); V2 = np.concatenate([V, V[t] - N[t] * tebal + dl[t] * tebal * 1.2]); W2 = np.concatenate([W, W[t]]); a, b = e[:, 0], e[:, 1]; q1 = np.stack([b, a, r[a]], 1); q2 = np.stack([b, r[a], r[b]], 1); u1 = np.stack([ue[:, 1], ue[:, 0], ue[:, 0]], 1); u2 = np.stack([ue[:, 1], ue[:, 0], ue[:, 1]], 1); return dict(V=V2, F=np.concatenate([F, q1, q2]), U=np.concatenate([U, u1, u2]), W=W2)
def tekan(tg, rn, d):
    """Tambah tonjolan setelah simulasi: d(tg) -> meter sepanjang normal."""
    x = d(tg); N = gbr.normal(tg.V, tg.tri()[0]); t = cKDTree(tg.V); dd, ii = t.query(rn['V'], 3); w = 1 / (dd + 1e-5); w /= w.sum(1, keepdims=True); rn['V'] = rn['V'] + (w[..., None] * (N * x[:, None])[ii]).sum(1); tg.V = tg.V + N * x[:, None]
