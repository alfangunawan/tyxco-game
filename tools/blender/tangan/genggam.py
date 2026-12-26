"""Penyelesai pose genggam: jari menutup sampai menyentuh benda (SDF), tanpa menembus benda, telapak, atau jari lain.
Keluaran data/pose.json (sudut) dan genggam.json (kuaternion). Ruang: tulang tangan kanan, meter (x kanan, y ke jari, z punggung)."""
import sys, time; from alat import *; from scipy.optimize import minimize; from scipy.spatial import cKDTree
K = json.load(open('data/rangka.json')); Kt = {k: np.array(v) for k, v in K['tulang'].items()}; UJ = {j: np.array(v) for j, v in K['ujung'].items()}
_a = np.load('data/atlas.npz'); _n = int(_a['n']); P0 = _a['P'][:_n].astype(float); W0 = _a['W'].astype(float); F0 = _a['T3'][_a['T3'][:, 0] < _n]
def batas4(W): i = np.argsort(-W, 1)[:, 4:]; W = W.copy(); np.put_along_axis(W, i, 0, 1); return W / W.sum(1, keepdims=True)
W0 = batas4(W0); HP = np.c_[P0, np.ones(_n)]; KI = {b: np.linalg.inv(Kt[b]) for b in TULANG}; OFF = {}
for j in JARI:
    for i in (1, 2, 3): OFF[f'{j}{i}'] = (KI['tangan'] if i == 1 else KI[f'{j}{i-1}']) @ Kt[f'{j}{i}']
IDX = np.argsort(-W0, 1)[:, :4]; WB = np.take_along_axis(W0, IDX, 1)
# 20 sudut: jempol (tekuk, sebar, puntir, tekuk2, tekuk3), lalu tiap jari (tekuk1, sebar, tekuk2, tekuk3) + puntir kecil diabaikan
NAMA = ['jempol.t1', 'jempol.s', 'jempol.p', 'jempol.t2', 'jempol.t3'] + [f'{j}.{k}' for j in JARI[1:] for k in ('t1', 's', 't2', 't3')]
BATAS = [(-25, 45), (-45, 40), (-45, 45), (-8, 58), (-15, 78)] + [(-22, 92), (-16, 16), (-3, 110), (-6, 75)] * 4
def rangka(x):
    a = np.radians(x); G = {'siku': np.eye(4), 'tangan': np.eye(4)}
    def M(t, s=0., p=0.): R = np.eye(4); R[:3, :3] = rx(-t) @ rz(s) @ ry(p); return R
    G['jempol1'] = OFF['jempol1'] @ M(a[0], a[1], a[2]); G['jempol2'] = G['jempol1'] @ OFF['jempol2'] @ M(a[3]); G['jempol3'] = G['jempol2'] @ OFF['jempol3'] @ M(a[4])
    for q, j in enumerate(JARI[1:]): o = 5 + 4 * q; G[j + '1'] = OFF[j + '1'] @ M(a[o], a[o + 1]); G[j + '2'] = G[j + '1'] @ OFF[j + '2'] @ M(a[o + 2]); G[j + '3'] = G[j + '2'] @ OFF[j + '3'] @ M(a[o + 3])
    return G
def kulit(x):
    G = rangka(x); M = np.stack([(G[b] @ KI[b])[:3] for b in TULANG]); B = (M[IDX] * WB[..., None, None]).sum(1); return np.einsum('nij,nj->ni', B, HP), G
KEL = {j: np.nonzero(sum(W0[:, TULANG.index(f'{j}{i}')] for i in (1, 2, 3)) > .6)[0] for j in JARI}; KEL['telapak'] = np.nonzero((W0[:, 0] + W0[:, 1] > .55) | (W0[:, TULANG.index('jempol1')] > .5))[0]; KEL['jempol'] = np.nonzero(W0[:, TULANG.index('jempol2')] + W0[:, TULANG.index('jempol3')] > .6)[0]
def titik_permukaan(b, x, y, sisi=-1, lat=0):
    """indeks titik kulit terdekat pada tulang b di (x,y) mm sisi telapak (-1), punggung (+1), atau samping (lat -1/+1)"""
    L = (P0 - Kt[b][:3, 3]) @ Kt[b][:3, :3] * 1000; m = W0[:, TULANG.index(b)] > .3; s = -L[:, 0] * lat if lat else -L[:, 2] * sisi; d = (np.hypot(L[:, 1] - y, L[:, 2] - x) if lat else np.hypot(L[:, 0] - x, L[:, 1] - y)) + np.where(m, 0, 99) + .15 * s; return int(np.argmin(d))
