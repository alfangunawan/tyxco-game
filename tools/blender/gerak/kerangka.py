"""Rangka monster tanpa Blender: FK/IK, pose dari dict, dan bobot kulit untuk uji. Sumbu Blender: muka -Y, kiri badan +X, lantai Z=0. Satuan badan dasar (bd); meter = bd * K."""
import os, math, json, struct, numpy as np
from scipy.spatial.transform import Rotation as Ro
S_ = os.path.dirname(os.path.abspath(__file__)); D = S_ + '/../'
Z = np.load(D + 'data/tulang52.npz'); NB = [str(x) for x in Z['NB']]; IND = dict(zip(NB, [str(x) for x in Z['IND']])); J = {k: v.astype(float) for k, v in zip(NB, Z['J'])}; EN = {k: v.astype(float) for k, v in zip(NB, Z['EN'])}; AX = {k: v.astype(float) for k, v in zip(NB, Z['AX'])}
Z2 = np.load(D + 'data/tulang.npz'); K = float(Z2['K']); NG = dict(zip(NB, [str(x) for x in Z2['NG']])); TB = {str(n): (a, b, str(i)) for n, a, b, i in zip(Z2['nama'], Z2['pangkal'], Z2['ujung'], Z2['induk'])}
exec(open(S_ + '/daftar_pose.py', encoding='utf8').read())
n1 = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-12); X_, Y_, Z_ = np.eye(3); I3 = np.eye(3)
def rot(ax, d): return Ro.from_rotvec(n1(ax) * math.radians(d)).as_matrix()
def rangka(x, y): x = n1(x); y = n1(np.asarray(y, float) - x * np.dot(x, y)); return np.stack([x, y, np.cross(x, y)], 1)
def peta(x0, y0, x, y): return rangka(x, y) @ rangka(x0, y0).T
def eul(p, r, y): return rot(Z_, y) @ rot(Y_, r) @ rot(X_, p) # p membungkuk ke depan, r miring ke +X, y memutar ke kiri badan(+X)
q_ = lambda R: Ro.from_matrix(R).as_quat(); m_ = lambda q: Ro.from_quat(q).as_matrix()
def slerp(A, B, t):
    if t <= 0: return A
    if t >= 1: return B
    v = Ro.from_matrix(A.T @ B).as_rotvec(); return A @ Ro.from_rotvec(v * t).as_matrix()
PJ = {}
for s in ('L ', 'R '): PJ[s] = dict(l1=np.linalg.norm(J[s + 'Forearm'] - J[s + 'UpperArm']), l2=np.linalg.norm(J[s + 'Hand'] - J[s + 'Forearm']), k1=np.linalg.norm(J[s + 'Calf'] - J[s + 'Thigh']), k2=np.linalg.norm(J[s + 'Foot'] - J[s + 'Calf']), u0=n1(J[s + 'Forearm'] - J[s + 'UpperArm']), f0=n1(J[s + 'Hand'] - J[s + 'Forearm']), t0=n1(J[s + 'Calf'] - J[s + 'Thigh']), b0=n1(J[s + 'Foot'] - J[s + 'Calf']), mk0=n1((J[s + 'Toe0'] - J[s + 'Foot']) * [1, 1, 0]))
for s in ('L ', 'R '): h = AX[s + 'UpperArm'][:, 2]; PJ[s]['h0'] = h * np.sign(np.dot(np.cross(PJ[s]['u0'], PJ[s]['f0']), h))
SETENGAH = {f'{s}_{h}': (a if a == 'Pelvis' else f'{s} {a}', f'{s} {b}') for s in 'LR' for a, b, h in (('Clavicle', 'UpperArm', 'UpperarmTwist01'), ('UpperArm', 'Forearm', 'ElbowShareBone'), ('Forearm', 'Hand', 'ForearmTwist01'), ('Pelvis', 'Thigh', 'ThighTwist01'), ('Thigh', 'Calf', 'KneeShareBone'))}
T = {'BoneRoot': (np.zeros(3), None), 'Hip': (J['Pelvis'], 'BoneRoot'), 'Pelvis': (J['Pelvis'], 'Hip')}
for b in NB:
    if b != 'Pelvis': T[NG[b]] = (J[b], 'Hip' if b == 'Spine' else NG[IND[b]])
