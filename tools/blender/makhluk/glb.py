"""Menambal GLB: tekstur, bahan, animasi (matriks dunia -> TRS lokal), bobot blendshape."""
import json, struct, numpy as np, io
from PIL import Image
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float) # blender -> gltf
class Glb:
    def __init__(s, f):
        b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = bytearray(b[28 + n:28 + n + struct.unpack('<I', b[20 + n:24 + n])[0]]); s.nama = {q.get('name'): i for i, q in enumerate(s.j['nodes'])}
    def potong(s, data, **k):
        while len(s.b) % 4: s.b.append(0)
        s.j['bufferViews'].append(dict(buffer=0, byteOffset=len(s.b), byteLength=len(data), **k)); s.b += data; return len(s.j['bufferViews']) - 1
    def aks(s, a, tipe, batas=False):
        a = np.asarray(a, np.float32); d = dict(bufferView=s.potong(a.tobytes()), componentType=5126, count=len(a), type=tipe)
        if batas: d.update(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist())
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def gambar(s, f, nama, mutu=93, uk=None):
        i = Image.open(f).convert('RGB'); i = i.resize((uk, uk), Image.LANCZOS) if uk else i; o = io.BytesIO(); i.save(o, 'JPEG', quality=mutu, subsampling=0); s.j.setdefault('images', []).append(dict(name=nama, mimeType='image/jpeg', bufferView=s.potong(o.getvalue()))); s.j.setdefault('samplers', [dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)]); s.j.setdefault('textures', []).append(dict(sampler=0, source=len(s.j['images']) - 1)); return len(s.j['textures']) - 1
    def bahan(s, nama, warna, normal, orm, logam=0., dua=False, **k):
        m = next(q for q in s.j['materials'] if q['name'] == nama); m.clear(); m.update(name=nama, doubleSided=dua, pbrMetallicRoughness=dict(baseColorTexture=dict(index=warna), metallicRoughnessTexture=dict(index=orm), metallicFactor=logam, roughnessFactor=1.), normalTexture=dict(index=normal), occlusionTexture=dict(index=orm), **k)
    def induk(s): return {a: i for i, q in enumerate(s.j['nodes']) for a in q.get('children', [])}
    def matriks(s, i):
        q = s.j['nodes'][i]; M = np.eye(4)
        if 'matrix' in q: return np.array(q['matrix'], float).reshape(4, 4).T
        M[:3, :3] = rot(np.array(q.get('rotation', [0, 0, 0, 1.]))) * np.array(q.get('scale', [1., 1, 1])); M[:3, 3] = q.get('translation', [0, 0, 0]); return M
    def rehat(s):
        """Matriks dunia pose ikat tiap simpul."""
        ind = s.induk(); h = {}
        def d(i):
            if i not in h: h[i] = d(ind[i]) @ s.matriks(i) if i in ind else s.matriks(i)
            return h[i]
        return {n: d(i) for n, i in s.nama.items()}, {q.get('name'): s.j['nodes'][ind[i]].get('name') if i in ind else None for i, q in enumerate(s.j['nodes'])}
    def animasi(s, nama, fps, D, morph=None, simpul_morph=None):
        """D {tulang: (R (n,3,3), p (n,3), skala (n,3) | None)} dalam koordinat blender: titik ikat x menjadi p + R S (x - pangkal)."""
        G, ind = s.rehat(); n = len(next(iter(D.values()))[0]); t = s.aks(np.arange(n) / fps, 'SCALAR', True); A = dict(name=nama, samplers=[], channels=[]); W = {}
        for b, (R, p, sk) in D.items():
            g = G[b]; M = np.zeros((n, 4, 4)); M[:, 3, 3] = 1; Rg = C @ R @ C.T
            if sk is not None: Rg = Rg * (sk @ np.abs(C).T)[:, None, :]
            M[:, :3, :3] = Rg @ g[:3, :3]; M[:, :3, 3] = p @ C.T; W[b] = M
        for b in D:
            i = ind[b]; L = np.linalg.inv(W[i] if i in W else G[i] if i else np.eye(4)) @ W[b]; T = L[:, :3, 3]; S = np.linalg.norm(L[:, :3, :3], axis=1); q = kuat(L[:, :3, :3] / S[:, None, :]); r0 = s.matriks(s.nama[b])
            for a, v, tp, d0 in (('translation', T, 'VEC3', r0[:3, 3]), ('rotation', q, 'VEC4', None), ('scale', S, 'VEC3', np.ones(3))):
                if a == 'scale' and np.abs(v - 1).max() < 1e-4: continue
                if a == 'translation' and np.abs(v - d0).max() < 1e-5: continue
                tetap = np.abs(v - v[:1]).max() < 1e-6; tt = s.nol(fps) if tetap else t; A['samplers'].append(dict(input=tt, interpolation='LINEAR', output=s.aks(v[:1] if tetap else v, tp))); A['channels'].append(dict(sampler=len(A['samplers']) - 1, target=dict(node=s.nama[b], path=a)))
        if morph is not None: A['samplers'].append(dict(input=t, interpolation='LINEAR', output=s.aks(np.asarray(morph).reshape(-1), 'SCALAR'))); A['channels'].append(dict(sampler=len(A['samplers']) - 1, target=dict(node=s.nama[simpul_morph], path='weights')))
        s.j.setdefault('animations', []).append(A)
    def nol(s, fps):
        if not hasattr(s, '_nol'): s._nol = s.aks(np.zeros(1), 'SCALAR', True)
        return s._nol
    def simpan(s, f):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'][0]['byteLength'] = len(s.b); q = json.dumps(s.j, separators=(',', ':')).encode(); q += b' ' * (-len(q) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(q) + len(s.b)) + struct.pack('<I4s', len(q), b'JSON') + q + struct.pack('<I4s', len(s.b), b'BIN\0') + bytes(s.b))
def rot(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def kuat(R): # (n,3,3) -> xyzw, tanda dijaga menerus
    from scipy.spatial.transform import Rotation; q = Rotation.from_matrix(R).as_quat()
    for i in range(1, len(q)):
        if (q[i] * q[i - 1]).sum() < 0: q[i] *= -1
    return q
