"""cari_muka.py id x y : bahan apa yang terlihat dari depan pada (x, tinggi-relatif leher y)"""
import sys, json, struct, numpy as np
id, xs, ys = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); b = open(f'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/godot/aset/orang/{id}/model.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); bn = b[28+n:]
T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def ac(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = K[a['type']]; return np.frombuffer(bn, T[a['componentType']], a['count'] * k, o).reshape(-1, k)
h = []; top = max(ac(p['attributes']['POSITION'])[:, 1].max() for m in j['meshes'] for p in m['primitives'])
for m in j['meshes']:
    for p in m['primitives']:
        V, F, U = ac(p['attributes']['POSITION']).astype(float), ac(p['indices']).reshape(-1, 3), ac(p['attributes']['TEXCOORD_0']); A, B, C = (V[F[:, i]] for i in range(3)); d = (B[:, 0]-A[:, 0])*(C[:, 1]-A[:, 1])-(C[:, 0]-A[:, 0])*(B[:, 1]-A[:, 1]); d = np.where(abs(d) < 1e-12, 1e-12, d); q = np.array([xs, top + ys]); u = ((q[0]-A[:, 0])*(C[:, 1]-A[:, 1])-(C[:, 0]-A[:, 0])*(q[1]-A[:, 1]))/d; v = ((B[:, 0]-A[:, 0])*(q[1]-A[:, 1])-(q[0]-A[:, 0])*(B[:, 1]-A[:, 1]))/d; k = (u >= 0) & (v >= 0) & (u+v <= 1)
        for i in np.nonzero(k)[0]: z = A[i, 2]+u[i]*(B[i, 2]-A[i, 2])+v[i]*(C[i, 2]-A[i, 2]); h.append((round(z, 4), j['materials'][p['material']]['name'], int(i), (U[F[i, 0]]).round(3).tolist(), F[i].tolist()))
print('puncak', top, 'jumlah bahan', len(j['materials']));
for x in sorted(h)[::-1][:6]: print(x)
