"""Pola baju (geometri sebelum simulasi) dan cat kainnya."""
from busana import *; from PIL import ImageDraw, ImageFilter
CS = lambda n: f'clothes/{n}/{n}'
class Ukur:
    def __init__(s, kp):
        s.kp = kp; r = kp.rg; s.J = lambda n: r.p[r.ix[n]]; s.sd = {'L': 1, 'R': -1}; s.lantai = kp.V[:NB, 1].min()
    def lengan(s, P):
        """z jarak dari bahu sepanjang lengan (m), sumbu terdekat, sudut keliling"""
        z = np.full(len(P), -9.); ax = np.zeros_like(P); th = np.zeros(len(P))
        for a, sg in s.sd.items():
            b, e, h = (s.J(f'{a} {n}') for n in ('UpperArm', 'Forearm', 'Hand')); d1, d2 = np.linalg.norm(e - b), np.linalg.norm(h - e); u1, u2 = (e - b) / d1, (h - e) / d2; z1 = (P - b) @ u1; z2 = (P - e) @ u2; m = P[:, 0] * sg > 0; q = (z2 > 0) & (z1 > d1 * .8); zz = np.where(q, d1 + z2, np.minimum(z1, d1)); A = np.where(q[:, None], e + z2[:, None] * u2, b + np.minimum(z1, d1)[:, None] * u1); w = np.array([0, 0, 1.]); v1 = np.where(q[:, None], np.cross(u2, w), np.cross(u1, w)); v1 /= np.linalg.norm(v1, axis=1, keepdims=True); uu = np.where(q[:, None], u2, u1); v2 = np.cross(uu, v1); R = P - A; t = np.arctan2((R * v2).sum(1), (R * v1).sum(1)); z[m], ax[m], th[m] = zz[m], A[m], t[m]
        s.pj = d1 + d2; return z, ax, th
    def wl(s, W): i = s.kp.rg.ix; return W[:, [i[f'{a} {n}'] for a in 'LR' for n in ('UpperArm', 'Forearm', 'Hand')]].sum(1)
    def kaki(s, P):
        """t 0 di pangkal paha, 1 di mata kaki; sumbu kaki"""
        o = np.zeros_like(P); th, ca, fo = (s.J(f'L {n}') for n in ('Thigh', 'Calf', 'Foot')); y = P[:, 1]; t = np.clip((th[1] - y) / (th[1] - fo[1]), -.5, 1.2); k = (th[1] - ca[1]) / (th[1] - fo[1]); a = np.where(t[:, None] < k, th + (ca - th) * (np.maximum(t, 0) / k)[:, None], ca + (fo - ca) * ((t - k) / (1 - k))[:, None]); a = a * np.where(P[:, :1] > 0, [[1, 1, 1]], [[-1, 1, 1]]); return t, a
def atur_lengan(u, k, lebar=0., panjang=None, mulai=.0):
    """lebar: meter tambahan radius (skalar/fungsi z), panjang: z ujung lengan yang diminta"""
    z, a, _ = u.lengan(k.V); w = hl(.35, .75, u.wl(k.W)); r = k.V - a; n = np.linalg.norm(r, axis=1, keepdims=True); zm = z[w > .5].max(); lb = lebar(z / u.pj) if callable(lebar) else lebar * hl(0, .10, z); V = k.V + r / np.maximum(n, 1e-6) * (lb * w)[:, None]
    if panjang is not None:
        f = np.clip((z - mulai) / (zm - mulai), 0, 1); dz = f * (panjang - zm); V2 = V + 0
        for s, sg in u.sd.items():
            b, e, h = (u.J(f'{s} {n}') for n in ('UpperArm', 'Forearm', 'Hand')); d1 = np.linalg.norm(e - b); u1, u2 = (e - b) / d1, (h - e) / np.linalg.norm(h - e); m = (k.V[:, 0] * sg > 0) & (w > 0); zz = z + dz; s_ = lambda q: np.where((q <= d1)[:, None], b + q[:, None] * u1, e + (q - d1)[:, None] * u2); V2[m] = (V + (s_(zz) - s_(z)) * w[:, None])[m]
        V = V2
    k.V = V; return k
