"""Rambut kartu helai: tekstur helai buatan sendiri + kartu yang ditumbuhkan menyusuri kulit kepala."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
from kulit import *; import gbr
NK = 8 # kolom di atlas
import numba as nb
@nb.njit(cache=True)
def _goreskan(X, w, z, br, x0, lw, SS, tg, ket, al):
    for y in range(len(X)):
        if w[y] <= .25: continue
        a = max(int(X[y] - w[y] / 2 - 1), 2 * SS); b = min(int(X[y] + w[y] / 2 + 2), lw - 2 * SS)
        for i in range(a, b):
            q = (i + .5 - X[y]) / (w[y] / 2); cv = min(1., max(0., (1 - abs(q)) * w[y] / 2 + .5)); zz = z + .25 * np.sqrt(max(0., 1 - q * q))
            if zz > tg[y, x0 + i] and cv > .3: tg[y, x0 + i] = zz; ket[y, x0 + i] = br
            if cv > al[y, x0 + i]: al[y, x0 + i] = cv
def atlas(c, H=1024):
    """Kolom 0-2 rapat, 3-5 sedang, 6 jarang, 7 helai lepas. v=0 akar, v=1 ujung."""
    rs = np.random.RandomState(77 + c['biji']); SS = 2; W = H * SS; tg = np.zeros((W, W), np.float32) - 1; al = np.zeros((W, W), np.float32); ket = np.zeros((W, W), np.float32); lw = W // NK; ys = np.arange(W); keriting = c['rambut'].get('ikal_tekstur', 0.)
    for k in range(NK):
        n = [120, 105, 95, 66, 58, 50, 26, 10][k]; x0 = k * lw
        nc = [6, 6, 5, 5, 4, 4, 3, 5][k]; pc = np.linspace(.12, .88, nc) + rs.normal(0, .03, nc); pj_c = rs.uniform(.70, 1.0, nc); go = rs.normal(0, .05, nc) # gumpalan kecil: tiap gumpal meruncing sendiri
        for i in range(n):
            t = ys / W; g = rs.randint(nc); mid = np.clip(pc[g] + rs.normal(0, .075 if k < 7 else .03), .05, .95); uj = np.clip(pc[g] + go[g] + rs.normal(0, .016) + (mid - pc[g]) * .12, .05, .95); am = rs.uniform(.003, .014) + keriting * rs.uniform(.02, .07); fr = rs.uniform(.5, 1.4) + keriting * 2.2; x = mid + (uj - mid) * t ** 1.5 + am * np.sin(2 * np.pi * (fr * t + rs.rand())) * t ** .6
            pj = np.clip(pj_c[g] - np.abs(rs.normal(0, .13 if k < 6 else .22)), .3, 1.); aw = rs.uniform(0, 1) ** 1.5 * .15; leb = rs.uniform(1.3, 2.7) * SS * (1.0 if k < 6 else .85); z = rs.rand(); br = rs.uniform(0, 1)
            w = leb * np.clip((pj - t) / .25, 0, 1) ** .7 * np.clip((t - aw) / .01 + .5, 0, 1); X = x * lw
            _goreskan(X, w.astype(np.float64), z, br, x0, lw, SS, tg, ket, al)
    kc = lambda a: a.reshape(H, SS, H, SS).mean((1, 3)); mk = al > .3; hz = np.where(mk, tg, 0); kt = gbr.lebarkan(np.where(mk, ket, .5), mk, 10); hz2 = gbr.lebarkan(hz, mk, 10); A = kc(al); v = (np.arange(H) + .5)[:, None] / H; br, hz = kc(kt), kc(hz2)
    kol = np.repeat(np.arange(H), 1) // (H // NK); jarang = np.array([.9, .92, .95, 1.02, 1.05, 1.08, 1.12, 1.15])[np.minimum(kol, NK - 1)][None]
    dalam = np.clip((hz - .15) / .9, 0, 1); ku = (.40 + .75 * dalam) * (.62 + .76 * br) * (.62 + .38 * hl(0, .3, v)) * jarang; pol = hexa(c.get('rambut_warna', '1e1713')); uj = np.array([1.22, 1.06, .92]); uban = c['rambut'].get('uban', 0); wr = pol * ku[..., None] * 1.15 * (1 + (uj - 1) * hl(.3, 1, v)[..., None]); 
    if uban: pilih = (br > 1 - uban)[..., None]; wr = np.where(pilih, hexa('76736d') * ku[..., None], wr)
    A = np.clip((A - .06) * 1.35, 0, 1); gx = nd.sobel(nd.gaussian_filter(hz, .6), 1) / 8; N = np.stack([-gx * 3.2, np.zeros_like(gx), np.ones_like(gx)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True); orm = np.stack([.35 + .65 * dalam * hl(-.12, .35, v), .47 + .16 * (1 - br) + .1 * (1 - dalam), np.zeros_like(A)], 2)
    return u8(np.concatenate([srg(np.clip(wr, 0, 1)), A[..., None]], 2)), u8(N * .5 + .5), u8(orm)
class Batok:
    """Permukaan kepala untuk tabrakan dan arah sisir."""
    def __init__(s, kp, m, topi=0.):
        q = ~kp.leher; T = kp.T; V = kp.V; r = [(1 / 3,) * 3, (.6, .2, .2), (.2, .6, .2), (.2, .2, .6)]; Q = np.concatenate([V[T] .transpose(0, 2, 1) @ np.array(b) for b in r]); NN = np.concatenate([kp.N[T].transpose(0, 2, 1) @ np.array(b) for b in r]); NN /= np.linalg.norm(NN, axis=1, keepdims=True)
        # telinga dibuang dari tabrakan
        tel = np.asarray(Image.open(D + 'textures/mpfb_ears.jpg').convert('L')) / 255.; uvl = np.concatenate([kp.uvl.transpose(0, 2, 1) @ np.array(b) for b in r]); e = ambil(tel, uvl) > .2; s.S, s.N, s.m, s.V = Q[~e], NN[~e], m, V; s.t = cKDTree(s.S); s.kp = kp
        _, i = s.t.query(s.S, 24); s.N = s.N[i].mean(1); s.N /= np.linalg.norm(s.N, axis=1, keepdims=True); s.telinga = np.concatenate([Q[e]]) if e.any() else Q[:1]
    def dekat(s, p): d, i = s.t.query(p); n = s.N[i]; return ((p - s.S[i]) * n).sum(1), n
    def akar(s, n, rs, dari=1.0, sampai=99, geser=0, pelipis=0, berat=None):
        """n titik akar tersebar merata di daerah berambut (derajat di atas garis rambut antara dari..sampai)."""
        T = s.kp.T[~s.kp.leher]; V = s.V; a = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); c = V[T].mean(1); g = s.m.garis(c, geser, pelipis); a = a * (g > dari - 3) * (g < sampai + 3)
        if berat is not None: a = a * berat(c)
        i = rs.choice(len(T), n * 14, p=a / a.sum()); u = np.sort(rs.rand(len(i), 2), 1); w = np.stack([u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]], 1); P = np.einsum('ij,ijk->ik', w, V[T[i]]); g = s.m.garis(P, geser, pelipis); P = P[(g > dari) & (g < sampai)]
        # pilih terjauh (Poisson kasar)
        o = [0]; d = np.linalg.norm(P - P[0], axis=1); wt = np.ones(len(P)) if berat is None else np.maximum(berat(P), 1e-3) ** .5
        while len(o) < min(n, len(P)): j = np.argmax(d * wt); o.append(j); d = np.minimum(d, np.linalg.norm(P - P[j], axis=1))
        return P[o]
def singgung(v, n): v = v - n * (v * n).sum(-1, keepdims=True); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def nr(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def tumbuh(b, P, sisir, L, seg, rs, angkat=(.002, .008), berat=.0, acak=.12, ikal=0., ikal_f=0., kaku=.35, peluk=.5, min_h=.0015, tegak=.0, tabrak=None):
    """Integrasi garis rambut. sisir(p, n, s) -> arah; L panjang per akar; angkat (awal, akhir) tinggi di atas kulit; berat gravitasi 0..1; tegak: arah normal di pangkal."""
    n = len(P); L = np.broadcast_to(L, n); G = np.zeros((n, seg + 1, 3)); NN = np.zeros_like(G); _, nv = b.dekat(P); G[:, 0] = P - nv * .0012; NN[:, 0] = nv; st = L / seg; ha = np.broadcast_to(angkat[0], n); hb = np.broadcast_to(angkat[1], n); d = nr(singgung(sisir(P, nv, 0.), nv) + nv * tegak); p = G[:, 0]; ac = rs.normal(0, acak, (n, 3)); ph = rs.uniform(0, 2 * np.pi, n)
    for k in range(1, seg + 1):
        s = k / seg; h, nv = b.dekat(p); c = nr(sisir(p, nv, s) + ac * (.4 + s)); dkt = np.clip(1 - h / .03, 0, 1)[:, None]; c = nr(c * (1 - dkt) + singgung(c, nv) * dkt); g = np.array([0, -1., 0]); d = nr(d * kaku + c * (1 - kaku) + g * berat * s + nv * tegak * (1 - s) ** 2)
        if ikal: e1 = nr(np.cross(d, nv)); e2 = np.cross(d, e1); f = ph + ikal_f * np.cumsum(np.full(n, 1))[0] * k * st * 2 * np.pi; d = nr(d + ikal * (np.cos(f)[:, None] * e1 + np.sin(f)[:, None] * e2))
        p = p + d * st[:, None]; h, nv = b.dekat(p); ht = ha + (hb - ha) * s; jauh = h > .05; p = p + nv * np.where(h < min_h, np.maximum(min_h, ht * .6) - h, np.where(jauh, 0, (ht - h) * peluk))[:, None]
        if tabrak is not None: p = tabrak(p)
        G[:, k] = p; NN[:, k] = nv
    return G, NN
def kartu(G, NN, lebar, kolom, rs, putar=.25, uj=.55, ns=None, tinggi_uv=1., lengkung=False):
    """Jalur -> pita dua titik per ruas; normal condong ke bentuk kepala."""
    n, m = G.shape[:2]; T = np.gradient(G, axis=1); T = nr(T); B = nr(np.cross(NN, T)); a = rs.normal(0, putar, n)[:, None, None]; Cn = nr(np.cross(T, B)); B2 = nr(B * np.cos(a) + Cn * np.sin(a)); s = np.linspace(0, 1, m)[None, :, None]; w = np.broadcast_to(lebar, n)[:, None, None] * (1 - (1 - uj) * s ** 1.6) * (.75 + .25 * np.minimum(s * 6, 1)) * .5
    if ns is None: ns = NN
    Nc = nr(ns * .75 + nr(np.cross(T, B2)) * .35); A = G - B2 * w; C = G + B2 * w; P = np.stack([A, C], 2).reshape(-1, 3); N = np.stack([nr(Nc - B2 * .28), nr(Nc + B2 * .28)], 2).reshape(-1, 3); k = np.asarray(kolom); bl = rs.rand(n) < .5; u0, u1 = (k + .03) / NK, (k + .97) / NK; u0, u1 = np.where(bl, u1, u0), np.where(bl, u0, u1); v = np.broadcast_to(np.linspace(.004, tinggi_uv * .996, m)[None], (n, m)); U = np.stack([np.stack([np.broadcast_to(u0[:, None], (n, m)), v], 2), np.stack([np.broadcast_to(u1[:, None], (n, m)), v], 2)], 2).reshape(-1, 2); i = (np.arange(n)[:, None] * 2 * m + np.arange(m - 1)[None] * 2).reshape(-1); F = np.concatenate([np.stack([i, i + 1, i + 3], 1), np.stack([i, i + 3, i + 2], 1)])
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bal = (fn * N[F].sum(1)).sum(1) < 0; F[bal] = F[bal][:, ::-1]; return dict(P=P, N=N, UV=U, F=F)
def satukan(L):
    n = np.cumsum([0] + [len(p['P']) for p in L]); return dict(P=np.concatenate([p['P'] for p in L]), N=np.concatenate([p['N'] for p in L]), UV=np.concatenate([p['UV'] for p in L]), F=np.concatenate([p['F'] + n[i] for i, p in enumerate(L)]), **({'W': np.concatenate([p['W'] for p in L])} if 'W' in L[0] else {}))
# ---------- gaya ----------
def radial(b, ubun, condong=None):
    """Arah menjauhi pusaran; condong(p) menambah vektor."""
    def f(p, n, s): v = nr(singgung(p - ubun, n)); return nr(v + (condong(p, n, s) if condong else 0))
    return f
def kol(rs, n, a, b): return rs.randint(a, b + 1, n)
def gaya(b, c, rs):
    m, q = b.m, c['rambut']; j = q['gaya']; d = m.d; C = m.pusat; at = m.puncak; h = []; dep = np.array([0, 0, 1.]); bwh = np.array([0, -1., 0]); g_, p_ = c.get('dahi', 0), c.get('pelipis', 0); ak = lambda n, a=1, z=99, w=None: b.akar(n, rs, a, z, g_, p_, w); sd = lambda P: m.sudut(P); ubun = C + np.array([q.get('ubun', .012), at - C[1], -.035])
    def tambah(P, sisir, L, seg, lebar, k, uj=.55, putar=.25, **o): G, N = tumbuh(b, P, sisir, L, seg, rs, **o); h.append(kartu(G, N, lebar, kol(rs, len(P), *k), rs, uj=uj, putar=putar)); return G, N
    if j == 'lurus_pendek': # alfan: jatuh dari pusaran, poni pendek
        L0 = q.get('panjang', .055); con = lambda p, n, s: dep * .5 * hl(C[2] - .02, C[2] + .05, p[:, 2:3]) + np.array([q.get('miring', .35), 0, 0]) * hl(C[2], C[2] + .05, p[:, 2:3]) + bwh * .6 * hl(at - .02, at - .07, p[:, 1:2]); si = radial(b, ubun, con)
        P = ak(150, 2); a, e = sd(P); L = L0 * (.62 + .5 * hl(10, 50, e)) * rs.uniform(.85, 1.12, len(P)); tambah(P, si, L, 5, .021, (0, 2), angkat=(.003, .006), kaku=.3, tegak=.25)
        P = ak(150, 6); a, e = sd(P); L = L0 * (.6 + .55 * hl(10, 50, e)) * rs.uniform(.8, 1.2, len(P)); tambah(P, si, L, 5, .019, (1, 5), angkat=(.007, .013), kaku=.4, tegak=.55, acak=.16)
        P = ak(70, 18); L = L0 * rs.uniform(.8, 1.25, len(P)); tambah(P, si, L, 5, .015, (4, 7), angkat=(.012, .021), kaku=.45, tegak=.7, acak=.26)
        P = ak(120, .3, 10, lambda p: hl(C[2], C[2] + .03, p[:, 2])); L = L0 * rs.uniform(.45, 1.02, len(P)); tambah(P, si, L, 4, .0095, (3, 7), angkat=(.003, .010), kaku=.45, tegak=.5, acak=.24) # poni
    elif j == 'cepak': # zharif: samping tipis, atas disapu ke samping
        L0 = q.get('panjang', .05); batas = lambda p: hl(30, 44, sd(p)[1]); si = lambda p, n, s: nr(np.array([1., .12, .35]) + dep * .4 * hl(.0, .06, p[:, 2:3] - C[2]) - np.array([0, 0, 1.]) * hl(.0, -.05, p[:, 2:3] - C[2])) 
        P = ak(430, 3, 99, lambda p: (1.02 - batas(p)) * (.0 + 1. * hl(13, 27, m.garis(p, g_, p_)))); e = m.garis(P, g_, p_); L = .0045 + .0165 * hl(5, 42, e); tambah(P, radial(b, ubun, lambda p, n, s: bwh * 1.2), L, 1, .010, (3, 7), uj=.9, angkat=(.0010, .0030), tegak=.30, peluk=.9, min_h=.0008)
        P = ak(130, 3, 99, batas); tambah(P, si, L0 * rs.uniform(.8, 1.1, len(P)), 5, .020, (0, 2), angkat=(.004, .008), tegak=.6)
        P = ak(130, 3, 99, batas); tambah(P, si, L0 * rs.uniform(.8, 1.25, len(P)), 5, .018, (1, 5), angkat=(.010, .017), tegak=.9, kaku=.5, acak=.2)
        P = ak(60, 1, 99, lambda p: batas(p) * hl(.02, .06, p[:, 2] - C[2])); tambah(P, si, L0 * rs.uniform(.9, 1.35, len(P)), 6, .016, (3, 7), angkat=(.014, .024), tegak=1.3, kaku=.55, acak=.25)
    elif j in ('belah', 'belah_tengah'): # fadhlan: belah samping; danis: belah tengah
        x0 = q.get('belah', -.032 if j == 'belah' else 0.); L0 = q.get('panjang', .095); 
        def si(p, n, s): sg = np.sign(p[:, 0:1] - x0 + 1e-6); r = hl(.0, .055, p[:, 2:3] - C[2]); return nr(np.concatenate([sg * 1.0, np.zeros_like(sg) - .15, r * q.get('maju', .55) - (1 - r) * .55], 1) + bwh * .8 * hl(at - .02, at - .08, p[:, 1:2]))
        for n, ang, tg, k, lb, a0 in ((136, (.003, .007), .25, (0, 2), .0245, .10), (112, (.008, .015), .6, (1, 5), .022, .14), (56, (.013, .023), .8, (4, 7), .016, .24)):
            P = ak(n, 1.5); e = sd(P)[1]; bl = np.clip(L0 * (.42 + .6 * hl(12, 52, e)), .02, None) * rs.uniform(.85, 1.12, len(P)); tambah(P, si, bl, 6, lb, k, angkat=ang, tegak=tg, acak=a0, berat=.25, kaku=.45)
        for sg_ in (-1, 1): # deret akar tepat di garis belahan supaya kulit kepala tidak menganga
            P = ak(15, .5, 99, lambda p: hl(.016, .009, np.abs(p[:, 0] - x0 - sg_ * .003)) * hl(at - .06, at - .045, p[:, 1])); P = P.copy(); P[:, 0] = x0 + sg_ * .0025; hh, nv = b.dekat(P); P = P - nv * np.asarray(hh)[:, None]; tambah(P, si, L0 * rs.uniform(.7, 1.0, len(P)), 5, .027, (0, 2), angkat=(.0015, .007), tegak=.12, acak=.06, berat=.2, kaku=.4)
        P = ak(90, .3, 10, lambda p: hl(C[2], C[2] + .03, p[:, 2])); tambah(P, si, L0 * rs.uniform(.6, 1.05, len(P)), 5, .010, (3, 7), angkat=(.006, .014), tegak=.75, acak=.16, berat=.3, kaku=.5)
    elif j == 'acak': # alifio: agak panjang, poni jatuh, berantakan
        L0 = q.get('panjang', .085); con = lambda p, n, s: dep * .8 * hl(C[2] - .03, C[2] + .04, p[:, 2:3]) + bwh * .7 * hl(at - .02, at - .08, p[:, 1:2]) + np.array([-.35, 0, 0]); si = radial(b, ubun, con)
        for n, ang, tg, k, lb, a0 in ((130, (.004, .008), .3, (0, 2), .026, .16), (112, (.010, .018), .7, (1, 5), .021, .28), (44, (.015, .027), .9, (4, 7), .015, .4)):
            P = ak(n, 1.5); e = sd(P)[1]; tambah(P, si, L0 * (.6 + .45 * hl(5, 50, e)) * rs.uniform(.75, 1.2, len(P)), 6, lb, k, angkat=ang, tegak=tg, acak=a0, berat=.22, kaku=.45, ikal=.10, ikal_f=14)
        P = ak(108, .3, 11, lambda p: hl(C[2], C[2] + .03, p[:, 2])); tambah(P, si, L0 * rs.uniform(.45, .98, len(P)), 5, .0095, (3, 7), angkat=(.007, .014), tegak=.6, acak=.32, berat=.35, kaku=.5, ikal=.1, ikal_f=14)
    elif j == 'ikal_ikat': # ario: disisir ke ikatan rendah di belakang, sisa ikal sebahu
        ik = C + np.array([0, -.012, -.112]); si = lambda p, n, s: nr(ik + np.array([0, .02, 0]) - p); jr = lambda P: np.linalg.norm(P - ik, axis=1)
        for n, ang, tg, k, lb, a0, u in ((180, (.004, .007), .25, (0, 2), .025, .10, .85), (125, (.009, .014), .55, (1, 5), .022, .16, .9)):
            P = ak(n, 2.6 if ang[0] < .005 else 4.); L = np.clip(jr(P) * 1.22, .03, .30); tambah(P, si, L, 6, lb, k, uj=.6, angkat=ang, tegak=tg, acak=a0, kaku=.35, ikal=.10, ikal_f=16, peluk=.6)
        P = ak(110, -.6, 4.5); tambah(P, si, jr(P) * rs.uniform(.25, .7, len(P)), 4, .010, (3, 7), uj=.7, angkat=(.0015, .006), tegak=.25, acak=.22, peluk=.7) # bulu halus di garis rambut
        P = ak(48, .4, 14); tambah(P, si, jr(P) * rs.uniform(.35, .9, len(P)), 7, .014, (5, 7), angkat=(.010, .022), tegak=.8, acak=.4, ikal=.35, ikal_f=26) # bulu halus lepas
        # ekor ikal
        n = 58; P = ik + rs.normal(0, 1, (n, 3)) * [.011, .012, .006] + [0, -.004, -.004]; lh_ = lambda p: p
        def eks(p, nn, s): return nr(np.array([0, -1., -.55 + .75 * s]) + (p - ik) * [9, 0, 5])
        G, N = tumbuh(b, P, eks, rs.uniform(.10, .19, n), 12, rs, angkat=(.0, .0), peluk=0, acak=.18, ikal=.50, ikal_f=12, berat=.3, kaku=.45, min_h=.004); G[:, 0] = P; G[:, 1:-1] = .5 * G[:, 1:-1] + .25 * (G[:, :-2] + G[:, 2:]); cn = P.mean(0) + [0, -.05, 0]; N = nr(G - cn - np.array([0, 1, 0]) * (G - cn)[..., 1:2] * .7); h.append(kartu(G, N, .022, kol(rs, n, 1, 6), rs, uj=.75, putar=1.0)); c['_ikat'] = ik
        # helai depan ikal yang lepas di pelipis
        P = np.concatenate([ak(9, .3, 7, lambda p: hl(.02, .045, np.abs(p[:, 0])) * hl(C[2] + .02, C[2] + .05, p[:, 2]))]); tambah(P, lambda p, n, s: nr(np.stack([np.sign(p[:, 0]) * (.75 - .6 * s), np.full(len(p), -.6 - s), .35 - .5 * np.full(len(p), s)], 1)), rs.uniform(.09, .17, len(P)), 20, .012, (4, 7), angkat=(.006, .012), peluk=.15, acak=.12, ikal=.42, ikal_f=13, berat=.8, tegak=.5)
    elif j == 'bob_kupluk': # naya: lurus sebahu, bagian atas tertutup kupluk
        tp = q.get('tepi', 26.); L0 = q.get('panjang', .24); si = lambda p, n, s: nr(np.stack([np.sign(p[:, 0]) * .16 * (1 - s), np.full(len(p), -1.), np.where(p[:, 2] > C[2] + .02, -.10, -.02) + .22 * s * (p[:, 2] < C[2])], 1))
        w = lambda p: hl(-.02, .0, -(p[:, 2] - C[2] - .062)) * hl(tp + 22, tp + 8, sd(p)[1]) * np.maximum(hl(.050, .062, np.abs(p[:, 0])), hl(C[2] + .035, C[2] + .02, p[:, 2])); tab = c.get('_tabrak')
        for n, ang, k, lb, a0 in ((150, (.005, .012), (0, 2), .026, .05), (125, (.011, .020), (1, 5), .022, .08), (55, (.015, .027), (4, 7), .016, .13)):
            P = ak(n, 2, 99, w); y = P[:, 1] - (kp_bahu(b) + .035 if False else C[1] - L0); tambah(P, si, np.clip(y, .06, .4) * rs.uniform(.92, 1.06, n if len(P) == n else len(P)), 7, lb, k, uj=.8, angkat=ang, tegak=.15, acak=a0, berat=.6, kaku=.55, peluk=.12, tabrak=tab)
        P = ak(22, .3, 8, lambda p: hl(.046, .058, np.abs(p[:, 0])) * hl(C[2] + .02, C[2] + .05, p[:, 2])); tambah(P, lambda p, n, s: nr(np.stack([np.sign(p[:, 0]) * (.9 - .85 * s), np.full(len(p), -.7), np.full(len(p), .10)], 1)), rs.uniform(.09, .17, len(P)), 9, .012, (3, 7), angkat=(.007, .012), acak=.07, berat=.7, kaku=.55, peluk=.12, tabrak=tab)
    elif j == 'tipis': # bapak: pendek, menipis di atas
        P = ak(420, 2, 99, lambda p: 1.05 - .72 * hl(38, 60, sd(p)[1])); L = .008 + .020 * hl(6, 46, sd(P)[1]) * hl(1, 14, m.garis(P, g_, p_)); tambah(P, radial(b, ubun, lambda p, n, s: bwh * .8 * hl(at - .02, at - .06, p[:, 1:2]) + dep * .3), L, 2, .0095, (3, 7), uj=.8, angkat=(.0015, .0042), tegak=.3, peluk=.8, acak=.2)
        P = ak(90, 24); tambah(P, radial(b, ubun, lambda p, n, s: np.array([.8, 0, .2])), rs.uniform(.03, .05, len(P)), 4, .012, (4, 7), angkat=(.003, .007), tegak=.3)
    if c.get('kumis_kartu'): # kumis sebagai kartu helai
        n, pj, lb = c['kumis_kartu']; T = b.kp.T; V = b.V; ct = V[T].mean(1); y1, y2 = m.lt + .0015, m.lt + .0125; q = (np.abs(ct[:, 0]) < .030) & (ct[:, 1] > y1 - .002) & (ct[:, 1] < y2 + .002) & (ct[:, 2] > m.bibir[2] - .025) & (b.kp.N[T].mean(1)[:, 2] > .2); Tq = T[q]; ar = np.linalg.norm(np.cross(V[Tq[:, 1]] - V[Tq[:, 0]], V[Tq[:, 2]] - V[Tq[:, 0]]), axis=1); i = rs.choice(len(Tq), n * 6, p=ar / ar.sum()); u = np.sort(rs.rand(len(i), 2), 1); w = np.stack([u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]], 1); P = np.einsum('ij,ijk->ik', w, V[Tq[i]]); P = P[(P[:, 1] > y1) & (P[:, 1] < y2 - .10 * np.abs(P[:, 0])) & (np.abs(P[:, 0]) > .0012)][:n]; tambah(P, lambda p, nn, s: nr(np.stack([np.sign(p[:, 0]) * (.35 + 26 * np.abs(p[:, 0])), np.full(len(p), -1.), np.full(len(p), .15)], 1)), pj * rs.uniform(.7, 1.15, len(P)), 2, lb, (3, 7), uj=.7, angkat=(.0008, .0024), tegak=.35, acak=.16, peluk=.6, min_h=.0006)
    r = satukan(h); return r
