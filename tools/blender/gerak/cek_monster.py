"""Uji angka godot/aset/monster.glb tanpa Blender. python skrip/cek_monster.py ; keluar 1 kalau ada yang gagal."""
import json, struct, sys, os, numpy as np
from scipy.spatial import cKDTree
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/uji-blender/'; G = os.path.dirname(os.path.abspath(__file__)) + '/../hasil/alpa.glb'; gagal = 0
def cek(nama, benar, ket=''):
    global gagal; gagal += not benar; print(('LULUS ' if benar else 'GAGAL ') + nama, ket)
if not os.path.exists(G): print('GAGAL berkas belum ada'); sys.exit(1)
b = open(G, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); biner = b[28 + n:]
def baca(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride'); u = np.dtype(t).itemsize * k
    x = np.frombuffer(biner, t, a['count'] * k, o).reshape(-1, k) if not st or st == u else np.stack([np.frombuffer(biner, t, k, o + q * st) for q in range(a['count'])]); return x.astype(float) / ({'u1': 255, 'u2': 65535}[t] if a.get('normalized') else 1)
def mat(t, r, s):
    x, y, z, w = r; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
nd = j['nodes']; sk = j['skins'][0]; sendi = sk['joints']; nm = [nd[i]['name'] for i in sendi]; induk = {c: i for i, x in enumerate(nd) for c in x.get('children', [])}; ib = baca(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
def dunia(ganti):
    lok = {}; M = {}
    for i, x in enumerate(nd): g = ganti.get(i, {}); lok[i] = mat(g.get('translation', x.get('translation', (0, 0, 0))), g.get('rotation', x.get('rotation', (0, 0, 0, 1))), g.get('scale', x.get('scale', (1, 1, 1))))
    def f(i):
        if i not in M: M[i] = (f(induk[i]) if i in induk else np.eye(4)) @ lok[i]
        return M[i]
    return np.stack([f(i) for i in sendi])
bagian = {}
for x in nd:
    if 'mesh' not in x: continue
    for p in j['meshes'][x['mesh']]['primitives']: a = p['attributes']; bagian[x['name'].split('.')[0]] = dict(P=baca(a['POSITION']), F=baca(p['indices']).astype(int).reshape(-1, 3), S=baca(a['JOINTS_0']).astype(int), W=baca(a['WEIGHTS_0']), lebih='JOINTS_1' in a, uv='TEXCOORD_0' in a)
def kulit(M): return {n: np.einsum('vkij,vk,vj->vi', (M @ ib)[q['S']][:, :, :3], q['W'], np.c_[q['P'], np.ones(len(q['P']))]) for n, q in bagian.items()}
jt = sum(len(q['F']) for q in bagian.values()); cek('segitiga <= 60000', jt <= 60000, str(jt)); cek('tulang <= 95', len(nm) <= 95, str(len(nm))); cek('empat bobot, jumlah 1', all(not q['lebih'] and np.abs(q['W'].sum(1) - 1).max() < .01 for q in bagian.values()))
cek('bagian lengkap', set(bagian) == {'badan', 'kain', 'kabel', 'rambut', 'kulit', 'gigi', 'mata'}, str(sorted(bagian)))
cek('nama bahan', sorted(m['name'] for m in j['materials']) == sorted('G_' + q for q in bagian), str([m['name'] for m in j['materials']]))
perlu = ['BoneRoot', 'Hip', 'Pelvis', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'Rahang', 'L_Eye', 'R_Eye'] + [f'{s}_{q}' for s in 'LR' for q in ('Clavicle', 'Upperarm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'ToeBase', 'UpperarmTwist01', 'ForearmTwist01', 'ElbowShareBone', 'KneeShareBone')] + [f'{s}_{q}{i}' for s in 'LR' for q in ('Thumb', 'Index', 'Mid', 'Ring', 'Pinky') for i in (1, 2, 3)] + [f'Rambut{i}{q}' for i in range(10) for q in 'ab']; cek('nama tulang', not set(perlu) - set(nm), str(sorted(set(perlu) - set(nm)))); nama_i = lambda i: nd[induk[sendi[nm.index(i)]]]['name']
cek('induk tulang', [nama_i(q) for q in ('Hip', 'Pelvis', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'L_Upperarm', 'Rambut3b')] == ['BoneRoot', 'Hip', 'Hip', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'L_Clavicle', 'Rambut3a'])
klip = {a['name'].replace('pose_', ''): a for a in j.get('animations', []) if a['name'].startswith('pose_')}; POSE = ('biasa', 'melihatmu', 'menyisir', 'mengejar', 'mengintip', 'kolong'); cek('klip pose', set(POSE) <= set(klip), str(sorted(klip))); tinggi = dict(biasa=1.88, melihatmu=2.03, menyisir=1.79); M0 = dunia({})
def pose(n):
    g = {}
    for c in klip[n]['channels']: g.setdefault(c['target']['node'], {})[c['target']['path']] = baca(klip[n]['samplers'][c['sampler']]['output'])[0]
    return dunia(g)
cek('pose istirahat = biasa', np.abs(pose('biasa') - M0).max() < 2e-3, str(np.abs(pose('biasa') - M0).max().round(5)))
kd = cKDTree(np.concatenate([bagian['badan']['P']])); hasil = {}; bk = lambda *b: np.isin(np.array(nm)[bagian['badan']['S'][np.arange(len(bagian['badan']['S'])), bagian['badan']['W'].argmax(1)]], b); bobot_ = lambda q, b: (bagian[q]['W'] * (bagian[q]['S'] == nm.index(b))).sum(1)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from baca_glb import baca_glb, sampel, tepi_kulit, normal_dunia; from PIL import Image; B_ = baca_glb(G); acak = np.random.default_rng(3); gbr = lambda f: np.array(Image.open(D + 'godot/aset/' + f).convert('RGB')) / 255.
# Rahang, gigi, mata: ikut tulang yang benar dan berada di muka.
rg = bobot_('gigi', 'Rahang'); cek('gigi terbagi rahang atas dan bawah', .25 <= rg.mean() <= .75 and np.minimum(rg, 1 - rg).max() < .02, f'{rg.mean():.2f} ikut rahang'); rk = bobot_('kulit', 'Rahang'); dk_ = cKDTree(bagian['kulit']['P']).query(bagian['gigi']['P'], k=8)[1]; bw, at = rk[dk_[rg > .5]].mean(), rk[dk_[rg <= .5]].mean(); cek('bibir ikut rahang bersama giginya', bw > .7 and at < .3, f'bawah {bw:.2f}, atas {at:.2f}')
d_ = cKDTree(bagian['kulit']['P']).query(bagian['gigi']['P'])[0]; cek('gigi menempel di mulut', np.percentile(d_, 95) < .020, f'p95 {np.percentile(d_, 95) * 1000:.0f} mm')
# Kuku: pangkalnya menempel di kulit jari, bukan melayang.
jr_ = [q for q in nm if q[2:-1] in ('Thumb', 'Index', 'Mid', 'Ring', 'Pinky') or 'Toe' in q]; P_ = bagian['badan']['P']; kunci = np.unique(P_.round(5), axis=0, return_inverse=True)[1].ravel(); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; f_ = kunci[bagian['badan']['F']]; lb = connected_components(coo_matrix((np.ones(len(f_) * 2), (np.r_[f_[:, 0], f_[:, 1]], np.r_[f_[:, 1], f_[:, 2]])), (kunci.max() + 1,) * 2), directed=False)[1]; ukr = np.bincount(lb); pulau = [i for i in range(len(ukr)) if 12 <= ukr[i] <= 40 and bk(*jr_)[lb[kunci] == i].all()]; ln = lb[kunci]; cek('dua puluh kuku', len(pulau) == 20, str(len(pulau))); kl = np.isin(ln, pulau)
tri = bagian['badan']['F'][~kl[bagian['badan']['F'][:, 0]]]; Sk = cKDTree(sampel(dict(B_['badan'], F=tri), lambda q: (np.abs(q[:, :, 0]) > .3).any(1) | (q[:, :, 1] < .15).any(1), 400000, acak)[0]); jk = [np.percentile(Sk.query(P_[ln == i])[0], 40) * 1000 for i in pulau]; cek('kuku menempel di jari', max(jk) <= 2.5, f'terburuk {max(jk):.1f} mm')
# Tepi leher: arah cahaya di kulit kepala sama dengan dada di bawahnya.
kt = cKDTree(tepi_kulit(B_['kulit'])); a = sampel(B_['kulit'], lambda q: (q[:, :, 1] < B_['kulit']['P'][:, 1].min() + .22).any(1), 60000, acak); m = kt.query(a[0])[0] < .012; a = [q[m] for q in a]; c = sampel(B_['badan'], lambda q: (q[:, :, 1] > 1.5).any(1), 300000, acak); dc, ic = cKDTree(c[0]).query(a[0]); a, c = [q[dc < .005] for q in a], [q[ic[dc < .005]] for q in c]; sd = np.degrees(np.arccos(np.clip((normal_dunia(gbr('monster_kulit_normal.png'), *a[1:]) * normal_dunia(gbr('monster_badan_normal.png'), *c[1:])).sum(1), -1, 1))); cek('sambungan leher searah dengan dada', sd.mean() <= 8, f'beda rata {sd.mean():.1f} derajat')
for n in POSE:
    Q = kulit(pose(n)); hasil[n] = Q; semua = np.concatenate([Q[x] for x in ('badan', 'kulit')]); lo, hi = semua[:, 1].min(), semua[:, 1].max(); cek(f'{n}: menapak lantai', -.015 <= lo <= .015, f'{lo * 1000:.1f} mm')
    if n in tinggi: cek(f'{n}: tinggi {tinggi[n]}', abs(hi - tinggi[n]) <= .04, f'{hi:.3f} m')
    rb = Q['kain'][:, 1].min(); cek(f'{n}: kain di atas lantai', rb > -.02, f'{rb * 1000:.0f} mm'); rb = max((Q[x][:, 1] < -.02).mean() for x in ('rambut', 'kabel')); cek(f'{n}: rambut dan kabel (shader membentangkan di lantai)', rb <= .30, f'{rb * 100:.0f}% titik di bawah lantai'); rb = Q['kabel'][:, 1].min()
    if n in tinggi: cek(f'{n}: ujung kabel sampai ke lantai', rb <= .02, f'{rb * 1000:.0f} mm')
    if n in ('mengintip', 'kolong'): zk = [Q['badan'][bk(*b)][:, 1].min() * 1000 for s_ in 'LR' for b in ((f'{s_}_Thigh', f'{s_}_Calf', f'{s_}_KneeShareBone'), (f'{s_}_Foot', f'{s_}_ToeBase'), (f'{s_}_Hand',) + tuple(f'{s_}_{q}{i}' for q in ('Thumb', 'Index', 'Mid', 'Ring', 'Pinky') for i in (1, 2, 3)))]; cek(f'{n}: lutut, kaki, dan tangan menyentuh lantai', max(map(abs, zk)) <= 15, ' '.join(f'{x:.0f}' for x in zk) + ' mm')
    mt = max(np.linalg.norm(Q['mata'][bobot_('mata', f'{s_}_Eye') > .5] - pose(n)[nm.index(f'{s_}_Eye')][:3, 3], axis=1).max() for s_ in 'LR'); cek(f'{n}: mata di rongganya', mt < .025, f'{mt * 1000:.0f} mm dari tulang mata')
    f = D + f'tmp/patok_{n}.npz'
    if os.path.exists(f): # selisih ke badan padat yang disetujui
        z = np.load(f); ke = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
        if n == POSE[0]: dp, ip = cKDTree(ke(z['P'])).query(bagian['badan']['P']); sah = dp < .004
        d = np.linalg.norm(Q['badan'][sah] - ke(z['Q'])[ip[sah]], axis=1) * 1000; p99 = np.percentile(d, 99); cek(f'{n}: selisih ke model padat', d.mean() <= 8 and p99 <= 30, f'rata {d.mean():.1f} mm, p99 {p99:.1f} mm, terbesar {d.max():.0f} mm')
    else: cek(f'{n}: patokan model padat ada', False)
    # Kulit yang di pose ikat tertutup kain tidak boleh keluar lebih dari 2 mm.
    Fk = bagian['kain']['F']; K = Q['kain']; T = K[Fk]; c = T.mean(1); nr = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-12; Tb = bagian['kain']['P'][Fk]; cb = Tb.mean(1); nb = np.cross(Tb[:, 1] - Tb[:, 0], Tb[:, 2] - Tb[:, 0]); nb /= np.linalg.norm(nb, axis=1, keepdims=True) + 1e-12
    if n == POSE[0]:
        B = bagian['badan']['P']; d, i = cKDTree(cb).query(B); s = ((B - cb[i]) * nb[i]).sum(1); tepi = np.linalg.norm(np.cross(B - cb[i], nb[i]), axis=1); dalam = (d < .025) & (s < -.001) & (tepi < .010)
    d, i = cKDTree(c).query(Q['badan'][dalam], k=6); s = np.median(((Q['badan'][dalam][:, None] - c[i]) * nr[i]).sum(2), axis=1); luar = ((s > .002) & (d[:, 0] < .03)).sum() / max(1, len(bagian['badan']['P'])); cek(f'{n}: badan di dalam kain', luar <= .005, f'{luar * 100:.2f}% dari {len(bagian["badan"]["P"])} titik; tanpa batas jarak {(s > .002).sum() / len(bagian["badan"]["P"]) * 100:.2f}%; dari {dalam.sum()} titik di bawah kain {luar * len(bagian["badan"]["P"]) / dalam.sum() * 100:.1f}%')
from PIL import Image
for f, u in (('monster_badan', 2048), ('monster_kain', 1024), ('monster_kulit', 2048), ('gigi', 512), ('mata', 512)):
    for t in ('warna', 'orm', 'normal') if f != 'mata' else ('warna', 'orm'): q = D + f'godot/aset/{f}_{t}.png'; ok = os.path.exists(q) and Image.open(q).size == (u, u); ok or cek(f'tekstur {f}_{t} {u}', False)
for f in ('badan', 'kain'): u = np.load(D + f'tmp/uv_{f}.npy'); luas = np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0])).sum() / 2; cek(f'uv {f} terpakai >= .55', luas >= .55, f'{luas:.3f}')
for f in ('badan', 'kain'): # sinar panggang yang meleset menghasilkan normal hitam
    q = D + f'godot/aset/monster_{f}_normal.png'
    if os.path.exists(q) and os.path.exists(D + f'tmp/uv_{f}.npy'):
        a = np.array(Image.open(q).convert('RGB')).astype(int); u = np.load(D + f'tmp/uv_{f}.npy').mean(1); y = np.clip(((1 - u[:, 1]) * a.shape[0]).astype(int), 0, a.shape[0] - 1); x = np.clip((u[:, 0] * a.shape[1]).astype(int), 0, a.shape[1] - 1); h = (a[y, x].sum(1) < 60).mean(); cek(f'panggang {f}: tidak ada lubang', h <= .003, f'{h * 100:.2f}% muka')
print('GAGAL', gagal) if gagal else print('SEMUA LULUS'); sys.exit(gagal > 0)
