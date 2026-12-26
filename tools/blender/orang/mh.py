"""Inti MakeHuman tanpa add-on: jala dasar hm08, target, sendi, bobot. Satuan meter, Y atas, muka +Z (sama dengan Godot)."""
import numpy as np, gzip, json, os
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/mpfb/data/mpfb/data/'; K = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/'
def _muat():
    f = K + 'tmp/dasar.npz'
    if os.path.exists(f): z = np.load(f, allow_pickle=True); return z['V'], z['VT'], z['F'], z['FT'], z['G'], list(z['nama'])
    V, VT, F, FT, G, nama, g = [], [], [], [], [], [], -1
    for l in open(D + '3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': 
            if p[1] not in nama: nama.append(p[1])
            g = nama.index(p[1])
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]; a = [int(x[0]) - 1 for x in q]; b = [int(x[1]) - 1 for x in q]
            if len(a) == 3: a.append(a[0]); b.append(b[0])
            F.append(a); FT.append(b); G.append(g)
    r = np.array(V), np.array(VT), np.array(F), np.array(FT), np.array(G); np.savez(f, V=r[0], VT=r[1], F=r[2], FT=r[3], G=r[4], nama=np.array(nama, object)); return *r, nama
V0, VT, F, FT, G, GRUP = _muat()
_t = {}
def target(p):
    if p not in _t:
        f = D + 'targets/' + p + '.target.gz'
        if not os.path.exists(f): raise FileNotFoundError(p)
        a = np.array([[float(x) for x in l.split()] for l in gzip.open(f, 'rt') if l.strip() and l[0] not in '#"']); d = np.zeros_like(V0)
        if len(a): d[a[:, 0].astype(int)] = a[:, 1:4]
        _t[p] = d
    return _t[p]
def _bagi(v, a, b, c): # nilai 0..1 menjadi bobot tiga ambang
    return {a: max(0, 1 - 2 * v), b: 1 - abs(2 * v - 1), c: max(0, 2 * v - 1)}
def makro(cowok, umur, otot, berat, tinggi, proporsi, ras, cup=.5, kencang=.5):
    """umur: tahun; lainnya 0..1; ras: dict asian/caucasian/african jumlah 1."""
    a = {'young': 1 - max(0, (umur - 25) / 65), 'old': max(0, (umur - 25) / 65)} if umur >= 25 else {'child': (25 - umur) / 14., 'young': 1 - (25 - umur) / 14.}
    j = {'male': cowok, 'female': 1 - cowok}; o = _bagi(otot, 'minmuscle', 'averagemuscle', 'maxmuscle'); b = _bagi(berat, 'minweight', 'averageweight', 'maxweight')
    d = np.zeros_like(V0)
    for u, wu in a.items():
        if wu <= 0: continue
        for g, wg in j.items():
            if wg <= 0: continue
            for r, wr in ras.items():
                if wr: d += wu * wg * wr * target(f'macrodetails/{r}-{g}-{u}')
            for m, wm in o.items():
                for t, wt in b.items():
                    w = wu * wg * wm * wt
                    if w <= 0: continue
                    d += w * target(f'macrodetails/universal-{g}-{u}-{m}-{t}')
                    for v, x, y, fo in ((tinggi, 'minheight', 'maxheight', 'height'), (proporsi, 'uncommonproportions', 'idealproportions', 'proportions')):
                        k = abs(2 * v - 1); n = x if v < .5 else y
                        if k > 0: 
                            try: d += w * k * target(f'macrodetails/{fo}/{g}-{u}-{m}-{t}-{n}')
                            except FileNotFoundError: pass
                    if g == 'female':
                        for c, wc in _bagi(cup, 'mincup', 'averagecup', 'maxcup').items():
                            for f, wf in _bagi(kencang, 'minfirmness', 'averagefirmness', 'maxfirmness').items():
                                if wc * wf > 0:
                                    try: d += w * wc * wf * target(f'breast/female-{u}-{m}-{t}-{c}-{f}')
                                    except FileNotFoundError: pass
    return d
def bentuk(mk, rinci):
    """rinci: {'nose/nose-width1': +.5} -> akhiran incr/up/out/... dipilih dari tanda; {'eyes/lr-eye-..'} untuk kiri dan kanan."""
    d = makro(**mk); kembar = [('decr', 'incr'), ('down', 'up'), ('in', 'out'), ('backward', 'forward'), ('concave', 'convex'), ('compress', 'uncompress')]
    for k, w in rinci.items():
        fo, n = k.split('/', 1) if '/' in k else ('', k)
        for s in (('l-', 'r-') if n.startswith('lr-') else ('',)):
            m = s + n[3:] if s else n; p = f'{fo}/{m}'
            if os.path.exists(D + f'targets/{p}.target.gz'): d = d + w * target(p); continue
            for a, b in kembar:
                q = f"{p}-{b if w > 0 else a}"
                if os.path.exists(D + f'targets/{q}.target.gz'): d = d + abs(w) * target(q); break
            else: raise FileNotFoundError(p)
    return (V0 + d) * .1
_vg = json.load(open(D + 'mesh_metadata/basemesh_vertex_groups.json'))
def grup(n):
    r = []
    for a, b in _vg[n]: r += range(a, b + 1)
    return np.array(r)
def sendi(V, n): return V[grup('joint-' + n)].mean(0)
def bobot(rig='game_engine'):
    w = json.load(open(D + f'rigs/standard/weights.{rig}.json'))['weights']; n = [k for k in w if len(w[k])]; W = np.zeros((len(V0), len(n)))
    for i, k in enumerate(n):
        a = np.array(w[k]); W[a[:, 0].astype(int), i] = a[:, 1]
    return n, W / np.maximum(W.sum(1, keepdims=True), 1e-9)
NB = 13380 # titik badan
def segitiga(Fq):
    t = np.concatenate([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]]); return t[(t[:, 0] != t[:, 2]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 1])]