def atur_keliman(u, k, hem, mulai=None):
    """Panjangkan/pendekkan badan baju sampai y = hem."""
    y0 = u.J('Spine2')[1] - .04 if mulai is None else mulai; w = 1 - hl(.2, .6, u.wl(k.W)); y = k.V[:, 1]; ym = y[w > .5].min(); t = np.clip((y0 - y) / (y0 - ym), 0, 1); k.V = k.V.copy(); k.V[:, 1] -= w * t * (ym - hem); return k
def pola_kaus(u, hem=None, lebar=.018, lengan=.2, cewek=False, panjang_lengan=False):
    k = dari_mh(CS('female_casualsuit01'), u.kp.V, u.kp.W, 0) if cewek else dari_mh(CS('male_casualsuit02' if panjang_lengan else 'male_casualsuit04'), u.kp.V, u.kp.W, 0 if panjang_lengan else 1); hem = u.J('Pelvis')[1] - .07 if hem is None else hem; atur_keliman(u, k, hem); return atur_lengan(u, k, lebar, lengan)
def manset(u, k, sisa=.013, panjang=.10):
    """Ujung lengan dirampingkan sampai tinggal `sisa` meter dari kulit pergelangan."""
    z, a, _ = u.lengan(k.V); w = hl(.35, .75, u.wl(k.W)); zm = z[w > .5].max(); r = k.V - a; n = np.linalg.norm(r, axis=1); B = u.kp.V[:NB]; zb, ab, _ = u.lengan(B); q = (u.wl(u.kp.W[:NB]) > .6) & (np.abs(zb - zm + .03) < .02); rb_ = np.percentile(np.linalg.norm(B[q] - ab[q], axis=1), 85); f = w * hl(zm - panjang, zm - .01, z); t = np.minimum(n, rb_ + sisa + (n - n.min()) * 0); k.V = a + r * ((1 - f) + f * t / np.maximum(n, 1e-6))[:, None]
def pola_luaran(u, hem=None, buka=.05, lebar=.012, lengan=None, kerah=True, dasar='male_casualsuit03'):
    k = dari_mh(CS(dasar), u.kp.V, u.kp.W, 0); p = pulau_uv(k); yn = u.J('Neck')[1]; kr = np.zeros(len(k.V), bool)
    for x in np.unique(p):
        f = np.unique(k.F[p == x][k.F[p == x] >= 0])
        if k.V[f][:, 1].min() > yn - .09: kr[f] = True
    if not kerah: q = np.isin(p, [x for x in np.unique(p) if k.V[np.unique(k.F[p == x][k.F[p == x] >= 0])][:, 1].min() > yn - .09]); k = k.saring(~q); kr = np.zeros(len(k.V), bool)
    sd = k.V[:, 0].copy(); T_ = k.tri()[0]; e_ = np.concatenate([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]); e_ = np.concatenate([e_, e_[:, ::-1]])
    for _ in range(12): a_ = np.zeros(len(sd)); n_ = np.zeros(len(sd)); np.add.at(a_, e_[:, 0], sd[e_[:, 1]]); np.add.at(n_, e_[:, 0], 1); sd = .5 * sd + .5 * a_ / np.maximum(n_, 1) # lidah kancing yang melewati tengah ikut sisi asalnya
    sd = np.sign(sd); y = k.V[:, 1]; x = k.V[:, 0]; hm = y.min(); dp = hl(-.02, .06, k.V[:, 2]); b = (buka(y) if callable(buka) else buka) * hl(.17, .0, np.abs(x)) * dp * (1 - hl(.2, .6, u.wl(k.W))) * np.where(kr, .92, 1.); k.V = k.V + 0; k.V[:, 0] += sd * b; k.V[:, 2] -= b * .25; k.kerah = kr; rapikan_bis(k, sd, kr)
    if hem is not None: atur_keliman(u, k, hem)
    kr = k.kerah; atur_lengan(u, k, lebar, lengan); manset(u, k); k.kerah = kr; return k
