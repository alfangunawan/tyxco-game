"""Daftar pose genggam. Tiap pose: awal, benda, kontak, dan bingkai titik pegang."""
from genggam import *
mm = lambda *a: np.array(a, float) / 1000
def awal(jem, f, s=(4, 1, -2, -6)):  # f: 4 x (t1,t2,t3)
    x = list(jem)
    for q in range(4): x += [f[q][0], s[q], f[q][1], f[q][2]]
    return x
def sama(a, b, c, d=(0, 2, 4, 6)): return [(a + d[i], b + d[i], c) for i in range(4)]
def lekuk(x, maju, dalam):
    G = rangka(np.array(x, float)); c = []
    for j in ('telunjuk', 'tengah', 'manis', 'kelingking'): s = {'kelingking': .82}.get(j, 1.); A, B = G[j + '1'], G[j + '2'][:3, 3]; c.append((B - A[:3, 1] * maju * s / 1000 - A[:3, 2] * dalam * s / 1000) * 1000)
    c = np.array(c); m = c.mean(0); u = np.linalg.svd(c - m)[2][0]; u = u if u[0] > 0 else -u; return [*m, np.degrees(np.arctan2(u[1], u[0])), np.degrees(np.arcsin(u[2]))]
def temu(P, pad, kel, jarak=1.): i = PAD[pad]; d = np.linalg.norm(P[KEL[kel]] - P[i], axis=1).min() * 1000; return (.02, d - jarak)
TET = [('telunjuk_ul2', 'tengah'), ('tengah_ul2', 'manis'), ('manis_ul2', 'kelingking'), ('telunjuk_ul1', 'tengah'), ('tengah_ul1', 'manis')]
def rapatkan(P, mulai=0, b=.012): return [(b, temu(P, a, k, .3)[1]) for a, k in TET if not (mulai and a.startswith('telunjuk'))]
R3 = ['telunjuk3', 'tengah3', 'manis3', 'kelingking3']; R2 = ['telunjuk2', 'tengah2', 'manis2', 'kelingking2']; R1 = ['telunjuk1', 'tengah1', 'manis1', 'kelingking1']
k_ = lambda l, w, j=-.3: [(a, w, j) for a in l]
def sil(r, h, bulat=0.): return lambda P, p: silinder(P, p[:3] / 1000, arah(p[3], p[4]), r / 1000, h / 1000, bulat / 1000)
def bingkai_sil(p, tampil): u = arah(p[3], p[4]); return dict(pusat=p[:3] / 1000, sumbu=u, atas=kerangka(u, [0, 0, 1])[:, 2])
def Rk(n, u): n = satuan(n); u = np.asarray(u, float); u = satuan(u - u @ n * n); return np.stack([np.cross(u, n), u, n], 1)  # kolom: lebar, tegak, muka
POSE = {}
POSE['santai'] = dict(awal=awal((8, -4, 0, 12, 14), [(20, 26, 12), (26, 31, 15), (31, 34, 17), (34, 34, 17)], (3, 1, -2, -6)))
POSE['terbuka'] = dict(awal=awal((-14, 4, 0, 0, -4), [(-9, 5, 2), (-6, 5, 2), (-7, 6, 2), (-9, 7, 2)], (8, 1, -6, -9)))
def ex_kepal(P, G, p): return [temu(P, a, 'telapak', 1.) for a in ('telunjuku', 'tengahu', 'manisu', 'kelingkingu')] + [temu(P, 'jempol3', 'telunjuk', .8), temu(P, 'jempol3', 'tengah', 1.)] + rapatkan(P)
TBK = [('jempol', 'telunjuk'), ('jempol', 'tengah'), ('jempol', 'manis'), ('telunjuk', 'tengah'), ('tengah', 'manis'), ('manis', 'kelingking'), ('telunjuk', 'telapak'), ('tengah', 'telapak'), ('manis', 'telapak'), ('kelingking', 'telapak')]
POSE['kepal'] = dict(awal=awal((22, 12, -16, 34, 48), [(89, 110, 74), (90, 108, 74), (90, 106, 70), (90, 104, 66)], (0, 0, 0, 0)), lebar=9., prior=1.8, extra=ex_kepal, tabrak=TBK)
POSE['telunjuk'] = dict(awal=awal((22, 12, -14, 34, 42), [(8, 8, 4), (74, 94, 48), (80, 96, 50), (82, 94, 50)], (1, 0, -1, -2)), extra=lambda P, G, p: [temu(P, a, 'telapak', 1.) for a in ('tengahu', 'manisu', 'kelingkingu')] + [temu(P, 'jempol3', 'tengah', .8)] + rapatkan(P, 1), tabrak=TBK)
POSE['gemetar'] = dict(awal=awal((-6, 2, 4, 14, 38), [(-6, 58, 42), (2, 66, 46), (0, 62, 44), (-10, 60, 40)], (7, 1, -5, -11)))
bid = lambda P, p: bidang(P, np.array([0, .08, p[0] / 1000]), rx(np.radians(p[1])) @ ry(np.radians(p[2])) @ np.array([0, 0, 1.]))
bb = lambda p: dict(pusat=np.array([0, .08, p[0] / 1000]), sumbu=-(rx(np.radians(p[1])) @ ry(np.radians(p[2])) @ np.array([0, 0, 1.])), atas=np.array([0, 1., 0]))
POSE['telapak'] = dict(awal=awal((-20, -28, 10, 2, 0), sama(6, 6, 2, (0, 0, 0, 0)), (5, 1, -3, -7)), sdf=bid, p0=[-22, -6, 0], rb=[14, 12, 8], pb=[.1, .1, .3], kontak=k_(R3, 1) + k_(R1, .25) + [('jempol3', .8), ('tel_tumit', .5), ('tel_kel', .3)], bingkai=bb, empuk=.0006)
POSE['dorong'] = dict(awal=awal((-22, -30, 8, 4, 2), sama(2, 14, 8, (0, 0, 0, 0)), (9, 1, -6, -13)), sdf=bid, p0=[-24, -8, 0], rb=[14, 14, 8], pb=[.1, .1, .3], kontak=k_(R3, 1) + [('jempol3', .8), ('tel_tumit', 1), ('tel_kel', .6)], bingkai=bb, empuk=.0006)
def gag(r, h, f, j, c, az, kon, **k):
    e0 = k.pop('extra', None); br = k.pop('rapat', .008); return dict(extra=(lambda P, G, p: (e0(P, G, p) if e0 else []) + rapatkan(P, 0, br)), awal=awal(j, f, k.pop('s', (1, 0, -1, -3))), sdf=sil(r, h), p0=[*c, az, 0], rb=[8, 12, 12, 9, 8], pb=[.2, .1, .1, .2, .3], kontak=kon, bingkai=lambda p: bingkai_sil(p, 0), benda=dict(jenis='silinder', r=r / 1000, h=h / 1000), keras=1.6, **({'tahap': [r * .0005, r * .00025]} | k))
