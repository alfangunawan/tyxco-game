"""pose.json -> genggam.json (kuaternion relatif + akhir untuk set_bone_pose_rotation, kanan dan kiri) + titik pegang."""
from genggam import *; import os
H = json.load(open('data/pose.json')); C = np.diag([-1., 1, 1]); out = {'_catatan': {'ruang': 'meter; ruang tulang tangan_S: X kanan, Y ke ujung jari, Z ke punggung tangan (telapak = -Z)', 'relatif': 'kuaternion x,y,z,w terhadap pose diam: pose = diam * relatif', 'akhir': 'nilai langsung untuk Skeleton3D.set_bone_pose_rotation', 'sudut': 'derajat: jempol [tekuk, sebar, puntir, tekuk2, tekuk3]; jari lain [tekuk1, sebar, tekuk2, tekuk3]; tekuk positif = menggenggam', 'titik': 'pusat (m), sumbu = arah batang/ujung benda, atas = normal muka benda; kolom Basis Godot: x = sumbu.cross(atas), y = sumbu, z = atas'}, 'pose': {}}
def cer(R): R = C @ R @ C; return R
bul = lambda a: [round(float(v), 6) for v in a]
BALIK = ('senter',) # ujung benda (lensa) di sisi jempol
for n, h in H.items():
    x = np.array(h['x']); a = np.radians(x); D = {}
    M = lambda t, s=0., p=0.: rx(-t) @ rz(s) @ ry(p)
    D['jempol1'] = M(a[0], a[1], a[2]); D['jempol2'] = M(a[3]); D['jempol3'] = M(a[4])
    for q, j in enumerate(JARI[1:]): o = 5 + 4 * q; D[j + '1'] = M(a[o], a[o + 1]); D[j + '2'] = M(a[o + 2]); D[j + '3'] = M(a[o + 3])
    r = {}
    for S in ('kanan', 'kiri'):
        rel, ak = {}, {}
        for b, m in D.items(): off = OFF[b][:3, :3]; off, m = (off, m) if S == 'kanan' else (cer(off), cer(m)); rel[f'{b}_{S}'] = bul(m2q(m)); ak[f'{b}_{S}'] = bul(m2q(off @ m))
        sg = np.array([1, 1, 1]) if S == 'kanan' else np.array([-1, 1, 1]); t = dict(h['titik'], sumbu=-np.array(h['titik']['sumbu'])) if n in BALIK else h['titik']; r[S] = {'relatif': rel, 'akhir': ak, 'titik': {k: bul(np.array(v) * sg) for k, v in t.items()}}
    r['sudut'] = {'jempol': bul(x[:5])} | {j: bul(x[5 + 4 * q:9 + 4 * q]) for q, j in enumerate(JARI[1:])}; out['pose'][n] = r
json.dump(out, open(sys.argv[1], 'w'), indent=1); print(len(out['pose']), 'pose', os.path.getsize(sys.argv[1]) // 1024, 'KB')