def rapikan_bis(k, sd, kr):
    """Tepi depan kemeja MakeHuman punya satu lidah kancing yang menonjol: diluruskan ke lengkung halus."""
    te = k.tepi()[0]
    for s in (1, -1):
        e = te[(sd[te] == s) & (k.V[te, 2] > 0) & (np.abs(k.V[te, 0]) < .11) & ~kr[te]]; e = e[k.V[e, 1] > k.V[:, 1].min() + .03]
        if len(e) < 8: continue
        y, x = k.V[e, 1], k.V[e, 0]; w = np.ones(len(e)); y0, ys = y.mean(), np.ptp(y)
        for _ in range(20): q = np.polyfit((y - y0) / ys, x * s, 3, w=w); r = x * s - np.polyval(q, (y - y0) / ys); w = np.where(r < 0, 1 / (1 + (r / .002) ** 2), 1 / (1 + (r / .006) ** 2))
        m = np.nonzero((sd == s) & ~kr & (k.V[:, 2] > -.01))[0]; f = lambda yy: s * np.polyval(q, (np.clip(yy, y.min(), y.max()) - y0) / ys); o = np.argsort(y); xe = np.interp(k.V[m, 1], y[o], x[o]); dx = f(k.V[m, 1]) - xe; k.V[m, 0] += dx * hl(.10, .0, np.abs(k.V[m, 0] - xe)); k.V[e, 0] = f(y)
def pola_celana(u, lebar=lambda t: .01 * hl(.1, .5, t), potong=None, panjang=None, dasar='male_casualsuit04'):
    k = dari_mh(CS(dasar), u.kp.V, u.kp.W, 0)
    if potong is not None: y = np.array([k.V[[i for i in f if i >= 0], 1].mean() for f in k.F]); k = k.saring(y > potong); te = k.tepi()[0]; b = te[k.V[te, 1] < potong + .12]; k.V[b, 1] = potong + .6 * (k.V[b, 1] - k.V[b, 1].mean()) * .3
    t, a = u.kaki(k.V); r = (k.V - a) * [1, 0, 1]; n = np.linalg.norm(r, axis=1, keepdims=True); k.V = k.V + r / np.maximum(n, 1e-5) * lebar(t)[:, None] * hl(-.02, .12, t)[:, None]
    if panjang is not None: y = k.V[:, 1]; yk = u.J('L Calf')[1]; ym = y.min(); k.V[:, 1] -= np.clip((yk - y) / (yk - ym), 0, 1) * (ym - panjang)
    return k
# ---------- cat ----------
def lengkung(pk, sg=3): # cembung +, cekung -
    n = pk.penuh(pk.nt, 4); f = lambda a: nd.gaussian_filter(a, sg); c = nd.sobel(f(n[..., 0]), 1) - nd.sobel(f(n[..., 1]), 0); c = c[pk.m]; return np.clip(c / (np.std(c) + 1e-6), -2.5, 2.5) / 2.5
def dekil(pk, u, sd, kuat=1.): # noda, debu keliman, keringat
    P = pk.P0; a = hl(.12, .55, fbm(P, 7, sd, 4)) * .16 + hl(.35, .7, fbm(P, 38, sd + 1, 4)) * .12 + hl(.022, .0, pk.dt) * .10; w = worley(P, 24, sd + 5); a += hl(.20, .08, w[:, 0] + .10 * fbm(P, 160, sd + 6, 2)) * (w[:, 2] > .86) * .28; return np.clip(a * kuat, 0, .7)
def rusuk(pk, u, jenis, n):
    """Pola rib: jenis 'lengan' | 'badan'; -> tinggi 0..1"""
    if jenis == 'lengan': th = u.lengan(pk.P0)[2]
    else: th = np.arctan2(pk.P0[:, 0], pk.P0[:, 2] - .01)
    return .5 + .5 * np.cos(th * n)
def benang(pk, sd): return fbm(pk.P0, 900, sd, 2) # butir halus
def tepi_jenis(pk, u):
    """topeng halus: manset lengan, keliman bawah, leher, depan"""
    P = pk.P0; z, _, _ = u.lengan(P); wl = (z > .06) & (np.abs(P[:, 0]) > np.abs(u.J('L UpperArm')[0]) * .92); yn = u.J('Neck')[1]; le = (P[:, 1] > yn - .13) & ~wl; ym = P[:, 1].min(); ba = (P[:, 1] < ym + .09) & ~wl; return wl, ba, le
