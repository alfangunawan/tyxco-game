"""Tahap 6: menyatukan satu murid alpa: kemas UV, panggang normal, lukis warna pudar, tulis GLB (rangka, klip pose, blendshape kain per pose).
python alpa_rakit.py <v> -> game/aset/makhluk/alpa_<v>.glb"""
import numpy as np, os, sys, gc; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import subdiv as sd, glb, json, io, struct
from raster import segi, isi, tri
from derau import Derau
from pose_alpa import POSE, lbs, lbs_balik
from alpa_kepala import CIRI, mix, sm
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates, distance_transform_edt, gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); MH = 'D:/CLAUDE-CODE/tyxco-game/.tools/mpfb/data/sistem/'; DASAR_POSE, TEKS_POSE = 'berdiri', 'duduk_tunduk'; srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055); lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
WARNA = dict(a=dict(atas=(.33, .235, .225), bawah=(.27, .30, .34), tudung=(.33, .235, .225), sepatu=(.17, .165, .165)), b=dict(atas=(.42, .45, .44), bawah=(.22, .215, .20), sepatu=(.16, .125, .10)), c=dict(atas=(.47, .40, .27), bawah=(.30, .335, .38), sepatu=(.42, .40, .37)), d=dict(atas=(.235, .31, .30), bawah=(.20, .20, .215), kerudung=(.52, .455, .41), sepatu=(.19, .17, .16)))
SUMBER = dict(a=('male_casualsuit02',) * 2, b=('male_casualsuit03',) * 2, c=('female_casualsuit01',) * 2, d=('male_casualsuit02', 'female_casualsuit01'))
def pulau(FT, n): e = np.concatenate([FT[:, [i, (i + 1) % FT.shape[1]]] for i in range(FT.shape[1])]); return connected_components(coo_matrix((np.ones(len(e)), e.T), (n, n)), directed=False)[1]
def kemas(kotak, W, H, pad): # kotak (n,2) ukuran pada skala 1 -> skala, letak
    o = np.argsort(-kotak[:, 1])
    def coba(s):
        x = y = pad; t = 0; L = np.zeros((len(kotak), 2)); baris = []
        for i in o:
            w, h = kotak[i] * s + pad
            for b in baris: # isi sisa rak lama
                if b[0] + w <= W and h <= b[2]: L[i] = b[0], b[1]; b[0] += w; break
            else:
                if w + pad > W or y + t + h > H: return None
                y += t; t = h; L[i] = pad, y; baris.append([pad + w, y, h])
        return L
    a, b = 1., 20000.
    for _ in range(40): m = (a * b) ** .5; a, b = (m, b) if coba(m) is not None else (a, m)
    return a, coba(a)
class Bagian: pass
def bagian(nama, V, F, UVc, W, Vh, Fh, UVh, prio, FT0=None, VT0=None, FL=None):
    """V rendah (ruang ikat dasar), F (T,3), UVc (T,3,2) lama; hi: Fh segi empat, UVh (Q,4,2); FL label pulau per muka asal."""
    b = Bagian(); b.nama, b.V, b.F, b.UVc, b.W, b.Vh, b.Fh, b.UVh, b.prio, b.D = nama, V, F, UVc, W, Vh, Fh, UVh, prio, {}; return b
REDUP = .83 # albedo kulit: senter dari dekat tidak membakar goresan
def halus_n(N, F, kali):
    from scipy.sparse import coo_matrix
    i, j = F[:, [0, 1, 2]].ravel(), F[:, [1, 2, 0]].ravel(); A = coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(len(N),) * 2).tocsr()
    for _ in range(kali): N = N + .5 * (A @ N); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
    return N
def bobot_leher(V, F, W, N, z0, Nr, Tg): # leher: tanpa bobot lengan, dan bobot antar titik dihaluskan supaya kulit tidak menjadi duri saat berpose
    from scipy.sparse import coo_matrix
    W = W.astype(np.float64).copy(); ln = [j for j, n in enumerate(N) if n.split('_')[0] in ('upperarm', 'lowerarm', 'hand')]; W[:, ln] = 0; W /= W.sum(1, keepdims=True) + 1e-9
    _, u, inv = np.unique(np.round(V * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); F_ = inv[F]; i = np.concatenate([F_[:, a] for a in range(4)]); j = np.concatenate([F_[:, (a + 1) % 4] for a in range(4)]); q = i != j; i, j = i[q], j[q]
    A = coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(len(u),) * 2).tocsr(); d = np.maximum(np.asarray(A.sum(1)), 1); X = W[u]; m = np.clip((z0 + .10 - V[u][:, 2:3]) / .05, 0, 1)
    for _ in range(24): X = X + .6 * m * (A @ X / d - X)
    X[X < .01] = 0; X /= X.sum(1, keepdims=True); e = np.abs(X[i] - X[j]).sum(1); print('   bobot leher: beda tepi terbesar', e.max().round(3))
    P = V[u].astype(np.float64); mv = np.clip((z0 + .035 - P[:, 2:3]) / .04, 0, 1)
    for _ in range(14): P = P + .6 * mv * (A @ P / d - P)
    t = F_[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3); G = normal3(P, t); G0 = normal3(V[u].astype(np.float64), t); G *= np.sign((G0 * Nr[u]).sum(1).mean()); Q = (Nr[u] * (1 - mv) + G * mv)[inv]; Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-9; T3 = Tg[:, :3] - Q * (Tg[:, :3] * Q).sum(1, keepdims=True); T3 /= np.linalg.norm(T3, axis=1, keepdims=True) + 1e-9
    return P[inv].astype(np.float32), Q.astype(np.float32), np.concatenate([T3, Tg[:, 3:]], 1).astype(np.float32), X[inv].astype(np.float32)
