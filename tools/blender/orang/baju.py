"""Baju: jala dasar dari baju MakeHuman (CC0) dilonggarkan, dijatuhkan dengan simulasi kain di Blender pada pose hampir diam, lalu dikembalikan ke pose ikat."""
import numpy as np, subprocess, os, hashlib, pickle
from scipy.spatial import cKDTree
from mh import *; import gbr; from pakaian_mh import *; from derau import *
GB = 'D:/Data Kuliah/Semester 3/Prak OOP/GIT/Git/usr/bin/bash.exe'
def poli(m): # segiempat asli dari .obj supaya simulasi rata
    F, U = [], []
    for l in open(m.obj, encoding='utf8', errors='ignore'):
        p = l.split()
        if p and p[0] == 'f': q = [x.split('/') for x in p[1:]]; a = [int(x[0]) - 1 for x in q]; b = [int(x[1]) - 1 for x in q]; F.append(a + [-1] * (4 - len(a))); U.append(b + [-1] * (4 - len(b)))
    return np.array(F), np.array(U)
class Kain:
    """V titik (pose asli), F segiempat (-1 = segitiga), U uv per sudut (v ke bawah), W bobot."""
    def __init__(s, V, F, U, W): s.V, s.F, s.U, s.W = V, F, U, W
    def saring(s, q): # q: topeng sisi
        F, U = s.F[q], s.U[q]; u = np.unique(F[F >= 0]); r = np.full(len(s.V) + 1, -1); r[u] = np.arange(len(u)); return Kain(s.V[u], r[F], U, s.W[u])
    def pulau(s):
        ind = np.arange(len(s.V))
        def c(i):
            while ind[i] != i: ind[i] = ind[ind[i]]; i = ind[i]
            return i
        for f in s.F:
            a = c(f[0])
            for x in f[1:]:
                if x >= 0: ind[c(x)] = a
        return np.array([c(f[0]) for f in s.F])
    def bagi(s):
        """Satu kali pembagian linier; titik asli tetap di depan."""
        n = len(s.V); F = s.F; e = {}; tV, tW = [], []
        def tengah(a, b):
            k = (a, b) if a < b else (b, a)
            if k not in e: e[k] = n + len(tV); tV.append((s.V[a] + s.V[b]) / 2); tW.append((s.W[a] + s.W[b]) / 2)
            return e[k]
        NF, NU = [], []
        for f, u in zip(F.tolist(), s.U):
            k = 4 if f[3] >= 0 else 3; m = [tengah(f[i], f[(i + 1) % k]) for i in range(k)]; um = [(u[i] + u[(i + 1) % k]) / 2 for i in range(k)]; c = n + len(tV); tV.append(s.V[f[:k]].mean(0)); tW.append(s.W[f[:k]].mean(0)); uc = u[:k].mean(0)
            for i in range(k): NF.append([f[i], m[i], c, m[i - 1]]); NU.append([u[i], um[i], uc, um[i - 1]])
        return Kain(np.concatenate([s.V, tV]), np.array(NF), np.array(NU), np.concatenate([s.W, tW]))
    def tri(s):
        a = s.F[:, [0, 1, 2]]; q = s.F[:, 3] >= 0; b = s.F[q][:, [0, 2, 3]]; return np.concatenate([a, b]), np.concatenate([s.U[:, [0, 1, 2]], s.U[q][:, [0, 2, 3]]])
    def normal(s): return gbr.normal(s.V, s.tri()[0])
    def tepi(s): # titik pada tepi terbuka
        T = s.tri()[0]; e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); return np.unique(u[c == 1]), u[c == 1]
def dari_mh(nama, V, W, pulau=None):
    """pulau: urutan pulau (terbesar dulu) yang diambil."""
    m = Mhclo(nama); F, U = poli(m); uv = np.concatenate([m.UV, [[0, 0]]]); k = Kain(m.pasang(V), F, uv[U], m.pindah(W))
    if pulau is None: return k
    p = k.pulau(); u, c = np.unique(p, return_counts=True); u = u[np.argsort(-c)]; return k.saring(np.isin(p, u[list(np.atleast_1d(pulau))]))
def pose_sim(rg, wanita, q=.8):
    """Pose hampir diam: antara rest dan klip diam, lengan sedikit renggang."""
    k, a = rg.klip('f_idle_breathe_01' if wanita else 'm_idle_breathe_01', 0); r = {}
    for i, b in k.items():
        x, y = np.array(rg.q[i]), np.array(b); y = -y if x @ y < 0 else y; n = rg.nama[i]; w = q if 'UpperArm' in n or 'Clavicle' in n else (0 if any(z in n for z in ('Spine', 'Pelvis', 'Neck', 'Head', 'Thigh', 'Calf', 'Foot', 'Toe')) or i == 0 else q); z = x * (1 - w) + y * w; r[i] = z / np.linalg.norm(z)
    return r
