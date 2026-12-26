"""Merakit satu tokoh menjadi GLB. python bangun.py id [id...] [--cepat]"""
import sys, time, os, pickle, hashlib, json
from kepala import *; from rangka import *; import kulit, mata, tubuh, glb, rambut as rb; from bangun0 import gabung; from tokoh import TOKOH; from pakaian2 import *; from PIL import Image
TUJU = K + 'godot/aset/orang/'; CEPAT = '--cepat' in sys.argv
def simpan_cache(nama, kunci, f):
    p = K + f'tmp/c_{nama}.pkl'; h = hashlib.md5(repr(kunci).encode()).hexdigest()
    if os.path.exists(p):
        try:
            a, b = pickle.load(open(p, 'rb'))
            if a == h: return b
        except Exception: pass
    b = f(); pickle.dump((h, b), open(p, 'wb')); return b
def kode(*m): return hash_kode(*m)
def badan(c): # tinggi badan dicari dengan bagi dua
    a, b = .3, .8
    for _ in range(14):
        t = (a + b) / 2; V = bentuk(dict(c['makro'], tinggi=t), c['wajah']); h = V[:NB, 1].max() - V[:NB, 1].min(); a, b = (t, b) if h < c['cm'] / 100 else (a, t)
    for k, w in diam(c).items(): V = V + .1 * w * target('expression/units/asian/' + k)
    return V
def diam(c): d = {'mouth-open': -.09, 'eye-left-closure': .16, 'eye-right-closure': .16}; d.update(c.get('diam', {})); return d
def ao_medan(V, F, arah=40, res=640):
    """Bayangan sekitar dari peta kedalaman banyak arah: f(P,N) -> 0..1"""
    rs = np.random.RandomState(1); g = (1 + 5 ** .5) / 2; i = np.arange(arah); y = 1 - (i + .5) / arah * 1.55; a = 2 * np.pi * i / g; D = np.stack([np.cos(a) * np.sqrt(1 - y * y), y, np.sin(a) * np.sqrt(1 - y * y)], 1); M = []; c = (V.max(0) + V.min(0)) / 2; s = res / (np.linalg.norm(V.max(0) - V.min(0)) * 1.02)
    for d in D:
        u = np.cross([0, 0, 1.] if abs(d[1]) > .9 else [0, 1., 0], d); u /= np.linalg.norm(u); w = np.cross(d, u); Q = V - c; P = np.stack([Q @ u * s + res / 2, Q @ w * s + res / 2, Q @ d], 1); M.append((d, u, w, gbr.raster(P[F], res, res)[2].astype(np.float32)))
    def f(P, N, eps=.006):
        o = np.zeros(len(P)); t = np.zeros(len(P)); q = P - c + N * eps * .7
        for d, u, w, z in M: nd_ = np.clip(N @ d, 0, 1) * (.6 + .4 * max(d[1], 0)); x = np.clip((q @ u * s + res / 2).astype(int), 0, res - 1); y = np.clip((q @ w * s + res / 2).astype(int), 0, res - 1); o += nd_ * (z[y, x] < q @ d + eps); t += nd_
        return np.clip(o / np.maximum(t, 1e-3), 0, 1)
    return f
def ao_peta(med, pt, halus=2.):
    from scipy import ndimage as nd
    a = np.zeros((pt.H, pt.H), np.float32); st = 3; m = np.zeros_like(pt.m); m[::st, ::st] = pt.m[::st, ::st]; a[m] = med(pt.Pm[m].astype(float), pt.Nm[m]); b, w = a[::st, ::st], m[::st, ::st].astype(np.float32); b = nd.gaussian_filter(b, halus) / np.maximum(nd.gaussian_filter(w, halus), 1e-3); H = pt.H; j, i = np.nonzero(pt.m); return nd.map_coordinates(b, [j / st, i / st], order=1, mode='nearest')
def pakaian_mentah(id, c, g, V, W): # sementara: baju MakeHuman apa adanya
    x = c.get('baju0', 'male_casualsuit04' if c['makro']['cowok'] else 'female_casualsuit01'); mm = Mhclo(f'clothes/{x}/{x}'); P = mm.pasang(V); Wp = mm.pindah(W); k = np.concatenate([mm.F.reshape(-1, 1), mm.FT.reshape(-1, 1)], 1); u, iv = np.unique(k, axis=0, return_inverse=True); f = iv.reshape(-1, 3); N = gbr.normal(P, mm.F); d = Image.open(S + f'clothes/{x}/{x}_diffuse.png').convert('RGB').resize((1024, 1024)); return [dict(P=P[u[:, 0]], N=N[u[:, 0]], UV=mm.UV[u[:, 1]], F=f, W=Wp[u[:, 0]], bahan=g.bahan(id + '_baju', d, kasar=.85))]
