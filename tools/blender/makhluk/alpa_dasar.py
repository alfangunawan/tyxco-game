"""Tahap 1 murid alpa: tubuh dasar MakeHuman (CC0) per varian, baju yang dipaskan, rangka, pose. -> tmp/alpa_<v>_dasar.npz
Tulang memakai rangka game_engine; `head` dinamai ulang `kepala`. Koordinat blender (Z atas, muka -Y), telapak kaki (dengan sol) di z=0."""
import numpy as np, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh
from scipy.spatial.transform import Rotation as Ro
S = 'D:/CLAUDE-CODE/tyxco-game/.tools/mpfb/data/sistem/'; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '')
VAR = dict(
    a=dict(jk='male', atas='male_casualsuit02', bawah='male_casualsuit02', sepatu='shoes01', rambut=None, tinggi=1.71, longgar=.020, berat='minweight', t={'head/head-oval': .5, 'neck/measure-neck-circ-decr': .4}),
    b=dict(jk='male', atas='male_casualsuit03', bawah='male_casualsuit03', sepatu='shoes01', rambut='short02', tinggi=1.67, longgar=.006, berat='averageweight', t={'head/head-square': .4, 'neck/measure-neck-circ-decr': .2}),
    c=dict(jk='female', atas='female_casualsuit01', bawah='female_casualsuit01', sepatu='shoes01', rambut='long01', tinggi=1.58, longgar=.009, berat='minweight', t={'head/head-oval': .6, 'neck/measure-neck-height-incr': .3}),
    d=dict(jk='female', atas='male_casualsuit02', bawah='female_casualsuit01', sepatu='shoes01', rambut=None, tinggi=1.55, longgar=.024, berat='averageweight', t={'head/head-round': .4}))
V0, VT, F, FT, GR = mh.dasar(); NB, WB = mh.bobot(len(V0)); NB = ['kepala' if n == 'head' else n for n in NB]
def tubuh(c):
    b, u = c['jk'], 'macrodetails/'; return mh.pakai(V0, {u + f'asian-{b}-young': 1., u + f"universal-{b}-young-averagemuscle-averageweight": .45, u + f"universal-{b}-young-averagemuscle-{c['berat']}": .55, **c['t']})
def obj(f):
    v, vt, f_, ft = [], [], [], []
    for b in open(f):
        a = b.split()
        if not a: continue
        if a[0] == 'v': v.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': vt.append([float(x) for x in a[1:3]])
        elif a[0] == 'f': q = [x.split('/') for x in a[1:]]; q = q if len(q) == 4 else q + [q[2]]; f_.append([int(x[0]) - 1 for x in q]); ft.append([int(x[1]) - 1 for x in q])
    return np.array(v), np.array(vt), np.array(f_), np.array(ft)
def pakaian(jenis, nama, v):
    """Pasang aset .mhclo ke tubuh v (satuan MakeHuman). Kembali (titik, UV, muka, muka UV, bobot)."""
    d = S + f'{jenis}/{nama}/'; sk = {}; R = []; baca = False; NV = sum(b.startswith('v ') for b in open(d + nama + '.obj'))
    for b in open(d + nama + '.mhclo'):
        a = b.split()
        if not a or a[0][0] == '#': continue
        if a[0] in ('x_scale', 'y_scale', 'z_scale'): sk[a[0][0]] = abs(v[int(a[1])]['xyz'.index(a[0][0])] - v[int(a[2])]['xyz'.index(a[0][0])]) / float(a[3])
        elif a[0] == 'verts': baca = True
        elif baca and (a[0].lstrip('-').isdigit()):
            R.append([float(x) for x in a] if len(a) == 9 else [float(a[0])] * 3 + [1, 0, 0, 0, 0, 0])
            if len(R) == NV: break
        elif a[0] == 'delete_verts': break
    R = np.array(R); i = R[:, :3].astype(int); w = R[:, 3:6]; o = R[:, 6:] * np.array([sk.get(q, 1.) for q in 'xyz']); P = (v[i] * w[..., None]).sum(1) + o; W = (WB[i] * w[..., None]).sum(1); _, vt, f, ft = obj(d + nama + '.obj'); W = np.clip(W, 0, None); W /= W.sum(1, keepdims=True) + 1e-9; return P, vt, f, ft, W