def lipat(V, M, F, s, Fs, UVs, W, fn, pakai=None, mat=None): # normal di lipatan tajam: sudut segitiga yang normal rata-ratanya berbalik diberi titik sendiri, dirata-rata hanya dengan muka yang searah
    pakai = np.ones(len(F), bool) if pakai is None else pakai; pose = [None] + list(M); XX = [V if n is None else V + M[n] for n in pose]; AA = [None] * len(pose)
    if mat and M: # normal dihitung pada bentuk berpose, lalu dibalikkan ke ruang ikat lewat matriks tulang campuran tiap titik
        for i, n in enumerate(pose): AA[i], t = mat(n, W); XX[i] = (AA[i] @ XX[i][..., None])[..., 0] + t
    NN = [fn(X, F) for X in XX]; ff = [np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]) for X in XX]; fu = [f / (np.linalg.norm(f, axis=1, keepdims=True) + 1e-12) for f in ff]
    d = np.stack([(N[F] * f[:, None]).sum(-1) for N, f in zip(NN, fu)]); tt, kk = np.nonzero((d < .12).any(0) & pakai[:, None]); tet = [[] for _ in range(len(V))]
    for t in np.flatnonzero(pakai):
        for q in F[t]: tet[q].append(t)
    asal = np.concatenate([np.arange(len(s)), Fs[tt, kk]]); F2 = Fs.copy(); F2[tt, kk] = len(s) + np.arange(len(tt)); ss = s[asal]; keluar = []
    for i, (N, f, u) in enumerate(zip(NN, ff, fu)):
        Q = N[ss].copy()
        for r in np.flatnonzero(d[i, tt, kk] < .12):
            t = tt[r]; g = np.array(tet[F[t, kk[r]]]); g = g[(u[g] @ u[t]) > .35]; n = f[g].sum(0) if len(g) else u[t]; Q[len(s) + r] = n / (np.linalg.norm(n) + 1e-12)
        if AA[i] is not None: Q = np.linalg.solve(AA[i][ss], Q[..., None])[..., 0]; Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-12
        keluar.append(Q)
    F2 = F2[pakai]; print('   titik lipatan', len(tt)); return dict(V=V[ss], F=F2, UV=UVs[asal], N=keluar[0], W=W[ss], M={n: (M[n][ss], keluar[j + 1] - keluar[0]) for j, n in enumerate(M)})
def pulau(F, n):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    i, j = F[:, [0, 1, 2]].ravel(), F[:, [1, 2, 3]].ravel(); return connected_components(coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)), directed=False)[1]
def halus_laplas(X, F, kali): # rata-rata tetangga lalu balikan (Taubin) supaya tidak menyusut
    from scipy.sparse import coo_matrix
    k = F.shape[1]; i = np.concatenate([F[:, a] for a in range(k)]); j = np.concatenate([F[:, (a + 1) % k] for a in range(k)]); A = coo_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(len(X),) * 2).tocsr(); d = np.maximum(np.asarray(A.sum(1)), 1)
    for _ in range(kali): X = X + .55 * (A @ X / d - X); X = X - .50 * (A @ X / d - X)
    return X
def normal3(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], n) for k in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def pecah(b): # titik unik (posisi, uv)
    k = np.concatenate([b.F.reshape(-1, 1), np.round(b.UV.reshape(-1, 2) * 65536)], 1).astype(np.int64); u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); b.s = u[:, 0].astype(int); b.Fs = inv.reshape(-1, 3); b.UVs = b.UV.reshape(-1, 2)[i]
def singgung(V, F, UV, N): # UV v ke bawah; T searah +u, w untuk bitangen ke atas gambar
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; d1, d2 = UV[F[:, 1]] - UV[F[:, 0]], UV[F[:, 2]] - UV[F[:, 0]]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(np.abs(r) < 1e-12, 1e-12, r)[:, None]; t = ((b - a) * d2[:, 1:] - (c - a) * d1[:, 1:]) / r; bt = ((c - a) * d1[:, :1] - (b - a) * d2[:, :1]) / r; ar = np.abs(r); T, B = np.zeros_like(N), np.zeros_like(N)
    for k in range(3): np.add.at(T, F[:, k], t * ar); np.add.at(B, F[:, k], bt * ar)
    T -= N * (T * N).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; w = np.sign((np.cross(N, T) * -B).sum(1)); w[w == 0] = 1; return np.concatenate([T, w[:, None]], 1)
def atlas(BG, W, H, pad=7):
    ktk, idx = [], []
    for b in BG:
        n = len(b.VT0); L = pulau(b.FT0, n); lb = L[b.FT0[:, 0]]; b.lf = lb; nL = L.max() + 1; q = b.V3[b.F0]; ar3 = np.linalg.norm(np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]), axis=1) / 2; p = b.VT0[b.FT0]; ar2 = np.abs((p[:, 2, 0] - p[:, 0, 0]) * (p[:, 3, 1] - p[:, 1, 1]) - (p[:, 2, 1] - p[:, 0, 1]) * (p[:, 3, 0] - p[:, 1, 0])) / 2; b.isl = {}; kunci = {}
        for l in np.unique(lb):
            m = lb == l; bb = p[m].reshape(-1, 2); lo, hi = bb.min(0), bb.max(0); s = np.sqrt(ar3[m].sum() / max(ar2[m].sum(), 1e-12)) * b.prio; kk = tuple(np.round(np.concatenate([lo, hi]), 3))
            if kk in kunci: b.isl[l] = b.isl[kunci[kk]]; continue
            kunci[kk] = l; b.isl[l] = [lo, hi, s, len(ktk)]; ktk.append((hi - lo) * s)
        b.pohon = cKDTree(b.VT0[b.FT0].mean(1))
    g, L = kemas(np.array(ktk), W, H, pad); print('  kerapatan', round(g), 'piksel/m')
    for b in BG:
        def ubah(uv, l, b=b): # uv lama (..,2) + label -> piksel
            o = np.empty_like(uv)
            for i in np.unique(l): lo, hi, s, j = b.isl[i]; m = l == i; o[m, ..., 0] = (uv[m][..., 0] - lo[0]) * s * g + L[j, 0]; o[m, ..., 1] = (hi[1] - uv[m][..., 1]) * s * g + L[j, 1]
            return o
        b.UV = ubah(b.UVc, b.lf[b.pohon.query(b.UVc.mean(1))[1]] if b.F.shape[0] != 2 * len(b.lf) else np.tile(b.lf, 2)) / [W, H]; b.PXh = ubah(b.UVh, np.resize(b.lf, len(b.UVh))); pecah(b)