for h, (a, b) in SETENGAH.items(): T[h] = (J[b], NG[b])
for n, (a, b, i) in TB.items(): T[n] = (a, i)
T['Head'] = (J['Head'], 'NeckTwist01'); URUT = list(T)
UJ = -.035 # ujung jari kaki di jala lebih maju daripada ujung tulang
TAPAK = {s: [J[s + 'Foot'] * [1, 1, 0] + [0, .05, 0], J[s + 'Toe0'] * [1, 1, 0], EN[s + 'Toe0'] * [1, 1, 0] + [0, UJ, 0], EN[s + 'Toe0'] * [1, 1, 0] + [0, UJ, .018]] for s in ('L ', 'R ')}
BADAN = ['Spine', 'Spine1', 'Spine2']; LENGAN = ['Clavicle', 'UpperArm', 'Forearm', 'Hand']
_r = np.random.default_rng(5); ACAK_JARI = {s: _r.uniform(-5, 5, (5, 3)) for s in ('L ', 'R ')}
def lengan_ik(s, A, wrist, Rh, pole, pu0=None):
    """A = pangkal lengan atas; mengembalikan R lengan atas, lengan bawah (dunia), puntir, sisa jarak."""
    p = PJ[s]; t = wrist - A; d0 = np.linalg.norm(t); d = min(d0, (p['l1'] + p['l2']) * .995); d = max(d, abs(p['l1'] - p['l2']) + .02); t = n1(t); ca = np.clip((p['l1'] ** 2 + d * d - p['l2'] ** 2) / (2 * p['l1'] * d), -1, 1); pl = n1(np.asarray(pole, float) - t * np.dot(pole, t)); u = n1(t * ca + pl * math.sqrt(1 - ca * ca)); f = n1(t * d - u * p['l1']); hh = n1(np.cross(pl, t)); return lengan_arah(s, u, f, hh, Rh, pu0) + (d0 - (p['l1'] + p['l2']),)
def lengan_arah(s, u, f, hh, Rh, pu0=None):
    p = PJ[s]; Ru = peta(p['u0'], p['h0'], u, hh); Rf = peta(p['f0'], p['h0'], f, hh); q = q_(Rh @ Rf.T); pu = math.degrees(2 * math.atan2(np.dot(q[:3], f), q[3])); pu = (pu + 180) % 360 - 180
    if pu0 is not None: pu = pu0 + (pu - pu0 + 180) % 360 - 180
    return Ru, rot(f, pu * .5) @ Rf, pu
def tangan_R(s, h, tl): return peta(EN[s + 'Hand'] - J[s + 'Hand'], AX[s + 'Hand'][:, 1], h, tl)
def kaki_R(s, arah, jinjit): # telapak: arah (yaw), jinjit + = tumit naik, - = ujung jari naik
    mk = np.array([math.sin(math.radians(arah)), -math.cos(math.radians(arah)), 0]); lt = np.cross(Z_, mk); return rot(lt, jinjit) @ peta(PJ[s]['mk0'], Z_, mk, Z_), mk, lt