def kaus(pk, u, c):
    sd = c.get('biji', 1); wl, ba, le = tepi_jenis(pk, u); b = hexa(c['warna'])[None] * np.ones((len(pk.P), 1)); f = lengkung(pk); g = benang(pk, sd); d = pk.dt; kr = hl(.0235, .0215, d) * le; h = .00006 * g; h = h + kr * (.0004 + .0005 * rusuk(pk, u, 'badan', 120)) - .0006 * gs(d - .0225, .0012) * le; js = np.maximum(pk.garis(pk.dtm, .0165), pk.garis(pk.dtm, .0195)) * ~le; h += -.0005 * js - .0004 * gs(d - .018, .003) * ~le - .0007 * gs(pk.d, .0012) * (d > .004)
    if c.get('misty'): b = b * np.exp(.55 * c['misty'] * fbm(pk.P0 * [1, .35, 1], 1500, sd + 3, 2))[:, None]
    b = b * np.exp(.10 * g + .16 * fbm(pk.P0, 9, sd + 2, 3) * c.get('pudar', 1) + .22 * f * c.get('pudar', 1))[:, None]; b = b * (1 - .35 * js[:, None] * .5)
    if 'sablon' in c: im = np.asarray(c['sablon']).astype(np.float32) / 255.; yc = u.J('Spine2')[1] + c.get('sab_y', -.02); q = c.get('sab', .15); px, py = (pk.P0[:, 0] / q * .5 + .5) * im.shape[1], (.5 - (pk.P0[:, 1] - yc) / q * .5) * im.shape[0]; dp = (pk.N[:, 2] > -.1) & (pk.P0[:, 2] > .0) & ~wl; t = np.stack([nd.map_coordinates(im[..., k], [py, px], order=1, cval=0) for k in range(4)], 1); w = worley(pk.P0, 420, sd + 8); rt = hl(.03, .10, w[:, 1] - w[:, 0]) * hl(-.5, .0, fbm(pk.P0, 60, sd + 9, 3) + .28 * f); a = t[:, 3] * dp * (.25 + .75 * rt) * c.get('sab_kuat', .8); b = b * (1 - a[:, None]) + lin(t[:, :3]) * a[:, None]; h += .00012 * a
    k = dekil(pk, u, sd, c.get('kotor', 1)); b = b * (1 - k[:, None]) + b * hexa('b59a78') * k[:, None]
    if c.get('keringat'): s_ = hl(.13, .0, np.abs(pk.P0[:, 1] - u.J('Neck')[1] + .06) + .03 * fbm(pk.P0, 20, sd + 4, 2)) * .5 + hl(.10, .02, np.linalg.norm(np.abs(pk.P0) * [1, 0, 0] + pk.P0 * [0, 1, 1] - (np.abs(u.J('L UpperArm')) * [.93, 0, 0] + u.J('L UpperArm') * [0, 1, 1] - [0, .05, 0]), axis=1)); b = b * np.exp(-.55 * c['keringat'] * np.clip(s_, 0, 1))[:, None]
    return dict(warna=b, h=h, kasar=.88 + .05 * g)