def matriks(rg, q):
    R, p = rg.global_(q, None); M = np.einsum('nij,nkj->nik', R, rg.B); return M, p - np.einsum('nij,nj->ni', M, rg.p)
def ke_pose(V, W, M, T): return np.einsum('vn,nij,vj->vi', W, M, V, optimize=True) + W @ T
def ke_asli(P, W, M, T): return np.einsum('vij,vj->vi', np.linalg.inv(np.einsum('vn,nij->vij', W, M, optimize=True)), P - W @ T)
def jatuhkan(nama, kn, kp, tubruk, wan, bagi=2, target=2600, longgar=None, pin=None, susut=None, susut_maks=.3, bingkai=45, massa=.25, tarik=12., lentur=.4, mutu=6, jarak=.004, tebal=.003, gesek=8., kuat_pin=1., halus=2, sendiri=False, ubah=None, q=.8, riak=.004, lindung=.15, angkat=False, jaga=None):
    """-> (tinggi: Kain pose asli hasil simulasi, ringan: dict V,F,U,W). tubruk: list (V pose asli, F segitiga, W)."""
    rg = kp.rg; M, T = matriks(rg, pose_sim(rg, wan, q)); k = Kain(kn.V.copy(), kn.F, kn.U, kn.W)
    for _ in range(bagi): k = k.bagi()
    P = ke_pose(k.V, k.W, M, T); N = gbr.normal(P, k.tri()[0]); 
    if longgar is not None: P = P + N * longgar(k.V, N)[:, None]
    if ubah is not None: P = ubah(P, k)
    if riak: P = P + N * (riak * fbm(k.V, 9, 5, 2))[:, None]
    if angkat: # titik yang mulai di dalam lapis kain sebelumnya dinaikkan ke luar
        from pakaian import _tembak
        for a, b, c in tubruk[1:] * 2:
            X = ke_pose(a, c, M, T).astype(float); A, B, C = X[b[:, 0]], X[b[:, 1]], X[b[:, 2]]; N = gbr.normal(P, k.tri()[0]).astype(float); t = _tembak(P.astype(float), N, A, B, C, .035); t = np.where(t < 9, t + .008, 0); ar_ = [rg.ix[f'{x} {n}'] for x in 'LR' for n in ('Clavicle', 'UpperArm', 'Forearm', 'Hand')]; t = t * hl(.25, .05, k.W[:, ar_].sum(1)) * hl(rg.p[rg.ix['L UpperArm'], 1] - .16, rg.p[rg.ix['L UpperArm'], 1] - .21, k.V[:, 1]) # hanya badan bagian bawah, bukan lengan
            e = k.tri()[0]; e = np.concatenate([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); g_ = t.copy()
            for _ in range(6): s_ = np.zeros(len(P)); n_ = np.zeros(len(P)); np.add.at(s_, e[:, 0], g_[e[:, 1]]); np.add.at(n_, e[:, 0], 1); g_ = np.maximum(t, s_ / np.maximum(n_, 1))
            P = P + N * g_[:, None]
    d = dict(V=P, F=k.F, pin=np.zeros(len(P)) if pin is None else pin(k.V, k), susut=np.zeros(len(P)) if susut is None else susut(k.V, k), susut_maks=susut_maks, bingkai=bingkai, massa=massa, tarik=tarik, lentur=lentur, mutu=mutu, jarak=jarak, tebal=tebal, gesek=gesek, kuat_pin=kuat_pin, halus=halus, sendiri=sendiri, target=target, n_tubruk=len(tubruk))
    for i, (a, b, c) in enumerate(tubruk): d[f'TV{i}'] = ke_pose(a, c, M, T); d[f'TF{i}'] = b
    # uv per sudut mengikuti sisi: segitiga punya 3 sudut
    d['UV'] = np.concatenate([u[:4 if f[3] >= 0 else 3, :2] for f, u in zip(k.F, k.U)]); ks = hashlib.md5(b''.join(np.asarray(v).tobytes() for n_, v in d.items() if n_ not in ('target', 'halus'))).hexdigest(); te = k.tepi()[0]; bb = np.ones(len(P)); bb[te] = lindung
    if len(te): bb = np.minimum(bb, lindung + (1 - lindung) * hl(.004, .02, cKDTree(k.V[te]).query(k.V)[0]))
    if jaga is not None: bb = np.minimum(bb, 1 - .85 * jaga(k.V))
    for b_ in 'LR': bb = np.minimum(bb, .3 + .7 * hl(.09, .15, np.linalg.norm(k.V - kp.rg.p[kp.rg.ix[f'{b_} UpperArm']], axis=1))) # bahu dijaga bulat
    f1, f2, f3, fk = (K + f'tmp/s_{nama}{x}' for x in ('_i.npz', '_o.npz', '_h.npy', '.txt')); kd = ks + hashlib.md5(repr((target, halus, bb.sum())).encode()).hexdigest(); lama = open(fk).read() if os.path.exists(fk) and os.path.exists(f2) else ''
    if lama != kd:
        if os.environ.get('TANPA_SIM'): raise SystemExit('simulasi belum ada: ' + nama)
        if lama[:32] == ks: d.update(bingkai=0, HS=np.load(f3), n_tubruk=0) # simulasi sudah ada, hanya disederhanakan ulang
        d['bebas'] = bb; np.savez(f1, **d)
        for coba in range(3): # Blender kadang mati mendadak saat memori sempit
            r = subprocess.run([GB, '/d/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/bl.sh', 'kain_' + nama, 'py/kain.py', f1, f2], capture_output=True, text=True, env=dict(os.environ, BATAS='500')); print(nama, r.stdout.strip().replace('\n', ' | '), r.stderr[-200:], flush=True)
            if not r.returncode: break
        if r.returncode: raise RuntimeError(nama)
        np.save(f3, np.load(f2)['H']); open(fk, 'w').write(kd)
    o = np.load(f2); H = o['H']; tr = cKDTree(H); LV = o['LV'].astype(float); dd, ii = tr.query(LV, 4); w = 1 / (dd + 1e-5); w /= w.sum(1, keepdims=True); LW = np.einsum('ij,ijk->ik', w, k.W[ii]); tg = Kain(ke_asli(H, k.W, M, T), k.F, k.U, k.W); tg.V0 = k.V; tg.Vs = H; return tg, dict(V=ke_asli(LV, LW, M, T), F=o['LF'], U=o['LU'], W=LW)
def ringankan(nama, V, F, U, W, target):
    """Kurangi segitiga jala tetap (tanpa simulasi)."""
    F4 = np.concatenate([F, np.full((len(F), 1), -1)], 1) if F.shape[1] == 3 else F; n = np.array([3 if f[3] < 0 else 4 for f in F4]); d = dict(V=V, F=F4, UV=np.concatenate([u[:k, :2] for u, k in zip(U, n)]), pin=np.zeros(len(V)), susut=np.zeros(len(V)), susut_maks=0, bingkai=0, massa=1, tarik=1, lentur=1, mutu=1, jarak=.01, tebal=.01, gesek=1, kuat_pin=1, halus=0, sendiri=False, target=target, n_tubruk=0); h = hashlib.md5(b''.join(np.asarray(v).tobytes() for v in d.values())).hexdigest(); f1, f2, fk = (K + f'tmp/r_{nama}{x}' for x in ('_i.npz', '_o.npz', '.txt'))
    if not (os.path.exists(fk) and open(fk).read() == h and os.path.exists(f2)):
        if os.environ.get('TANPA_SIM'): raise SystemExit('penyederhanaan belum ada: ' + nama)
        np.savez(f1, **d); r = subprocess.run([GB, '/d/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/bl.sh', 'ringan_' + nama, 'py/kain.py', f1, f2], capture_output=True, text=True, env=dict(os.environ, BATAS='200')); print(nama, r.stdout.strip().replace('\n', ' | '), flush=True)
        if r.returncode: raise RuntimeError(nama)
        open(fk, 'w').write(h)
    o = np.load(f2); LV = o['LV'].astype(float); dd, ii = cKDTree(V).query(LV, 3); w = 1 / (dd + 1e-6); w /= w.sum(1, keepdims=True); return dict(V=LV, F=o['LF'], U=o['LU'], W=np.einsum('ij,ijk->ik', w, W[ii]))
def tubruk_badan(kp, kepala=False, tangan=True):
    """Badan untuk tabrakan tanpa jari dan (biasanya) tanpa kepala; titik yang tak dipakai dibuang."""
    rg = kp.rg; V, W = kp.V[:NB], kp.W[:NB]; b = W[:, [i for n, i in rg.ix.items() if 'Finger' in n or 'Toe' in n]].sum(1) > .5
    if not kepala: b |= W[:, [i for n, i in rg.ix.items() if n == 'Head' or 'MJaw' in n or 'Eye' in n]].sum(1) > .85
    if not tangan: b |= W[:, [i for n, i in rg.ix.items() if n in ('L Hand', 'R Hand')]].sum(1) > .6
    T = segitiga(F[(F < NB).all(1)]); T = T[~b[T].any(1)]; u = np.unique(T); r = np.full(NB, -1); r[u] = np.arange(len(u)); return V[u], r[T], W[u]
def tubruk_ringan(rn): return rn['V'], rn['F'], rn['W']
def tubruk_kain(k): return (k.V, k.tri()[0], k.W)
