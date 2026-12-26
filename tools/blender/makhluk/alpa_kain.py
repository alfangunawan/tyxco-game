"""Tahap 2: kain tiap varian dalam pose ikat, versi rendah (jadi jala game) dan versi rapat (disimulasikan) -> tmp/alpa_<v>_kain.npz"""
import numpy as np, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import subdiv as sd
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from alpa_dasar import VAR
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
BAHAN = dict(hoodie=dict(mass=.42, tarik=22, tekuk=1.6, susut=-.055), kemeja=dict(mass=.24, tarik=18, tekuk=.45, susut=-.040), kaus=dict(mass=.22, tarik=14, tekuk=.25, susut=-.035), tunik=dict(mass=.24, tarik=14, tekuk=.30, susut=-.040), jin=dict(mass=.50, tarik=40, tekuk=5., susut=-.025), kerudung=dict(mass=.20, tarik=10, tekuk=.10, susut=-.03), tudung=dict(mass=.42, tarik=22, tekuk=2.2, susut=-.03), rambut=dict(mass=.16, tarik=30, tekuk=1.2, susut=0.))
def cincin(D, jenis, na, nv):
    """Kisi (nv+1, na) dari tepi bukaan muka ke keliman; cincin elips yang bidangnya rebah makin ke belakang."""
    N = list(D['nama']); O = D['pangkal']; kp = O[N.index('kepala')]; lh = O[N.index('neck_01')]; B = D['badan_V'][:13380]; W = D['badan_W'][:13380]; h = B[W[:, N.index('kepala')] > .6]; pc = h[:, 2].max(); zc = pc - .115; yd = h[:, 1].min(); yb = h[:, 1].max(); yt = (yd + yb) / 2; bh = O[N.index('upperarm_l')]
    #        v     cy         cz              miring  setengah lebar, setengah tinggi
    if jenis == 'kerudung': G = [(0, yd + .050, zc - .012, 4, .066, .097), (.12, yd + .062, zc - .006, 8, .084, .123), (.28, yt, zc - .006, 26, .094, .134), (.46, yt + .045, zc - .050, 52, .097, .136), (.62, lh[1] + .010, lh[2] + .035, 78, .105, .115), (.78, lh[1] - .012, lh[2] - .030, 88, .185, .165), (1., lh[1] - .030, lh[2] - .235, 90, .262, .225)]
    else: G = [(0, yd + .020, zc - .010, -6, .092, .138), (.14, yd + .040, zc - .005, 0, .106, .148), (.36, yt + .005, zc - .008, 18, .116, .150), (.60, yt + .060, zc - .050, 46, .116, .150), (.80, lh[1] + .015, lh[2] + .035, 74, .100, .112), (1., lh[1] + .006, lh[2] - .012, 84, .098, .092)]
    G = np.array(G); v = np.linspace(0, 1, nv + 1); q = PchipInterpolator(G[:, 0], G[:, 1:])(v); a = np.linspace(0, 2 * np.pi, na, endpoint=False) - np.pi / 2; t = np.radians(q[:, 2])[:, None]; c, s = np.cos(a)[None], np.sin(a)[None]
    P = np.stack([c * q[:, 3:4], q[:, :1] + s * q[:, 4:5] * np.sin(t), q[:, 1:2] + s * q[:, 4:5] * np.cos(t)], -1)
    if jenis == 'tudung': P[..., 2] += .020 * np.exp(-(((a + np.pi) % (2 * np.pi) - np.pi - np.pi / 2) / .35) ** 2)[None] * (1 - v[:, None]) # puncak tudung
    i = np.arange((nv + 1) * na).reshape(nv + 1, na); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); ii = np.arange((nv + 1) * (na + 1)).reshape(nv + 1, na + 1); FT = np.stack([ii[:-1, :-1], ii[:-1, 1:], ii[1:, 1:], ii[1:, :-1]], -1).reshape(-1, 4); VT = np.stack(np.meshgrid(np.linspace(0, 1, na + 1), v), -1).reshape(-1, 2)
    return P.reshape(-1, 3), F, VT, FT, np.repeat(v, na), np.tile(a, nv + 1)