def dari(C):
    """dict pose (gaya daftar_pose) -> keadaan S: semua putaran setempat, letak panggul, sasaran kaki."""
    S = dict(mulut=np.array([C.get('mulut', 1.)]), mata=np.array(C.get('mata', (0., 0.)), float), angin=np.array(C.get('angin', (0, 0, 0)), float), sibak=np.array([C.get('sibak', 1.)]), tutup=np.array([abs(C.get('tutup', 0))], float)); R, P = {}, {}
    def taruh(b, R_): i = IND[b]; R[b] = R_; P[b] = np.array(C['pinggul'][0], float) if not i else P[i] + R[i] @ (J[b] - J[i])
    taruh('Pelvis', eul(*C['pinggul'][1])); S['pel'] = P['Pelvis'].copy(); S['Pelvis'] = q_(R['Pelvis'])
    for b, e in zip(BADAN, C['punggung']): taruh(b, R[IND[b]] @ eul(*e)); S[b] = q_(eul(*e))
    kep = peta((0, -1, 0), (0, 0, 1), *C['kepala']) if len(C['kepala']) == 2 else eul(*C['kepala']); S['kep'] = q_(kep); nk = slerp(R['Spine2'], kep, .5); S['leher_b'] = np.array([0.])
    if 'leher' in C: nk = peta(J['Head'] - J['Neck'], (0, -1, 0), C['leher'], C['kepala'][0]); S['leher_b'][0] = 1
    S['leher'] = q_(nk); taruh('Neck', nk); taruh('Head', kep)
    for s, sx in (('L ', 1), ('R ', -1)):
        a = C['lengan'][s[0]]; ang, maju = a.get('bahu', (0, 0)); taruh(s + 'Clavicle', R['Spine2'] @ rot(Y_, -sx * ang) @ rot(Z_, -sx * maju)); Rh = tangan_R(s, a['tangan'], a['telapak']); A = P[s + 'Clavicle'] + R[s + 'Clavicle'] @ (J[s + 'UpperArm'] - J[s + 'Clavicle'])
        if 'tapak' in a: Ru, Rf, pu, _ = lengan_ik(s, A, np.array(a['tapak'], float), Rh, a['siku'])
        else:
            u, f = n1(a['atas']), n1(a['bawah']); hh = np.cross(u, f); hh = n1(hh) if np.linalg.norm(hh) > .05 else n1(np.cross(u, a.get('lipat', (0, -1, 0)))); Ru, Rf, pu = lengan_arah(s, u, f, hh, Rh)
        taruh(s + 'UpperArm', Ru); taruh(s + 'Forearm', Rf); taruh(s + 'Hand', Rh)
        for b in LENGAN: S[s + b] = q_(R[IND[s + b]].T @ R[s + b])
        jr = a['jari']; g = np.zeros((5, 4))
        for i in range(5):
            banyak = isinstance(jr[0], (tuple, list)); fl = jr[i] if banyak else jr; g[i, :3] = np.array(fl[:3]) + ACAK_JARI[s][i]; g[i, 3] = fl[3]
            if i == 0 and not banyak: g[i, :3] *= (.4, .6, .5)
        S[s + 'jari'] = g; w = float(a.get('w', 1. if 'tapak' in a else 0.)); S[s + 'ikb'] = np.array([w]); S[s + 'lantai'] = np.array([float(a.get('lantai', 1. if 'tapak' in a else 0.))]); S[s + 'ikp'] = np.array(a.get('tapak', P[s + 'Hand']), float); S[s + 'ikr'] = q_(Rh); S[s + 'siku'] = np.array(a.get('siku', n1(P[s + 'Forearm'] - (P[s + 'UpperArm'] + P[s + 'Hand']) / 2)), float)
        k = C['kaki'][s[0]]; jj = k.get('jinjit', 0); Rk, mk, lt = kaki_R(s, k['arah'], jj); S[s + 'kaki'] = q_(Rk); S[s + 'ank'] = np.array(k['tumit'], float) if 'tumit' in k else np.array(k['bola'], float) + Rk @ (J[s + 'Foot'] - J[s + 'Toe0']); S[s + 'toe'] = np.array([-min(jj, 55) * k.get('jari', 1)], float); S[s + 'lutut'] = np.array(k.get('lutut', mk), float)
    return S
QUAT = {'Pelvis', 'kep', 'leher', 'Spine', 'Spine1', 'Spine2'} | {s + b for s in ('L ', 'R ') for b in LENGAN + ['ikr', 'kaki']}
class Ingat:
    def __init__(s): s.pu = {}; s.catat = {}; s.awal = {}
