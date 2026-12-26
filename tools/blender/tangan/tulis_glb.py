"""Rangka + kulit + lengan baju -> GLB, langsung dari numpy (tanpa Blender). tulis_glb.py <keluar.glb>"""
import sys, json, struct, numpy as np
K = json.load(open('data/rangka.json')); JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking']; TUL = ['siku', 'tangan'] + [f'{j}{i}' for j in JARI for i in (1, 2, 3)]
BAHU = np.array([.17, -.02, -.22]); SIKU = BAHU + [0, .28, 0]; PGL = SIKU + [0, .26, 0]; C = np.array([[1., 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]])
def M4(p, R=np.eye(3)): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p; return M
def cermin(M, kiri):
    if not kiri: return M
    S = np.diag([-1., 1, 1]); R = S @ M[:3, :3]; R[:, 0] *= -1; return M4(S @ M[:3, 3], R)
tul = []; induk = {}
for S, kr in (('kanan', 0), ('kiri', 1)):
    y = BAHU - np.array([.055, -.045, -.195]); y /= np.linalg.norm(y); z = np.array([0, 0, 1.]); z -= z @ y * y; z /= np.linalg.norm(z)
    def T(n, M, i): tul.append((f'{n}_{S}', C @ cermin(M, kr))); induk[f'{n}_{S}'] = f'{i}_{S}' if i else None
    T('bahu', M4([.055, -.045, -.195], np.stack([np.cross(y, z), y, z], 1)), None); T('lengan', M4(BAHU), 'bahu'); T('lipat', M4(SIKU), 'lengan'); T('siku', M4(SIKU), 'lengan'); T('puntir', M4(SIKU + [0, .13, 0]), 'siku'); T('tangan', M4(PGL), 'siku')
    for j in JARI:
        for i in (1, 2, 3): M = np.array(K['tulang'][f'{j}{i}']); M[:3, 3] += PGL; T(f'{j}{i}', M, 'tangan' if i == 1 else f'{j}{i-1}')
nm = [n for n, _ in tul]; Mg = dict(tul); ix = {n: i for i, n in enumerate(nm)}
def m2q(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else: i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + R[i, i] - R[j, j] - R[k, k]) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    q = np.array(q); return (q / np.linalg.norm(q)).tolist()
buf = bytearray(); BV, AC = [], []
def tampung(b, target=None):
    while len(buf) % 4: buf.append(0)
    v = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b)}
    if target: v['target'] = target
    buf.extend(b); BV.append(v); return len(BV) - 1
def larik(a, jenis, komp, target=None, batas=False):
    a = np.ascontiguousarray(a); d = {'bufferView': tampung(a.tobytes(), target), 'componentType': komp, 'count': len(a), 'type': jenis}
    if batas: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    AC.append(d); return len(AC) - 1