def denim(pk, u, c):
    n = c.get('dasar', 'male_casualsuit04'); a = pk.asal(n, 'diffuse'); nn = pk.asal(n, 'normal'); uv = pk.u0; L = lin(a) @ [.25, .5, .25]; lb = (uv[:, 0] > .495) & (uv[:, 0] < .585) & (uv[:, 1] > .41) & (uv[:, 1] < .468) & (hl(0, .08, a[:, 0] - a[:, 2]) > .1); med = np.median(L); jr = hl(.02, .14, a[:, 0] - a[:, 2]); L = np.where(lb, med, L); r = np.log(np.clip(L / med, .05, 12)); r = r * c.get('kontras', .8); f = lengkung(pk); g = fbm(pk.P0 * [1, .25, 1], 1100, 3, 2); r = r + .12 * f + .12 * g; t = np.clip(r * .5 + .3, 0, 1)[:, None]; b = np.exp(r)[:, None] * (hexa(c['warna']) * (1 - t) + hexa(c['pudar']) * np.median(hexa(c['warna'])) / np.median(hexa(c['pudar'])) * t); jh = hexa(c.get('benang', 'a8763c')); b = np.where(lb[:, None], hexa('4a3424') * np.exp(.3 * g)[:, None], b * (1 - .6 * jr[:, None]) + .6 * jr[:, None] * jh * np.exp(r * .5)[:, None]); k = dekil(pk, u, c.get('biji', 1) + 50, c.get('kotor', 1.2)); tn = hl(u.lantai + .22, u.lantai + .02, pk.P0[:, 1]) * hl(-.3, .5, fbm(pk.P0, 30, 9, 3)) * .5; k = np.clip(k + tn, 0, .8); b = b * (1 - .5 * k[:, None]) + hexa('5c4a37') * .5 * k[:, None]; lt = lb[:, None] * 1.; nn = nn * (1 - lt) + np.array([.5, .5, 1]) * lt
    return dict(warna=b, h=.00005 * g, kasar=.86 - .06 * f, asli=nn, kuat_asli=c.get('kuat_asli', .8))
def drill(pk, u, c): # chino / kargo / training
    sd = c.get('biji', 1); nn = pk.asal('male_casualsuit04', 'normal'); f = lengkung(pk); g = benang(pk, sd); d = pk.dt; P = pk.P0; tw = np.sin((pk.x + pk.y) / .0016 * 2 * np.pi); b = hexa(c['warna']) * np.exp(.09 * g + .20 * f * c.get('pudar', 1) + .14 * fbm(P, 8, sd + 2, 3))[:, None]; bw = P[:, 1] < P[:, 1].min() + .12; js = np.maximum(pk.garis(pk.dtm, .024), pk.garis(pk.dtm, .0275) * 0) * bw; h = .00004 * g + .00003 * tw - .0005 * js - .0005 * gs(d - .026, .003) * bw; kw = np.full(len(P), .84 + .04 * f.mean())
    if c.get('lis'):
        ju = np.abs(pk.d - .0); t, a_ = u.kaki(P); r = P - a_; th = np.arctan2(r[:, 2], np.abs(P[:, 0]) - np.abs(a_[:, 0])); s_ = np.abs(th) * np.linalg.norm(r[:, [0, 2]], axis=1); m = np.maximum(hl(.0065, .0055, np.abs(s_ - .009)), hl(.0065, .0055, np.abs(s_ + .009))) * hl(.02, .06, t); b = b * (1 - m[:, None]) + hexa(c['lis']) * np.exp(.06 * g + .12 * f)[:, None] * m[:, None]; h += .0003 * m; nn = nn * 0 + np.array([.5, .5, 1.]); kw = kw - .22 + .1 * m
        y1 = P[:, 1].max(); kb = hl(y1 - .035, y1 - .032, P[:, 1]); h += kb * .0012 * (.5 + .5 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 150))
    if c.get('kargo'): # jahitan saku samping
        q = c['_kargo'](P); h -= .0006 * hl(.35, .6, q) * hl(.95, .7, q); b = b * (1 - .18 * (hl(.3, .55, q) * hl(.98, .75, q)))[:, None]
    k = dekil(pk, u, sd + 60, c.get('kotor', 1.1)); b = b * (1 - .5 * k[:, None]) + hexa('6d5a43') * .4 * k[:, None]; return dict(warna=b, h=h, kasar=kw, asli=nn, kuat_asli=.75 if not c.get('lis') else 0.)
def risleting(pk, le=None, y0=None):
    """Pita ritsleting di tepi depan: -> topeng pita, gigi, tinggi"""
    P = pk.P0; dpn = (np.abs(P[:, 0]) < .085) & (P[:, 2] > .02); d = pk.dt; pt_ = hl(.0145, .0125, d) * dpn; gg = hl(.0045, .0035, d) * dpn; ph = (P[:, 1] / .0034) % 1; gi = gg * hl(.5, .4, np.abs(ph - .5) * 2 - .1 + .0); return pt_, gg * (np.abs(ph - .5) < .3), .0008 * gg * (np.abs(ph - .5) < .3) - .0006 * gs(d - .0145, .001) * dpn
