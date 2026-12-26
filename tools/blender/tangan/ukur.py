"""Ukur hasil akhir dari lengan.glb + genggam.json (bukan dari penyelesai): tembus terhadap benda uji, tembus lewat benda tipis, tembus antarjari. python skrip/ukur.py <glb> <json>"""
import sys, json, struct, numpy as np; from scipy.spatial import cKDTree
b = open(sys.argv[1], 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + l]); B = b[28 + l:]; G = json.load(open(sys.argv[2]))['pose']
TP = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}; NK = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def ac(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; k = NK[a['type']]; t = np.dtype(TP[a['componentType']]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', 0) or k * t.itemsize
    r = np.ndarray((a['count'], k), t, B, o, (s, t.itemsize)).astype(float); return r / {'u1': 255, '<u2': 65535}.get(TP[a['componentType']], 1) if a.get('normalized') else r
N = J['nodes']; nm = [n.get('name') for n in N]; induk = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
def q2m(q): x, y, z, w = np.array(q) / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def glob(i, ak):
    n = N[i]; M = np.eye(4); M[:3, :3] = q2m(ak.get(n.get('name'), n.get('rotation', [0, 0, 0, 1]))); M[:3, 3] = n.get('translation', [0, 0, 0]); return glob(induk[i], ak) @ M if i in induk else M
def sil(r, h): return lambda p: np.maximum(np.hypot(p[:, 0], p[:, 2]) - r, np.abs(p[:, 1]) - h / 2)
def bx(x, y, z, c=(0, 0, 0)): return lambda p: (np.abs(p - np.array(c)) - np.array([x, y, z]) / 2).max(1)
U = {'gagang': sil(.015, .14), 'gagang_besar': sil(.03, .16), 'setang': sil(.021, .15), 'senter': sil(.018, .15), 'gelas': sil(.035, .12), 'tali': sil(.007, .5), 'kain': sil(.009, .12), 'peras': sil(.018, .34), 'pegangan_pintu': bx(.022, .124, .015), 'korek': bx(.024, .08, .013), 'kunci': bx(.022, .024, .0022), 'kartu': bx(.054, .086, .0008, (0, .033, 0)), 'cubit': bx(.102, .14, .0004, (0, .062, 0)), 'jepit': lambda p: sil(.0045, .13)(p + [0, .045, 0]), 'rokok': lambda p: sil(.004, .084)(p - [0, .022, 0]), 'hp': bx(.073, .156, .0082), 'hp_dua': bx(.073, .156, .0082), 'piring': sil(.105, .006), 'tutup_mulut': lambda p: np.linalg.norm(p - [0, .078, 0], axis=1) - .078, 'angkat': bx(.32, .2, .2, (0, .1, .1)), 'telapak': bx(.3, .2, .3, (0, .1, 0)), 'dorong': bx(.3, .2, .3, (0, .1, 0))}
TIPIS = {'kunci': (2, .011, .012, 0), 'kartu': (2, .027, .043, .033), 'cubit': (2, .051, .07, .062), 'hp': (2, .0365, .078, 0), 'hp_dua': (2, .0365, .078, 0), 'piring': (1, .105, .105, 0)}
JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking']; buruk = 0
for S in ('kanan', 'kiri'):
    i = nm.index(f'lengan_{S}_jaring'); sk = J['skins'][N[i]['skin']]; pr = next(p for p in J['meshes'][N[i]['mesh']]['primitives'] if 'kulit' in J['materials'][p['material']]['name']); A = pr['attributes']; P = np.c_[ac(A['POSITION']), np.ones(J['accessors'][A['POSITION']]['count'])]; W = ac(A['WEIGHTS_0']); I = ac(A['JOINTS_0']).astype(int); F = ac(pr['indices']).astype(int).reshape(-1, 3); IB = ac(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); nt = [nm[j] for j in sk['joints']]
    _, kel = np.unique(np.round(P[:, :3], 6), axis=0, return_inverse=True); kel = kel.ravel(); dom = np.array([nt[k] for k in I[np.arange(len(I)), W.argmax(1)]]); E = np.unique(np.sort(np.r_[F[:, :2], F[:, 1:], F[:, ::2]], 1), axis=0)
    for n, g in G.items():
        ak = g[S]['akhir']; M = np.stack([glob(j, ak) for j in sk['joints']]) @ IB; Q = np.einsum('nk,nkij,nj->ni', W, M[I], P)[:, :3]; T = glob(nm.index(f'tangan_{S}'), ak); q = (Q - T[:3, 3]) @ T[:3, :3]; ket = f'{S:5} {n:15}'
        nv = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); NV = np.zeros((kel.max() + 1, 3)); [np.add.at(NV, kel[F[:, k]], nv) for k in range(3)]; NV = (NV / np.maximum(np.linalg.norm(NV, axis=1, keepdims=True), 1e-12))[kel]; jj = 0; pas = ''
        for a in range(5):
            for c in range(5):
                if a == c: continue
                ma = np.array([d.startswith(JARI[a]) and d[len(JARI[a])] in '23' for d in dom]); mc = np.array([d.startswith(JARI[c]) and d[len(JARI[c])] in '23' for d in dom]); d, k = cKDTree(Q[mc]).query(Q[ma]); s = ((Q[ma] - Q[mc][k]) * NV[mc][k]).sum(1); s = np.where(d < .008, s, 0); v = -s.min() * 1000
                if v > jj: jj, pas = v, f'{JARI[a]}->{JARI[c]}'
        t = g[S]['titik']; y = np.array(t['sumbu']); y /= np.linalg.norm(y); z = np.array(t['atas']); z = z - y * (z @ y); z /= np.linalg.norm(z); R = np.stack([np.cross(y, z), y, z], 1); o = ''
        if n in U:
            p = (q - np.array(t['pusat'])) @ R; d = -U[n](p).min() * 1000; dd = U[n](p); o = f'benda {d:5.2f} mm' + (f' ({dom[dd.argmin()]} {np.round(p[dd.argmin()]*1000,1)})' if d > 1.3 else ''); buruk += d > 2
            if n in TIPIS:
                s, hx, hy, cy = TIPIS[n]; e0, e1 = p[E[:, 0]], p[E[:, 1]]; tt = e0[:, s] / (e0[:, s] - e1[:, s] + 1e-15); m = (e0[:, s] * e1[:, s] < 0); c = e0 + (e1 - e0) * tt[:, None]; u = (np.abs(c[:, 0]) < hx) & (np.abs(c[:, 1] - cy) < hy) if s == 2 else np.hypot(c[:, 0], c[:, 2]) < hx; mu = m & u; o += f'  lewat {int(mu.sum())}'; r = c[mu]; o += (' ' + str(dict(zip(*[x.tolist() for x in np.unique(dom[E[mu, 0]], return_counts=True)]))) + f' x {r[:, 0].min()*1000:.1f}..{r[:, 0].max()*1000:.1f} y {r[:, 1].min()*1000:.1f}..{r[:, 1].max()*1000:.1f} z {r[:, 2].min()*1000:.1f}..{r[:, 2].max()*1000:.1f}') if mu.any() else ''
        print(ket, f'jari {jj:4.2f} mm {pas:22}', o)
print('pose dengan tembus benda > 2 mm:', buruk)
