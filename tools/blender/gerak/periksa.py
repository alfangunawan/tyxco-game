"""Uji angka klip dari hasil/alpa.glb (dibaca ulang, bukan dari memori). python periksa.py [klip,...]"""
import sys, pickle, os, json; from glb import *; import glb; from kerangka import K, NG
f = D + 'hasil/alpa.glb'; b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bi = b[28 + n:]; no = {x: k for k, x in enumerate(SENDI)}; dt = json.load(open(D + 'hasil/klip.json')); gagal = 0
def muat(nm):
    a = next(x for x in j['animations'] if x['name'] == nm); F = j['accessors'][a['samplers'][0]['output']]['count']; t, q = np.repeat(REST_T[None], F, 0), np.repeat(REST_Q[None], F, 0)
    for c in a['channels']: v = baca(a['samplers'][c['sampler']]['output'], j, bi); (q if c['target']['path'] == 'rotation' else t)[:, no[c['target']['node']]] = v
    return [dari_setempat(rakit(t[i], q[i])) for i in range(F)], q, baca(a['samplers'][0]['input'], j, bi).ravel()
u = BAG['badan']; ut = u['S'][np.arange(len(u['S'])), u['W'].argmax(1)]; nmv = np.array(NM)[ut]; KK = {s: np.isin(nmv, [f'{s}_Foot', f'{s}_ToeBase']) for s in 'LR'}; P0_ = u['P'] # ruang ikat Godot
TM = {s: np.nonzero(KK[s] & (P0_[:, 1] < .012) & (P0_[:, 2] < -.055))[0] for s in 'LR'}; BL = {s: np.nonzero(KK[s] & (P0_[:, 1] < .012) & (P0_[:, 2] > .09) & (P0_[:, 2] < .16))[0] for s in 'LR'}
TANGAN = {s: np.isin(nmv, [x for x in NM if x.startswith(s + '_') and any(k in x for k in ('Hand', 'Thumb', 'Index', 'Mid', 'Ring', 'Pinky', 'ForearmTwist'))]) for s in 'LR'}
def cek(nm, ok, ket): global gagal; gagal += not ok; print(f"  {'lulus' if ok else 'GAGAL'} {nm}: {ket}")
for nm in (sys.argv[1].split(',') if len(sys.argv) > 1 else dt):
    c = dt[nm]; W, q, ti = muat(nm); k = pickle.load(open(D + f'tmp/klip_{nm}.pkl', 'rb')); F = len(W); v = c['laju']; print(f"== {nm}: {ti[-1]:.3f} dtk, {F} kunci, laju {v}"); V = np.stack([glb.kulit(w, 'badan') for w in W])
    mj = np.array(k['maju']) if k.get('maju') else v * ti # letak akar di dunia (maju = +Z Godot)
    rendah = V[..., 1].min(1); i = int(rendah.argmin()); vi = V[i, :, 1].argmin(); cek('tembus lantai < 15 mm', rendah.min() > -.015, f'{rendah.min() * 1000:.1f} mm pada {ti[i]:.2f} dtk di {nmv[vi]}')
    if not c.get('ket', '').startswith('gantung'): cek('tidak melayang < 25 mm', rendah.max() < .025 or nm == 'lari', f'terangkat {rendah.max() * 1000:.1f} mm pada {ti[int(rendah.argmax())]:.2f} dtk')
    for s in 'LR':
        nk = [x.get(s) for x in k['napak']]; geser, i0 = 0, None; run = []
        for i in range(F * (2 if c['ulang'] else 1)):
            ii = i % (F - 1) if c['ulang'] else i
            if ii < F and nk[ii]: run.append((i, ii))
            else:
                if len(run) > 1: ps = np.array([V[b_][TM[s]].mean(0) + [0, 0, (v * a / 30 if not k.get('maju') else mj[b_])] for a, b_ in run]); geser = max(geser, np.linalg.norm(ps[:, [0, 2]] - ps[0, [0, 2]], axis=1).max())
                run = []
        if any(nk): cek(f'tumit {s} menapak bergeser < 30 mm', geser < .03, f'{geser * 1000:.1f} mm dalam {sum(bool(x) for x in nk)} bingkai')
        else: # tidak ditandai: ukur saja gerak telapak selagi menyentuh lantai
            y = V[:, BL[s], 1].mean(1); z = V[:, BL[s]].mean(1) + np.stack([mj * 0, mj * 0, mj], 1); d = np.linalg.norm(np.diff(z[:, [0, 2]], axis=0), axis=1); m = (y[1:] < .012) & (y[:-1] < .012); print(f'  catat telapak {s}: bergeser total {d[m].sum() * 1000:.0f} mm selagi di lantai, terbesar {d[m].max() * 1000 if m.any() else 0:.0f} mm/bingkai')
    qd = lambda a, b_: np.degrees(2 * np.arccos(np.clip(np.abs((a * b_).sum(-1)), 0, 1)))
    if c['ulang']:
        e = qd(q[0], q[-1]).max(); w1 = qd(q[1:], q[:-1]); lonc = np.abs(w1[0] - w1[-1]); i = int(lonc.argmax()); cek('sambungan ulang', e < .5, f'beda pose {e:.2f} derajat; beda laju putar terbesar di sambungan {lonc.max():.1f} derajat/bingkai ({NM[i]})')
    w1 = qd(q[1:], q[:-1]); ut_ = [NI[x] for x in NM if not x.startswith(('Rambut', 'Juntai', 'Kabel'))]; m = w1[:, ut_]; i, l = np.unravel_index(m.argmax(), m.shape); print(f'  catat putaran tercepat {m.max():.0f} derajat/bingkai di {NM[ut_[l]]} pada {ti[i]:.2f} dtk; rambut {w1[:, [NI[x] for x in NM if x.startswith("Rambut")]].max():.0f}, rahang {w1[:, NI["Rahang"]].max():.0f}'); 
    # percepatan putar (getaran satu bingkai)
    # siku dan lutut: arah tekuk
    for s in 'LR':
        for a, b_, c_, nama in ((f'{s}_Upperarm', f'{s}_Forearm', f'{s}_Hand', 'siku'), (f'{s}_Thigh', f'{s}_Calf', f'{s}_Foot', 'lutut')):
            A, B, C_ = [np.stack([w[NI[x], :3, 3] for w in W]) for x in (a, b_, c_)]; RA = np.stack([(w @ IB)[NI[a], :3, :3] for w in W]); u_, f_ = B - A, C_ - B; u_ /= np.linalg.norm(u_, axis=1, keepdims=True); f_ /= np.linalg.norm(f_, axis=1, keepdims=True); tk = np.degrees(np.arccos(np.clip((u_ * f_).sum(1), -1, 1))); A0, B0, C0 = [W0[NI[x], :3, 3] for x in (a, b_, c_)]
            if nama == 'siku': h0 = np.cross(B0 - A0, C0 - B0); sg = (np.cross(u_, f_) * (RA @ (h0 / np.linalg.norm(h0)))).sum(1)
            else: sg = (np.cross(u_, f_) * (RA @ np.array([1., 0, 0]))).sum(1)
            jl = np.sign(sg); bl = (sg < -.05).sum(); cek(f'{nama} {s}', bl == 0 and tk.max() < 158, f'tekuk {tk.min():.0f} sampai {tk.max():.0f} derajat, terbalik {bl} bingkai')
    tg = {s: V[:, TANGAN[s], 1].min(1).min() * 1000 for s in 'LR'}; print('  catat tangan terendah (mm):', {s: round(x) for s, x in tg.items()}, '| jangkauan IK lebih:', {q_: round(max(x.get(q_, -9) for x in k['lebih']) * K * 1000) for q_ in k['lebih'][0]})
print('GAGAL', gagal) if gagal else print('SEMUA LULUS')