def parasut(pk, u, c): # bomber / jaket kurir
    sd = c.get('biji', 1); wl, ba, le = tepi_jenis(pk, u); P = pk.P0; f = lengkung(pk); g = benang(pk, sd); z, _, th = u.lengan(P); zm = z[wl].max(); kr = np.abs(fbm(P, 45, sd + 1, 3)); hk = np.abs(fbm(P * [1.3, .7, 1], 120, sd + 2, 3)); b = hexa(c['warna']) * np.exp(.05 * g + .20 * f + .10 * fbm(P, 10, sd + 3, 3))[:, None]; h = .00016 * hl(.22, 0, kr) + .00012 * hl(.2, 0, hk); h -= .0008 * gs(pk.d, .0014) * (pk.dt > .004); js = np.maximum(pk.garis(pk.dm, .0055), 0) * (pk.dt > .02); h -= .0004 * js; kx = c.get('kasar', .42) + .10 * hl(.3, 0, hk) - .05 * f + .04 * g; lg = np.zeros(len(P))
    if c.get('rib'):
        r1 = wl * hl(zm - .062, zm - .059, z); r2 = ba * hl(P[:, 1].min() + .058, P[:, 1].min() + .055, P[:, 1]); r3 = pk_kerah(pk, u) * c.get('rib_kerah', 1); r = np.maximum(np.maximum(r1, r2), r3); rs = np.where(wl, rusuk(pk, u, 'lengan', 58), np.where(r3 > 0, rusuk(pk, u, 'badan', 96), rusuk(pk, u, 'badan', 200))); h = h * (1 - r) + r * .0011 * rs; b = b * (1 - r[:, None]) + r[:, None] * hexa(c['rib']) * (.55 + .5 * rs)[:, None]; kx = kx * (1 - r) + .9 * r
    pt_, gg, hz = risleting(pk); r0 = c.get('rib') is not None; ok = (P[:, 1] > P[:, 1].min() + (.05 if r0 else .0)); pt_, gg, hz = pt_ * ok, gg * ok, hz * ok; b = b * (1 - pt_[:, None]) + pt_[:, None] * hexa(c.get('pita', '141416')); b = b * (1 - gg[:, None]) + gg[:, None] * hexa(c.get('gigi', '8d8a80')); lg = gg * .9; kx = kx * (1 - pt_) + .8 * pt_; kx = kx * (1 - gg) + .38 * gg; h += hz
    if c.get('lis'): # pita pantul di dada dan lengan
        y0 = u.J('Spine2')[1] - .045; m = np.where(wl, hl(.0125, .0115, np.abs(z - .20)), hl(.0125, .0115, np.abs(P[:, 1] - y0))) * (1 - pt_); jr = np.abs(((pk.x + pk.y) / .0042) % 1 - .5); b = b * (1 - m[:, None]) + m[:, None] * hexa(c['lis']) * (.86 + .2 * jr)[:, None]; kx = kx * (1 - m) + .40 * m; lg = np.maximum(lg, .35 * m); h += .0004 * m; b = b * (1 - .5 * hl(.0016, .0006, np.abs(np.where(wl, np.abs(z - .20), np.abs(P[:, 1] - y0)) - .0125)))[:, None]
    k = dekil(pk, u, sd + 70, c.get('kotor', .9)); b = b * (1 - .5 * k[:, None]) + hexa('7a6a55') * .35 * k[:, None]; kx = kx + .25 * k; return dict(warna=b, h=h, kasar=kx, logam=lg)
