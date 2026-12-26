"""Pembaca aset .mhclo: memasang jala baju/rambut/alis/gigi ke badan apa pun, sekaligus memindahkan bobot dan blendshape."""
import numpy as np, glob, os
S = 'D:/CLAUDE-CODE/tyxco-game/.tools/mpfb/data/sistem/'
class Mhclo:
    def __init__(s, jalur): # jalur relatif, mis. clothes/male_casualsuit02/male_casualsuit02
        f = S + jalur + '.mhclo'; R, W, D = [], [], []; s.skala = {}; hapus = []; bagian = None; s.obj = None
        for l in open(f, encoding='utf8', errors='ignore'):
            p = l.split()
            if not p or l[0] == '#': continue
            if p[0] == 'verts': bagian = 'v'; continue
            if p[0] == 'delete_verts': bagian = 'h'; continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): s.skala[p[0][0]] = (int(p[1]), int(p[2]), float(p[3])); continue
            if p[0] == 'obj_file': s.obj = os.path.join(os.path.dirname(f), p[1]); continue
            if bagian == 'v' and p[0].lstrip('-').isdigit():
                if len(p) == 1: R.append([int(p[0])] * 3); W.append([1, 0, 0]); D.append([0, 0, 0])
                else: R.append([int(x) for x in p[:3]]); W.append([float(x) for x in p[3:6]]); D.append([float(x) for x in p[6:9]] if len(p) >= 9 else [0, 0, 0])
            elif bagian == 'h':
                q = l.replace('-', ' - ').split(); i = 0
                while i < len(q):
                    if i + 2 < len(q) and q[i + 1] == '-': hapus += range(int(q[i]), int(q[i + 2]) + 1); i += 3
                    else:
                        if q[i].isdigit(): hapus.append(int(q[i]))
                        i += 1
        s.R, s.W, s.D, s.hapus = np.array(R), np.array(W), np.array(D), np.array(sorted(set(hapus)), int); VT, F, FT = [], [], []; nv = 0
        for l in open(s.obj, encoding='utf8', errors='ignore'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': nv += 1
            elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
            elif p[0] == 'f':
                q = [x.split('/') for x in p[1:]]; a = [int(x[0]) - 1 for x in q]; b = [int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in q]
                for k in range(1, len(a) - 1): F.append([a[0], a[k], a[k + 1]]); FT.append([b[0], b[k], b[k + 1]])
        s.F, s.FT = np.array(F), np.array(FT); s.UV = np.array(VT) if VT else np.zeros((nv, 2)); s.UV = np.stack([s.UV[:, 0], 1 - s.UV[:, 1]], 1); assert nv == len(s.R), (nv, len(s.R))
    def pasang(s, V):
        k = np.ones(3)
        for i, a in enumerate('xyz'):
            if a in s.skala: p, q, d = s.skala[a]; k[i] = abs(V[p, i] - V[q, i]) / d
        return np.einsum('ij,ijk->ik', s.W, V[s.R]) + s.D * k
    def pindah(s, B): return np.einsum('ij,ijk->ik', s.W, B[s.R]) # bobot atau perpindahan blendshape
