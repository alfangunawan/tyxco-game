"""tabel.py : daftar GLB milik pekerja ini: segitiga, MB, ukuran (m), simpul, titik."""
import json, struct, os, numpy as np
A = 'D:/CLAUDE-CODE/tyxco-game/game/aset/benda/'; L = 'vario helm garpit rokok korek pena buku_absen buku_catatan hp ktm kunci_kos gembok gitar pemutar_kaset kaset kamera_film nampan_foto foto_basah penjepit pembesar_foto lampu_merah piring_nasi piring_kosong sendok garpu gelas_es_teh gelas_belimbing baskom handuk handuk_peras strip_obat termos lilin kotak_kurir jaket_kurir kotak_nasi_basi amplop bingkai_foto'.split()
def mat(n):
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); m = np.eye(4); m[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); m[:3, 3] = n.get('translation', [0, 0, 0]); return m
T = 0; S = 0
for nm in L:
    f = A + nm + '.glb'
    if not os.path.exists(f): print(nm, 'BELUM ADA'); continue
    d = open(f, 'rb').read(); k = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + k]); N = j['nodes']; ind = {c: i for i, n in enumerate(N) for c in n.get('children', [])}; dun = lambda i: dun(ind[i]) @ mat(N[i]) if i in ind else mat(N[i]); lo, hi = np.full(3, 9e9), np.full(3, -9e9); tr = 0; ms, tt = [], []
    for i, n in enumerate(N):
        if 'mesh' not in n: tt.append(n['name']); continue
        ms.append(n['name']); M = dun(i)
        for p in j['meshes'][n['mesh']]['primitives']:
            tr += j['accessors'][p['indices']]['count'] // 3; a = j['accessors'][p['attributes']['POSITION']]; q = np.array([[x, y, z, 1] for x in (a['min'][0], a['max'][0]) for y in (a['min'][1], a['max'][1]) for z in (a['min'][2], a['max'][2])]) @ M.T; lo = np.minimum(lo, q[:, :3].min(0)); hi = np.maximum(hi, q[:, :3].max(0))
    T += tr; S += len(d); print('%s | %d | %.1f | %s | %s | %s' % (nm, tr, len(d) / 1e6, 'x'.join('%.3g' % (v * 100) for v in hi - lo), ', '.join(ms), ', '.join(tt) or '-'))
print('JUMLAH', T, '%.0f MB' % (S / 1e6))
