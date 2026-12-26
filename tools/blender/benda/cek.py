"""cek.py nama [simpul..]: arah hadap dan arah UV bidang di GLB (koordinat Godot), titik tumpu, titik kosong."""
import json, struct, sys, numpy as np
def baca(n):
    d = open('D:/CLAUDE-CODE/tyxco-game/game/aset/benda/%s.glb' % n, 'rb').read(); k = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + k]), d[28 + k:]
def akses(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(b, t, a['count'] * n, o).reshape(-1, n)
def mat(n):
    m = np.eye(4); q = n.get('rotation', [0, 0, 0, 1]); x, y, z, w = q; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); m[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); m[:3, 3] = n.get('translation', [0, 0, 0]); return m
nama = sys.argv[1]; j, b = baca(nama); N = j['nodes']; ind = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
def dunia(i): return dunia(ind[i]) @ mat(N[i]) if i in ind else mat(N[i])
for i, n in enumerate(N):
    D = dunia(i); s = '%-18s induk=%-10s titik=%s' % (n['name'], N[ind[i]]['name'] if i in ind else '-', np.round(D[:3, 3], 3)); 
    if 'mesh' in n:
        p = j['meshes'][n['mesh']]['primitives']; tot = sum(j['accessors'][q['indices']]['count'] // 3 for q in p); s += ' segitiga=%d bahan=%s' % (tot, [j['materials'][q['material']]['name'] for q in p])
        if tot <= 200 and len(p) == 1:
            P = (akses(j, b, p[0]['attributes']['POSITION']) @ D[:3, :3].T) + D[:3, 3]; I = akses(j, b, p[0]['indices']).reshape(-1, 3).astype(int); nn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]).sum(0); nn /= np.linalg.norm(nn) + 1e-12; U = akses(j, b, p[0]['attributes']['TEXCOORD_0']); A = np.c_[U, np.ones(len(U))]; X = np.linalg.lstsq(A, P, rcond=None)[0]; s += ' hadap=%s u=%s v_bawah=%s UV[%s..%s] uk=%s' % (np.round(nn, 2), np.round(X[0], 3), np.round(X[1], 3), np.round(U.min(0), 2), np.round(U.max(0), 2), np.round(np.ptp(P, 0), 3))
    print(s)
