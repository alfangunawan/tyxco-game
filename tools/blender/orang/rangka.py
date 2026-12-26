"""Rangka Bip01 (rest persis Rocketbox seperti dibaca Godot) dipaskan ke sendi MakeHuman. Kulit diikat pada pose asli MakeHuman."""
import json, numpy as np
from mh import *
_j = None
def acuan(wanita):
    global _j
    if _j is None: _j = json.load(open(K + 'rangka.json'))
    return _j['mbak_a' if wanita else 'raka']['tulang']
def q2r(q):
    x, y, z, w = np.asarray(q, float) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def bingkai(d, r):
    x = d / np.linalg.norm(d); z = np.cross(x, r); z /= np.linalg.norm(z); return np.stack([x, np.cross(z, x), z], 1)
JARI = {'Finger0': 1, 'Finger1': 2, 'Finger2': 3, 'Finger3': 4, 'Finger4': 5}; UE = {'thumb': 'Finger0', 'index': 'Finger1', 'middle': 'Finger2', 'ring': 'Finger3', 'pinky': 'Finger4'}
class Rangka:
    def __init__(s, V, wanita=False, tengah_mata=None):
        """V: titik MakeHuman lengkap (19158) pada pose asli."""
        t = acuan(wanita); s.nama = [b['nama'] for b in t]; s.induk = [b['induk'] for b in t]; s.q = [b['q'] for b in t]; n = s.n = len(t); ix = s.ix = {b[6:] if len(b) > 6 else 'akar': i for i, b in enumerate(s.nama)}
        rg = np.array([b['gb'] for b in t]).reshape(n, 3, 3); rp = np.array([b['g'] for b in t]); s.rb = rg; J = lambda k: sendi(V, k); p = np.zeros((n, 3)); R = np.tile(np.eye(3), (n, 1, 1))
        pel, leh, kep = J('pelvis'), J('neck'), J('head'); pin = (J('l-upper-leg') + J('r-upper-leg')) / 2; p[0] = p[1] = [0, pin[1], pin[2]]
        # ruas punggung menurut perbandingan Rocketbox, mengikuti lengkung sendi MakeHuman
        ys = [rp[ix[k], 1] for k in ('Spine', 'Spine1', 'Spine2')]; y0, y1 = rp[0, 1], rp[ix['Neck'], 1]; jm = np.array([J(f'spine-{k}') for k in (4, 3, 2, 1)] + [leh]); jm = jm[np.argsort(jm[:, 1])]
        for k, y in zip(('Spine', 'Spine1', 'Spine2'), ys): q = p[0, 1] + (leh[1] - p[0, 1]) * (y - y0) / (y1 - y0); p[ix[k]] = [0, q, np.interp(q, np.r_[p[0, 1], jm[:, 1]], np.r_[p[0, 2], jm[:, 2]])]
        p[ix['Neck']], p[ix['Head']] = leh, kep; sk = (J('head-2')[1] - kep[1]) / .19 if False else 1.
        for a, b in (('L', 'l'), ('R', 'r')):
            j = lambda k: J(f'{b}-{k}'); S = [j('clavicle'), j('shoulder'), j('elbow'), j('hand')]; i = [ix[f'{a} {k}'] for k in ('Clavicle', 'UpperArm', 'Forearm', 'Hand')]
            p[i[0]] = S[0] * .45 + S[1] * .55 * np.array([.65, 1, 1]) if False else S[0]
            p[i[1]], p[i[2]], p[i[3]] = S[1], S[2], S[3]
            R[i[1]] = bingkai(rp[i[2]] - rp[i[1]], rp[i[3]] - rp[i[2]]) @ bingkai(S[2] - S[1], S[3] - S[2]).T; R[i[2]] = bingkai(rp[i[3]] - rp[i[2]], rp[i[2]] - rp[i[1]]) @ bingkai(S[3] - S[2], S[2] - S[1]).T
            lr = rp[ix[f'{a} Finger1']] - rp[ix[f'{a} Finger4']]; lm = j('finger-2-1') - j('finger-5-1'); R[i[3]] = bingkai(rp[ix[f'{a} Finger2']] - rp[i[3]], lr) @ bingkai(j('finger-3-1') - S[3], lm).T
            for f, m in JARI.items():
                for u in range(3):
                    b0 = ix[f'{a} {f}' + ('' if u == 0 else str(u))]; p[b0] = j(f'finger-{m}-{u + 1}'); d = j(f'finger-{m}-{u + 2}') - p[b0]
                    ar, am = (lr, lm) if m > 1 else (rp[ix[f'{a} Finger1']] - rp[i[3]], j('finger-2-1') - S[3]); R[b0] = bingkai(rg[b0][:, 0], ar) @ bingkai(d, am).T
            h, l, c, tt = j('upper-leg'), j('knee'), j('ankle'), j('foot-1'); i = [ix[f'{a} {k}'] for k in ('Thigh', 'Calf', 'Foot', 'Toe0')]; dep = np.array([0, 0, 1.]); atas = np.array([0, 1., 0]); p[i[0]], p[i[1]], p[i[2]], p[i[3]] = h, l, c, tt
            R[i[0]] = bingkai(rp[i[1]] - rp[i[0]], dep) @ bingkai(l - h, dep).T; R[i[1]] = bingkai(rp[i[2]] - rp[i[1]], dep) @ bingkai(c - l, dep).T; dt = lambda v: v * [1, 0, 1]; R[i[2]] = R[i[3]] = bingkai(dt(rp[i[3]] - rp[i[2]]), atas) @ bingkai(dt(tt - c), atas).T
        s.B = np.einsum('nji,njk->nik', R, rg); s.R = R
        for a, b in (('L', 'l'), ('R', 'r')): p[ix[f'{a}Eye']] = tengah_mata[b] if tengah_mata else V[grup(f'helper-{b}-eye')].mean(0)
        for i in range(n): # tulang wajah lain: letak menurut kepala Rocketbox, diskalakan menurut jarak mata
            if s.induk[i] == ix['Head'] and not s.nama[i].endswith('Eye') or s.induk[i] == ix['MJaw']: p[i] = kep + (rp[i] - rp[ix['Head']]) * ((p[ix['LEye'], 1] - kep[1]) / (rp[ix['LEye'], 1] - rp[ix['Head'], 1]))
        s.p = p; s.t = np.zeros((n, 3))
        for i in range(n):
            if s.induk[i] >= 0: s.t[i] = s.B[s.induk[i]].T @ (p[i] - p[s.induk[i]])
        s.t[0] = [0, p[0, 1], 0]; s.p0z = p[0, 2]
    def global_(s, q=None, akar=None):
        """Transform dunya semua tulang. q: dict indeks -> quaternion (menggantikan rest)."""
        R = np.zeros((s.n, 3, 3)); p = np.zeros((s.n, 3)); q = q or {}
        for i in range(s.n):
            r = q2r(q.get(i, s.q[i])); t = s.t[i] if not (i == 0 and akar is not None) else akar
            if s.induk[i] < 0: R[i], p[i] = r, t
            else: R[i] = R[s.induk[i]] @ r; p[i] = p[s.induk[i]] + R[s.induk[i]] @ t
        return R, p
    def pose(s, V, W, q=None, akar=None):
        """LBS dari pose ikat ke pose tulang q."""
        R, p = s.global_(q, akar); M = np.einsum('nij,nkj->nik', R, s.B); T = p - np.einsum('nij,nj->ni', M, s.p); return np.einsum('vn,nij,vj->vi', W, M, V) + W @ T
    def ada_klip(s, nama):
        try: s.klip(nama, 0); return True
        except KeyError: return False
    def klip(s, nama, w=0):
        """Pose dari klip.json pada contoh waktu ke-w (0..4)."""
        global _k
        if '_k' not in globals(): _k = json.load(open(K + 'klip.json'))
        t = _k[nama]['trek']; q = {}; a = None
        for i, n in enumerate(s.nama):
            if n + '|r' in t: q[i] = t[n + '|r'][w]
        if s.nama[0] + '|p' in t: v = t[s.nama[0] + '|p'][w]; a = np.array([0, v[1] * s.t[0][1] / .9018, 0])
        return q, a
    def bobot(s, V):
        """Bobot 19158 x n dari rig game_engine; ruas punggung dibagi ulang menurut tinggi supaya lentur merata."""
        nm, W = bobot('game_engine'); H = np.zeros((len(W), s.n)); pg = np.zeros(len(W))
        for k, w in zip(nm, W.T):
            sisi = {'l': 'L ', 'r': 'R '}.get(k[-1]) if k[-2:] in ('_l', '_r') else ''; d = k[:-2] if sisi else k
            if d.startswith('spine'): pg += w; continue
            if d == 'pelvis': pg += w; continue
            if d[:-3] in UE: u = int(d[-1]) - 1; e = UE[d[:-3]] + ('' if u == 0 else str(u))
            else: e = {'neck_01': 'Neck', 'head': 'Head', 'clavicle': 'Clavicle', 'upperarm': 'UpperArm', 'lowerarm': 'Forearm', 'hand': 'Hand', 'thigh': 'Thigh', 'calf': 'Calf', 'foot': 'Foot', 'ball': 'Toe0'}.get(d)
            if e is None: print('lewat', k); continue
            H[:, s.ix[sisi + e]] += w
        y = V[:, 1]; js = [s.p[s.ix[k], 1] for k in ('Spine', 'Spine1', 'Spine2')]; leb = .055; hl = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); a = [hl((y - (q - leb)) / (2 * leb)) for q in js]
        for k, w in zip(('Pelvis', 'Spine', 'Spine1', 'Spine2'), (1 - a[0], a[0] * (1 - a[1]), a[0] * a[1] * (1 - a[2]), a[0] * a[1] * a[2])): H[:, s.ix[k]] += pg * w
        return H / np.maximum(H.sum(1, keepdims=True), 1e-9)
    def ikat_terbalik(s): # inverseBindMatrices (n,4,4)
        M = np.tile(np.eye(4), (s.n, 1, 1)); M[:, :3, :3] = s.B.transpose(0, 2, 1); M[:, :3, 3] = -np.einsum('nji,nj->ni', s.B, s.p); return M