def bagian(f, n): # pulau terhubung
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]]]); return connected_components(coo_matrix((np.ones(len(e)), e.T), (n, n)), directed=False)[1]
def buat(k):
    c = VAR[k]; v = tubuh(c); lantai = 0; D = {}; B = mh.ke_blender(v); T = mh.tulang(B); sp = pakaian('clothes', c['sepatu'], v); P = mh.ke_blender(sp[0]); tg = B[:13380, 2].max() - P[:, 2].min(); sk = c['tinggi'] / tg; z0 = P[:, 2].min(); X = lambda q: (q - [0, 0, z0]) * sk
    D['skala'] = sk; D['nama'] = np.array(['akar'] + [n if n != 'head' else 'kepala' for n in T if n != 'Root']); g = lambda n: 'akar' if n == 'Root' or n is None else 'kepala' if n == 'head' else n
    D['pangkal'] = np.array([[0, 0, 0]] + [X(T[n][0]) for n in T if n != 'Root']); D['ujung'] = np.array([[0, 0, .1]] + [X(T[n][1]) for n in T if n != 'Root']); D['induk'] = np.array([''] + [g(T[n][2]) for n in T if n != 'Root']); NM = list(D['nama']); ix = [NM.index('akar' if n == 'Root' else n) for n in NB]
    def bob(W): R = np.zeros((len(W), len(NM))); R[:, ix] = W; return R
    kul = (GR == 'body'); D['badan_V'] = X(B); D['badan_F'] = F[kul]; D['badan_FT'] = FT[kul]; D['badan_VT'] = VT; D['badan_W'] = bob(WB)
    def simpan(n, q, pilih=None):
        P, vt, f, ft, W = q; m = np.ones(len(f), bool) if pilih is None else pilih[f].all(1); u, i = np.unique(f[m], return_inverse=True); ut, it = np.unique(ft[m], return_inverse=True); D[n + '_V'] = X(mh.ke_blender(P))[u]; D[n + '_F'] = i.reshape(-1, 4); D[n + '_VT'] = vt[ut]; D[n + '_FT'] = it.reshape(-1, 4); D[n + '_W'] = bob(W)[u]
    def belah(nama): # pisahkan atasan dan celana menurut pulau
        q = pakaian('clothes', nama, v); L = bagian(q[2], len(q[0])); y = np.array([q[0][L == l][:, 1].mean() for l in range(L.max() + 1)]); n = np.bincount(L); z = [(l, n[l], round(y[l], 2), round(np.ptp(q[0][L == l][:, 1]), 2)) for l in range(len(n))]; return q, L, z
    q, L, z = belah(c['atas']); print(k, 'atas', z); at = np.array([x[2] for x in z]); D_ = dict(q=q, L=L, z=z); simpan('atas', q, np.isin(L, [x[0] for x in z if x[2] > 1.0]))
    q, L, z = belah(c['bawah']); print(k, 'bawah', z); simpan('bawah', q, np.isin(L, [x[0] for x in z if x[2] <= 1.0])); simpan('sepatu', sp)
    if c['rambut']: simpan('rambut', pakaian('hair', c['rambut'], v))
    np.savez_compressed(K + f'tmp/alpa_{k}_dasar.npz', **D); print(k, 'skala', round(sk, 3), {n[:-2]: len(D[n]) for n in D if n.endswith('_F')}, 'kepala', D['pangkal'][NM.index('kepala')].round(3)); return D
if __name__ == '__main__':
    for k in (sys.argv[1] if len(sys.argv) > 1 else 'abcd'): buat(k)
