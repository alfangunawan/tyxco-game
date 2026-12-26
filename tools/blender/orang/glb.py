"""Penulis GLB: rangka Bip01 (81 tulang), beberapa jala berkulit, blendshape, tekstur tertanam, dan satu klip kosong supaya Godot membuat AnimationPlayer."""
import json, struct, io, numpy as np
from PIL import Image
BATAS = dict(_kepala=(2048, 2048, 1024), _mata=(1024, 512, 512), _rambut=(1024, 1024, 256), _sepatu=(1024, 512, 256), _luaran=(2048, 2048, 1024), _hoodie=(2048, 2048, 1024), _kemeja=(2048, 2048, 1024), _setelan=(2048, 2048, 1024), _daster=(2048, 2048, 1024))
class Glb:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='orang'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], skins=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)])
    def _v(s, d, target=None):
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(d)); s.b += d
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def aks(s, a, tipe, ct, target=None, mm=False, norm=False):
        t = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[ct]; a = np.ascontiguousarray(a, t); x = dict(bufferView=s._v(a.tobytes(), target), componentType=ct, count=len(a), type=tipe)
        if mm: x['min'], x['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        if norm: x['normalized'] = True
        s.j['accessors'].append(x); return len(s.j['accessors']) - 1
    def gambar(s, im, png=False, q=92, nama='', maks=4096):
        im = im if isinstance(im, Image.Image) else Image.fromarray(im); b = max(im.size)
        if b > maks: im = im.resize((im.size[0] * maks // b, im.size[1] * maks // b), Image.LANCZOS)
        o = io.BytesIO(); im.save(o, 'PNG' if png else 'JPEG', **({} if png else dict(quality=q, subsampling=0))); s.j['images'].append(dict(name=nama or f"gambar_{len(s.j['images'])}", bufferView=s._v(o.getvalue()), mimeType='image/png' if png else 'image/jpeg')); s.j['textures'].append(dict(sampler=0, source=len(s.j['images']) - 1)); return len(s.j['textures']) - 1
    def bahan(s, nama, warna=None, normal=None, orm=None, alfa=None, dua=False, kasar=1., faktor=(1, 1, 1, 1), potong=.4):
        p = dict(baseColorFactor=list(faktor), metallicFactor=0 if orm is None else 1, roughnessFactor=1 if orm is not None else kasar); m = dict(name=nama, pbrMetallicRoughness=p)
        b1, b2, b3 = next((v for k, v in BATAS.items() if nama.endswith(k)), (1024, 1024, 512)) # sisi terbesar warna, normal, orm
        if warna is not None: p['baseColorTexture'] = dict(index=s.gambar(warna, alfa is not None, nama=nama + '_warna', maks=b1))
        if normal is not None: m['normalTexture'] = dict(index=s.gambar(normal, q=94, nama=nama + '_normal', maks=b2))
        if orm is not None: t = s.gambar(orm, nama=nama + '_orm', maks=b3); p['metallicRoughnessTexture'] = dict(index=t); m['occlusionTexture'] = dict(index=t)
        if alfa: m['alphaMode'] = alfa; 
        if alfa == 'MASK': m['alphaCutoff'] = potong
        if dua: m['doubleSided'] = True
        s.j['materials'].append(m); return len(s.j['materials']) - 1
    def rangka(s, r, akar_y):
        for i in range(r.n):
            t = r.t[i] if i else np.array([0, akar_y, 0]); s.j['nodes'].append(dict(name=r.nama[i], translation=[float(x) for x in t], rotation=[float(x) for x in np.array(r.q[i]) / np.linalg.norm(r.q[i])], children=[k for k in range(r.n) if r.induk[k] == i]))
            if not s.j['nodes'][-1]['children']: del s.j['nodes'][-1]['children']
        s.j['scenes'][0]['nodes'].append(0); M = r.ikat_terbalik().transpose(0, 2, 1).reshape(r.n, 16); s.j['skins'].append(dict(joints=list(range(r.n)), skeleton=0, inverseBindMatrices=s.aks(M, 'MAT4', 5126)))
        ti = s.aks(np.array([0., 1.]), 'SCALAR', 5126, mm=True); q = np.array(r.q[1]) / np.linalg.norm(r.q[1]); o = s.aks(np.array([q, q]), 'VEC4', 5126); s.j['animations'] = [dict(name='diam', samplers=[dict(input=ti, output=o)], channels=[dict(sampler=0, target=dict(node=1, path='rotation'))])]
    def jala(s, nama, bagian, bentuk=()):
        """bagian: list dict(P,N,UV,F,W(titik x tulang),bahan,M={nama: dP}, MN={nama: dN}). bentuk: urutan nama blendshape."""
        pr = []
        for g in bagian:
            W = g['W']; i4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, i4, 1); w4 = w4 / w4.sum(1, keepdims=True); w4[w4 < 1e-4] = 0; w4 /= w4.sum(1, keepdims=True); i4 = np.where(w4 > 0, i4, 0); n = g['N'] / np.maximum(np.linalg.norm(g['N'], axis=1, keepdims=True), 1e-9)
            a = dict(POSITION=s.aks(g['P'], 'VEC3', 5126, 34962, True), NORMAL=s.aks(n, 'VEC3', 5126, 34962), TEXCOORD_0=s.aks(g['UV'], 'VEC2', 5126, 34962), JOINTS_0=s.aks(i4, 'VEC4', 5121, 34962), WEIGHTS_0=s.aks(w4, 'VEC4', 5126, 34962))
            F = g['F'].reshape(-1); x = dict(attributes=a, indices=s.aks(F, 'SCALAR', 5123 if len(g['P']) < 65535 else 5125, 34963), material=g['bahan'], mode=4)
            if bentuk: x['targets'] = [dict(POSITION=s.aks(g['M'][b], 'VEC3', 5126, 34962, True), NORMAL=s.aks(g['MN'][b], 'VEC3', 5126, 34962)) for b in bentuk]
            pr.append(x)
        m = dict(name=nama, primitives=pr)
        if bentuk: m['weights'] = [0.] * len(bentuk); m['extras'] = dict(targetNames=list(bentuk))
        s.j['meshes'].append(m); s.j['nodes'].append(dict(name=nama, mesh=len(s.j['meshes']) - 1, skin=0)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def tulis(s, f):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [dict(byteLength=len(s.b))]; s.j = {k: v for k, v in s.j.items() if v != []}; t = json.dumps(s.j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        with open(f, 'wb') as o: o.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))
