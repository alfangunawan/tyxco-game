"""bungkus.py nama...: tempelkan tekstur panggang dan resep bahan ke GLB mentah, tulis ke game/aset/benda/."""
import sys, json, struct, io, os
from PIL import Image, ImageFile
ImageFile.MAXBLOCK = 1 << 25  # PIL gagal menyimpan JPEG kecil yang rinci dengan penyangga bawaan
A = 'D:/CLAUDE-CODE/tyxco-game/'; D = A + '.tools/kerja/benda/'; K = A + 'game/aset/benda/'; os.makedirs(K, exist_ok=True)
def baca(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; return j, bytearray(b[o + 8:o + 8 + m])
def tulis(f, j, b):
    while len(b) % 4: b.append(0)
    j['buffers'] = [dict(byteLength=len(b))]; s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(f, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(s) + 8 + len(b)) + struct.pack('<I', len(s)) + b'JSON' + s + struct.pack('<I', len(b)) + b'BIN\0' + bytes(b))
def bungkus(nm):
    M = D + 'mentah/%s/' % nm; j, b = baca(M + nm + '.glb'); r = json.load(open(M + nm + '.json')); j['images'] = []; j['textures'] = []; j['samplers'] = [dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)]
    def tex(f, mutu, nama, sub=0):
        im = Image.open(f); q = io.BytesIO(); al = im.mode in ('RGBA', 'LA') and im.getextrema()[-1][0] < 255
        if al: im.save(q, 'PNG', optimize=True)
        else: im.convert('RGB').save(q, 'JPEG', quality=mutu, subsampling=sub, optimize=True)
        while len(b) % 4: b.append(0)
        j['bufferViews'].append(dict(buffer=0, byteOffset=len(b), byteLength=q.tell())); b.extend(q.getvalue()); j['images'].append(dict(bufferView=len(j['bufferViews']) - 1, mimeType='image/png' if al else 'image/jpeg', name=nama)); j['textures'].append(dict(source=len(j['images']) - 1, sampler=0)); return dict(index=len(j['textures']) - 1)
    kw = (82, 80, 82) if nm in ('handuk', 'handuk_peras', 'kotak_nasi_basi', 'piring_nasi', 'kotak_kurir', 'jaket_kurir') else (91, 90, 94)  # permukaan berbulu: JPEG lebih hemat
    for m in j['materials']:
        n = m['name']; s = r['bahan'][n]; [m.pop(k, None) for k in list(m) if k != 'name']
        if 'atlas' in s:
            o = tex(M + n + '_orm.png', kw[1], n + '_orm'); m.update(pbrMetallicRoughness=dict(baseColorTexture=tex(M + n + '_warna.png', kw[0], n + '_warna'), metallicRoughnessTexture=o, metallicFactor=1, roughnessFactor=1), normalTexture=dict(tex(M + n + '_normal.png', kw[2], n + '_normal'), scale=s.get('normal', 1)), occlusionTexture=dict(o, strength=1))
            if s.get('ganda'): m['doubleSided'] = True
        else:
            w = [*(s['warna'] if not s['gambar'] else (1, 1, 1)), s['alfa']]; m['pbrMetallicRoughness'] = dict(baseColorFactor=w, metallicFactor=s['logam'], roughnessFactor=s['kasar'])
            if s['gambar']: t = tex(s['gambar'], 92, n); m['pbrMetallicRoughness']['baseColorTexture'] = t
            if s['alfa'] < 1 or (s['gambar'] and Image.open(s['gambar']).mode == 'RGBA'): m['alphaMode'] = s['campur']; s['campur'] == 'MASK' and m.update(alphaCutoff=.5)
            if s['ganda']: m['doubleSided'] = True
            if s['pijar']:
                e = s['pijar'][1]; m['emissiveFactor'] = [min(1, c) for c in s['pijar'][0]]
                if s['gambar']: m['emissiveTexture'] = t
                if e != 1: m['extensions'] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=e)); j['extensionsUsed'] = sorted(set(j.get('extensionsUsed', [])) | {'KHR_materials_emissive_strength'})
    if not j['images']: [j.pop(k) for k in ('images', 'textures', 'samplers')]
    tulis(K + nm + '.glb', j, b); print('%-16s %6d segitiga  %5.1f MB  simpul: %s' % (nm, sum(r['segitiga'].values()), os.path.getsize(K + nm + '.glb') / 1e6, ', '.join(q['name'] for q in j['nodes'])))
if __name__ == '__main__':
    for n in sys.argv[1:]: bungkus(n)