def pk_kerah(pk, u): return (pk.P0[:, 1] > u.J('Neck')[1] - .085) * (np.abs(pk.P0[:, 0]) < .115) * hl(.055, .05, pk.dt) * 1.
def kancing(pk, u, y, x=.012, r=.0055):
    """Kancing di tepi depan kiri: -> topeng, tinggi"""
    P = pk.P0; m = (P[:, 0] > 0) & (P[:, 2] > .02) & (np.abs(P[:, 0]) < .09); a = np.zeros(len(P)); h = np.zeros(len(P))
    for q in y: d = np.hypot(pk.dt - x, P[:, 1] - q); t = hl(r, r * .85, d) * m; lb = sum(hl(.0010, .0004, np.hypot(pk.dt - x - i * .0014, P[:, 1] - q - j * .0014)) for i in (-1, 1) for j in (-1, 1)) * m; a = np.maximum(a, t); h += .0016 * t * (.65 + .35 * hl(r * .5, r * .8, d)) - .0014 * lb - .0004 * gs(d - r * 1.25, r * .2) * m
    return a, h
def flanel(pk, u, c):
    sd = c.get('biji', 1); P = pk.P0; f = lengkung(pk); g = benang(pk, sd); st = c['kotak']; per = sum(w for w, _ in st)
    def pita(x):
        x = (x / c.get('skala', 1.)) % per; o = np.zeros((len(x), 3)); e = 0.; hl_ = .0008
        for w, wr in st: t = hl(-hl_, hl_, x - e) * (1 - hl(-hl_, hl_, x - e - w)); o += t[:, None] * hexa(wr); e += w
        t = 1 - hl(-hl_, hl_, x); o += t[:, None] * hexa(st[-1][1]); return o
    kx, ky = pk.x, pk.y
    if c.get('lurus'): # pola UV miring: kotak dihitung di badan (busur keliling, tinggi) dan lengan (keliling, panjang)
        zl, _, tl = u.lengan(P); wl0 = tepi_jenis(pk, u)[0]; tb = np.arctan2(P[:, 0], P[:, 2] - .01); rb = np.hypot(P[:, 0], P[:, 2] - .01); bn = np.linspace(-np.pi, np.pi, 73); ib = np.clip(np.digitize(tb, bn) - 1, 0, 71); md = np.array([np.median(rb[(ib == i) & ~wl0]) if ((ib == i) & ~wl0).sum() > 20 else np.nan for i in range(72)]); ok = ~np.isnan(md); md = nd.gaussian_filter1d(np.interp(np.arange(72), np.nonzero(ok)[0], md[ok]), 2, mode='wrap'); ar = np.r_[0, np.cumsum(np.hypot(md, np.gradient(md) / (2 * np.pi / 72)) * 2 * np.pi / 72)]; kx = np.where(wl0, tl * .062 + 1, np.interp(tb, bn, ar) - ar[36] + 1); ky = np.where(wl0, zl + 1, P[:, 1] + 2)
    A, B = pita(kx + .004 * fbm(P, 5, sd, 2)), pita(ky + .004 * fbm(P, 5, sd + 1, 2)); tw = .5 + .25 * np.sign(np.sin((pk.x + pk.y) / .0022 * 2 * np.pi)); b = A * tw[:, None] + B * (1 - tw[:, None]); b = b * np.exp(.14 * g + .20 * f + .10 * fbm(P, 11, sd + 3, 3))[:, None]; js = pk.garis(pk.dtm, .0065); h = .00010 * g - .0005 * js - .0007 * gs(pk.d, .0012) * (pk.dt > .004); wl, ba, le = tepi_jenis(pk, u); z = u.lengan(P)[0]; zm = z[wl].max(); h -= .0008 * gs(z - (zm - .058), .0012) * wl; b = b * (1 - .3 * gs(z - (zm - .058), .0015) * wl)[:, None]
    y1, y0 = u.J('Neck')[1] - .10, P[:, 1].min() + .07; kn, hk = kancing(pk, u, np.linspace(y0, y1, 6)); b = b * (1 - kn[:, None]) + kn[:, None] * hexa(c.get('kancing', 'd8cfbd')); h += hk; pl = gs(pk.dt - .027, .0011) * (np.abs(P[:, 0]) < .1) * (P[:, 2] > .02); h -= .0005 * pl; k = dekil(pk, u, sd + 80, c.get('kotor', .7)); b = b * (1 - .4 * k[:, None]) + hexa('6d5a43') * .3 * k[:, None]; return dict(warna=b, h=h, kasar=.9 - .5 * kn)
