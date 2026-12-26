"""Pemuat data tubuh dasar MakeHuman (CC0): titik, muka per kelompok, UV, target, tulang, bobot. Hanya membaca data."""
import numpy as np, gzip, json, os
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/mpfb/data/mpfb/data/'  # data bersama, hanya dibaca
def dasar():
    v, vt, f, ft, g, kel, G = [], [], [], [], None, [], {}
    for b in open(D + '3dobjs/base.obj'):
        a = b.split()
        if not a: continue
        if a[0] == 'v': v.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': vt.append([float(x) for x in a[1:3]])
        elif a[0] == 'g': g = a[1]
        elif a[0] == 'f': q = [x.split('/') for x in a[1:]]; f.append([int(x[0]) - 1 for x in q]); ft.append([int(x[1]) - 1 for x in q]); kel.append(g)
    return np.array(v), np.array(vt), np.array(f), np.array(ft), np.array(kel)
def target(n):
    i, d = [], []
    for b in gzip.open(D + 'targets/' + n + '.target.gz', 'rt'):
        a = b.split()
        if len(a) == 4 and a[0][0] != '#': i.append(int(a[0])); d.append([float(x) for x in a[1:]])
    return np.array(i, int), np.array(d).reshape(-1, 3)
def pakai(v, daftar):
    v = v.copy()
    for n, k in daftar.items():
        if k: i, d = target(n); v[i] += d * k
    return v
def ke_blender(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * .1  # Y ke atas, desimeter -> Z ke atas, meter, muka ke -Y
def tulang(v, rig='game_engine'):
    """{nama: (pangkal, ujung, induk, roll)} dalam koordinat blender, v sudah ke_blender."""
    r = json.load(open(D + f'rigs/standard/rig.{rig}.json')); r = r.get('bones', r); kub = {}; kel = KEL
    def titik(q):
        s = q['strategy']
        if s == 'CUBE': return v[kel[q['cube_name']]].mean(0)
        if s == 'VERTEX': return v[q['vertex_index']]
        if s == 'MEAN': return v[q['vertex_indices']].mean(0)
        raise ValueError(s)
    return {n: (titik(b['head']), titik(b['tail']), b['parent'] or None, b['roll']) for n, b in r.items()}
def bobot(n, rig='game_engine'):
    w = json.load(open(D + f'rigs/standard/weights.{rig}.json')); w = w.get('weights', w); nm = list(w); W = np.zeros((n, len(nm)))
    for j, q in enumerate(nm):
        for i, x in w[q]: W[i, j] = x
    return nm, W
_g = json.load(open(D + 'mesh_metadata/basemesh_vertex_groups.json')); KEL = {}
for _n, _r in _g.items(): KEL[_n] = np.array([i for q in _r for i in (range(q[0], q[1] + 1) if isinstance(q, list) else [q])])