def panggang(BG, W, H, tambahan):
    """normal ruang singgung + atribut tambahan per titik rapat. Kembali ts, dict atribut, topeng, indeks bagian."""
    ts = np.zeros((H, W, 3), np.float32) + [0, 0, 1]; ts = ts.astype(np.float32); M = np.zeros((H, W), bool); ID = np.zeros((H, W), np.int8) - 1; A = np.zeros((H, W, tambahan), np.float32); UL = np.zeros((H, W, 2), np.float32)
    for j, b in enumerate(BG):
        N = normal3(b.Vt, b.F); Ns = N[b.s]; T = singgung(b.Vt[b.s], b.Fs, b.UVs * [W, H], Ns); P = b.UVs[b.Fs] * [W, H]; q, m1 = segi(P, np.concatenate([Ns, T], 1)[b.Fs], (H, W)); nh = sd.normal(b.Vht, b.Fh); at = np.concatenate([nh, b.at], 1); Th = tri(b.Fh); k4 = tri(np.arange(len(b.Fh) * 4).reshape(-1, 4)); PX = b.PXh.reshape(-1, 2)[k4]; uvl = b.UVh.reshape(-1, 2)[k4]; h, m2 = segi(PX, np.concatenate([at[Th], uvl], 2), (H, W)); m = m1 | m2; ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; s = np.s_[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]; q = isi(q[s], m1[s]); h = isi(h[s], m2[s]); Ni = q[..., :3]; Ti = q[..., 3:6]; Bi = np.cross(Ni, Ti) * np.sign(q[..., 6:7]); n = h[..., :3]; n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9); t = np.stack([(n * Ti).sum(-1), (n * Bi).sum(-1), (n * Ni).sum(-1)], -1); t[..., 2] = np.maximum(t[..., 2], .2); t /= np.linalg.norm(t, axis=-1, keepdims=True); mm = m[s]; ts[s][mm] = t[mm]; A[s][mm] = h[..., 3:3 + tambahan][mm]; UL[s][mm] = h[..., -2:][mm]; ID[s][mm] = j; M |= m; del q, h, n, t; gc.collect()
    return ts, A, UL, M, ID
def lembut(V, F, n): # penghalusan laplace pada jala rapat
    from scipy.sparse import diags; e, _ = sd.tepi(F); i = np.concatenate([e[:, 0], e[:, 1]]); j = np.concatenate([e[:, 1], e[:, 0]]); S = coo_matrix((np.ones(len(i)), (i, j)), (len(V), len(V))).tocsr(); S = diags(1 / np.maximum(np.asarray(S.sum(1)).ravel(), 1)) @ S
    for _ in range(n): V = V * .5 + (S @ V) * .5
    return V
