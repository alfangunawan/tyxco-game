"""Baca dan tulis GLB: kerangka, kulit untuk uji, dan penambahan klip tanpa menyentuh jala."""
import json, struct, numpy as np
from scipy.spatial.transform import Rotation as Ro
from kerangka import K, T, URUT, D
CB = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float) # Blender -> Godot
b = open(D + 'data/asal.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; JS = json.loads(b[20:20 + n]); BIN = b[28 + n:]
def baca(i, j=JS, biner=BIN):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(biner, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
ND = JS['nodes']; SENDI = JS['skins'][0]['joints']; NM = [ND[i]['name'] for i in SENDI]; NI = {x: i for i, x in enumerate(NM)}; INDUK = {c: i for i, x in enumerate(ND) for c in x.get('children', [])}
IB = baca(JS['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); W0 = np.linalg.inv(IB); assert set(NM) == set(T), set(NM) ^ set(T)
IN = [NI.get(ND[INDUK[i]]['name'], -1) for i in SENDI]
P0 = np.stack([T[x][0] for x in NM])
def dunia(M): # {nama: (R,P)} -> (93,4,4) matriks sendi dunia, sumbu Godot, meter
    H = np.zeros((len(NM), 4, 4)); H[:, 3, 3] = 1; R = np.stack([M[x][0] for x in NM]); P = np.stack([M[x][1] for x in NM]); H[:, :3, :3] = CB @ R @ CB.T; H[:, :3, 3] = ((P - np.einsum('nij,nj->ni', R, P0)) * K) @ CB.T; return H @ W0
def setempat(W):
    L = np.empty_like(W)
    for i, p in enumerate(IN): L[i] = W[i] if p < 0 else np.linalg.inv(W[p]) @ W[i]
    return L
def dari_setempat(L):
    W = np.empty_like(L); sudah = set()
    def f(i):
        if i not in sudah: W[i] = L[i] if IN[i] < 0 else f(IN[i]) @ L[i]; sudah.add(i)
        return W[i]
    for i in range(len(NM)): f(i)
    return W
REST_T = np.array([ND[i].get('translation', (0, 0, 0)) for i in SENDI], float); REST_Q = np.array([ND[i].get('rotation', (0, 0, 0, 1)) for i in SENDI], float)
def rakit(t, q): L = np.zeros((len(NM), 4, 4)); L[:, 3, 3] = 1; L[:, :3, :3] = Ro.from_quat(q).as_matrix(); L[:, :3, 3] = t; return L
def klip_lama(nama, k=0):
    a = next(x for x in JS['animations'] if x['name'] == nama); t, q = REST_T.copy(), REST_Q.copy(); no = {i: k_ for k_, i in enumerate(SENDI)}
    for c in a['channels']:
        i = no.get(c['target'].get('node'))
        if i is None: continue
        v = baca(a['samplers'][c['sampler']]['output'])[k]
        if c['target']['path'] == 'rotation': q[i] = v
        elif c['target']['path'] == 'translation': t[i] = v
    return t, q
BAG = {}
for x in ND:
    if 'mesh' in x:
        p = JS['meshes'][x['mesh']]['primitives'][0]; a = p['attributes']; w = baca(a['WEIGHTS_0']).astype(float); w = w / w.sum(1, keepdims=True); BAG[x['name'].split('.')[0]] = dict(P=baca(a['POSITION']).astype(float), N=baca(a['NORMAL']).astype(float), S=baca(a['JOINTS_0']).astype(int), W=w, F=baca(p['indices']).astype(int).reshape(-1, 3))
def kulit(W, n, pilih=slice(None), normal=False):
    q = BAG[n]; M = (W @ IB)[q['S'][pilih]]; A = np.einsum('vkij,vk->vij', M, q['W'][pilih]); P = np.einsum('vij,vj->vi', A[:, :3, :3], q['P'][pilih]) + A[:, :3, 3]
    if not normal: return P
    N = np.einsum('vij,vj->vi', A[:, :3, :3], q['N'][pilih]); return P, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
def tulis(berkas, klip, lama=('biasa', 'melihatmu', 'menyisir', 'mengejar', 'mengintip', 'kolong')):
    """klip: {nama: (fps, L (F,93,4,4))}. Pose lama ditulis ulang apa adanya sebagai dua bingkai dengan awalan pose_ (menyisir dan mengintip kini nama klip bergerak)."""
    j = json.loads(json.dumps(JS)); pakai = set() # buang data animasi lama
    for m in j['meshes']:
        for p in m['primitives']: pakai |= set(p['attributes'].values()) | {p['indices']}
    pakai |= {j['skins'][0]['inverseBindMatrices']}; urut = sorted(pakai); biner = bytearray(); bv, ac, peta_ = [], [], {}
    for i in urut:
        a = dict(j['accessors'][i]); v = dict(j['bufferViews'][a['bufferView']]); o = v.get('byteOffset', 0); isi = BIN[o:o + v['byteLength']]
        while len(biner) % 4: biner.append(0)
        v['byteOffset'] = len(biner); biner += isi; bv.append(v); a['bufferView'] = len(bv) - 1; ac.append(a); peta_[i] = len(ac) - 1
    for m in j['meshes']:
        for p in m['primitives']: p['attributes'] = {k: peta_[v] for k, v in p['attributes'].items()}; p['indices'] = peta_[p['indices']]
    j['skins'][0]['inverseBindMatrices'] = peta_[j['skins'][0]['inverseBindMatrices']]
    def tambah(x, tipe):
        x = np.asarray(x, '<f4'); d = x.tobytes(); bv.append(dict(buffer=0, byteOffset=len(biner), byteLength=len(d))); biner.extend(d); a = dict(bufferView=len(bv) - 1, componentType=5126, count=len(x), type=tipe)
        if tipe == 'SCALAR': a['min'] = [float(x.min())]; a['max'] = [float(x.max())]
        ac.append(a); return len(ac) - 1
    semua = {}
    for n in lama: t, q = klip_lama(n); semua['pose_' + n] = (30, np.repeat(t[None], 2, 0), np.repeat(q[None], 2, 0))
    for n, (fps, L) in klip.items(): F = len(L); semua[n] = (fps, L[:, :, :3, 3].copy(), Ro.from_matrix(L[:, :, :3, :3].reshape(-1, 3, 3)).as_quat().reshape(F, -1, 4))
    gerak_t = np.zeros(len(NM), bool)
    for f, t, q in semua.values(): gerak_t |= (np.abs(t - REST_T).max((0, 2)) > 2e-5)
    def ke(i): return 0 if IN[i] < 0 else ke(IN[i]) + 1
    j['animations'] = []
    for n, (fps, t, q) in semua.items():
        q = q.copy(); t = t.copy(); q *= np.sign((q[:1] * REST_Q).sum(-1, keepdims=True) + 1e-12)
        for f in range(1, len(q)): s = np.sign((q[f] * q[f - 1]).sum(-1, keepdims=True)); q[f] *= np.where(s == 0, 1, s)
        for i in range(len(NM)): # jalur yang sama persis dengan pose istirahat dibuang Godot saat impor; geser seujung rambut supaya klip lain tidak "bocor"
            if np.abs(q[:, i] - REST_Q[i]).max() < 4e-5: q[:, i] = (Ro.from_quat(q[:, i]) * Ro.from_rotvec([0, 0, (1e-4 if ke(i) % 2 else -1e-4)])).as_quat() * np.sign(q[:, i, 3:4] + 1e-12); q[:, i] *= np.sign((q[:, i] * REST_Q[i]).sum(-1, keepdims=True))
            if gerak_t[i] and np.abs(t[:, i] - REST_T[i]).max() < 4e-5: t[:, i, 1] += 6e-5
        ti = tambah(np.arange(len(q)) / fps, 'SCALAR'); sa, ch = [], []
        for i in range(len(NM)):
            sa.append(dict(input=ti, output=tambah(q[:, i], 'VEC4'), interpolation='LINEAR')); ch.append(dict(sampler=len(sa) - 1, target=dict(node=SENDI[i], path='rotation')))
            if gerak_t[i]: sa.append(dict(input=ti, output=tambah(t[:, i], 'VEC3'), interpolation='LINEAR')); ch.append(dict(sampler=len(sa) - 1, target=dict(node=SENDI[i], path='translation')))
        j['animations'].append(dict(name=n, samplers=sa, channels=ch))
    j['accessors'], j['bufferViews'] = ac, bv
    while len(biner) % 4: biner.append(0)
    j['buffers'] = [dict(byteLength=len(biner))]; js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(berkas, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(biner)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(biner), b'BIN\0') + bytes(biner)); return [NM[i] for i in range(len(NM)) if gerak_t[i]], len(js) + len(biner) + 28