def buat(k):
    c = VAR[k]; D = dict(np.load(K + f'tmp/alpa_{k}_dasar.npz')); N = list(D['nama']); O = D['pangkal']; B = D['badan_V'][:13380]; WB = D['badan_W'][:13380]; pohon = cKDTree(B); E = dict(nama=[]); leh = O[N.index('neck_01')]; pg = O[N.index('spine_01')][2]
    def tulis(n, bahan, V, F, VT, FT, W, pin, tingkat=2, licin=True):
        Vh, Fh, Wh, Ph, FTh, VTh = V, F, W, pin[:, None], FT, VT
        Vm, Fm, Wm, Pm = V, F, W, pin[:, None]
        if tingkat: Wm = sd.bobot(W, F); Pm = sd.bobot(Pm, F); Vm, Fm = sd.halus(V, F, licin)
        E.update({f'{n}_Vm': Vm, f'{n}_Fm': Fm, f'{n}_Wm': Wm / (Wm.sum(1, keepdims=True) + 1e-9), f'{n}_pinm': Pm[:, 0]})
        for i in range(tingkat): Wh = sd.bobot(Wh, Fh); Ph = sd.bobot(Ph, Fh); VTh, FTh2 = sd.halus(VTh, FTh, False); Vh, Fh = sd.halus(Vh, Fh, licin); FTh = FTh2
        Wh /= Wh.sum(1, keepdims=True) + 1e-9; E['nama'].append(n); E.update({f'{n}_{a}': b for a, b in dict(V=V, F=F, VT=VT, FT=FT, W=W, pin=pin, Vh=Vh, Fh=Fh, VTh=VTh, FTh=FTh, Wh=Wh, pinh=Ph[:, 0], bahan=np.array([BAHAN[bahan][q] for q in ('mass', 'tarik', 'tekuk', 'susut')])).items()}); print(k, n, 'muka', len(F), 'rapat', len(Vh))
    V, F, W = D['atas_V'].copy(), D['atas_F'], D['atas_W']; Nn = sd.normal(V, F); kerah = sm(V[:, 2], leh[2] - .045, leh[2] - .010) * (np.hypot(V[:, 0], V[:, 1] - leh[1]) < .13); lengan = W[:, [N.index(q + s) for q in ('lowerarm', 'hand', 'upperarm') for s in ('_l', '_r')]].sum(1); V += Nn * (c['longgar'] * (1 - kerah) * (.55 + .45 * (1 - lengan)))[:, None]
    zb = V[:, 2].min()
    if k in 'abc': # keliman bawah sedikit diturunkan
        t = sm(-V[:, 2], -(zb + .12), -zb); V[:, 2] -= t * (.075 if k == 'c' else .035)
    if k == 'd': # tunik panjang sampai tengah paha, melebar ke bawah
        t = np.clip((pg + .02 - V[:, 2]) / (pg + .02 - zb), 0, 1) * (lengan < .3); turun = zb - .60; V[:, 2] -= t * turun; m = 1 + .24 * t ** 1.3; V[:, 0] *= m; V[:, 1] = (V[:, 1] - O[N.index('pelvis')][1]) * m + O[N.index('pelvis')][1]
    tulis('atas', dict(a='hoodie', b='kemeja', c='kaus', d='tunik')[k], V, F, D['atas_VT'], D['atas_FT'], W, kerah * .85)
    V, F, W = D['bawah_V'].copy(), D['bawah_F'], D['bawah_W']; pin = sm(V[:, 2], V[:, 2].max() - .17, V[:, 2].max() - .08); V += sd.normal(V, F) * (.004 + .010 * sm(-V[:, 2], -.75, -.45))[:, None] * (1 - pin)[:, None]; tulis('bawah', 'jin', V, F, D['bawah_VT'], D['bawah_FT'], W, pin)
    if k in 'ad':
        jenis = 'tudung' if k == 'a' else 'kerudung'; P, F, VT, FT, v, a = cincin(D, jenis, 40 if k == 'a' else 48, 14 if k == 'a' else 22); d, i = pohon.query(P, k=8); w = 1 / (d + .01); W = (WB[i] * w[..., None]).sum(1); ikep = np.zeros(len(N)); ikep[N.index('kepala')] = 1; t = sm(-v, -.62 if k == 'd' else -.72, -.40)[:, None]; W = W / W.sum(1, keepdims=True); W = W * (1 - t) + ikep * t; W[:, [j for j, n in enumerate(N) if n.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'thumb', 'index')]] *= .3; W /= W.sum(1, keepdims=True)
        if k == 'a': pin = np.maximum(sm(v, .88, 1.) * 1., .55 * (1 - sm(v, .0, .10)))
        else: pin = np.maximum(.75 * (1 - sm(v, .02, .14)), .80 * np.exp(-((v - .42) / .10) ** 2) * sm(-np.sin(a), .80, .98)); pin = np.maximum(pin, .85 * (1 - sm(v, .26, .40))) # tepi muka dan peniti di bawah dagu
        tulis(jenis, jenis, P, F, VT, FT, W, pin)
    if k == 'c': V, F, W = D['rambut_V'], D['rambut_F'], D['rambut_W']; zk = O[N.index('kepala')][2]; pin = sm(V[:, 2], zk + .055, zk + .115); tulis('rambut', 'rambut', V, F, D['rambut_VT'], D['rambut_FT'], W, pin, 0)
    E['nama'] = np.array(E['nama']); np.savez_compressed(K + f'tmp/alpa_{k}_kain.npz', **E); return D, E
if __name__ == '__main__':
    import intip; L = []
    for k in (sys.argv[1] if len(sys.argv) > 1 else 'abcd'):
        D, E = buat(k); W_ = dict(atas=(.45, .5, .6), bawah=(.3, .35, .5), tudung=(.4, .45, .55), kerudung=(.7, .66, .6), rambut=(.13, .11, .1)); L.append([(D['badan_V'], D['badan_F'], (.75, .6, .5)), (D['sepatu_V'], D['sepatu_F'], (.4, .3, .25))] + [(E[n + '_Vh'], E[n + '_Fh'], W_[n]) for n in E['nama']])
    intip.gambar(L, [0, 35, 90, 180], K + 'tmp/kain0.jpg', uk=(420, 640), pusat=(0, 0, .87), tinggi=1.85)
