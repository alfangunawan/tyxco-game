"""Pose murid alpa. pose(D, nama) -> {tulang: (R, p)}: titik ikat x menjadi p + R (x - pangkal). Sudut dalam derajat; kiri badan = +X, maju = -Y."""
import numpy as np
from scipy.spatial.transform import Rotation as Ro
POSE = ('duduk_tunduk', 'duduk_tatap', 'duduk_toleh', 'berdiri', 'berdiri_condong', 'duduk_jangkau', 'tunjuk_tangan'); KURSI = .45; MEJA = .68
E = lambda p=0, r=0, y=0: Ro.from_euler('z', y, degrees=True) * Ro.from_euler('x', p, degrees=True) * Ro.from_euler('y', r, degrees=True) # p>0 menunduk, r>0 miring ke kiri badan (+X), y>0 menoleh ke kiri badan
def ke(a, b): # rotasi terpendek arah a ke b
    a, b = np.asarray(a, float), np.asarray(b, float); a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v); return Ro.from_rotvec(v / (s + 1e-12) * np.arctan2(s, a @ b))
def pose(D, nama, badan=None):
    N = [str(n) for n in D['nama']]; O = dict(zip(N, D['pangkal'])); U = dict(zip(N, D['ujung'])); I = {n: str(i) for n, i in zip(N, D['induk'])}; R, p = {'akar': Ro.identity()}, {'akar': np.zeros(3)}; duduk = 'berdiri' not in nama; G = {}; A = {}; J = {}; IK = {}
    # G: rotasi dunia batang tubuh; A: arah dunia anggota badan (+ puntir); J: tekuk jari (tekuk, renggang)
    tegak = dict(pelvis=(0, 0, 0), spine_01=(0, 0, 0), spine_02=(0, 0, 0), spine_03=(0, 0, 0), neck_01=(0, 0, 0), kepala=(0, 0, 0))
    if duduk:
        G = dict(pelvis=(-10, 0, 0), spine_01=(4, 0, 0), spine_02=(14, 1, 0), spine_03=(24, 2, 0), neck_01=(40, 2, 0), kepala=(58, 5, 3)); A = dict(thigh_l=((.16, -1, -.03), 0), thigh_r=((-.13, -1, -.04), 0), calf_l=((.03, .10, -1), 0), calf_r=((-.02, -.12, -1), 0), foot_l=((.12, -1, -.52), 0), foot_r=((-.10, -1, -.52), 0))
        A.update(clavicle_l=((1, -.25, -.18), 0), clavicle_r=((-1, -.30, -.10), 0)); IK = dict(l=((.125, -.30, None), (.75, .35, -.55), (-.16, -.93, -.34), 80), r=((-.235, -.44, MEJA + .035), (-.8, .25, -.6), (.42, -.90, -.10), -82)); J = dict(l=(12, 2), r=(17, 3))
        if nama == 'duduk_tatap': G.update(spine_02=(10, 0, 0), spine_03=(19, 0, 0), neck_01=(14, 0, 0), kepala=(-17, 0, 0))
        if nama == 'duduk_toleh': G.update(pelvis=(-8, 0, 0), spine_01=(0, 0, 0), spine_02=(2, 0, 6), spine_03=(3, -2, 16), neck_01=(4, -4, 60), kepala=(4, -9, 116))
        if nama == 'duduk_jangkau':
            G.update(pelvis=(-4, 6, 4), spine_01=(4, 16, 8), spine_02=(8, 27, 14), spine_03=(12, 38, 20), neck_01=(6, 30, 34), kepala=(-4, 12, 56)); A.update(clavicle_l=((1, -.10, -.02), 0), upperarm_l=((1, -.22, .06), 0), lowerarm_l=((1, -.20, .16), 22), hand_l=((1, -.14, .02), 44), thigh_l=((.24, -1, -.03), 0), calf_l=((.22, .06, -1), 0)); IK.pop('l'); IK['r'] = ((-.26, -.36, MEJA + .035), (-.8, .4, -.5), (.25, -.95, -.10), -80); J = dict(l=(-4, 13), r=(30, 4))
        if nama == 'tunjuk_tangan':
            G.update(pelvis=(-8, 0, 0), spine_01=(2, 3, 0), spine_02=(9, 5, 0), spine_03=(16, 6, 0), neck_01=(34, 4, 0), kepala=(54, 6, 0)); A.update(clavicle_r=((-1, -.05, .62), 0), upperarm_r=((-.10, -.04, 1), 0), lowerarm_r=((.03, .02, 1), 0), hand_r=((.02, .03, 1), 0)); IK.pop('r'); J = dict(l=(18, 0), r=(-10, 1))
    else:
        G = dict(pelvis=(3, 0, 0), spine_01=(4, -1, 0), spine_02=(8, -2, 0), spine_03=(13, -3, 0), neck_01=(24, 3, 0), kepala=(27, 13, 4)); A = dict(thigh_l=((.05, -.05, -1), 0), thigh_r=((-.05, .02, -1), 0), calf_l=((.02, .07, -1), 0), calf_r=((-.01, .09, -1), 0), foot_l=((-.10, -1, -.52), 0), foot_r=((.12, -1, -.52), 0), clavicle_l=((1, -.22, -.24), 0), clavicle_r=((-1, -.24, -.30), 0), upperarm_l=((.14, -.10, -1), 0), lowerarm_l=((.04, -.26, -1), 28), hand_l=((.0, -.24, -1), 58), upperarm_r=((-.15, -.13, -1), 0), lowerarm_r=((-.03, -.30, -1), -28), hand_r=((.0, -.30, -1), -62)); J = dict(l=(10, 0), r=(14, 0))
        if nama == 'berdiri_condong':
            G = dict(pelvis=(27, 0, 0), spine_01=(33, 0, 0), spine_02=(39, 1, 0), spine_03=(44, 2, 0), neck_01=(20, 0, 0), kepala=(-9, -7, 0)); A.update(thigh_l=((.06, .26, -1), 0), thigh_r=((-.06, .44, -1), 0), calf_l=((.02, .36, -1), 0), calf_r=((-.02, .62, -1), 0), foot_l=((.06, -1, -.52), 0), foot_r=((-.10, -1, -.62), 0), clavicle_l=((1, -.62, .10), 0), clavicle_r=((-1, -.70, .16), 0), upperarm_l=((.30, -1, -.10), 0), lowerarm_l=((.05, -1, .10), 35), hand_l=((.04, -1, .22), 70), upperarm_r=((-.26, -1, .06), 0), lowerarm_r=((-.08, -1, .20), -35), hand_r=((-.02, -1, .16), -72)); J = dict(l=(-2, 11), r=(6, 12))
    urut = ['akar']
    while len(urut) < len(N): urut += [n for n in N if n not in urut and I[n] in urut]
    def susun(geser):
        R.clear(); p.clear(); R['akar'] = Ro.identity(); p['akar'] = np.zeros(3)
        for n in urut[1:]:
            i = I[n]; p[n] = p[i] + R[i].apply(O[n] - O[i]) if i != 'akar' else O[n] + geser; s = n[-1]
            if s in IK and n.startswith('upperarm') and geser.any(): # sasaran pergelangan dalam ruang dunia
                T, kutub, dh, t = IK[s]; T = np.array([T[0], T[1], TS[s] if T[2] is None else T[2]]); l1 = np.linalg.norm(U['upperarm_' + s] - O['upperarm_' + s]); l2 = np.linalg.norm(O['hand_' + s] - O['lowerarm_' + s]); v = T - p[n]; L = min(np.linalg.norm(v), (l1 + l2) * .995); u = v / np.linalg.norm(v); c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); k = np.array(kutub, float); k -= u * (u @ k); k /= np.linalg.norm(k); siku = u * c + k * np.sqrt(max(1 - c * c, 0)); A[n] = (siku, 0); A['lowerarm_' + s] = (u * L - siku * l1, t * .45); A['hand_' + s] = (dh, t)
            if n in G: R[n] = E(*G[n])
            elif n in A: d, t = A[n]; d0 = U[n] - O[n]; R[n] = Ro.from_rotvec(np.radians(t) * np.asarray(d, float) / np.linalg.norm(d)) * R0(n, d0, d, R, i)
            elif n.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'):
                j, r, s = n.split('_'); tk, rg = J[s]; h = R[i]; ax = U['hand_' + s] - O['hand_' + s]; sb = np.cross(O[f'index_01_{s}'] - O[f'pinky_01_{s}'], ax); sb /= np.linalg.norm(sb); q_ = O[f'index_01_{s}'] - O[f'pinky_01_{s}']; q_ /= np.linalg.norm(q_); tel = sb * (1 if s == 'l' else -1)
                k = dict(index=.8, middle=1., ring=1.12, pinky=1.25, thumb=.45)[j]; b = dict(index=1., middle=.25, ring=-.5, pinky=-1.3, thumb=1.5)[j]; q = Ro.from_rotvec(np.radians(-tk * k) * q_ * (1 if s == 'l' else -1)); R[n] = h * (q if r != '01' else Ro.from_rotvec(np.radians(rg * b) * tel) * q)
            else: R[n] = R[i]
        return {n: (R[n].as_matrix(), p[n]) for n in N}
    nol = np.zeros(3); TS = dict(l=.65, r=.65); H = susun(nol)
    if badan is None: return H
    V, W = badan; X = lbs(D, H, V, W); ki = W[:, [N.index('foot_l'), N.index('ball_l')]].sum(1) > .8; ka = W[:, [N.index('foot_r'), N.index('ball_r')]].sum(1) > .8
    if duduk: # pantat di dudukan, telapak di lantai (paha dimiringkan seperlunya), tangan di meja dan paha
        m = (np.abs(X[:, 1] - H['pelvis'][1][1]) < .16) & (np.abs(X[:, 0]) < .2) & (W[:, [N.index(q) for q in ('pelvis', 'thigh_l', 'thigh_r')]].sum(1) > .6); g = np.array([0, -H['pelvis'][1][1], KURSI + .004 - np.percentile(X[m, 2], 1.0)])
        for _ in range(6):
            H = susun(g); X = lbs(D, H, V, W)
            for s, q in (('l', ki), ('r', ka)): e = X[q, 2].min() - SOL; d, t = A['thigh_' + s]; d = np.array(d, float); d[2] -= e / .42; A['thigh_' + s] = (d, t)
            pw = (np.abs(X[:, 0] - .125) < .05) & (np.abs(X[:, 1] + .36) < .10) & (W[:, N.index('thigh_l')] > .5); TS['l'] = X[pw, 2].max() + .050 if pw.any() else .65
    else: g = np.array([0, 0, SOL - min(X[ki, 2].min(), X[ka, 2].min())])
    return susun(g)