def bangun(id):
    t0 = time.time(); c = dict(TOKOH[id]); H = 1024 if CEPAT else 2048; V = badan(c); wan = c['makro']['cowok'] < .5; cc = {b: (lambda q: (q.min(0) + q.max(0)) / 2)(V[grup(f'helper-{b}-eye')]) for b in 'lr'}; r = Rangka(V, wan, cc); W = r.bobot(V); kp = Kepala(V, r, W, tutup_mata=diam(c)['eye-left-closure']); g = glb.Glb(); g.rangka(r, -V[:NB, 1].min() + r.p[0, 1] + c.get('sol', .012)); m = kulit.Muka(V, kp); rs = np.random.RandomState(c['biji'])
    hr = None
    if 'rambut' in c:
        b = rb.Batok(kp, m); hr = rb.gaya(b, c, rs); w = np.zeros(r.n); w[r.ix['Head']] = 1; hr['W'] = np.tile(w, (len(hr['P']), 1)); y = hr['P'][:, 1]; lw = kulit.hl(r.p[r.ix['Neck'], 1] + .06, r.p[r.ix['Neck'], 1] - .03, y)[:, None] * (.75 if c['rambut']['gaya'] in ('bob_kupluk', 'ikal_ikat') else 0); wl = np.zeros(r.n); wl[r.ix['Neck']] = .5; wl[r.ix['Spine2']] = .5; hr['W'] = hr['W'] * (1 - lw) + wl * lw
    Tb = segitiga(F[(F < NB).all(1)]); Vo, Fo = V, Tb; kp.muka = m; ada = id in BUSANA and '--polos' not in sys.argv
    if ada:
        u, L = simulasikan(id, c, kp, wan)
        for l in L: Fo = np.concatenate([Fo, l['rn']['F'] + len(Vo)]); Vo = np.concatenate([Vo, l['rn']['V']])
        kb = V, Tb; medk = ao_medan(Vo, Fo)
    if hr is not None: k = len(V); Vo2 = np.concatenate([V, hr['P']]); Fo2 = np.concatenate([Tb, hr['F'][::2] + k])
    med = ao_medan(Vo2, Fo2) if hr is not None else ao_medan(V, Tb); medb = ao_medan(V, Tb)
    if hr is not None: a = med(hr['P'], hr['N'], .004); hr['AO'] = a
    c['ao'] = lambda pt: ao_peta(med, pt) ** 1.1
    kunci = [{k: v for k, v in c.items() if k not in ('ao', '_ikat')}, H, kode('kulit', 'kepala', 'derau', 'mh', 'rambut')]; w, n, o = simpan_cache(id + '_kepala', kunci, lambda: kulit.kepala(kp, c, H=H)[:3]); bk = g.bahan(id + '_kepala', w, n, o); w, n, o = simpan_cache(id + '_mata', [c['biji'], c.get('mata_merah'), kode('mata')], lambda: mata.atlas(c)); bm = g.bahan(id + '_mata', w, n, o); bb = g.bahan(id + '_bulu', mata.atlas_bulu(c), alfa='BLEND', dua=True, kasar=.7)
    bT = np.ones(len(kp.T), bool)
    if ada and any(l['nama'] == 'bergo' for l in L): bT = ~tertutup(dict(V=kp.V, F=kp.T), [l for l in L if l['nama'] == 'bergo'], .045); print('kepala tertutup', (~bT).sum())
    g.jala('Kepala', [kp.bagian(kp.T[bT], kp.uv[bT], bk)] + gabung(mata.bagian_mata(kp, bm)) + gabung(mata.bagian_bulu(kp, c, bb)), BENTUK)
    T, U, Kx = tubuh.pilih(V, r, W, c.get('lengan', .8), c.get('betis', 0), c.get('kaki', False)); uv, ki = tubuh.susun(V, T, U, Kx); c['ao'] = lambda pt: ao_peta(medb, pt); w, n, o = simpan_cache(id + '_kulit', [kunci, kode('tubuh')], lambda: tubuh.tekstur(kp, c, T, U, Kx, uv, ki)[:3]); B = [tubuh.bagian(kp, T, uv, g.bahan(id + '_kulit', w, n, o))]
    if ada:
        q = ringankan(id + '_kulit', V, T, uv, W, tri_kulit(c)); q0 = dict(rn=q, nama='kulit'); Lk = [l for l in L if not l.get('lepas')]; dorong([q0] + Lk, hanya=1); q = q0['rn']; la = q['W'][:, [i for n, i in r.ix.items() if any(z in n for z in ('UpperArm', 'Forearm', 'Hand', 'Finger'))]].sum(1)[q['F']].max(1) > .3; bg = ~np.where(la, tertutup(q, Lk, .055, .045), tertutup(q, Lk, .055, .16)); print('kulit tertutup', (~bg).sum()); d = sudut_unik(q['V'], q['F'][bg], q['U'][bg], q['W']); d['bahan'] = B[0]['bahan']; B = [d] + bagian_busana(id, u, L, g, medk, CEPAT)
        if 'sepatu' in c: k, q = sepatu_ringan(id, kp, c); w, n, o = cache(id + '_sepatu', [c['sepatu'], kode('pakaian')], lambda: cat_sepatu(k, c['sepatu'])); d = sudut_unik(q['V'], q['F'], q['U'], q['W']); d['bahan'] = g.bahan(id + '_sepatu', w, n, o); B.append(d)
        g.jala('Badan', B + tambahan2(id, c, u, L, kp, m, g))
    else: g.jala('Badan', B + pakaian_mentah(id, c, g, V, W))
    if hr is not None: w, n, o = simpan_cache(id + '_rambut', [c['biji'], c['rambut'], c.get('rambut_warna'), kode('rambut')], lambda: rb.atlas(c)); hr['bahan'] = g.bahan(id + '_rambut', w, n, o, alfa='MASK', dua=True, potong=.38); g.jala('Rambut', [hr])
    os.makedirs(TUJU + id, exist_ok=True); g.tulis(TUJU + id + '/model.glb'); s = sum(g.j['accessors'][p['indices']]['count'] // 3 for q in g.j['meshes'] for p in q['primitives']); print(id, 'selesai', round(time.time() - t0), 'dtk, segitiga', s, 'rambut', 0 if hr is None else len(hr['F']), 'MB', round(os.path.getsize(TUJU + id + '/model.glb') / 1e6, 1), flush=True)
if __name__ == '__main__':
    for i in [a for a in sys.argv[1:] if a[0] != '-'] or list(TOKOH): bangun(i)
