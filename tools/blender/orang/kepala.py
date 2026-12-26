"""Geometri kepala: kulit kepala+leher (UV baru), mata, alis/bulu mata, mulut, blendshape, bobot rahang."""
import numpy as np
from mh import *; import gbr; from pakaian_mh import *
BENTUK = ('kedip', 'mulut', 'senyum', 'takut', 'sedih')
_F = np.where((F < NB).all(1))[0]
def _pulau():
    ind = np.arange(len(VT))
    def c(i):
        while ind[i] != i: ind[i] = ind[ind[i]]; i = ind[i]
        return i
    for f in FT[_F]:
        a = c(f[0])
        for x in f[1:]: ind[c(x)] = a
    return np.array([c(f[0]) for f in FT[_F]])
_p = _pulau(); _uv = VT[FT[_F]].mean(1); _u, _c = np.unique(_p, return_counts=True)
def _isl(x, y): return _p == _p[np.argmin(np.abs(_uv - [x, y]).sum(1))]
KEP, MUL, MTL, MTR, TOR = _isl(.85, .4835), _isl(.84, .07), _isl(.12, .59), _isl(.045, .59), _isl(.38, .6)
TANGAN = _isl(.66, .1) | _isl(.45, .1); KAKI = _isl(.28, .09) | _isl(.1, .09)
def ts(q): return _F[q] # indeks sisi asal
def warp_uv(uv):
    t = (uv[..., 1] - .4835) / .3345; x = .5 + .492 * (1.35 * t - .35 * t ** 3); s = (uv[..., 0] - .641) / .353; y = np.where(s < .4, .7 * s, .28 + 1.2 * (s - .4)); return np.stack([x, .008 + .81 * y], -1)
def sudut_tri(q): # per-sudut: (titik, uv lama) untuk segitiga
    a, b = F[q], FT[q]; return np.concatenate([a[:, [0, 1, 2]], a[:, [0, 2, 3]]]), np.concatenate([b[:, [0, 1, 2]], b[:, [0, 2, 3]]])
def leher_uv(V, T):
    """UV silinder untuk sisi leher: strip bawah atlas."""
    c = sendi(V, 'neck'); P = V[T]; a = np.arctan2(P[..., 0], P[..., 2] - c[2] + .012); m = np.arctan2(np.sin(a).mean(1), np.cos(a).mean(1))[:, None]; a = m + np.arctan2(np.sin(a - m), np.cos(a - m)); return a
class Kepala:
    def __init__(s, V, rg, W, dada=.045, tutup_mata=.16):
        s.tutup_mata = tutup_mata; s.V, s.rg = V, rg; s.nk = sendi(V, 'neck'); T, U = sudut_tri(ts(KEP)); uvb = warp_uv(VT[U])
        TT, UT = sudut_tri(ts(TOR)); P = V[TT]; y = P[..., 1]; m = (y.max(1) > s.nk[1] - dada) & (np.abs(P[..., 0]).max(1) < .125) ; TT, UT = TT[m], UT[m]
        a = leher_uv(V, TT); yy = V[TT][..., 1]; at, ba = yy.max(), yy.min(); ul = np.stack([.5 + a / (2 * np.pi) * .985, .835 + .16 * (at - yy) / (at - ba)], -1)
        s.T = np.concatenate([T, TT]); s.uv = np.concatenate([uvb, ul]); s.uvl = np.concatenate([VT[U], VT[UT]]) # uv lama (v ke atas)
        s.leher = np.r_[np.zeros(len(T), bool), np.ones(len(TT), bool)]; s.W = W.copy(); s.morf(); s.rahang(); s.N = gbr.normal(V, segitiga(F[_F]))
        s.NM = {b: gbr.normal(V + s.M[b], segitiga(F[_F])) - s.N for b in BENTUK}
    def las(s, T, uv): # satukan sudut yang sama -> titik ekspor
        k = np.concatenate([T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 1e5).astype(int)], 1); u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return u[:, 0].astype(int), uv.reshape(-1, 2)[i], inv.reshape(-1, 3)
    def bagian(s, T, uv, bahan):
        v, u, f = s.las(T, uv); return dict(P=s.V[v], N=s.N[v], UV=u, F=f, W=s.W[v], bahan=bahan, M={b: s.M[b][v] for b in BENTUK}, MN={b: s.NM[b][v] for b in BENTUK}, v=v)
    def morf(s, ras='asian'):
        e = lambda k, w=1.: .1 * w * target(f'expression/units/{ras}/{k}'); lr = lambda k, w=1.: e(k.replace('*', 'left'), w) + e(k.replace('*', 'right'), w); M = {}
        tm = getattr(s, 'tutup_mata', .16); M['kedip'] = lr('eye-*-closure', 1 - tm)
        M['mulut'] = e('mouth-open', .85) + e('mouth-part-later', .15)
        M['senyum'] = e('mouth-corner-puller', .75) + lr('eye-*-slit', .25) + lr('nose-*-elevation', .12)
        M['takut'] = lr('eyebrows-*-inner-up', .8) + lr('eyebrows-*-up', .5) + lr('eye-*-opened-up', .8) + e('mouth-open', .16) + e('mouth-retraction', .4) + e('neck-platysma', .35) + lr('nose-*-dilatation', .5)
        M['sedih'] = lr('eyebrows-*-inner-up', .9) + lr('eyebrows-*-down', .2) + lr('eye-*-slit', .35) + e('mouth-depression', .6) + e('mouth-elevation', .25)
        s.M = M
    def rahang(s):
        """Bobot MJaw dari target mulut terbuka: perbandingan perpindahan target dengan perpindahan putaran rahang."""
        d = .1 * target(f'expression/units/asian/mouth-open'); i = s.rg.ix['MJaw']; h = s.rg.ix['Head']; pv = s.rg.p[i]; b = _F; ix = np.unique(F[b]); P = s.V[ix] - pv; dagu = ix[np.argmax(-d[ix][:, 1])]; q = s.V[dagu] - pv; e = d[dagu]
        s.sudut = np.arctan2(np.hypot(e[1], e[2]), np.hypot(q[1], q[2])); r = np.hypot(P[:, 1], P[:, 2]) * s.sudut; w = np.zeros(len(s.V)); w[ix] = np.clip(np.linalg.norm(d[ix], axis=1) / np.maximum(r, 1e-4), 0, 1); w[ix] *= (s.V[ix][:, 2] > pv[2] - .03)
        # haluskan di permukaan
        E = np.concatenate([F[b][:, [k, (k + 1) % 4]] for k in range(4)]); 
        for _ in range(3):
            a = np.zeros(len(w)); c = np.zeros(len(w)); np.add.at(a, E[:, 0], w[E[:, 1]]); np.add.at(c, E[:, 0], 1); np.add.at(a, E[:, 1], w[E[:, 0]]); np.add.at(c, E[:, 1], 1); w = np.where(c > 0, .5 * w + .5 * a / np.maximum(c, 1), w)
        # bibir bawah penuh, atas nol: tajam di garis bibir
        s.wr = w; hd = s.W[:, h].copy(); s.W[:, i] = hd * w; s.W[:, h] = hd * (1 - w)