POSE['gagang'] = gag(15, 70, sama(52, 74, 46), (18, 16, -20, 26, 30), (7, 76, -31), -18, k_(R3, 1) + k_(R2, .8) + k_(R1, .4) + [('jempol3', 1), ('tel_atas', .5)])
POSE['gagang_besar'] = gag(30, 80, sama(34, 56, 34), (6, 16, -10, 20, 26), (2, 92, -42), -10, k_(R3, 1) + k_(R2, .8) + k_(R1, .4) + [('jempol3', 1), ('tel_atas', .4)])
POSE['setang'] = gag(21, 80, sama(46, 66, 40), (14, 16, -16, 24, 24), (5, 78, -36), -12, k_(R3, 1) + k_(R2, .8) + k_(R1, .4) + [('jempol3', 1), ('tel_atas', .3)])
def ex_senter(P, G, p): u = -arah(p[3], p[4]); t = satuan(P[PAD['jempolu']] - G['jempol2'][:3, 3]); return [(.05, q) for q in np.cross(t, u) * 25] + [(.02, min(0., (t @ u)) * 40)]
POSE['senter'] = gag(18, 80, [(40, 62, 40), (54, 72, 44), (62, 74, 46), (66, 72, 44)], (-6, 0, -20, 4, 4), (0, 80, -33), -46, k_(R3, 1) + k_(R2, 1) + k_(R1, .4) + [('jempol3', 1.4), ('tel_atas', .3)], extra=ex_senter, rapat=.004)
POSE['gelas'] = gag(35, 60, [(26, 44, 28), (30, 46, 28), (34, 48, 28), (38, 50, 28)], (0, 14, -8, 16, 20), (2, 98, -48), -4, k_(R3, 1) + k_(R2, .7) + k_(R1, .2) + [('jempol3', 1)], rapat=1e-5, tahap=[])
_x = awal((20, 14, -16, 30, 40), sama(62, 100, 62, (0, 1, 2, 0)), (1, 0, -1, -3))
def rapat(r, h, x): c = lekuk(x, r + 11, r + 8); q = gag(r, h, sama(62, 100, 62), (0, 0, 0, 0, 0), c[:3], c[3], k_(R3, 1) + k_(R2, 1) + k_(R1, 1), extra=lambda P, G, p: [temu(P, 'jempol3', 'telunjuk', .5)], tabrak=TBK, tahap=[r * .0006, r * .0003]); q['awal'] = x; q['p0'] = c; return q
POSE['tali'] = rapat(7.5, 120, awal((12, 15, -20, 7, 16), [(50, 76, 62), (62, 84, 70), (54, 78, 72), (32, 80, 46)], (4, 1, -3, -6))); POSE['tali'].update(p0=[12, 86, -29, -6, 9], ulang=5)
POSE['kain'] = rapat(9, 60, awal((18, 14, -14, 28, 40), sama(58, 96, 58, (0, 1, 2, 0)), (1, 0, -1, -3)))
POSE['peras'] = gag(18, 90, sama(56, 76, 44), (22, 16, -16, 30, 40), (4, 84, -28), -8, k_(R3, 1) + k_(R2, 1) + k_(R1, .5) + [('jempol3', 1), ('tel_atas', .6)])
def tuas(P, p): u = arah(p[3], p[4]); R = Rk(np.cross(u, [0, 1, 0]) if abs(u[1]) < .9 else [0, 0, 1], u); n = np.array([0, 0, 1.]); n = satuan(n - n @ u * u); R = np.stack([np.cross(u, n), u, n], 1); return kotak(P, p[:3] / 1000, R, mm(11, 62, 7.5), .006)
def b_tuas(p): u = arah(p[3], p[4]); return dict(pusat=p[:3] / 1000, sumbu=u, atas=kerangka(u, [0, 0, 1])[:, 2])
POSE['pegangan_pintu'] = dict(awal=awal((10, 14, -10, 22, 28), sama(56, 78, 44), (1, 0, -1, -3)), sdf=tuas, p0=[8, 82, -24, -10, 0], rb=[8, 12, 12, 8, 6], pb=[.2, .1, .1, .3, .3], kontak=k_(R3, .8) + k_(R2, .8) + k_(R1, .6) + [('jempol3', .8)], bingkai=b_tuas, tahap=[.005, .0025], keras=1.6, benda=dict(jenis='tuas'))
# anak kunci: sumbu = arah bilah, atas = normal pipih
def kbx(h, bulat=.0004): return lambda P, p: kotak(P, p[:3] / 1000, Rk(arah(p[3], p[4]), arah(p[5], p[6])), h, bulat)
def b_pipih(p): n = arah(p[3], p[4]); R = Rk(n, arah(p[5], p[6])); return dict(pusat=p[:3] / 1000, sumbu=R[:, 1], atas=n)
def lembar(h, dy, sisi=0, t=.02, bulat=.0002):
    def f(P, p): R = Rk(arah(p[3], p[4]), arah(p[5], p[6])); return kotak(P, p[:3] / 1000 + R[:, 1] * dy / 1000 + R[:, 2] * sisi * t, R, np.array(h) + [0, 0, abs(sisi) * t], bulat)
    return f
