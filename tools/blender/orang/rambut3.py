"""Gaya rambut tambahan memakai kartu rambut.py."""
from rambut import *; import inspect, hashlib
from rambut import nr, kol
GAYA3 = ('belah_rapat', 'ikat_lurus', 'pendek_ringan', 'sisi_peci', 'sebahu', 'tipis_ringan')
def jatuh_lurus(b, P, x0, yt, yb, seg, rs, angkat, acak, halus=42):
    """Rambut lurus: langkah kecil menyusuri batok dari belahan sampai tinggi telinga (yt), lalu jatuh tegak sampai yb; diringkas menjadi seg ruas."""
    n = len(P); C = b.m.pusat; at = b.m.puncak; _, nv = b.dekat(P); p = P - nv * .0012; sg = np.where(P[:, 0] > x0, 1., -1.); G = [p.copy()]; N = [nv]; st = ((P[:, 1] - yb) * 1.0 + np.abs(P[:, 1] - at + .06) * .3 + .06) / halus; ac = rs.normal(0, acak, (n, 3)); ht = rs.uniform(*angkat, n); d = None; muka = P[:, 2] > C[2] + .01
    for k in range(halus):
        h, nv = b.dekat(p); atas = p[:, 1] > yt; t = hl(at - .03, at - .09, p[:, 1:2]); arah = np.concatenate([sg[:, None] * (1 - .92 * t), -.10 - t, -(.40 * (1 - t) + .22 * t) * hl(C[2] - .01, C[2] + .05, p[:, 2:3])], 1) + ac; c = np.where(atas[:, None], singgung(arah, nv), nr(np.array([0, -1., -.02]) + ac * [.5, 0, .5])); d = c if d is None else nr(d * .45 + c * .55); q = p + d * st[:, None]; q[:, 1] = np.maximum(q[:, 1], yb); h, nv = b.dekat(q); tj = .0015 + ht * min(1, (k + 1) / 7)
        q = q + nv * np.where(q[:, 1] > yt, (tj - h) * .6, np.maximum(tj * .7 - h, 0))[:, None]; zb = np.where(muka, 9, C[2] - .080 + .85 * np.abs(q[:, 0])); q[:, 2] = np.where(q[:, 1] < yt - .03, np.minimum(q[:, 2], zb), q[:, 2]); G.append(q); N.append(nv); p = q
    G = np.stack(G, 1); N = np.stack(N, 1); l = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2), 1)], 1); s = np.linspace(0, 1, seg + 1) ** .85; o = np.zeros((n, seg + 1, 3)); on = np.zeros_like(o)
    for i in range(n):
        for x in range(3): o[i, :, x] = np.interp(s * l[i, -1], l[i], G[i, :, x]); on[i, :, x] = np.interp(s * l[i, -1], l[i], N[i, :, x])
    on[..., 1] *= .3; return o, nr(on)
