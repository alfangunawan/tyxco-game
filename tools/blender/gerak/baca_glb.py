"""Pembaca GLB kecil: bagian[nama] = P, F, UV, N (ruang ikat, sumbu Godot)."""
import json, struct, numpy as np
def baca_glb(f='godot/aset/monster.glb'):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); biner = b[28 + n:]; h = {}
    def baca(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; return np.frombuffer(biner, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    for x in j['nodes']:
        if 'mesh' in x: p = j['meshes'][x['mesh']]['primitives'][0]; a = p['attributes']; h[x['name'].split('.')[0]] = dict(P=baca(a['POSITION']), N=baca(a['NORMAL']), UV=baca(a['TEXCOORD_0']), F=baca(p['indices']).astype(int).reshape(-1, 3))
    return h
def warna(f, uv): # linier
    from PIL import Image; a = np.array(Image.open(f).convert('RGB')) / 255.; u = np.mod(uv, 1); l = a[np.clip((u[:, 1] * a.shape[0]).astype(int), 0, a.shape[0] - 1), np.clip((u[:, 0] * a.shape[1]).astype(int), 0, a.shape[1] - 1)]; return np.where(l <= .04045, l / 12.92, ((l + .055) / 1.055) ** 2.4)
def bingkai(m): # singgungan per titik seperti yang dihitung Godot saat impor: (T, tanda)
    P, UV, F, N = m['P'].astype(float), m['UV'].astype(float), m['F'], m['N'].astype(float); e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; u1, u2 = UV[F[:, 1]] - UV[F[:, 0]], UV[F[:, 2]] - UV[F[:, 0]]; u1[:, 1] *= -1; u2[:, 1] *= -1; det = u1[:, 0] * u2[:, 1] - u2[:, 0] * u1[:, 1]; s = np.sign(det)[:, None]
    t = (e1 * u2[:, 1:2] - e2 * u1[:, 1:2]) * s; bt = (e2 * u1[:, :1] - e1 * u2[:, :1]) * s; T, B = np.zeros_like(P), np.zeros_like(P)
    for q in range(3): np.add.at(T, F[:, q], t); np.add.at(B, F[:, q], bt)
    T -= N * (T * N).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-15; return T, np.sign((np.cross(N, T) * B).sum(1))
def sampel(m, saring, n, r): # n titik acak di permukaan: posisi, uv, normal, singgungan, binormal
    F = m['F'][saring(m['P'][m['F']])]; q = m['P'][F].astype(float); a = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); i = r.choice(len(F), n, p=a / a.sum()); u = np.sort(r.random((n, 2)), 1); w = np.stack([u[:, 0], u[:, 1] - u[:, 0], 1 - u[:, 1]], 1); return (np.einsum('ij,ijk->ik', w, q[i]), np.einsum('ij,ijk->ik', w, m['UV'][F[i]])) + rangka_uv(m, F[i], w)
def rangka_uv(m, F, w):
    if 'T' not in m: m['T'], m['H'] = bingkai(m)
    N = np.einsum('ij,ijk->ik', w, m['N'][F]); N /= np.linalg.norm(N, axis=1, keepdims=True); T = np.einsum('ij,ijk->ik', w, m['T'][F]); T -= N * (T * N).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-15; return N, T, np.cross(N, T) * m['H'][F[:, 0]][:, None]
def tepi_kulit(k): # titik di tepi leher kulit kepala
    P, F = k['P'], k['F']; g = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); G = g[F]; e, c = np.unique(np.sort(np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), 1), axis=0, return_counts=True); t = np.unique(e[c == 1]); w = np.zeros(g.max() + 1, int); w[g] = np.arange(len(P)); t = P[w[t]]; return t[t[:, 1] < P[:, 1].min() + .19]
def normal_dunia(gambar, uv, N, T, B): h = gambar.shape[0]; i = np.clip((np.mod(uv, 1) * h).astype(int), 0, h - 1); m = gambar[i[:, 1], i[:, 0]] * 2 - 1; v = T * m[:, :1] + B * m[:, 1:2] + N * m[:, 2:3]; return v / np.linalg.norm(v, axis=1, keepdims=True)