def contoh(gbr, uv): h, w = gbr.shape[:2]; y, x = (1 - uv[..., 1]) * h - .5, uv[..., 0] * w - .5; return np.stack([map_coordinates(gbr[..., i], [y, x], order=1, mode='nearest') for i in range(gbr.shape[2])], -1)
muat = lambda f, uk=None: np.asarray((lambda i: i.resize((uk, uk), Image.LANCZOS) if uk else i)(Image.open(f).convert('RGB')), np.float32) / 255
def simpan(a, f, uk=None): i = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); i = i.resize(uk, Image.LANCZOS) if uk else i; i.save(K + 'tek/' + f)
def buat(k):
    D = dict(np.load(K + f'tmp/alpa_{k}_dasar.npz')); E = dict(np.load(K + f'tmp/alpa_{k}_kain.npz')); KC = dict(np.load(K + f'tmp/alpa_{k}_kecil.npz')); KP = dict(np.load(K + f'tmp/kepala_{k}.npz')); HP = np.load(K + f'tmp/pose_{k}.npz'); N = [str(n) for n in D['nama']]; O = D['pangkal']; ix = N.index; HH = {n: {q: (HP[n + '_R'][j], HP[n + '_p'][j]) for j, q in enumerate(N)} for n in POSE}; SIM = {n: dict(np.load(K + f'tmp/kain_{k}_{n}.npz')) if os.path.exists(K + f'tmp/kain_{k}_{n}.npz') else None for n in POSE}; r_ = np.random.default_rng(ord(k)); G = Derau(1024, 1024, ord(k)); W2, H2 = 2048, 1024
    KP['V'], KP['N'], KP['T'], KP['W'] = bobot_leher(KP['V'], KP['F'], KP['W'], N, O[ix('neck_01')][2], KP['N'], KP['T'])
    if 'dalam_V' not in KC: # cadangan tanpa Decimate
        bt = D['badan_W'][:, [j for j, n in enumerate(N) if n.split('_')[0] in ('spine', 'clavicle', 'pelvis')]].sum(1); F0 = D['badan_F']; mt = (bt > .55)[F0].all(1) & (F0 < 13380).all(1); u, i = np.unique(F0[mt], return_inverse=True); q = tri(np.arange(mt.sum() * 4).reshape(-1, 4)); KC.update(dalam_V=D['badan_V'][u], dalam_F=tri(i.reshape(-1, 4)), dalam_UVc=D['badan_VT'][D['badan_FT'][mt]].reshape(-1, 2)[q], dalam_asalF=F0[mt], dalam_asalFT=D['badan_FT'][mt])
    def polos(nama, asalV, asalW, F0, FT0, VT0, tingkat, prio): # bagian yang hanya ikut tulang (tangan, sepatu, rambut b)
        u, i = np.unique(F0, return_inverse=True); f = i.reshape(-1, 4); V0, W0 = asalV[u], asalW[u]; Vh, Fh, Wh, VTh, FTh = V0, f, W0, VT0, FT0
        for _ in range(tingkat): Wh = sd.bobot(Wh, Fh); VTh, FTh2 = sd.halus(VTh, FTh, False); Vh, Fh = sd.halus(Vh, Fh); FTh = FTh2
        V, F = KC[nama + '_V'], KC[nama + '_F']; b = bagian(nama, V, F, KC[nama + '_UVc'], None, Vh, Fh, VTh[FTh], prio); d, j = cKDTree(V0).query(V, k=4); q = 1 / (d + 1e-4); b.W = (W0[j] * q[..., None]).sum(1) / q.sum(1)[:, None]; b.V3, b.F0, b.FT0, b.VT0 = V0, f, FT0, VT0; b.Vt, b.Vht = V, Vh; b.at = np.concatenate([Vh, lembut(Vh, Fh, 24) - Vh], 1); b.Wh = Wh; return b
    # ================= Kulit: kepala (kiri) + tangan (kanan)
    tg = polos('tangan', D['badan_V'], D['badan_W'], KC['tangan_asalF'], KC['tangan_asalFT'], D['badan_VT'], 2, 1.); atlas([tg], 1024, 1024); ts, A, UL, M, ID = panggang([tg], 1024, 1024, 6); P = A[..., :3]; Nk = np.zeros((1024, 1024, 3), np.float32); q, m = segi(tg.PXh.reshape(-1, 2)[tri(np.arange(len(tg.Fh) * 4).reshape(-1, 4))], sd.normal(tg.Vh, tg.Fh)[tri(tg.Fh)], (1024, 1024)); Nk = isi(q, m); c = CIRI[k]; ks = np.array(c['kulit']); aw2 = G.awan(60, 4); aw = G.awan(18, 4); pori = G.n(1.); L_ = lambda a: (a * [.3, .55, .15]).sum(-1, keepdims=True); w = np.zeros((1024, 1024, 3)) + ks; w = mix(w, ks * [.86, .72, .70], sm(aw2, -.2, 1.6) * .55); w = mix(w, ks * [.62, .50, .48], sm(pori, .9, 2.2) * .3); w = w * .42 + L_(w) * .58 * np.array([1.03, 1., .955]); w = .045 + w * .93; t = .3 * aw - .4 * sm(pori, .8, 2.); ur = sm(G.urat(30, 3), .90, .99)
    Of, Uf = O.astype(np.float32), D['ujung'].astype(np.float32)
    kuku = np.zeros((1024, 1024), np.float32); buku = np.zeros((1024, 1024), np.float32); tepk = np.zeros((1024, 1024), np.float32)
    for s in 'lr':
        ax = Of[ix('middle_01_' + s)] - Of[ix('hand_' + s)]; sp = Of[ix('index_01_' + s)] - Of[ix('pinky_01_' + s)]; dor = np.cross(ax, sp) * (1 if s == 'l' else -1); dor /= np.linalg.norm(dor); dor *= np.sign(dor[2])
        for j in ('thumb', 'index', 'middle', 'ring', 'pinky'):
            a, b = Of[ix(f'{j}_03_{s}')], Uf[ix(f'{j}_03_{s}')]; d = b - a; pj = np.linalg.norm(d); d /= pj; dr = dor - d * (dor @ d); dr /= np.linalg.norm(dr); dr = dr if j != 'thumb' else (lambda x: x / np.linalg.norm(x))(dr * .45 + sp / np.linalg.norm(sp) * -.0 + np.cross(d, dr) * (.8 if s == 'l' else -.8)); lt = np.cross(d, dr); q = P - a; al, la, nn = q @ d, q @ lt, Nk @ dr; dk = np.linalg.norm(q - np.clip(al, 0, pj)[..., None] * d, axis=-1) < .014; lb = .0056 if j != 'thumb' else .0070; e = np.hypot((al - pj * .80) / .0068, la / lb); kuku = np.maximum(kuku, (1 - sm(e, .86, 1.02)) * sm(nn, .25, .55) * dk); tepk = np.maximum(tepk, np.exp(-((e - 1.04) / .12) ** 2) * sm(nn, .15, .5) * dk)
            for r in ('01', '02', '03'): g = Of[ix(f'{j}_{r}_{s}')]; dd = np.linalg.norm(P - g, axis=-1); buku = np.maximum(buku, np.exp(-(dd / (.013 if r == '01' else .010)) ** 2) * sm(Nk @ dor, .1, .7))
    w = mix(w, w * [.90, .60, .56], buku * .8); w = mix(w, w * [.55, .44, .42], buku * sm(G.n(9, 1.0, 0), .6, 1.6) * .6); w = mix(w, w * [.70, .75, .90], ur * .6); w = mix(w, np.array([.40, .335, .30]) * (1 + .1 * aw[..., None]), kuku); w = mix(w, np.array([.07, .05, .045]), np.clip(tepk * 1.1, 0, 1) * .85); S = np.zeros((1024, 1024)); gg = sm(G.n(46, .8, 35), 2.1, 2.9) + sm(G.n(40, .7, -60), 2.3, 3.); w = mix(w, np.array([.33, .11, .09]), np.clip(gg, 0, 1) * .8); hp = np.clip(1.2 - .9 * np.abs(aw2 + .2), 0, 1) * .25; w = mix(w, w * .5 + .33, hp); ujg = sm(G.awan(9, 4), .2, 1.6) * .35; w = mix(w, w * [.45, .38, .33], ujg * sm(aw2, 0, 1.4))
    t = t * .5 + .8 * kuku - .5 * tepk - .8 * np.clip(gg, 0, 1) + .5 * ur - 1.0 * buku * sm(G.n(9, 1.0, 0), .6, 1.6); gx, gy = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) * .5, (np.roll(t, -1, 0) - np.roll(t, 1, 0)) * .5; ts[..., 0] -= gx * .55; ts[..., 1] += gy * .55; ts /= np.linalg.norm(ts, axis=-1, keepdims=True); cav = (A[..., 3:6] * Nk).sum(-1) * 1000; ao = np.clip(1 - .13 * np.clip(cav, 0, 5) - .25 * tepk, .3, 1); ro = np.clip(.60 + .05 * aw - .28 * kuku - .1 * np.clip(gg, 0, 1), .2, 1)
    for nm, a, nl in (('warna', srgb(np.clip(w * .43 * REDUP, 0, .6)), None), ('normal', ts * .5 + .5, None), ('orm', np.stack([ao, ro, 0 * ro], -1), None)): a = isi(a.astype(np.float32), M, 14); kp = muat(K + f'tek/alpa_{k}_kepala_{nm}.png'); kp = srgb(lin(kp) * REDUP).astype(np.float32) if nm == 'warna' else kp; simpan(np.concatenate([kp, a], 1), f'alpa_{k}_kulit_{nm}.png', (1024, 512) if nm == 'orm' else None)
    tg.UVs = tg.UVs * [.5, 1] + [.5, 0]; del A, UL, Nk, P, w; gc.collect()
    # ================= Kain
    BG = []; morf = {}
    for nm in [str(n) for n in E['nama']]:
        if nm == 'rambut': continue
        V, F, W, Fh, Wh = E[nm + '_V'], E[nm + '_F'], E[nm + '_W'], E[nm + '_Fh'], E[nm + '_Wh']; U = {n: lembut(SIM[n][nm], Fh if len(SIM[n][nm]) == len(E[nm + '_Vh']) else E[nm + '_Fm'], 1) for n in POSE if SIM[n] is not None}; b = bagian(nm, None, tri(F), E[nm + '_VT'][E[nm + '_FT']].reshape(-1, 2)[tri(np.arange(len(F) * 4).reshape(-1, 4))], W, None, Fh, E[nm + '_VTh'][E[nm + '_FTh']], dict(atas=1., bawah=.72, tudung=.95, kerudung=.95)[nm]); nV = len(V); Wn = W / W.sum(1, keepdims=True); b.W = Wn; dasar = DASAR_POSE if DASAR_POSE in U else next(iter(U)); teks = TEKS_POSE if TEKS_POSE in U else dasar
        ub = {n: lbs_balik(D, HH[n], X[:nV], Wn) for n, X in U.items()}; b.V = ub[dasar]; b.M = {n: ub[n] - b.V for n in U}; b.Vt = U[dasar][:nV]; b.Vht = U[dasar]; b.V2t = U[teks][:nV]; b.V2h = U[teks]; b.Vh = E[nm + '_Vh']; b.V3, b.F0, b.FT0, b.VT0 = V, F, E[nm + '_FT'], E[nm + '_VT']; kv = ((lembut(b.Vht, Fh, 36) - b.Vht) * sd.normal(b.Vht, Fh)).sum(1, keepdims=True) * 1000; b.at = np.concatenate([b.Vh, kv, sd.normal(b.Vht, Fh)[:, 2:]], 1); BG.append(b)
    if k != 'x': # buang celana yang selalu tertutup baju
        b = next(q for q in BG if q.nama == 'bawah'); a = next(q for q in BG if q.nama == 'atas'); lv = E['atas_V']; hem = np.percentile(lv[:, 2], 2) + (.10 if k != 'd' else .16); b.buang = (E['bawah_V'][b.F][..., 2] > hem).all(1)
    sp = polos('sepatu', D['sepatu_V'], D['sepatu_W'], D['sepatu_F'], D['sepatu_FT'], D['sepatu_VT'], 1, .62); sp.at = np.concatenate([sp.Vh, (sp.at[:, 3:6] * sd.normal(sp.Vh, sp.Fh)).sum(1, keepdims=True) * 1000, sd.normal(sp.Vh, sp.Fh)[:, 2:]], 1); BG.append(sp)
    dl = polos('dalam', D['badan_V'], D['badan_W'], KC['dalam_asalF'], KC['dalam_asalFT'], D['badan_VT'], 0, .42); dl.V = dl.V - normal3(dl.V, dl.F) * .004; dl.Vt = dl.V; dl.at = np.concatenate([dl.Vh, 0 * dl.Vh[:, :1], sd.normal(dl.Vh, dl.Fh)[:, 2:]], 1); BG.append(dl); T2 = 2048; atlas(BG, T2, T2); ts, A, UL, M, ID = panggang(BG, T2, T2, 5)
    if k == 'c': q = dl.V[dl.F]; dl.buang = ((q[..., 2] > 1.262) & (np.abs(q[..., 0]) < .13)).any(1); print('   dalam dipangkas', dl.buang.sum()) # tidak mencuat di garis leher kaus
    for b in BG:
        if hasattr(b, 'V2t'): b.Vt, b.Vht = b.V2t, b.V2h
    t2 = panggang([b for b in BG if hasattr(b, 'V2t')], T2, T2, 5)[0]; ts[..., :2] = ts[..., :2] * .8 + t2[..., :2] * .5; del t2; bs = np.hypot(ts[..., 0], ts[..., 1]); ts[..., :2] /= np.sqrt(1 + (bs / .62) ** 2)[..., None]; gc.collect(); bp, kv, na = A[..., :3], A[..., 3], A[..., 4]; big = lambda a: np.tile(a, (2, 2)).astype(np.float32); aw = big(G.awan(40, 5)); aw3 = big(G.awan(120, 5)); halus_ = big(G.n(.8)); tenun = big(G.n(3, .7, 0) + G.n(3, .7, 90)); tepi = distance_transform_edt(M).astype(np.float32); col = np.zeros((T2, T2, 3), np.float32); ro = np.zeros((T2, T2), np.float32) + .86; ao = np.clip(1 - .10 * np.clip(kv, 0, 7) + .02 * np.clip(-kv, 0, 5), .3, 1); t = .30 * tenun + .25 * halus_
    for j, b in enumerate(BG):
        m = ID == j; z = bp[..., 2][m]; x = bp[..., 0][m]; y = bp[..., 1][m]; uv = UL[m]; w = np.zeros((m.sum(), 3)) + np.array(WARNA[k].get(b.nama, (.46, .45, .42) if k == 'b' else np.array(WARNA[k]['atas']) * .55)); a_, a3, te = aw[m], aw3[m], tepi[m]; d = np.zeros(len(z)); zmin = b.V3[:, 2].min(); zmax = b.V3[:, 2].max(); luar = 1.
        if b.nama in ('atas', 'bawah'):
            src = MH + f"clothes/{SUMBER[k][0 if b.nama == 'atas' else 1]}/{SUMBER[k][0 if b.nama == 'atas' else 1]}_"; dif = lin(muat(src + 'diffuse.png', 1024)); nmp = muat(src + 'normal.png', 1024) * 2 - 1; aom = muat(src + 'ao.png', 1024); c_ = contoh(dif, uv); l = (c_ * [.3, .55, .15]).sum(-1); n_ = contoh(nmp, uv); ts[m, 0] += n_[:, 0] * .75; ts[m, 1] += n_[:, 1] * .75; aa = contoh(aom, uv)[:, 0]; ao[m] *= np.clip(.55 + .45 * aa, 0, 1) if b.nama == 'atas' else np.clip(.72 + .28 * aa, 0, 1)
            if b.nama == 'bawah': w = w * np.clip(.35 + .65 * (l / np.median(l)) ** .75, .3, 2.0)[:, None]; w += (tenun[m] * .012)[:, None]
            elif k == 'b': g = np.clip(l / np.percentile(l, 90), 0, 1.4); w = w * (.52 + .55 * g)[:, None] + (c_ - l[:, None]) * .18
        if b.nama == 'sepatu': dif = lin(muat(MH + 'clothes/shoes01/shoes01_diffuse.png', 1024)); c_ = contoh(dif, uv); l = (c_ * [.3, .55, .15]).sum(-1); w = w * np.clip(l / np.median(l), .25, 2.2)[:, None]; ro[m] = .62 + .1 * a_; nmp = muat(MH + 'clothes/shoes01/shoes01_normal.png', 1024) * 2 - 1; n_ = contoh(nmp, uv); ts[m, 0] += n_[:, 0] * .8; ts[m, 1] += n_[:, 1] * .8
        if b.nama in ('atas', 'tudung') and k in 'acd': # jahitan di tepi potongan, rib di keliman
            jh = np.exp(-((te - 5) / 1.6) ** 2); w *= (1 - .30 * jh * (np.sin(uv[:, 0] * 900 + uv[:, 1] * 900) > -.2))[:, None]; t[m] -= 1.6 * np.exp(-((te - 2.5) / 1.5) ** 2) - .8 * np.exp(-((te - 8) / 3) ** 2)
            if k == 'a' and b.nama == 'atas':
                tl = O[ix('hand_l')]; dt = np.minimum(np.linalg.norm(bp[m] - O[ix('hand_l')], axis=1), np.linalg.norm(bp[m] - O[ix('hand_r')], axis=1)); rib = np.maximum(sm(-z, -(zmin + .062), -(zmin + .056)) * (np.abs(x) < .24), sm(-dt, -.066, -.060)); s_ = np.sin(np.where(np.abs(x) < .24, np.arctan2(x, -y) * 120, uv[:, 0] * 520)); t[m] += rib * s_ * 1.6; w *= (1 - .16 * rib * (s_ < 0))[:, None]; kz = z - (zmin + .075); kx = np.abs(x) - (.135 - .055 * np.clip(kz / .16, 0, 1)); garis = np.minimum(np.abs(kx) + 9 * ((kz < 0) | (kz > .165)), np.abs(kz - .165) + 9 * (np.abs(x) > .08)) * 1000; depan = y < -.02; pk = np.exp(-(garis / 1.7) ** 2) * depan; w *= (1 - .45 * pk)[:, None]; t[m] -= 2.4 * pk; t[m] += 1.2 * np.exp(-((garis - 5) / 2.4) ** 2) * depan
        # Pudar: sisi atas paling habis dimakan matahari, bercak pudar bertepi, noda air, debu, keliman kotor.
        l = (w * [.3, .55, .15]).sum(-1, keepdims=True); f = np.clip(.38 + .30 * np.clip(na[m], -.4, 1) + .22 * a3, 0, 1)[:, None]; w = w * (1 - f * .55) + l * f * .55; w = w * (1 - f * .42) + np.array([.50, .47, .425]) * f * .42; cin = np.exp(-((a3 - .55) / .035) ** 2) + .7 * np.exp(-((a_ + a3 * .5 - 1.0) / .05) ** 2); w = w * (1 - .26 * np.clip(cin, 0, 1)[:, None] * np.array([.7, .9, 1.2])); kot = sm(a_ + .6 * a3, .7, 2.2) * .5 + (sm(-z, -.32, -.03) * .55 if b.nama in ('bawah', 'sepatu') else sm(-z, -(zmin + .10), -zmin) * .3); w = w * (1 - np.clip(kot, 0, 1)[:, None] * np.array([.42, .50, .58])); w *= (1 + .05 * halus_[m] + .05 * tenun[m])[:, None]; w *= (.55 + .45 * ao[m])[:, None]; col[m] = w; ro[m] = np.clip(ro[m] + .03 * halus_[m], .4, 1)
        if b.nama != 'sepatu': ts[m, :2] *= 1.0
    gx, gy = (np.roll(t, -1, 1) - np.roll(t, 1, 1)) * .5, (np.roll(t, -1, 0) - np.roll(t, 1, 0)) * .5; ts[..., 0] -= gx * .20; ts[..., 1] += gy * .20; ts /= np.linalg.norm(ts, axis=-1, keepdims=True); simpan(isi(srgb(np.clip(col * .44, .003, .6)).astype(np.float32), M, 12), f'alpa_{k}_kain_warna.png'); simpan(isi(ts * .5 + .5, M, 12), f'alpa_{k}_kain_normal.png', (1024, 1024)); simpan(isi(np.stack([ao, ro, 0 * ro], -1).astype(np.float32), M, 12), f'alpa_{k}_kain_orm.png', (1024, 1024)); del ts, A, UL, col, bp; gc.collect()
    # ================= Rambut (b: gumpalan pendek; c: panjang, helai lembaran, disimulasikan)
    RB = None
    if k in 'bc':
        nmr = dict(b='short02', c='long01')[k]; i = Image.open(MH + f'hair/{nmr}/{nmr}_diffuse.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS); a = np.asarray(i, np.float32) / 255; al = a[..., 3]; l = (lin(a[..., :3]) * [.3, .55, .15]).sum(-1); md = np.median(l[al > .5]); l = np.clip((l / md) ** .8, .2, 2.6); w = np.array([.024, .020, .019]) * (.62 if k == 'c' else 1) * l[..., None]; f = np.clip(.3 + .25 * G.awan(90, 4) + .5 * sm(l, 1.2, 2.4), 0, 1)[..., None]; w = w * (1 - .3 * f) + np.array([.085, .077, .072]) * .3 * f; q = isi(srgb(w).astype(np.float32), al > .4); g = G.saring(np.log(l + .1), .8); gx, gy = (np.roll(g, -1, 1) - np.roll(g, 1, 1)), (np.roll(g, -1, 0) - np.roll(g, 1, 0)); n = np.stack([-gx * .55, gy * .55, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); Image.fromarray((np.concatenate([np.clip(q, 0, 1), np.clip(al * 1.15, 0, 1)[..., None]], -1) * 255 + .5).astype(np.uint8), 'RGBA').save(K + f'tek/alpa_{k}_rambut_warna.png'); simpan(n * .5 + .5, f'alpa_{k}_rambut_normal.png'); simpan(np.stack([np.clip(.45 + .5 * l, 0, 1), np.clip(.68 + .10 * G.awan(20, 3), .4, 1), 0 * l], -1), f'alpa_{k}_rambut_orm.png', (512, 512)); RB = Bagian(); RB.nama = 'rambut'
        if k == 'b': RB.V, RB.F, RB.UV = KC['rambut_V'], KC['rambut_F'], KC['rambut_UVc'].copy(); d, j = cKDTree(D['rambut_V']).query(RB.V, k=3); RB.W = np.zeros((len(RB.V), len(N))); RB.W[:, ix('kepala')] = 1; RB.M = {}
        else:
            V, F, W = E['rambut_V'], E['rambut_F'], E['rambut_W']; W = W / W.sum(1, keepdims=True); pl = pulau(F, len(V)); ptg = [q for q in np.unique(pl) if (pl[F[:, 0]] == q).sum() == 74]; sisa = ~np.isin(pl[F[:, 0]], ptg[1::2]); print('   lembar rambut dibuang', len(ptg[1::2])) # selang-seling: lembar dalam yang saling menutup
            FT = D['rambut_FT'][sisa]; F0, F = F, F[sisa]; RB.F = tri(F); RB.UV = D['rambut_VT'][FT].reshape(-1, 2)[tri(np.arange(len(F) * 4).reshape(-1, 4))]; RB.W = W; ub = {n: halus_laplas(lbs_balik(D, HH[n], SIM[n]['rambut'], W), F0, 4) for n in POSE if SIM[n] is not None}; dasar = DASAR_POSE if DASAR_POSE in ub else next(iter(ub)); RB.V = ub[dasar]; RB.M = {n: q - RB.V for n, q in ub.items()}
        RB.UV = np.stack([RB.UV[..., 0], 1 - RB.UV[..., 1]], -1); pecah(RB)
    # ================= Tulis GLB
    kl = [('kulit', f'alpa_{k}_kulit', [dict(V=KP['V'], F=KP['F'][:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3), UV=KP['UV'] * [.5, 1], N=KP['N'], T=KP['T'], W=KP['W'], M={}), dict(V=tg.V[tg.s], F=tg.Fs, UV=tg.UVs, W=tg.W[tg.s], M={}, N=normal3(tg.V, tg.F)[tg.s])], 0)]; kn = []
    def matriks(n, W): # A, t campuran tulang untuk pose n (None = pose dasar)
        H = HH[n or (DASAR_POSE if SIM[DASAR_POSE] is not None else next(q for q in POSE if SIM[q] is not None))]; A = np.zeros((len(W), 3, 3)); t = np.zeros((len(W), 3))
        for j, q in enumerate(N): R, p = H[q]; A += W[:, j, None, None] * R; t += W[:, j:j + 1] * (p - R @ O[j])
        return A, t
    for b in BG:
        kn.append(lipat(b.V, getattr(b, 'M', {}), b.F, b.s, b.Fs, b.UVs, b.W, normal3, ~b.buang if hasattr(b, 'buang') else None, matriks))
    kl.append(('kain', f'alpa_{k}_kain', kn, 1))
    if RB is not None:
        def normal_r(X): q = halus_n(normal3(X, RB.F), RB.F, 5); return q
        kl.append(('rambut', f'alpa_{k}_rambut', [lipat(RB.V, RB.M, RB.F, RB.s, RB.Fs, RB.UVs, RB.W, lambda X, F: normal_r(X), None, matriks)], 2))
    tulis(k, N, O, [str(i) for i in D['induk']], kl, HH)
def tulis(k, N, O, I, kl, HH):
    C = glb.C; g = glb.Glb.__new__(glb.Glb); g.b = bytearray(); g.j = dict(asset=dict(version='2.0', generator='alpa_rakit'), scene=0, scenes=[dict(nodes=[0])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[dict(byteLength=0)], skins=[]); J = g.j; nd = J['nodes']; nd.append(dict(name=f'alpa_{k}', children=[1])); nd.append(dict(name='rangka', children=[])); idx = {n: 2 + i for i, n in enumerate(N)}
    for n, i in zip(N, I): t = (O[N.index(n)] - (O[N.index(i)] if i else 0)) @ C.T; nd.append(dict(name=n, translation=t.tolist()))
    for n, i in zip(N, I): nd[idx[i] if i else 1].setdefault('children', []).append(idx[n])
    for q in nd: q.pop('children') if q.get('children') == [] else None
    ibm = np.tile(np.eye(4), (len(N), 1, 1)); ibm[:, :3, 3] = -(O @ C.T); J['accessors'].append(dict(bufferView=g.potong(ibm.transpose(0, 2, 1).astype(np.float32).tobytes()), componentType=5126, count=len(N), type='MAT4')); J['skins'].append(dict(joints=[idx[n] for n in N], inverseBindMatrices=0, skeleton=idx['akar'])); nama_m = [n for n in POSE if n != DASAR_POSE]; tot = 0; mesh_m = []
    def bulat(a, ct, tp, tg=None): d = dict(bufferView=g.potong(a.tobytes(), **({'target': tg} if tg else {})), componentType=ct, count=len(a), type=tp); J['accessors'].append(d); return len(J['accessors']) - 1
    for nm, bh, L, _ in kl:
        V = np.concatenate([q['V'] for q in L]) @ C.T; UV = np.concatenate([q['UV'] for q in L]); Nn = np.concatenate([q['N'] for q in L]) @ C.T; o = np.cumsum([0] + [len(q['V']) for q in L]); F = np.concatenate([q['F'] + i for q, i in zip(L, o)]); W = np.concatenate([q['W'] for q in L]); n4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, n4, 1); w4[w4 < .01] = 0; w4 /= w4.sum(1, keepdims=True); T = singgung(V, F, UV, Nn); luas = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F = F[luas > 1e-10]; dp = (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * Nn[F].mean(1)).sum(1); print('  ', nm, 'titik', len(V), 'segitiga', len(F), 'searah normal', round(float((dp > 0).mean()), 3)); tot += len(F)
        at = dict(POSITION=g.aks(V, 'VEC3', True), NORMAL=g.aks(Nn, 'VEC3'), TANGENT=g.aks(T, 'VEC4'), TEXCOORD_0=g.aks(UV, 'VEC2'), JOINTS_0=bulat(n4.astype(np.uint8), 5121, 'VEC4'), WEIGHTS_0=g.aks(w4, 'VEC4')); pr = dict(attributes=at, indices=bulat(F.astype(np.uint32).reshape(-1), 5125, 'SCALAR', 34963), material=len(J['materials'])); ms = dict(name=f'alpa_{k}_{nm}', primitives=[pr])
        if any(q['M'] for q in L):
            pr['targets'] = []
            for n in nama_m: d = np.concatenate([q['M'][n][0] if n in q['M'] else np.zeros_like(q['V']) for q in L]) @ C.T; dn = np.concatenate([q['M'][n][1] if n in q['M'] else np.zeros_like(q['V']) for q in L]) @ C.T; pr['targets'].append(dict(POSITION=g.aks(d, 'VEC3', True), NORMAL=g.aks(dn, 'VEC3')))
            ms['extras'] = dict(targetNames=nama_m); ms['weights'] = [0.] * len(nama_m); mesh_m.append(nm)
        J['materials'].append(dict(name=bh)); J['meshes'].append(ms); nd.append(dict(name=nm, mesh=len(J['meshes']) - 1, skin=0)); nd[0]['children'].append(len(nd) - 1); tk = [g.gambar(K + f'tek/{bh}_{q}.png', f'{bh}_{q}', 93 if q == 'normal' else 90) for q in ('warna', 'normal', 'orm')] if nm != 'rambut' else [png(g, K + f'tek/{bh}_warna.png', bh + '_warna')] + [g.gambar(K + f'tek/{bh}_{q}.png', f'{bh}_{q}', 90) for q in ('normal', 'orm')]; g.bahan(bh, *tk, dua=nm != 'kulit', **(dict(alphaMode='MASK', alphaCutoff=.42) if nm == 'rambut' else {}))
    g.nama = {q.get('name'): i for i, q in enumerate(nd)}
    for n in POSE:
        DD = {b: (np.repeat(HH[n][b][0][None], 2, 0), np.repeat(HH[n][b][1][None], 2, 0), None) for b in N if b != 'akar'}; g.animasi(n, 30, DD); A = J['animations'][-1]
        for m in mesh_m: mw = np.tile(np.array([float(q == n) for q in nama_m]), 2); A['samplers'].append(dict(input=g.nol(30), interpolation='LINEAR', output=g.aks(mw[:len(nama_m)], 'SCALAR'))); A['channels'].append(dict(sampler=len(A['samplers']) - 1, target=dict(node=g.nama[m], path='weights')))
        t2 = g.aks(np.array([0, 1 / 30]), 'SCALAR', True); s0 = A['samplers'][0]; v = np.frombuffer(bytes(g.b), np.float32, 4 * J['accessors'][s0['output']]['count'], J['bufferViews'][J['accessors'][s0['output']]['bufferView']]['byteOffset'])
    f = K + f'../../../game/aset/makhluk/alpa_{k}.glb'; g.simpan(f); print(k, 'total segitiga', tot, 'tulang', len(N), round(os.path.getsize(f) / 1e6, 1), 'MB')
def png(g, f, nama): s = g.j; s.setdefault('images', []).append(dict(name=nama, mimeType='image/png', bufferView=g.potong(open(f, 'rb').read()))); s['textures'].append(dict(sampler=0, source=len(s['images']) - 1)); return len(s['textures']) - 1
if __name__ == '__main__': import ram; ram.tunggu(3.); buat(sys.argv[1])