SOL = .014 # tebal sol di bawah telapak
def R0(n, d0, d, R, i): # arah anggota badan: mulai dari orientasi induk supaya puntirnya wajar
    s = n[-1]; par = R[i] if n.startswith(('calf', 'foot', 'ball', 'hand', 'lowerarm')) else (R['spine_03'] if n.startswith('clavicle') else R['pelvis'] if n.startswith('thigh') else R[i]); return ke(par.apply(d0), d) * par
def lbs(D, H, V, W):
    N = [str(n) for n in D['nama']]; O = D['pangkal']; X = np.zeros_like(V, float)
    for j, n in enumerate(N):
        m = W[:, j] > 0
        if m.any(): R, p = H[n]; X[m] += W[m, j:j + 1] * ((V[m] - O[j]) @ R.T + p)
    return X
def lbs_balik(D, H, X, W): # posisi berpose -> ruang ikat
    N = [str(n) for n in D['nama']]; O = D['pangkal']; A = np.zeros((len(X), 3, 3)); t = np.zeros((len(X), 3))
    for j, n in enumerate(N): R, p = H[n]; A += W[:, j, None, None] * R; t += W[:, j:j + 1] * (p - R @ O[j])
    return np.linalg.solve(A, (X - t)[..., None])[..., 0]