def rajut(pk, u, c):
    sd = c.get('biji', 1); P = pk.P0; f = lengkung(pk); g = benang(pk, sd); wl, ba, le = tepi_jenis(pk, u); z, _, _ = u.lengan(P); zm = z[wl].max(); lb, tg = c.get('jarum', (.0062, .0046)); X, Y = pk.x, pk.y; kol = (X / lb) % 1; v = np.abs(kol - .5); br = ((Y + v * lb * 1.5) / tg) % 1; h = .0016 * (np.sin(np.pi * np.clip(v * 2, 0, 1)) ** .7) * (.55 + .45 * np.sin(np.pi * br) ** .6); rb = np.maximum(wl * hl(zm - .055, zm - .05, z), ba * hl(P[:, 1].min() + .055, P[:, 1].min() + .05, P[:, 1])); rb = np.maximum(rb, hl(.034, .032, pk.dt) * (np.abs(P[:, 0]) < .12)); rs = np.where(wl, rusuk(pk, u, 'lengan', 46), rusuk(pk, u, 'badan', 170)); dp = (np.abs(P[:, 0]) < .12) & (P[:, 2] > .02) & (P[:, 1] < u.J('Neck')[1] - .05); rs = np.where(dp & (P[:, 1] > P[:, 1].min() + .055), .5 + .5 * np.sin(pk.dt / .0055 * 2 * np.pi), rs); h = h * (1 - rb) + rb * (.0016 * rs + .3 * h); hn = np.clip(h / .0016, 0, 1); b = hexa(c['warna']) * (np.exp(.10 * g + .14 * f + .10 * fbm(P, 9, sd + 2, 3)) * (.52 + .52 * hn))[:, None]; bl = hl(.42, .6, fbm(P, 260, sd + 5, 3)); b = b * (1 + .12 * bl)[:, None]; y1, y0 = u.J('Neck')[1] - .19, P[:, 1].min() + .05; kn, hk = kancing(pk, u, np.linspace(y0, y1, 5), .017, .0085); b = b * (1 - kn[:, None]) + kn[:, None] * hexa('5a4030'); h = h * (1 - kn) + hk; k = dekil(pk, u, sd + 80, .8); b = b * (1 - .4 * k[:, None]) + hexa('8a7355') * .4 * k[:, None]; return dict(warna=b, h=h, kasar=.95 - .55 * kn)
def hoodie(pk, u, c):
    sd = c.get('biji', 1); P = pk.P0; f = lengkung(pk); g = benang(pk, sd); wl, ba, le = tepi_jenis(pk, u); z, _, _ = u.lengan(P); zm = z[wl].max() if wl.any() else 0; b = hexa(c['warna']) * np.exp(.5 * c.get('misty', .5) * fbm(P * [1, .35, 1], 1300, sd + 3, 2) + .18 * f + .12 * fbm(P, 9, sd + 2, 3))[:, None]; bl = hl(.5, .8, fbm(P, 330, sd + 6, 3)); h = .00012 * g + .0004 * bl; b = b * (1 + .15 * bl)[:, None]; r = np.maximum(wl * hl(zm - .062, zm - .059, z), ba * hl(P[:, 1].min() + .062, P[:, 1].min() + .059, P[:, 1])); rs = np.where(wl, rusuk(pk, u, 'lengan', 60), rusuk(pk, u, 'badan', 210)); h = h + r * .0010 * rs; b = b * (1 - r * (.30 * (1 - rs)))[:, None]; h -= .0008 * gs(pk.d, .0013) * (pk.dt > .004); js = np.maximum(pk.garis(pk.dm, .004), 0) * (pk.dt > .02); h -= .0004 * js
    if '_saku' in c: q = c['_saku'](P); e = hl(.25, .5, q) * hl(.95, .75, q); h -= .0007 * e; b = b * (1 - .22 * e)[:, None]
    k = dekil(pk, u, sd + 90, c.get('kotor', 1.1)); b = b * (1 - .5 * k[:, None]) + hexa('6d5a43') * .35 * k[:, None]; return dict(warna=b, h=h, kasar=.92 + .03 * g)
