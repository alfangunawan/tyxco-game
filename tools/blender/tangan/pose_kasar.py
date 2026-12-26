"""Pose uji cepat dengan LBS (sama dengan Godot): argumen nama; menulis data/p_<nama>.npz"""
import sys; from alat import *
K = json.load(open('data/rangka.json'))['tulang']; K = {b: np.array(v) for b, v in K.items()}; lv = sys.argv[1]; d = np.load(f'data/diam{lv}.npz'); P, F, W = d['P'], d['F'], d['W']
def pose(s):  # s: {tulang: (tekuk, sebar, puntir) derajat}; tekuk positif = menggenggam
    G = {'siku': K['siku'], 'tangan': K['tangan'].copy()}
    if 'tangan' in s: a = np.radians(s['tangan']); G['tangan'] = K['tangan'] @ T(rz(a[1]) @ rx(-a[0]), [0, 0, 0])
    for j in JARI:
        for i in (1, 2, 3):
            b = f'{j}{i}'; o = 'tangan' if i == 1 else f'{j}{i-1}'; a = np.radians(s.get(b, (0, 0, 0))); G[b] = G[o] @ np.linalg.inv(K[o]) @ K[b] @ T(rz(a[1]) @ ry(a[2]) @ rx(-a[0]), [0, 0, 0])
    return G
def kulit(s): G = pose(s); M = np.stack([G[b] @ np.linalg.inv(K[b]) for b in TULANG]); return lbs(P, W, M)
def semua(a, b, c, jempol=(0, 0, 0)): r = {}; [r.update({f'{j}1': (a, 0, 0), f'{j}2': (b, 0, 0), f'{j}3': (c, 0, 0)}) for j in JARI[1:]]; r['jempol1'] = jempol; return r
POSE = {'diam': {}, 'kepal': {**semua(85, 100, 60), 'jempol1': (10, -25, -30), 'jempol2': (35, 0, 0), 'jempol3': (50, 0, 0)}, 'setengah': semua(40, 45, 25), 'tekuk1': {'telunjuk2': (95, 0, 0), 'tengah1': (80, 0, 0), 'manis3': (60, 0, 0)}}
if __name__ == '__main__':
    for n in sys.argv[2:]: np.savez(f'data/p_{n}.npz', P=kulit(POSE[n]), F=F)