POSE['kunci'] = dict(awal=awal((-1, -17, -7, 4, 17), [(42, 63, 28), (62, 80, 40), (78, 94, 48), (82, 96, 46)], (4, 0, -3, -6)), ulang=5, sdf=lembar(mm(11, 12, 1.1), 0, 1), sdf_jempol=lembar(mm(11, 12, 1.1), 0, -1), p0=[-39.4, 104, -30, 178.5, -4, 90, -12], rb=[14, 18, 18, 30, 30, 20, 25], pb=[.05, .05, .05, .1, .1, .3, .2], kontak=[('telunjuk_sisi2', 2, -.2), ('jempol3', 2, -.2)], bingkai=b_pipih, extra=lambda P, G, p: [temu(P, a, 'telapak', 1.5) for a in ('manisu', 'kelingkingu')] + rapatkan(P, 1, .008), tabrak=TBK, benda=dict(jenis='kunci'))
# kartu / foto dijepit bantalan; p = titik jepit (bukan pusat benda)
def ex_cubit(P, G, p): R = Rk(arah(p[3], p[4]), arah(p[5], p[6]))[:, :2]; a, b = P[PAD['jempol3']], P[PAD['telunjuk3']]; return [(.05, q) for q in (b - a) @ R * 1000] + [(.02, q) for q in ((a + b) / 2 - p[:3] / 1000) @ R * 1000]
_pc = dict(p0=[-18, 98, -64, 76, -21, -120, -68], rb=[20, 20, 20, 40, 35, 60, 21], pb=[.02, .02, .02, .05, .05, .1, .1], bingkai=b_pipih, extra=ex_cubit, ulang=4, keras=2.6)
POSE['kartu'] = dict(_pc, awal=awal((22, 10, -24, 0, 0), [(42, 42, 14), (40, 40, 14), (54, 50, 26), (58, 54, 28)], (0, 2, 0, -2)), sdf=lembar(mm(27, 43, .4), 33, -1), sdf_jempol=lembar(mm(27, 43, .4), 33, 1), kontak=[('telunjuk3', 2, 0), ('jempol3', 2, 0), ('tengah3', 1, 0)], benda=dict(jenis='kartu'))
POSE['cubit'] = dict(_pc, awal=awal((22, 10, -24, 0, 0), [(42, 42, 14), (28, 34, 14), (20, 32, 14), (14, 30, 14)], (0, 1, -2, -6)), sdf=lembar(mm(51, 70, .2), 62, -1), sdf_jempol=lembar(mm(51, 70, .2), 62, 1), kontak=[('telunjuk3', 2, 0), ('jempol3', 2, 0)], benda=dict(jenis='foto'))
# pena: p = titik jepit, sumbu ke ujung tulis
def pena(P, p): u = arah(p[3], p[4]); return silinder(P, p[:3] / 1000 - u * .040, u, .0045, .070)
def b_pena(p): u = arah(p[3], p[4]); return dict(pusat=p[:3] / 1000, sumbu=u, atas=kerangka(u, [0, 0, 1])[:, 2])
def ex_pena(P, G, p): u = arah(p[3], p[4]); q = P[PAD['pangkal_sisi']]; v = q - p[:3] / 1000; d = np.linalg.norm(v - v @ u * u) * 1000 - 4.5; u = arah(p[3], p[4]); return [(.012, d)] + [(.012, (P[PAD[a]] - p[:3] / 1000) @ u * 1000 - x) for a, x in (('telunjuk3', -1), ('jempol3', -7), ('tengah_sisi3', 1))]
POSE['jepit'] = dict(awal=awal((14, 0, -20, 18, 20), [(52, 40, 14), (58, 50, 22), (62, 60, 30), (62, 60, 30)], (2, 1, -1, -3)), sdf=pena, p0=[-30, 124, -52, 80, -60], rb=[20, 25, 25, 60, 28], pb=[.02] * 5, kontak=[('telunjuk3', 2), ('jempol3', 2), ('tengah_sisi3', 1.6)], ulang=9, goyang=8, keras=2., extra=ex_pena, bingkai=b_pena, benda=dict(jenis='pena'))
POSE['rokok'] = dict(awal=awal((8, 0, 0, 14, 18), [(16, 24, 10), (16, 26, 10), (30, 40, 18), (34, 42, 18)], (-3, 3, 0, -5)), sdf=lambda P, p: silinder(P, p[:3] / 1000 + arah(p[3], p[4]) * .022, arah(p[3], p[4]), .004, .042), p0=[-12, 152, -8, 0, 80], rb=[14, 18, 18, 180, 25], pb=[.02, .05, .05, .01, .1], kontak=[('telunjuk_ul3', 2), ('tengah_rd3', 2)], bingkai=b_pena, benda=dict(jenis='rokok'))
# korek: badan digenggam, puncak ke sisi jempol
def Rko(p): u = arah(p[3], p[4]); n = np.array([0, 0, 1.]); n = satuan(n - n @ u * u); R = np.stack([np.cross(u, n), u, n], 1); return R @ ry(np.radians(p[5]))
korek = lambda P, p: kotak(P, p[:3] / 1000, Rko(p), mm(12, 40, 6.5), .0062)
_k = awal((8, -4, -8, 24, 34), sama(56, 88, 50, (0, 1, 2, 0)), (1, 0, -1, -3)); _c = lekuk(_k, 21, 17)
POSE['korek'] = dict(awal=_k, sdf=korek, tahap=[.004, .002], keras=1.6, p0=[_c[0] + 4, _c[1], _c[2], 180 + _c[3], -_c[4], 0], rb=[12, 14, 14, 14, 14, 60], pb=[.05, .05, .05, .1, .1, .002], kontak=k_(R3, .8) + k_(R2, .8) + k_(R1, .5), extra=lambda P, G, p: [(.03, q) for q in (P[PAD['jempolu']] - (p[:3] / 1000 + arah(p[3], p[4]) * .042 + np.array([0, 0, -.001]))) * 1000], bingkai=lambda p: dict(pusat=p[:3] / 1000, sumbu=arah(p[3], p[4]), atas=Rko(p)[:, 2]), benda=dict(jenis='korek'), tabrak=TBK)
# ponsel: p = pusat, putar bidang, miring dua sumbu
def Rhp(p): a = np.radians(p[3]); n = rx(np.radians(p[4])) @ ry(np.radians(p[5])) @ np.array([0, 0, -1.]); return Rk(n, [-np.sin(a), np.cos(a), 0])
hp_sdf = lambda P, p: kotak(P, p[:3] / 1000, Rhp(p), mm(36.5, 78, 4.2), .0035)
b_hp = lambda p: dict(pusat=p[:3] / 1000, sumbu=Rhp(p)[:, 1], atas=Rhp(p)[:, 2])
def di_hp(P, p, pad): return ((P[PAD[pad]] - p[:3] / 1000) @ Rhp(p)) * 1000
def ex_hp(P, G, p): return [(.012, di_hp(P, p, a)[0] + 37) for a in ('tengah3', 'manis3', 'kelingking3')] + [(.010, di_hp(P, p, 'jempol3')[0] - 36.5), (.004, di_hp(P, p, 'telunjuk3')[0] + 34)]
POSE['hp'] = dict(awal=awal((-8, -12, -8, 14, 14), [(34, 34, 24), (40, 48, 30), (42, 54, 32), (44, 54, 32)], (3, 0, -2, -5)), sdf=hp_sdf, p0=[-10, 88, -36, 48, 0, 0], rb=[22, 22, 18, 20, 20, 20], pb=[.05, .05, .1, .2, .2, .2], ulang=5, kontak=k_(R3, 1) + [('jempol3', 1.2), ('tengah2', .4), ('manis2', .4), ('telunjuk1', .3), ('tel_kel', .2)], extra=ex_hp, bingkai=b_hp, benda=dict(jenis='hp'))
def ex_hp2(P, G, p): a = di_hp(P, p, 'jempol3'); return [(.012, a[0] - 12), (.012, a[1] + 10)] + [(.003, di_hp(P, p, q)[0] - x) for q, x in ()]
hp_jari = lambda P, p: kotak(P, p[:3] / 1000 + Rhp(p)[:, 2] * .04, Rhp(p), mm(36.5, 78, 44.2), .003)
hp_ibu = lambda P, p: kotak(P, p[:3] / 1000 - Rhp(p)[:, 2] * .015, Rhp(p), mm(36.5, 78, 19.2), .003)
POSE['hp_dua'] = dict(ulang=5, sdf_jempol=hp_ibu, awal=awal((-4, 4, -18, 14, 20), [(18, 26, 12), (20, 28, 14), (22, 30, 14), (24, 32, 16)], (3, 1, -1, -4)), sdf=hp_jari, p0=[-19, 129, -40, 42, -28, 0], rb=[30, 30, 25, 30, 40, 40], pb=[.03, .03, .03, .06, .03, .03], kontak=[('jempol3', 1.6), ('telunjuk3', 1), ('tengah3', 1), ('manis3', 1), ('kelingking3', .6), ('telunjuk2', .3), ('tengah2', .3), ('manis2', .3)], extra=ex_hp2, bingkai=b_hp, benda=dict(jenis='hp'))
# piring: cakram datar, jari menyangga dari bawah, jempol di bibir atas
def piring(P, p): u = rx(np.radians(p[3])) @ ry(np.radians(p[4])) @ np.array([0, 0, -1.]); return silinder(P, p[:3] / 1000, u, .105, .003, .002)
b_pir = lambda p: dict(pusat=p[:3] / 1000, sumbu=rx(np.radians(p[3])) @ ry(np.radians(p[4])) @ np.array([0, 0, -1.]), atas=np.array([0, 1., 0]))
piring_jari = lambda P, p: silinder(P, p[:3] / 1000 + b_pir(p)['sumbu'] * .05, b_pir(p)['sumbu'], .105, .053, .002)
piring_ibu = lambda P, p: silinder(P, p[:3] / 1000 - b_pir(p)['sumbu'] * .02, b_pir(p)['sumbu'], .105, .023, .002)
POSE['piring'] = dict(ulang=5, sdf_jempol=piring_ibu, awal=awal((-2, -8, -14, 16, 16), [(18, 12, 6), (20, 12, 6), (20, 14, 7), (18, 16, 8)], (7, 1, -5, -11)), sdf=piring_jari, p0=[8, 180, -28, -8, 0], rb=[14, 16, 14, 14, 12], pb=[.05, .05, .1, .1, .1], kontak=k_(R3, 1.2) + k_(R1, .2) + [('jempol3', 1.4)], extra=lambda P, G, p: [(.004, max(0, 12 - (105 - np.linalg.norm((P[PAD['jempol3']] - p[:3] / 1000)) * 1000)))], bingkai=b_pir, benda=dict(jenis='piring'))
POSE['tutup_mulut'] = dict(keras=2.2, awal=awal((6, -16, -6, 12, 14), [(20, 18, 8), (22, 20, 10), (24, 22, 10), (26, 22, 10)], (-1, 0, 0, 0)), sdf=lambda P, p: bola(P, p[:3] / 1000, .078), p0=[-4, 96, -98], rb=[12, 14, 14], pb=[.1, .1, .1], kontak=k_(R3, 1) + k_(R1, .2) + [('jempol3', .8), ('tel_kel', .4), ('tel_tumit', .4)], bingkai=lambda p: dict(pusat=p[:3] / 1000 + [0, 0, .078], sumbu=np.array([0, 0, -1.]), atas=np.array([-1., 0, 0])), benda=dict(jenis='wajah'), empuk=.0015)
def b_dus(p): R = rx(np.radians(p[2])); return dict(pusat=mm(0, p[0] + 100, p[1] - 100) + R @ mm(0, -100, 100), sumbu=R[:, 1], atas=-R[:, 2])
dus = lambda P, p: kotak(P, mm(0, p[0] + 100, p[1] - 100), rx(np.radians(p[2])), mm(160, 100, 100), .002)
POSE['angkat'] = dict(awal=awal((-10, 26, 6, 10, 10), sama(14, 12, 6, (0, 0, 0, 0)), (5, 1, -4, -8)), sdf=dus, p0=[70, -18, 0], rb=[10, 12, 10], pb=[.1, .1, .2], kontak=k_(R3, 1) + k_(R2, .6) + k_(R1, .4) + [('jempol3', 1)], bingkai=b_dus, benda=dict(jenis='dus'))
def bebas(n, G, P):
    T3 = lambda b: G[b][:3, 3]
    if n == 'telunjuk': y = satuan(G['telunjuk3'][:3, 1]); return dict(pusat=P[PAD['telunjuku']], sumbu=y, atas=G['telunjuk3'][:3, 2])
    if n == 'kepal': return dict(pusat=(T3('telunjuk1') + T3('tengah1')) / 2 + mm(0, 12, -4), sumbu=np.array([0, 1., 0]), atas=np.array([0, 0, 1.]))
    return dict(pusat=mm(0, 62, -22), sumbu=np.array([0, 0, -1.]), atas=np.array([0, 1., 0]))
def kerja(n):
    s = POSE[n]; t = time.time(); x, p, i = selesaikan(s); P, G = kulit(x); tt = s['bingkai'](p) if 'bingkai' in s else bebas(n, G, P); return n, x.tolist(), p.tolist(), {k: np.asarray(v).tolist() for k, v in tt.items()}, i, round(time.time() - t, 1)
if __name__ == '__main__':
    from multiprocessing import Pool; import os
    pil = sys.argv[1:] or list(POSE); f = 'data/pose.json'; H = json.load(open(f)) if os.path.exists(f) else {}
    with Pool(3) as pool:
        for n, x, p, t, i, dt in pool.imap_unordered(kerja, pil): H[n] = dict(x=x, p=p, titik=t); print(n, dt, 's', i, '\n   ', dict(zip(['jempol'] + JARI[1:], [np.round(x[:5]).astype(int).tolist()] + [np.round(x[5 + 4 * q:9 + 4 * q]).astype(int).tolist() for q in range(4)])), np.round(p, 1).tolist(), flush=True)
    json.dump({k: H[k] for k in POSE if k in H}, open(f, 'w'))