def jalan_fk(S, ingat=None):
    """S -> (R, P) dunia 52 tulang, satuan dasar."""
    ingat = ingat or Ingat(); R, P = {}, {}
    def taruh(b, R_): i = IND[b]; R[b] = R_; P[b] = S['pel'].copy() if not i else P[i] + R[i] @ (J[b] - J[i])
    taruh('Pelvis', m_(S['Pelvis']))
    for b in BADAN: taruh(b, R[IND[b]] @ m_(S[b]))
    kep = m_(S['kep']); nk = slerp(R['Spine2'], kep, .5); nk = slerp(nk, m_(S['leher']), float(S['leher_b'][0])); taruh('Neck', nk); taruh('Head', kep)
    for s, sx in (('L ', 1), ('R ', -1)):
        taruh(s + 'Clavicle', R['Spine2'] @ m_(S[s + 'Clavicle'])); w = float(S[s + 'ikb'][0]); L = {b: m_(S[s + b]) for b in LENGAN[1:]}
        if w > 1e-4:
            A = P[s + 'Clavicle'] + R[s + 'Clavicle'] @ (J[s + 'UpperArm'] - J[s + 'Clavicle']); Rh = m_(S[s + 'ikr']); Ru, Rf, pu, sisa = lengan_ik(s, A, S[s + 'ikp'], Rh, S[s + 'siku'], ingat.pu.get(s, ingat.awal.get(s))); ingat.pu[s] = pu; ingat.catat[s + 'tangan'] = sisa
            ik = dict(zip(LENGAN[1:], (R[s + 'Clavicle'].T @ Ru, Ru.T @ Rf, Rf.T @ Rh))); L = {b: slerp(L[b], ik[b], w) for b in L}
        else: ingat.pu.pop(s, None)
        for b in LENGAN[1:]: taruh(s + b, R[IND[s + b]] @ L[b])
        g = S[s + 'jari']; lt = float(S[s + 'lantai'][0]); al = float(S.get(s + 'alas', 0.));  ruas_ = [[q for q in (f'{s}Finger{i}{x}' for x in ('', '1', '2')) if q in IND] for i in range(5)]
        def jari_semua():
            Rh, Ph, zm = R[s + 'Hand'], P[s + 'Hand'], 9.
            for i, ruas in enumerate(ruas_):
                def coba(tb, simpan=False):
                    pp, pj, zr = Rh, None, []
                    for k_, q in enumerate(ruas):
                        p0 = Ph + Rh @ (J[q] - J[s + 'Hand']) if k_ == 0 else pj + pp @ (J[q] - J[ruas[k_ - 1]]); lb = rot(AX[q][:, 1], sx * -(i - 2.5) * g[i, 3]) if k_ == 0 and i else I3; pp = pp @ lb @ rot(AX[q][:, 2], g[i, k_] + (tb if k_ == 0 else 0)); pj = p0; zr.append((pj + pp @ (EN[q] - J[q]))[2])
                        if simpan: R[q] = pp; P[q] = pj
                    return min(zr)
                tb = 0.
                if lt > 1e-3: # pangkal jari ditekuk supaya ujungnya bertumpu di lantai; solusi terdekat dengan bingkai sebelumnya
                    t0 = ingat.pu.get((s, i)); xs = np.arange(-70, 56, 9.); e = np.abs(np.array([coba(x) for x in xs]) - .010 - al) + np.abs(xs) * 5e-5 + (0 if t0 is None else np.abs(xs - t0) * 2.5e-4); j = int(e.argmin()); a, b_ = xs[max(j - 1, 0)], xs[min(j + 1, len(xs) - 1)]
                    for _ in range(9):
                        c, d = a + (b_ - a) / 3, b_ - (b_ - a) / 3; ec, ed = abs(coba(c) - .010 - al) + abs(c) * 5e-5, abs(coba(d) - .010 - al) + abs(d) * 5e-5
                        if ec < ed: b_ = d
                        else: a = c
                    ingat.pu[(s, i)] = (a + b_) / 2; tb = (a + b_) / 2 * lt; tb = float(np.clip(tb, -24, 24)) if i == 0 else tb
                else: ingat.pu.pop((s, i), None)
                zm = min(zm, coba(tb, True))
            return min(zm, Ph[2] - .02)
        for ul in range(6): # tangan dan jari tidak boleh menembus lantai: pergelangan dinaikkan lewat IK
            zm = jari_semua(); kurang = .009 + al - zm
            if kurang < 5e-4 or ul == 5: break
            A = P[s + 'UpperArm']; Ph = P[s + 'Hand'] + [0, 0, kurang * 1.05]; pole = P[s + 'Forearm'] - (A + P[s + 'Hand']) / 2; Rh = R[s + 'Hand']; Ru, Rf, _, _ = lengan_ik(s, A, Ph, Rh, n1(pole) + [0, 0, .15], ingat.pu.get(s)); taruh(s + 'UpperArm', Ru); taruh(s + 'Forearm', Rf); taruh(s + 'Hand', Rh)
        Rk = m_(S[s + 'kaki']); Rj = rot(n1(np.cross(Rk @ Z_, Rk @ PJ[s]['mk0'])), float(S[s + 'toe'][0])) @ Rk; pj = Rk @ (J[s + 'Toe0'] - J[s + 'Foot']); an = np.array(S[s + 'ank'], float); rendah = min((an + v)[2] for v in (Rk @ (TAPAK[s][0] - J[s + 'Foot']), Rk @ (TAPAK[s][1] - J[s + 'Foot']), pj + Rj @ (TAPAK[s][2] - J[s + 'Toe0']), pj + Rj @ (TAPAK[s][3] - J[s + 'Toe0']))); an[2] += max(0, -.004 - rendah) # telapak tidak boleh menembus lantai
        k = PJ[s]; taruh(s + 'Thigh', I3); H = P[s + 'Thigh']; t = an - H; d0 = np.linalg.norm(t); mx = (k['k1'] + k['k2']) * .998; d = min(d0, mx); ingat.catat[s + 'kaki'] = d0 - mx; t = n1(t); ca = np.clip((k['k1'] ** 2 + d * d - k['k2'] ** 2) / (2 * k['k1'] * d), -1, 1); Rk = m_(S[s + 'kaki']); pl = S[s + 'lutut']; pl = n1(pl - t * np.dot(pl, t)); u = t * ca + pl * math.sqrt(1 - ca * ca); f = n1(t * d - u * k['k1']); mk = Rk @ PJ[s]['mk0']; ex = 1e-3 * mk
        taruh(s + 'Thigh', peta(k['t0'], (0, -1, 0), u, pl + ex)); taruh(s + 'Calf', peta(k['b0'], (0, -1, 0), f, pl + ex)); taruh(s + 'Foot', Rk); lt_ = n1(np.cross(Rk @ Z_, mk)); taruh(s + 'Toe0', rot(lt_, float(S[s + 'toe'][0])) @ Rk)
    return R, P
def tulang_game(S, R, P):
    """52 tulang -> tulang game (tanpa juntai): nama -> (R, P)."""
    M = {'BoneRoot': (I3, np.zeros(3)), 'Hip': (R['Pelvis'], P['Pelvis'])}
    for b in NB: M[NG[b]] = (R[b], P[b])
    for h, (a, b) in SETENGAH.items(): M[h] = (slerp(R[a], R[b], .5), P[b])
    RK, HP = R['Head'], P['Head']; ikut = lambda p: HP + RK @ (np.asarray(p) - J['Head']); M['Rahang'] = (RK @ rot(X_, -27 * (1 - float(S['mulut'][0]))), ikut(TB['Rahang'][0]))
    for n in ('L_Eye', 'R_Eye'): M[n] = (RK @ rot(Z_, float(S['mata'][0])) @ rot(X_, float(S['mata'][1])), ikut(TB[n][0]))
    return M