Lk = {j: np.linalg.norm(UJ[j] - Kt[j + '3'][:3, 3]) * 1000 for j in JARI}; L1 = {j: np.linalg.norm(Kt[j + '2'][:3, 3] - Kt[j + '1'][:3, 3]) * 1000 for j in JARI}; L2 = {j: np.linalg.norm(Kt[j + '3'][:3, 3] - Kt[j + '2'][:3, 3]) * 1000 for j in JARI}
PAD = {j + '3': titik_permukaan(j + '3', -3 if j == 'jempol' else 0, Lk[j] - (12 if j == 'jempol' else 10)) for j in JARI} | {j + '2': titik_permukaan(j + '2', 0, L2[j] * .5) for j in JARI} | {j + '1': titik_permukaan(j + '1', 0, L1[j] * .66) for j in JARI[1:]}
PAD |= {j + 'u': titik_permukaan(j + '3', -2 if j == 'jempol' else 0, Lk[j] - 5) for j in JARI} | {'telunjuk_sisi2': titik_permukaan('telunjuk2', -2, L2['telunjuk'] * .45, lat=-1), 'telunjuk_sisi3': titik_permukaan('telunjuk3', 0, 9, lat=-1), 'tengah_sisi3': titik_permukaan('tengah3', -2, 11, lat=-1), 'telunjuk_ul2': titik_permukaan('telunjuk2', -1, 19, lat=1), 'tengah_rd2': titik_permukaan('tengah2', -1, 19, lat=-1), 'telunjuk_ul3': titik_permukaan('telunjuk3', -1, 5, lat=1), 'tengah_rd3': titik_permukaan('tengah3', -1, 5, lat=-1), 'pangkal_sisi': titik_permukaan('telunjuk1', -3, 8, lat=-1)}
_n0 = np.cross(P0[F0[:, 1]] - P0[F0[:, 0]], P0[F0[:, 2]] - P0[F0[:, 0]]); NV0 = np.zeros_like(P0); [np.add.at(NV0, F0[:, i], _n0) for i in range(3)]; NV0 = satuan(NV0)
def dekat(x, y): d = np.hypot(P0[:, 0] - x / 1000, P0[:, 1] - y / 1000) + (NV0[:, 2] > -.3) * 9; return int(np.argmin(d))
PAD |= {'tel_tengah': dekat(2, 52), 'tel_atas': dekat(4, 72), 'tel_kel': dekat(34, 34), 'tel_jem': dekat(-20, 34), 'tel_tumit': dekat(6, 14)}
PAD |= {'tengah_ul2': titik_permukaan('tengah2', 0, 16, lat=1), 'manis_ul2': titik_permukaan('manis2', 0, 15, lat=1), 'telunjuk_ul1': titik_permukaan('telunjuk1', 0, 34, lat=1), 'tengah_ul1': titik_permukaan('tengah1', 0, 36, lat=1), 'manis_ul1': titik_permukaan('manis1', 0, 32, lat=1)}
Fv = F0
def normal_v(P): n = np.cross(P[Fv[:, 1]] - P[Fv[:, 0]], P[Fv[:, 2]] - P[Fv[:, 0]]); N = np.zeros_like(P); [np.add.at(N, Fv[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
# ---------- SDF
def silinder(p, c, u, r, h=9., bulat=0.): u = satuan(u); q = p - c; t = q @ u; d = np.linalg.norm(q - t[:, None] * u, axis=1) - r + bulat; e = np.abs(t) - h + bulat; return np.minimum(np.maximum(d, e), 0) + np.hypot(np.maximum(d, 0), np.maximum(e, 0)) - bulat
def kotak(p, c, R, h, bulat=.001): q = np.abs((p - c) @ R) - np.array(h) + bulat; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - bulat
def bidang(p, c, u): return (p - c) @ satuan(u)
def bola(p, c, r): return np.linalg.norm(p - c, axis=1) - r
def arah(a, b): a, b = np.radians(a), np.radians(b); return np.array([np.cos(b) * np.cos(a), np.sin(a) * np.cos(b), np.sin(b)])  # azimut dari +X ke +Y, angkat ke +Z
PRIOR = np.array([3., 5., 6., 3., 2.] + [1.6, 22., 1.6, 2.5] * 4); IBU = np.zeros(_n, bool); IBU[KEL['jempol']] = True
def selesaikan(s):
    """s: awal(21), sdf(P, p), p0/rb/pb (param benda), kontak [(pad, berat[, jarak mm])], extra(P,G,p)->[(berat, mm)], tabrak. Kuadrat terkecil."""
    from scipy.optimize import least_squares
    x0 = np.array(s['awal'], float); p0 = np.array(s.get('p0', []), float); nb = len(p0); pb = np.array(s.get('pb', [1.] * nb), float); PR = PRIOR * s.get('prior', 1.); sdf = s.get('sdf'); kon = s.get('kontak', []); lihat = np.unique(np.r_[tuple(KEL.values())])
    TB = s.get('tabrak', [('jempol', 'telunjuk'), ('jempol', 'tengah'), ('telunjuk', 'tengah'), ('tengah', 'manis'), ('manis', 'kelingking')]); wt = np.sqrt(.35 / 8) * s.get('keras', 1.)
    sj = s.get('sdf_jempol')
    def nilai(P, i, p):
        d = sdf(P[i], p)
        if sj is not None: m = IBU[i]; d = np.where(m, sj(P[i], p), d)
        return d
    def sisa(v, info=None):
        x, p = v[:21], v[21:]; P, G = kulit(x); R = [np.sqrt(2.2e-3 * PR) * (x - x0) / 10, np.sqrt(2e-3 * pb) * (p - p0)]
        if sdf is not None:
            d = nilai(P, lihat, p); R.append(wt * np.minimum(d + s.get('empuk', .0004), 0) * 1000); di = nilai(P, np.array([PAD[c[0]] for c in kon]), p) * 1000 - np.array([c[2] if len(c) > 2 else -.3 for c in kon]); u = np.abs(di); R.append(np.sqrt(.02 * np.array([c[1] for c in kon])) * np.where(u < 6, u, np.sqrt(np.maximum(12 * u - 36, 0))) * np.sign(di))
        if 'extra' in s: R.append(np.array([np.sqrt(w) * q for w, q in s['extra'](P, G, p)]))
        if TB:
            N = normal_v(P); TR = {}
            for a, b in TB:
                Pa, ib = P[KEL[a]], KEL[b]; T = TR.get(b) or TR.setdefault(b, cKDTree(P[ib])); dd, i = T.query(Pa, distance_upper_bound=.012); m = np.isfinite(dd); i = np.where(m, i, 0); sg = ((Pa - P[ib][i]) * N[ib][i]).sum(1); R.append(np.sqrt(.02) * np.where(m, np.clip(sg * 1000 + (1.2 if b != 'telapak' else .6), -9, 0), 0))
        if info is not None: info.update(prior=round(float((R[0] ** 2).sum()), 3), jari=round(float(sum((q ** 2).sum() for q in R[-len(TB):])) if TB else 0, 3))
        return np.concatenate(R)
    RG = np.full(21, 45.); RG[[6, 10, 14, 18]] = s.get('lebar', 5.); RG[[1, 2]] = 26.; RG[[8, 12, 16, 20]] = 30.
    lo = np.r_[[max(a, x0[i] - RG[i]) for i, (a, b) in enumerate(BATAS)], p0 - np.array(s.get('rb', [30] * nb))]; hi = np.r_[[min(b, x0[i] + RG[i]) for i, (a, b) in enumerate(BATAS)], p0 + np.array(s.get('rb', [30] * nb))]; v = np.clip(np.r_[x0, p0], lo + 1e-3, hi - 1e-3); bst = None; rng = np.random.default_rng(1)
    for tt in s.get('tahap', []):
        sk0 = sdf; sdf = (lambda f, tt: lambda P, p: f(P, p) + tt)(sk0, tt); r = least_squares(sisa, v, bounds=(lo, hi), diff_step=2e-3, x_scale=np.r_[np.full(21, 10.), np.full(nb, 8.)], max_nfev=12); sdf = sk0; v = np.clip(r.x, lo + 1e-3, hi - 1e-3)
    for ul in range(s.get('ulang', 3)):
        w = v if ul == 0 else np.clip(bst.x + rng.normal(0, s.get('goyang', 3), len(v)), lo + 1e-3, hi - 1e-3); r = least_squares(sisa, w, bounds=(lo, hi), diff_step=2e-3 if ul == 0 else 1e-3, x_scale=np.r_[np.full(21, 10.), np.full(nb, 8.)], max_nfev=s.get('iter', 28))
        if bst is None or r.cost < bst.cost: bst = r
    v = bst.x; P, G = kulit(v[:21]); inf = {'biaya': round(float(2 * bst.cost), 3)}; sisa(v, inf)
    if sdf is not None: d = nilai(P, np.arange(_n), v[21:]) * 1000; inf['tembus_mm'] = round(float(-d.min()), 2); inf['kontak_mm'] = {str(c[0]): round(float(nilai(P, np.array([PAD[c[0]]]), v[21:])[0] * 1000), 1) for c in kon}
    return v[:21], v[21:], inf