def gaya3(b, c, rs, tb=None):
    m, q = b.m, c['rambut']; j = q['gaya']; C = m.pusat; at = m.puncak; h = []; dep = np.array([0, 0, 1.]); bwh = np.array([0, -1., 0]); g_, p_ = c.get('dahi', 0), c.get('pelipis', 0); ak = lambda n, a=1, z=99, w=None: b.akar(n, rs, a, z, g_, p_, w); sd = lambda P: m.sudut(P); ubun = C + np.array([q.get('ubun', .012), at - C[1], -.035])
    def tambah(P, sisir, L, seg, lebar, k, uj=.55, putar=.25, **o): G, N = tumbuh(b, P, sisir, L, seg, rs, **o); h.append(kartu(G, N, lebar, kol(rs, len(P), *k), rs, uj=uj, putar=putar)); return G, N
    if j == 'belah_rapat': # belah() dengan garis belahan yang tertutup rapat
        c2 = dict(c, rambut=dict(q, gaya='belah')); h.append(gaya(b, c2, rs)); x0 = q.get('belah', -.032); L0 = q.get('panjang', .095)
        for sg_ in (-1, 1):
            P = ak(26, 2, 99, lambda p: hl(.020, .012, np.abs(p[:, 0] - x0 - sg_ * .005)) * hl(at - .06, at - .045, p[:, 1])).copy(); P[:, 0] = x0 + sg_ * rs.uniform(-.0015, .010, len(P)); hh, nv = b.dekat(P); P = P - nv * np.asarray(hh)[:, None]; r_ = hl(.0, .055, P[:, 2:3] - C[2]); tambah(P, lambda p, n, s: nr(np.concatenate([np.full((len(p), 1), sg_ * 1.), np.full((len(p), 1), -.15), r_ * .5 - (1 - r_) * .5], 1)), L0 * rs.uniform(.6, .9, len(P)), 5, .025, (0, 3), angkat=(.0035, .009), tegak=.15, acak=.10, berat=.2, kaku=.4)
    elif j == 'ikat_lurus': # asep: gondrong lurus disisir ke belakang, diikat rendah, ujung jatuh di punggung atas
        ik = C + np.array([0, -.020, -.108]); si = lambda p, n, s: nr(ik + np.array([0, .02, 0]) - p); jr = lambda P: np.linalg.norm(P - ik, axis=1)
        for n, ang, tg, k, lb, a0, u in ((180, (.0035, .006), .22, (0, 2), .025, .05, .85), (120, (.007, .011), .45, (1, 5), .022, .09, .9)):
            P = ak(n, 2.6 if ang[0] < .005 else 4.); L = np.clip(jr(P) * 1.22, .03, .30); tambah(P, si, L, 6, lb, k, uj=.6, angkat=ang, tegak=tg, acak=a0, kaku=.35, peluk=.65)
        P = ak(110, -.6, 4.5); tambah(P, si, jr(P) * rs.uniform(.25, .7, len(P)), 4, .010, (3, 7), uj=.7, angkat=(.0015, .005), tegak=.22, acak=.16, peluk=.7)
        P = ak(40, .4, 14); tambah(P, si, jr(P) * rs.uniform(.35, .9, len(P)), 7, .013, (5, 7), angkat=(.008, .018), tegak=.7, acak=.3, ikal=.12, ikal_f=12)
        n = 54; P = ik + rs.normal(0, 1, (n, 3)) * [.011, .012, .006] + [0, -.004, -.004]
        def eks(p, nn, s): return nr(np.array([0, -1., -.60 + .85 * s]) + (p - ik) * [6, 0, 3])
        G, N = tumbuh(b, P, eks, rs.uniform(.13, .23, n), 9, rs, angkat=(.0, .0), peluk=0, acak=.10, ikal=.10, ikal_f=7, berat=.4, kaku=.5, min_h=.004); G[:, 0] = P
        if tb is not None: G = tb.luar(G, np.full(G.shape[:2], .006))[0]
        G[:, 1:-1] = .5 * G[:, 1:-1] + .25 * (G[:, :-2] + G[:, 2:]); cn = P.mean(0) + [0, -.05, 0]; N = nr(G - cn - np.array([0, 1, 0]) * (G - cn)[..., 1:2] * .7); h.append(kartu(G, N, .020, kol(rs, n, 1, 6), rs, uj=.6, putar=.9)); c['_ikat'] = ik
        P = ak(9, .3, 7, lambda p: hl(.02, .045, np.abs(p[:, 0])) * hl(C[2] + .02, C[2] + .05, p[:, 2])); tambah(P, lambda p, n, s: nr(np.stack([np.sign(p[:, 0]) * (.75 - .6 * s), np.full(len(p), -.6 - s), .30 - .5 * np.full(len(p), s)], 1)), rs.uniform(.08, .15, len(P)), 10, .011, (4, 7), angkat=(.005, .010), peluk=.2, acak=.12, ikal=.12, ikal_f=8, berat=.8, tegak=.4)
    elif j == 'pendek_ringan': # warga: kartu lebih sedikit dan lebih lebar
        L0 = q.get('panjang', .055); con = lambda p, n, s: dep * .5 * hl(C[2] - .02, C[2] + .05, p[:, 2:3]) + np.array([q.get('miring', .35), 0, 0]) * hl(C[2], C[2] + .05, p[:, 2:3]) + bwh * .6 * hl(at - .02, at - .07, p[:, 1:2]); si = radial(b, ubun, con)
        P = ak(125, 1.5); e = sd(P)[1]; tambah(P, si, L0 * (.62 + .5 * hl(10, 50, e)) * rs.uniform(.85, 1.12, len(P)), 3, .027, (0, 2), angkat=(.003, .006), kaku=.3, tegak=.25)
        P = ak(105, 5); e = sd(P)[1]; tambah(P, si, L0 * (.6 + .55 * hl(10, 50, e)) * rs.uniform(.8, 1.2, len(P)), 3, .023, (1, 5), angkat=(.007, .013), kaku=.4, tegak=.55, acak=.16)
        P = ak(70, .3, 10, lambda p: hl(C[2], C[2] + .03, p[:, 2])); tambah(P, si, L0 * rs.uniform(.45, 1.0, len(P)), 3, .011, (3, 7), angkat=(.003, .010), kaku=.45, tegak=.5, acak=.24)
    elif j == 'sisi_peci': # hanya yang terlihat di bawah peci
        w = lambda p: hl(m.y0 + .075, m.y0 + .060, p[:, 1]) + .02; P = ak(212, .5, 60, w); tambah(P, radial(b, ubun, lambda p, n, s: bwh * 1.2), rs.uniform(.014, .024, len(P)), 1, .016, (3, 7), uj=.9, angkat=(.0012, .0035), tegak=.30, peluk=.9, min_h=.0008)
    elif j == 'tipis_ringan': # bapak latar: samping pendek, atas jarang
        si = radial(b, ubun, lambda p, n, s: bwh * .8 * hl(at - .02, at - .06, p[:, 1:2]) + dep * .3); P = ak(330, 2, 99, lambda p: 1.05 - .80 * hl(36, 58, sd(p)[1])); L0 = .009 + .020 * hl(6, 46, sd(P)[1]) * hl(1, 14, m.garis(P, g_, p_)); tambah(P, si, L0, 2, .0115, (3, 7), uj=.8, angkat=(.0015, .0042), tegak=.3, peluk=.8, acak=.2)
        P = ak(56, 24); tambah(P, radial(b, ubun, lambda p, n, s: np.array([.8, 0, .2])), rs.uniform(.03, .05, len(P)), 3, .013, (4, 7), angkat=(.003, .007), tegak=.3)
        if c.get('kumis_kartu'): h.append(gaya(b, dict(c, rambut=dict(q, gaya='kosong')), rs))
    elif j == 'sebahu': # belah samping, jatuh lurus sampai bahu
        x0 = q.get('belah', .018); yb = C[1] - q.get('panjang', .195); yt = C[1] - .015
        for n, ang, k, lb, a0 in ((98, (.004, .009), (0, 2), .034, .05), (48, (.008, .014), (1, 6), .025, .08)):
            P = ak(n, 1.5); G, N = jatuh_lurus(b, P, x0, yt, yb + rs.uniform(-.014, .012, len(P)), 6, rs, ang, a0)
            if tb is not None: G2, nv, d = tb.luar(G, np.full(G.shape[:2], .006)); G = np.where((d < .006)[..., None] & (np.arange(G.shape[1])[None, :, None] > 2), G2, G)
            h.append(kartu(G, N, lb, kol(rs, len(P), *k), rs, uj=.8, putar=.12))
        for sg_ in (-1, 1):
            P = ak(24, .5, 99, lambda p: hl(.016, .009, np.abs(p[:, 0] - x0 - sg_ * .003)) * hl(at - .07, at - .05, p[:, 1])).copy(); P[:, 0] = x0 + sg_ * .0028; hh, nv = b.dekat(P); P = P - nv * np.asarray(hh)[:, None]; tambah(P, lambda p, n, s: nr(np.stack([np.full(len(p), sg_ * 1.), np.full(len(p), -.4), np.full(len(p), -.15)], 1)), rs.uniform(.07, .11, len(P)), 4, .028, (0, 2), angkat=(.0015, .007), tegak=.12, acak=.06, berat=.2, kaku=.4)
    return satukan(h)
VERSI3 = hashlib.md5((inspect.getsource(gaya3) + inspect.getsource(jatuh_lurus)).encode()).hexdigest()[:8]