C3 = C[:3, :3].T
def prim(P, N, T, S, U, W, tri, mat):  # per titik; W (n, len(nm))
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w[w < .004] = 0; w /= w.sum(1, keepdims=True); i = np.where(w > 0, i, 0); u = U.copy(); u[:, 1] = 1 - u[:, 1]; f = lambda x: x.astype('<f4')
    n = N / np.linalg.norm(N, axis=1, keepdims=True); t = T - (T * n).sum(1, keepdims=True) * n; t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    at = {'POSITION': larik(f(P @ C3), 'VEC3', 5126, 34962, True), 'NORMAL': larik(f(n @ C3), 'VEC3', 5126, 34962), 'TEXCOORD_0': larik(f(u), 'VEC2', 5126, 34962), 'TANGENT': larik(f(np.c_[t @ C3, S]), 'VEC4', 5126, 34962), 'JOINTS_0': larik(i.astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': larik(f(w), 'VEC4', 5126, 34962)}
    return {'attributes': at, 'indices': larik(tri.astype('<u2').ravel(), 'SCALAR', 5123, 34963), 'material': mat}
a = np.load('data/atlas.npz'); n = int(a['n']); Ww = a['W']; kn = np.load('data/kain.npz'); mesh = []; total = 0
for S, kr in (('kanan', 0), ('kiri', 1)):
    # kulit
    P = a['P'][n * kr:n * (kr + 1)].astype(float); k = (a['T3'][:, 0] >= n) == bool(kr); T3 = (a['T3'][k] - n * kr).ravel(); U3, Tn, Nn = a['U3'][k].reshape(-1, 2), a['T'][k].reshape(-1, 3), a['N'][k].reshape(-1, 3); Sg = np.broadcast_to(a['S'][k].reshape(len(T3) // 3, -1), (len(T3) // 3, 3)).ravel()
    ku = np.c_[T3, (U3 * 16384).round(), (Tn * 200).round(), (Nn * 200).round(), Sg].astype(np.int64); _, satu, balik = np.unique(ku, axis=0, return_index=True, return_inverse=True); v = T3[satu]
    B = np.zeros((len(P), len(nm))); ramp = np.clip((P[:, 1] + .26) / .26, 0, 1)
    for i, t in enumerate(TUL): B[:, ix[f'{t}_{S}']] = Ww[:, i]
    q = B[:, ix[f'siku_{S}']].copy(); B[:, ix[f'puntir_{S}']] = q * ramp; B[:, ix[f'siku_{S}']] = q * (1 - ramp)
    ck = np.array([1.5 if kr else -1.5, 0, 2.]) / 1000; f = 1 - .24 * np.clip((-.013 - P[:, 1]) / .04, 0, 1); P[:, [0, 2]] = (P[:, [0, 2]] - ck[[0, 2]]) * f[:, None] + ck[[0, 2]]
    P = P + PGL * ([-1, 1, 1] if kr else [1, 1, 1]); pr = [prim(P[v], Nn[satu], Tn[satu], np.where(Sg[satu] < 0, -1., 1.), U3[satu], B[v], balik.reshape(-1, 3), 0)]
    # kain
    Pk, Tk, Uk, Nk, Tt, St = [kn[f'{x}_{S}'] for x in 'PTUNGS']; B = np.zeros((len(Pk), len(nm)))
    for t in ('bahu', 'lengan', 'lipat', 'siku', 'puntir', 'tangan'): B[:, ix[f'{t}_{S}']] = kn[f'W_{S}_{t}']
    uv = np.zeros((len(Pk), 2)); uv[Tk.ravel()] = Uk.reshape(-1, 2); pr.append(prim(Pk, Nk, Tt, St, uv, B, Tk, 1)); mesh.append({'name': f'lengan_{S}_jaring', 'primitives': pr}); total += len(T3) // 3 + len(Tk); print(S, 'kulit', len(satu), 'titik', len(T3) // 3, 'segitiga; kain', len(Pk), 'titik', len(Tk), 'segitiga')
print('total segitiga', total)
nodes = []
for m in nm:
    p = induk[m]; L = np.linalg.inv(Mg[p]) @ Mg[m] if p else Mg[m]; d = {'name': m, 'translation': L[:3, 3].tolist(), 'rotation': m2q(L[:3, :3])}; c = [ix[x] for x in nm if induk[x] == m]
    if c: d['children'] = c
    nodes.append(d)
ibm = larik(np.stack([np.linalg.inv(Mg[m]).T for m in nm]).astype('<f4').reshape(-1, 16), 'MAT4', 5126); g = len(nodes); nodes += [{'name': 'lengan_kanan_jaring', 'mesh': 0, 'skin': 0}, {'name': 'lengan_kiri_jaring', 'mesh': 1, 'skin': 0}, {'name': 'Rangka', 'children': [g, g + 1, ix['bahu_kanan'], ix['bahu_kiri']]}]
IM, TX, MT = [], [], []
for b in ('kulit', 'kain'):
    o = len(IM)
    for k, e in (('warna', 'jpg'), ('orm', 'jpg'), ('normal', 'png')): IM.append({'bufferView': tampung(open(f'data/lengan_{b}_{k}.{e}', 'rb').read()), 'mimeType': 'image/jpeg' if e == 'jpg' else 'image/png', 'name': f'lengan_{b}_{k}'}); TX.append({'sampler': 0, 'source': len(IM) - 1})
    MT.append({'name': f'lengan_{b}', 'doubleSided': b == 'kain', 'normalTexture': {'index': o + 2}, 'occlusionTexture': {'index': o + 1}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': o}, 'metallicRoughnessTexture': {'index': o + 1}}})
j = {'asset': {'version': '2.0', 'generator': 'tulis_glb.py'}, 'scene': 0, 'scenes': [{'name': 'Scene', 'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': mesh, 'skins': [{'name': 'Rangka', 'joints': list(range(len(nm))), 'inverseBindMatrices': ibm}], 'materials': MT, 'textures': TX, 'images': IM, 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'accessors': AC, 'bufferViews': BV, 'buffers': [{'byteLength': len(buf)}]}
while len(buf) % 4: buf.append(0)
j['buffers'][0]['byteLength'] = len(buf); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(buf)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); print('GLB', round((28 + len(t) + len(buf)) / 1e6, 2), 'MB')