if __name__ == '__main__':
    import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import intip; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); v = sys.argv[1] if len(sys.argv) > 1 else 'a'; D = np.load(K + f'tmp/alpa_{v}_dasar.npz'); L = []
    for n in POSE:
        H = pose(D, n, (D['badan_V'][:13380], D['badan_W'][:13380])); O = [(lbs(D, H, D[q + '_V'], D[q + '_W']), D[q + '_F'], w) for q, w in (('badan', (.75, .6, .5)), ('atas', (.45, .5, .6)), ('bawah', (.3, .35, .5)), ('sepatu', (.5, .4, .35)), ('rambut', (.15, .13, .12))) if q + '_F' in D]
        if n[:6] != 'berdir': b = np.array([[x, y, z] for x in (-.21, .21) for y in (-.2, .22) for z in (.43, .45)]); O.append((b, np.array([[1, 3, 7, 5], [0, 1, 5, 4], [2, 3, 7, 6], [0, 1, 3, 2], [4, 5, 7, 6]]), (.4, .3, .2))); t = np.array([[-.42, -.55, .68], [-.12, -.55, .68], [-.12, -.18, .68], [-.42, -.18, .68]]); O.append((t, np.array([[0, 1, 2, 3]]), (.45, .35, .2)))
        L.append(O)
    intip.gambar(L, [30, 100, -45], K + f'tmp/pose_{v}.jpg', kolom=9, uk=(300, 440), pusat=(0, -.1, .85), tinggi=1.95, rapat=2.)
