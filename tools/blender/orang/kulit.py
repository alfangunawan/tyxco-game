"""Tekstur kepala 2K: warna, normal, ORM. Semua detail dihitung dari letak 3D texel."""
import numpy as np
from scipy import ndimage as nd
from PIL import Image
from derau import *; import gbr; from mh import *; from pakaian_mh import S
MEL, HEM = np.array([.32, .62, 1.0]), np.array([.06, .62, .5]) # serapan melanin dan darah
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srg = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, 1) ** (1 / 2.4) - .055)
def hexa(h): return lin(np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.)
def ambil(im, uv): # bilinear kubik, uv v ke atas
    c = [(1 - uv[:, 1]) * im.shape[0] - .5, uv[:, 0] * im.shape[1] - .5]; return np.stack([nd.map_coordinates(im[..., k], c, order=3, mode='nearest') for k in range(im.shape[2])], 1) if im.ndim == 3 else nd.map_coordinates(im, c, order=1, mode='nearest')
class Peta:
    """Atlas satu bagian kulit: peta letak, normal, skala meter per piksel."""
    def __init__(s, V, T, uv, N, H, uvl):
        s.H = H; s.n = len(T); c = np.arange(3 * s.n).reshape(-1, 3); s.tid, s.ba = gbr.uv_raster(uv.reshape(-1, 2), c, H); s.m = s.tid >= 0; Pk = V[T].reshape(-1, 3)
        s.Pm = gbr.isi(Pk, c, s.tid, s.ba); s.Nm = gbr.isi(N[T].reshape(-1, 3), c, s.tid, s.ba); s.um = gbr.isi(uvl.reshape(-1, 2), c, s.tid, s.ba); s.Nm /= np.maximum(np.linalg.norm(s.Nm, axis=2, keepdims=True), 1e-6)
        s.P, s.N, s.u = s.Pm[s.m].astype(float), s.Nm[s.m], s.um[s.m]
        e1, e2 = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]; u1, u2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; d = u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1]; d = np.where(abs(d) < 1e-14, 1e-14, d)[:, None]
        s.gu = (np.linalg.norm((e1 * u2[:, 1:] - e2 * u1[:, 1:]) / d, axis=1) / H); s.gv = (np.linalg.norm((e2 * u1[:, :1] - e1 * u2[:, :1]) / d, axis=1) / H)
        A = np.zeros((H, H), np.float32); A[s.m] = s.gu[s.tid[s.m]]; B = np.zeros((H, H), np.float32); B[s.m] = s.gv[s.tid[s.m]]; w = nd.gaussian_filter(s.m.astype(np.float32), 6) + 1e-6; s.gu, s.gv = np.maximum(nd.gaussian_filter(A, 6) / w, 2e-5), np.maximum(nd.gaussian_filter(B, 6) / w, 2e-5)
    def penuh(s, a, isi=0., n=16):
        o = np.full((s.H, s.H) + a.shape[1:], isi, np.float32); o[s.m] = a; return gbr.lebarkan(o, s.m, n)
    def normal(s, h, kuat=1.):
        h = s.penuh(h.astype(np.float32)); gx = nd.sobel(h, 1) / 8 / s.gu; gy = nd.sobel(h, 0) / 8 / s.gv; n = np.stack([-gx * kuat, gy * kuat, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); n[~gbr_lebar(s.m, 14)] = [0, 0, 1]; return n
def gbr_lebar(m, n): return nd.binary_dilation(m, iterations=n)
def u8(a): return (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
GARIS = np.array([[0, 41], [14, 42.5], [28, 42], [40, 37], [49, 27], [54, 15], [57, 3], [59.5, -10], [64, -15], [69, -15], [73.5, -7], [79, 5], [94, 8.5], [107, 0], [118, -14], [135, -27], [160, -33], [180, -34]], float)
class Muka:
    """Patokan wajah dari jala: mata, hidung, bibir, telinga, garis rambut."""
    def __init__(s, V, kp):
        s.V = V; s.ml, s.mr = (V[grup(f'helper-{b}-eye')].mean(0) for b in 'lr'); s.d = (s.ml[0] - s.mr[0]) / 2; s.y0 = (s.ml[1] + s.mr[1]) / 2
        i = np.unique(kp.T[~kp.leher]); Q = V[i]; f = np.abs(Q[:, 0]) < .004; q = Q[f & (Q[:, 1] < s.y0) & (Q[:, 1] > s.y0 - .07)]; s.hidung = q[np.argmax(q[:, 2])]
        bb = np.asarray(Image.open(D + 'textures/mpfb_lips.jpg').convert('L')) / 255.; w = ambil(bb, kp.uvl.reshape(-1, 2)); L = V[kp.T.reshape(-1)[w > .5]]; s.bibir = L.mean(0); s.sl = L[np.argmax(L[:, 0])]; s.sr = L[np.argmin(L[:, 0])]; s.lt, s.lb = L[:, 1].max(), L[:, 1].min(); c = L[np.abs(L[:, 0]) < .006]
        s.dagu = Q[f & (Q[:, 2] > s.bibir[2] - .03)][:, 1].min(); s.pusat = np.array([0, s.y0 + .012, Q[:, 2].min() * .5 + Q[:, 2].max() * .5 - .004]); s.puncak = Q[:, 1].max()
    def sudut(s, P):
        q = P - s.pusat; return np.degrees(np.arctan2(np.abs(q[:, 0]), q[:, 2])), np.degrees(np.arctan2(q[:, 1], np.hypot(q[:, 0], q[:, 2])))
    def garis(s, P, geser=0, pelipis=0): # derajat di atas garis rambut (positif = berambut)
        a, e = s.sudut(P); return e - np.interp(a, GARIS[:, 0], GARIS[:, 1]) - geser * np.exp(-(a / 35) ** 2) - pelipis * np.exp(-((a - 40) / 14) ** 2)
def kepala(kp, c, V=None, H=2048):
    """c: dict tokoh. -> warna u8, normal u8, orm u8, dan Peta."""
    V = kp.V if V is None else V; pt = Peta(V, kp.T, kp.uv, kp.N, H, kp.uvl); m = Muka(V, kp); P, N = pt.P, pt.N; rs = np.random.RandomState(c['biji']); sd = c['biji'] * 10; d = m.d; fx = P[:, 0] / d; ax = np.abs(fx); fy = (P[:, 1] - m.y0) / d; depan = hl(-.02, .03, P[:, 2] - m.pusat[2] - .02); lh = pt.penuh(kp.leher[pt.tid[pt.m]].astype(np.float32))[pt.m] > .5
    topeng = lambda n: ambil(np.asarray(Image.open(D + f'textures/mpfb_{n}.jpg').convert('L')) / 255., pt.u)
    sk = H / 2048.; bibir = nd.gaussian_filter(pt.penuh(topeng('lips').astype(np.float32)), 5.5 * sk)[pt.m]; bibir = hl(.30, .92, bibir) * ~lh; kuping = topeng('ears') * ~lh
    dekat = lambda q, sx, sy=None, sz=None: np.exp(-.5 * (((P[:, 0] - q[0]) / sx) ** 2 + ((P[:, 1] - q[1]) / (sy or sx)) ** 2 + ((P[:, 2] - q[2]) / (sz or max(sx, sy or sx) * 1.6)) ** 2)); dua = lambda q, *a: dekat(np.asarray(q), *a) + dekat(np.asarray(q) * [-1, 1, 1], *a)
    gr = m.garis(P, c.get('dahi', 0), c.get('pelipis', 0)); gr = np.where(lh, -30, gr); gn = gr + 2.2 * fbm(P, 260, sd + 5, 3) + 1.5 * fbm(P, 70, sd + 6, 2); lp = c.get('pudar_samping', 0); kepala_rambut = hl(-2.5, 8 + lp * hl(40, 60, np.degrees(np.abs(np.arctan2(P[:, 0], P[:, 2] - m.pusat[2])))), gn + .12 * lp * (fbm(P, 1300, sd + 7, 1)))
    # --- warna dasar dari tekstur MakeHuman, dipakai hanya sebagai variasi
    im = lin(np.asarray(Image.open(S + 'skins/textures/' + c['kulit']).convert('RGB')) / 255.).astype(np.float32); t = np.clip(ambil(im, pt.u), .004, 1); lg = np.log(t); wj = (gr < -6) & ~lh; rata = np.median(lg[wj], 0); lg = lg - rata
    ln = lh; 
    if ln.any(): lg[ln] -= np.median(lg[ln], 0) * .85
    G = pt.penuh(lg.astype(np.float32)); wt = nd.gaussian_filter(pt.m.astype(np.float32), 24 * sk) + 1e-4; kasar = np.stack([nd.gaussian_filter(G[..., k] * pt.m, 24 * sk) / wt for k in range(3)], 2); halus = (G - kasar)[pt.m]; kasar = kasar[pt.m]; tutup = (1 - hl(-9, 2, gr))[:, None]
    lum = kasar.mean(1, keepdims=True); L = (np.clip(kasar - lum, -.25, .25) * .75 + np.clip(lum, -.5, .3) * .5) * (tutup * .92 + .08) + np.clip(halus, -.45, .3) * .8 * (.35 + .65 * tutup)
    L *= (1 - .75 * bibir[:, None])
    # --- melanin (dm) dan darah (dh)
    b1, b2, b3 = fbm(P, 28, sd, 3), fbm(P, 110, sd + 1, 4), fbm(P, 480, sd + 2, 3); dm = .10 * b1 + .10 * b2 + .07 * b3; dh = .10 * fbm(P, 45, sd + 3, 3) + .12 * fbm(P, 190, sd + 4, 3)
    hd = m.hidung; dh += c.get('merah', 1) * (.30 * dekat(hd, .011, .011, .014) + .20 * dua([1.75 * d, m.y0 - 1.55 * d, hd[2] - .035], .017, .014, .03) + .22 * kuping + .10 * dekat([0, m.dagu + .012, m.bibir[2]], .012)); dm += c.get('gelap_mulut', .10) * dekat([0, m.bibir[1] - .003, m.bibir[2]], .024, .017, .03) * (1 - bibir) + .10 * dekat([0, m.y0 + 1.9 * d, m.bibir[2]], .04, .02, .05)
    dm += .16 * lh * (.5 + .5 * b2) + .12 * hl(.0, -.6, N[:, 1]) * hl(m.bibir[1], m.dagu - .01, P[:, 1]) # bawah dagu dan leher
    # kantung mata
    km = c.get('kantung', .5); ex, ey = 1.0 * d, m.y0 - .012; r = np.hypot((np.abs(P[:, 0]) - ex) / .0165, (P[:, 1] - ey) / .0085); cek = depan * np.exp(-.5 * r ** 2 * 1.5); dalam = dua([.52 * d, m.y0 - .004, m.ml[2] + .004], .0065, .0085, .012); atas = dua([.95 * d, m.y0 + .0085, m.ml[2] + .01], .013, .005, .012)
    dm += km * (.62 * cek + .42 * dalam + .30 * atas) * (1 + .5 * b2); dh += km * (.34 * cek + .34 * dalam + .12 * atas)
    # noda: jerawat, bekas jerawat, tahi lalat, bintik
    h = np.zeros(len(P)); kas = np.zeros(len(P)); cal = np.where((gr < -8) & ~lh & (bibir < .05) & (depan > .5) & (P[:, 1] < m.y0 + 2.3 * d) & (P[:, 1] > m.dagu) & (np.hypot((ax - 1), fy * 1.4) > .62) & (np.hypot(fx, (P[:, 1] - hd[1]) / d) > .35))[0]
    bobot = np.exp(-((ax[cal] - 1.7) / .7) ** 2 - ((fy[cal] + 1.9) / .9) ** 2) + .55 * np.exp(-((fy[cal] - 1.6) / .5) ** 2) + .6 * np.exp(-(fx[cal] / .8) ** 2 - ((P[cal, 1] - m.dagu - .012) / .010) ** 2) + .02; bobot /= bobot.sum()
    def titik(n, r0, r1):
        for i in rs.choice(cal, n, p=bobot): yield P[i], rs.uniform(r0, r1), np.sum((P - P[i]) ** 2, 1)
    for q, r, e in titik(c.get('jerawat', 6), .0011, .0021): 
        g = np.exp(-e / (2 * r * r)); dh += rs.uniform(.5, .95) * np.exp(-e / (2 * (1.9 * r) ** 2)); h += g * rs.uniform(.00025, .0005); kas -= .12 * g
        if rs.rand() < .35: L += (np.exp(-e / (2 * (.38 * r) ** 2)) * .35)[:, None] * np.array([1, .9, .6])
    for q, r, e in titik(c.get('bekas', 22), .0008, .0021): g = np.exp(-(e / (2 * r * r)) ** 1.3); dm += rs.uniform(.12, .42) * g; dh += rs.uniform(0, .28) * g; h -= g * rs.uniform(0, .00012)
    for q, r, e in titik(c.get('lalat', 3), .0006, .0012): g = np.exp(-(e / (2 * r * r)) ** 2.5); dm += 1.9 * g; h += .0002 * g
    w = worley(P, 420, sd + 9); dm += .30 * (w[:, 2] > .86) * hl(.55, .2, w[:, 0]) * tutup[:, 0] * (.5 + b1.clip(0, 1)) # bintik halus
    # bibir
    bw = c.get('bibir', dict(m=.35, h=.62)); dm += bibir * (bw['m'] + .25 * b2 + .22 * hl(m.bibir[1] - .001, m.bibir[1] + .004, P[:, 1])); dh += bibir * (bw['h'] + .15 * b2); garisb = np.abs(perlin(P * [1, .22, .22], 950, sd + 21)) ; dm += bibir * .22 * hl(.12, 0, garisb); h -= bibir * .00016 * hl(.16, 0, garisb); tepi = np.exp(-((bibir - .5) / .28) ** 2) * (bibir > .02); dm += .10 * tepi
    # pori, kisi kulit halus, minyak
    zp = np.clip(1.0 * dekat(hd - [0, .006, .01], .015, .016, .03) + .85 * dua([1.25 * d, m.y0 - 1.3 * d, hd[2] - .03], .016, .017, .03) + .45 * dekat([0, m.y0 + 1.9 * d, hd[2] - .03], .03, .014, .04) + .45 * dekat([0, m.dagu + .012, m.bibir[2]], .014, .01, .03), 0, 1) * (1 - bibir); w1 = worley(P, 900, sd + 30); w2 = worley(P, 1500, sd + 31); lub = hl(.42, .06, w1[:, 0]) * (.45 + .55 * w1[:, 2]); h -= c.get('pori', 1) * lub * (.000022 + .000095 * zp); dm += c.get('pori', 1) * lub * (.03 + .20 * zp)
    h += .000016 * hl(0, .5, w2[:, 1] - w2[:, 0]) * (1 - bibir) + .00001 * perlin(P, 2200, sd + 33) + .00010 * fbm(P, 300, sd + 34, 3)
    # kerut
    ke = c.get('kerut', .15); fr = np.zeros(len(P))
    for k in range(4): yk = m.y0 + (1.45 + .34 * k) * d + .0016 * np.sin(P[:, 0] * 95 + k * 1.7) + .004 * (ax * .3) ** 2 + .0012 * fbm(P, 60, sd + 40 + k, 2); fr -= gs(P[:, 1] - yk, .0008) * hl(2.1, 1.1, ax) * (.6 + .4 * np.sin(k * 2.1 + 1))
    for k in range(4): # kaki gagak
        a = -.5 + .33 * k; q = np.abs(P[:, 0]) - (1.62 * d); z = P[:, 1] - (m.y0 + .001); u, v = q * np.cos(a) + z * np.sin(a), -q * np.sin(a) + z * np.cos(a); fr -= .8 * gs(v + 6 * u * u, .0006) * hl(0, .004, u) * hl(.02, .009, u)
    sx = np.abs(P[:, 0]); y1, y2 = hd[1] + .006, m.bibir[1] - .008; tn = np.clip((y1 - P[:, 1]) / (y1 - y2), 0, 1.25); xg = hd[0] + .0165 + (abs(m.sl[0]) + .0085 - .0165) * tn ** .8; ng = depan * gs(sx - xg, .0022) * hl(-.02, .15, (y1 - P[:, 1]) / (y1 - y2)) * hl(1.25, .8, (y1 - P[:, 1]) / (y1 - y2))
    h += .00055 * ke * fr - (.0003 + .0011 * ke) * ng; dm += .22 * ke * -np.minimum(fr, 0) * .5 + .10 * ng * (.6 + ke)
    for k in range(2): v = P[:, 1] + .0009 * b2 - (m.y0 - .0125 - .0032 * k - .0035 * np.sin(np.clip((sx - .35 * d) / (1.3 * d), 0, 1) * np.pi)); g = depan * gs(v, .00055) * hl(1.7, 1.3, ax) * hl(.4, .65, ax); h -= (.00003 + .00028 * ke + .00004 * km) * g * (.4 + .9 * np.clip(b1 + .4, 0, 1))
    bg = depan * np.exp(-.5 * ((sx - d) / .0125) ** 2 - .5 * ((P[:, 1] - (m.y0 - .0135)) / .0034) ** 2); al = depan * np.exp(-.5 * ((sx - .85 * d) / .013) ** 2 - .5 * ((P[:, 1] - (m.y0 - .0205 - .003 * (1 - (sx / d)))) / .0022) ** 2); h += km * (.00055 * bg - .0006 * al); dm += .16 * km * al
    for k in range(3): yk = m.nk_y + .012 + .016 * k + .003 * np.sin(P[:, 0] * 40 + k) if hasattr(m, 'nk_y') else kp.nk[1] + .008 + .017 * k + .003 * np.sin(P[:, 0] * 45 + k); g = gs(P[:, 1] - yk, .0011) * hl(-.03, .02, P[:, 2] - kp.nk[2]) * hl(.0, .5, 1 - np.abs(N[:, 1])) * hl(m.dagu - .014, m.dagu - .034, P[:, 1]); h -= (.00018 + .0004 * ke) * g; dm += .10 * g
    # janggut/kumis pendek (hanya cowok): titik folikel
    ku, ja = c.get('kumis', 0), c.get('janggut', 0); zk = np.exp(-.5 * ((P[:, 1] - (m.lt + .0052)) / .0036) ** 2) * hl(.026, .018, sx) * hl(m.bibir[2] - .03, m.bibir[2] - .012, P[:, 2]) * (1 - bibir) * (1 - .55 * gs(sx, .0025)); zj = (gs(np.hypot(P[:, 0] / 1.3, P[:, 1] - m.dagu - .008), .010) + .5 * gs(sx, .006) * gs(P[:, 1] - m.lb + .004, .003)) * depan * (1 - bibir) + .35 * hl(.045, .055, sx) * hl(-.004, -.03, P[:, 1] - m.bibir[1]) * hl(-.2, .3, -N[:, 1] + .3) * (gr < 0) * (P[:, 1] > m.dagu - .012) * hl(0, .02, P[:, 2] - m.pusat[2])
    fol = worley(P * [1, .72, 1], 1250, sd + 50); ftk = hl(.36, .10, fol[:, 0]) * (fol[:, 2] > .2); bul = np.clip(ku * zk + ja * zj, 0, 1); Pg = P.copy(); Pg[:, 0] += np.sign(P[:, 0]) * .35 * (P[:, 1] - m.lt); gur = hl(-.05, .32, fbm(Pg * [1, .16, .16], 1500, sd + 51, 2)) * hl(-.5, .1, fbm(P, 420, sd + 52, 2)); hitam = np.clip(ja * zj * (.42 + 1.1 * ftk) + np.minimum(ku * zk * 1.5, 1) * (.16 + .84 * gur), 0, .94); h += .00004 * ftk * bul
    # rambut di kulit kepala: goresan pendek searah rebah
    gor = fbm(P * [1, .35, 1], 900, sd + 60, 2) * .5 + .5; tr = c.get('tutup_rambut', .985); kr = kepala_rambut * tr * (1 - (1 - tr) * 2.2 * (1 - gor)); kr = kr * hl(.30, .70, gor * .8 + .75 * kepala_rambut); hitam = np.maximum(hitam, kr)
    dasar = np.log(hexa(c['nada'])); W = np.exp(dasar + L - (dm * c.get('kuat_m', 1))[:, None] * MEL - dh[:, None] * HEM); W = W * (1 - hitam[:, None]) + hexa(c.get('rambut_warna', '15110f')) * (.8 + .5 * gor[:, None]) * (.45 if str(c.get('rambut', {}).get('gaya', '')).startswith('belah') else 1.) * hitam[:, None]
    kx = np.full(len(P), .57) + kas - .13 * zp * c.get('minyak', 1) - .05 * dekat([0, m.y0 + 1.8 * d, hd[2] - .02], .03, .02, .05) + .05 * b2 + .10 * lub * zp; kx = kx * (1 - bibir) + bibir * (.42 + .10 * garisb); kx = kx + .22 * hitam; kx = np.where(lh, kx + .05, kx); tu = c.get('ao'); ao = np.ones(len(P)) if tu is None else tu(pt)
    if c.get('keringat_muka'): # butir keringat dan kulit basah
        wk = worley(P * [1, .8, 1], 330, sd + 70); zk2 = np.clip(1.1 * dekat([0, m.y0 + 2.2 * d, hd[2] - .03], .045, .018, .05) + .8 * dua([2.1 * d, m.y0 + .3 * d, hd[2] - .055], .012, .02, .03) + .9 * dekat([0, m.lt + .006, m.bibir[2]], .014, .004, .02) + .5 * dekat(hd, .012), 0, 1) * (1 - bibir) * (gr < 2); bt = hl(.30, .10, wk[:, 0]) * (wk[:, 2] < .55 * zk2 + .02) * hl(.1, .4, zk2); h += c['keringat_muka'] * .00042 * bt; kx = kx - .10 * tutup[:, 0] * c['keringat_muka'] - .10 * zk2; kx = kx * (1 - bt) + .16 * bt
    n = pt.normal(h, c.get('kuat_normal', 1.0)); wr = pt.penuh(srg(W).astype(np.float32), n=24); orm = np.stack([ao, np.clip(kx, .16, 1), np.zeros(len(P))], 1); return u8(wr), u8(n * .5 + .5), u8(pt.penuh(orm.astype(np.float32), n=24)), pt, m
