"""Klip tenang: duduk, duduk_tulis, duduk_tunjuk, berdiri_tunggu, ulur_tangan; dan panjat."""
from mesin import *
MEJA = .74 / K; KERTAS = np.array([-.045, -.455]); FOTO = np.array([.205, -.500]) # permukaan meja (bd), titik pena mulai menulis, tengah foto
GENGGAM = ((24, 42, 34, 0), (52, 76, 46, 2), (56, 80, 48, 1), (60, 82, 48, 1), (62, 80, 46, 2)); RATA = ((10, 10, 8, 0), (0, 14, 10, 7), (0, 16, 10, 5), (0, 18, 12, 5), (0, 20, 12, 7)); TUNJUK = ((26, 34, 26, 0), (-4, 8, 5, 1), (52, 66, 40, 1), (60, 72, 44, 1), (64, 72, 44, 2)); LEMAS = (14, 20, 14, 3)
HR, TR = (.42, -.86, -.12), (.86, .46, -.18) # arah tangan dan telapak kanan saat menggenggam pena, jempol ke atas
def KN(x, y, z=.078, h=HR, tl=TR, jr=GENGGAM, b=(-4, 14)): return dict(bahu=b, tapak=(x, y, MEJA + z), siku=(-1, .55, -.35), atas=0, bawah=0, tangan=h, telapak=tl, jari=jr, lantai=0, w=1)
def KI(x=.285, y=-.375, z=.034, h=(-.18, -1, -.12), tl=(-.05, -.12, -1), jr=RATA, b=(-8, 14), lantai=1, siku=(1, .5, -.25)): return dict(bahu=b, tapak=(x, y, MEJA + z), siku=siku, atas=0, bawah=0, tangan=h, telapak=tl, jari=jr, lantai=lantai, w=1)
KAKI = dict(L=dict(bola=(.095, -.455, .018), arah=-16, jinjit=0, lutut=(.10, -1, .3)), R=dict(bola=(-.080, -.375, .018), arah=18, jinjit=24, lutut=(-.06, -1, .3)))
DDK = dict(pinggul=((0, .045, .500), (-6, 1, 0)), punggung=((17, -1, 0), (21, 1, 0), (18, 2, 0)), kepala=(43, 10, 7), mulut=-.42, sibak=1.45, tutup=0, mata=(4, 6), lengan=dict(L=KI(), R=KN(-.165, -.330)), kaki=KAKI)
def D_(**U): return ubah(DDK, U)
def alas(k): k.tambah.append(lambda t, S: S.update({'L alas': MEJA, 'R alas': MEJA}))
def perabot(k):
    k.meja = (MEJA, -.274 - .003)
    k.benda = [[0, .43, -.04, .42, .04, .40, 'kayu'], [0, .69, -.23, .42, .46, .03, 'kayu'], [0, .72, .62, 1.2, .04, .62, 'kayu'], [KERTAS[0] * K - .03, .7415, .50, .21, .003, .28, 'kertas'], [FOTO[0] * K, .7425, -FOTO[1] * K, .10, .003, .14, 'foto']]; k.kam = ((0, .82, .28), 1.75); k.mata = [.80, 1.30, .75, .02, .98, .28]
def pasang_pena(k): # transform pena (Y = sumbu pena, ujung tulis di -Y) relatif tulang R_Hand, dari pose dasar
    R, P = jalan_fk({**dari(D_()), 'R alas': MEJA, 'L alas': MEJA}); Rh, Ph = R['R Hand'], P['R Hand']; ua = n1(HR); tl = n1(np.array(TR) - ua * np.dot(ua, TR)); pusat = Ph + ua * .092 + tl * .030; tip = np.array([pusat[0] - .012, pusat[1] - .030, MEJA + .002]); sb = n1(pusat - tip); pj = .145 / K; c = tip + sb * pj / 2
    def f(kk):
        W = glb.dunia(tulang_game({**dari(D_())}, R, P) | {n: (I3, np.zeros(3)) for n in glb.NM if n not in tulang_game(dari(D_()), R, P)}); H = W[glb.NI['R_Hand']]; H = H if H.shape == (4, 4) else np.vstack([H, [0, 0, 0, 1]]); C = np.asarray(glb.CB); y = C.T @ sb if False else (sb @ C.T); x = n1(np.cross(y, [0, 0, 1.])); z = np.cross(x, y); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z, (c * K) @ C.T; Lk = np.linalg.inv(H) @ M; k.pena = [float(v) for v in np.r_[Lk[:3, 0], Lk[:3, 1], Lk[:3, 2], Lk[:3, 3]]]
    k.akhir.append(f); return tip
def ujung(C, sd, target, jr='Finger12', off=0.): # geser pergelangan supaya ujung jari tepat di sasaran
    for _ in range(4):
        R, P = jalan_fk(dari(C)); b = f'{sd} {jr}'; e = P[b] + R[b] @ (EN[b] - J[b]); C = ubah(C, dict(lengan={sd: dict(tapak=tuple(np.array(C['lengan'][sd]['tapak']) + np.asarray(target) - e))}))
    return C
def di_dada(C, titik=(.012, -.118, 1.455), h=(-.86, -.10, .46), tl=(.10, 1, -.05), jr=((14, 12, 8, 0), (6, 12, 10, 6), (6, 14, 10, 4), (8, 16, 12, 4), (10, 18, 12, 6)), jauh=0.):
    R, P = jalan_fk(dari(C)); Rs, Ps = R['Spine2'], P['Spine2']; hh, tt = Rs @ n1(h), Rs @ n1(tl); w = Ps + Rs @ (np.array(titik) - J['Spine2']) - hh * .085 - tt * (.022 + jauh); return ubah(C, dict(lengan=dict(L=dict(tapak=tuple(w), tangan=tuple(hh), telapak=tuple(tt), jari=jr, lantai=0, siku=(1, .25, -.55)))))
def nafas(S, b, isak=0.):
    tb_(S, 'Spine1', -2.0 * b); tb_(S, 'Spine2', -3.2 * b); tb_(S, 'kep', 1.8 * b - 1.5 * isak); ti_(S, 'L Clavicle', 0, -4 * b - 2.5 * isak, 0); ti_(S, 'R Clavicle', 0, 4 * b + 2.5 * isak, 0); S['pel'][2] += .002 * b
def duduk():
    T_ = 5.; k = Klip('duduk', T_, True); k.kunci(0, dari(D_())); alas(k)
    k.kunci(2.6, dari(D_(kepala=(48, 14, 9), punggung=((18, -1, 0), (22, 1, 0), (20, 2, 0)))), 'kepala', 'punggung'); k.kunci(3.9, dari(D_(kepala=(47, 13, 9), punggung=((18, -1, 0), (22, 1, 0), (20, 2, 0)))), 'kepala', 'punggung')
    nf = kurva([(0, 0), (.42, .42), (.52, .38), (.72, .72), (.82, .67), (1.05, 1.), (1.35, .96), (2.7, .08), (3.1, .02), (4.0, .55), (4.25, .55), (4.9, .02)], T_); isk = kurva([(0, 0), (.36, 0), (.44, 1), (.56, .1), (.66, 0), (.74, .9), (.86, .1), (.96, 0), (1.06, .7), (1.25, 0)], T_); us = kurva([(0, 0), (1.7, 0), (2.25, 1), (2.6, 1), (3.3, .15), (3.6, .1), (4.4, 0)], T_); jd = [getar(60 + i, 1.0, T_, 2.4) for i in range(10)]; mt = kurva([(0, 0), (1.6, 0), (1.66, 1), (4.3, 1), (4.36, 0)], T_)
    def f(t, S):
        nafas(S, float(nf(t)), float(isk(t))); u = float(us(t)); S['L ikp'] = S['L ikp'] + np.array([-.030 * u, -.012 * u, 0]); S['mata'] = S['mata'] + float(mt(t)) * np.array([9., 3.]); S['mulut'][0] += .05 * float(nf(t))
        for i in range(5): S['L jari'][i, 1] += float(jd[i](t)); S['R jari'][i, 1] += float(jd[5 + i](t)) * .7
    k.tambah.append(f); perabot(k); pasang_pena(k); k.ket = 'akar = tengah dudukan di lantai, menghadap meja (+Z)'; return k
def duduk_tulis():
    T_ = 6.; k = Klip('duduk_tulis', T_, True); A = D_(kepala=(46, 12, -2), mata=(-6, 6)); k.kunci(0, dari(A)); alas(k); w0 = np.array([-.165, -.330])
    def W(t, dx, dy, dz, **u): S = dari(D_(lengan=dict(R=KN(w0[0] + dx, w0[1] + dy, .078 + dz, **u)))); k.kunci(t, S, 'lenganR', 'jariR')
    for n in GRUP['lenganR'] + GRUP['jariR']: k.k.pop(n)
    # menulis dari kiri ke kanan pembaca: -X
    W(0, .055, -.010, .030); W(.28, .050, -.012, .002); W(.36, .050, -.012, 0); W(.95, .022, -.008, 0); W(1.30, .010, -.012, 0); W(1.42, .008, -.010, 0); W(1.50, -.050, .030, .004, h=(.30, -.92, -.10)); W(1.62, -.046, .026, .012, h=(.32, -.92, -.10)); W(2.35, -.040, .024, .022); W(2.75, .046, -.004, .034); W(2.98, .046, .004, .002); W(3.06, .046, .004, 0); W(4.05, .018, .008, 0); W(4.60, .010, .006, 0); W(5.10, .004, .020, .004, h=(.44, -.84, -.24)); W(5.55, .012, .016, .012)
    H = lambda t, p, r, y, sp=0.: k.kunci(t, dari(D_(kepala=(p, r, y), punggung=((17 + sp, -1, 0), (21 + sp, 1, 0), (18 + sp, 2, -1)))), 'kepala', 'punggung')
    H(.45, 50, 16, -4, 1); H(1.38, 53, 18, -6, 1.6); H(1.52, 44, 6, -9, -.5); H(1.75, 45, 7, -8); H(2.4, 45, 10, -2, .4); H(3.1, 53, 19, -4, 2); H(4.5, 57, 22, -6, 2.8); H(5.2, 50, 13, 0, 1.2); H(5.7, 46, 12, -1, .2)
    ak = kurva([(0, 0), (.30, 0), (.42, 1), (1.30, 1), (1.42, .3), (1.6, .8), (2.2, .15), (2.9, .3), (3.06, .7), (4.0, 1.5), (4.6, 1.8), (5.1, .2), (5.6, 0)], T_); hu = kurva([(0, 0), (.34, 0), (.42, 1), (1.22, 1), (1.30, 0), (3.02, 0), (3.12, 1), (3.95, .8), (4.05, .2), (4.5, 0)], T_); g1, g2, g3 = getar(71, 11, T_), getar(72, 11, T_), getar(73, 9, T_); nf = kurva([(0, .1), (.3, .9), (1.4, .95), (1.55, .2), (2.2, .1), (2.95, 1), (4.55, 1), (5.15, 0), (5.7, .05)], T_)
    def f(t, S):
        a = float(ak(t)); h = float(hu(t)); nafas(S, float(nf(t)), 0.); w = 2 * math.pi * t; S['R ikp'] = S['R ikp'] + a * .0032 * np.array([g1(t), g2(t), 0]) + h * np.array([.004 * math.sin(w * 3.1), .0085 * math.sin(w * 2.3 + .6), 0]); S['R ikr'] = (Ro.from_euler('xyz', [a * 1.6 * float(g2(t)), a * 1.2 * float(g1(t)), a * 2.0 * float(g3(t))], degrees=True) * Ro.from_quat(S['R ikr'])).as_quat(); tb_(S, 'kep', .35 * a * float(g3(t)), .5 * a * float(g1(t)))
        S['R jari'][1:, 0] += 2.2 * a * float(g1(t)); S['mulut'][0] += .05 * a
    k.tambah.append(f); perabot(k); pasang_pena(k); k.ket = 'pena di tangan kanan, ujungnya di kertas'; return k
def duduk_tunjuk():
    k = Klip('duduk_tunjuk', 4.0); A = D_(); k.kunci(0, dari(A)); alas(k); L_ = lambda t, C: k.kunci(t, dari(C), 'lenganL', 'jariL')
    def B(t, kep, sp=(0, 0, 0), y=0., p=0.): k.kunci(t, dari(D_(kepala=kep, pinggul=((0, .045, .500), (-6 + p, 1, 0)), punggung=((17 + sp[0], -1, y), (21 + sp[1], 1, y), (18 + sp[2], 2, y)))), 'kepala', 'punggung', 'pinggul')
    B(.30, (44, 10, 8)); B(.80, (31, 9, 27), (-1, -2, -2), 2); B(1.20, (15, 10, 47), (-2, -4, -4), 4); B(1.45, (13, 11, 50), (-2, -4, -4), 4); B(1.80, (30, 8, 27), (0, -1, -1), 2.5); B(2.05, (31, 8, 26), (0, -1, -1), 2.5); B(2.50, (13, 9, 50), (-3, -5, -5), 4); B(3.05, (11, 13, 53), (-4, -8, -8), 4.5); B(3.45, (17, 18, 52), (-2, -5, -5), 4.5); B(4.0, (18, 19, 52), (-2, -5, -5), 4.5)
    for t, m in ((0, (4, 6)), (.16, (4, 6)), (.24, (20, -2)), (.80, (16, -4)), (1.3, (4, -3)), (1.56, (4, -3)), (1.62, (-6, 14)), (2.05, (-4, 12)), (2.12, (14, -4)), (2.7, (3, -3)), (4.0, (2, -4))): k.kunci(t, dict(mata=np.array(m, float)))
    for t, m in ((0, -.42), (1.2, -.40), (2.0, -.42), (2.9, -.36), (3.2, -.12), (3.42, -.26), (3.55, -.16), (3.8, -.36), (4.0, -.38)): k.kunci(t, dict(mulut=np.array([m])))
    k.k['L lantai'] = []; L_(.92, A)
    ht = (-.24, -.66, -.72); f3 = (FOTO[0], FOTO[1], MEJA + .012); up = ujung(D_(punggung=((16, -1, 2), (19, 1, 2), (17, 2, 2)), lengan=dict(L=KI(.27, -.34, .10, h=ht, tl=(-.30, .72, -.55), jr=TUNJUK, b=(-6, 16), lantai=0))), 'L', np.array(f3) + [.01, .02, .055]); dn = ujung(up, 'L', f3)
    L_(1.18, ubah(D_(), dict(lengan=dict(L=KI(.275, -.345, .085, h=(-.22, -.95, -.30), tl=(-.10, .10, -1), jr=((16, 20, 16, 0), (0, 14, 8, 3), (18, 34, 22, 3), (26, 40, 26, 3), (30, 42, 28, 4)), lantai=0))))); L_(1.48, up); L_(1.66, dn); L_(1.78, dn); L_(1.90, ujung(dn, 'L', np.array(f3) + [.004, .004, .016])); L_(2.02, dn); L_(2.22, dn)
    C1 = D_(pinggul=((0, .045, .5), (-6, 1, 0)), punggung=((14, -1, 4), (16, 1, 4), (13, 2, 4)), kepala=(12, 10, 51)); C2 = D_(punggung=((13, -1, 4.5), (13, 1, 4.5), (10, 2, 4.5)), kepala=(11, 13, 53)); C3 = D_(punggung=((15, -1, 4.5), (16, 1, 4.5), (13, 2, 4.5)), kepala=(17, 18, 52))
    BU = ((16, 16, 12, 0), (6, 24, 16, 5), (10, 30, 20, 4), (12, 32, 22, 4), (14, 32, 22, 6)); L_(2.62, di_dada(C1, titik=(.075, -.118, 1.36), h=(-.70, -.55, .30), jr=BU, jauh=.10)); L_(2.98, di_dada(C2, jauh=.012)); L_(3.10, di_dada(C2)); L_(3.45, di_dada(C3)); L_(4.0, di_dada(C3))
    nf = kurva([(0, 0), (.25, .3), (.9, .25), (1.5, .6), (2.1, .2), (2.9, .5), (3.1, .7), (3.5, .1), (4., .15)]); g = getar(81, 7, 4., 1.)
    def f(t, S):
        nafas(S, float(nf(t)) * .6); a = .8 * float(np.clip((t - 1.2) * 3, 0, 1)) * float(np.clip((2.9 - t) * 3, 0, 1)); S['L ikp'] = S['L ikp'] + a * .0022 * np.array([g(t), 0, g(t + .5) if t < 3.4 else 0]); tb_(S, 'kep', .25 * float(g(t)), .3 * float(g(t)))
        if t >= 2.45: S['L alas'] = -1.
    k.tambah.append(f); perabot(k); pasang_pena(k); k.ket = 'pemain di sisi kiri-depan monster (kira-kira 50 derajat ke +X)'; return k
BR = dict(pinggul=((0, .02, .990), (1, 0, 0)), punggung=((2, 0, 0), (3, 0, 0), (5, 0, 0)), kepala=(6, 10, 0), mulut=-.42, sibak=1.5, mata=(0, -3), lengan=dict(L=dict(bahu=(-13, 4), atas=(.17, .06, -1), bawah=(.045, -.10, -1), tangan=(.0, -.07, -1), telapak=(-1, .20, 0), jari=LEMAS), R=dict(bahu=(-13, 4), atas=(-.18, .07, -1), bawah=(-.05, -.08, -1), tangan=(-.0, -.05, -1), telapak=(1, .22, 0), jari=(17, 24, 16, 3))), kaki=dict(L=dict(bola=(.088, -.095, .018), arah=7), R=dict(bola=(-.086, -.080, .018), arah=-9)))
def berdiri_tunggu():
    T_ = 6.; k = Klip('berdiri_tunggu', T_, True); B = lambda **u: dari(ubah(BR, u)); k.kunci(0, B())
    k.kunci(1.6, B(pinggul=((.014, .018, .988), (1, -1.2, 1)), punggung=((2, 1, 0), (3, 1, 0), (5, .6, 0))), 'pinggul', 'punggung'); k.kunci(3.2, B(pinggul=((.016, .020, .988), (1, -1.4, 1)), punggung=((2, 1.1, 0), (3, 1, 0), (6, .8, 0))), 'pinggul', 'punggung'); k.kunci(4.9, B(pinggul=((-.008, .022, .989), (1, .6, -.6)), punggung=((2, -.5, 0), (3, -.4, 0), (5, -.2, 0))), 'pinggul', 'punggung')
    k.tahan(0, .9, B(), 'kepala'); k.tahan(1.9, 3.3, B(kepala=(9, 13, 5)), 'kepala'); k.tahan(4.3, 5.2, B(kepala=(5, 8, -2)), 'kepala')
    nf = kurva([(0, 0), (1.15, 1), (1.4, .97), (2.7, .05), (3.0, 0), (4.15, .92), (4.4, .9), (5.7, .02)], T_); jd = [getar(90 + i, .8, T_, 4) for i in range(10)]; ib = kurva([(0, 0), (2.2, 0), (2.6, 12), (3.0, 3), (3.4, 10), (3.9, 0)], T_)
    def f(t, S):
        b = float(nf(t)); nafas(S, b * .8); ti_(S, 'L UpperArm', .8 * b, -.5 * b); ti_(S, 'R UpperArm', .8 * b, .5 * b)
        for i in range(5): S['L jari'][i, :2] += float(jd[i](t)) + (float(ib(t)) if i == 0 else 0); S['R jari'][i, :2] += float(jd[5 + i](t))
    k.tambah.append(f); k.kam = ((0, .98, 0), 2.25); k.mata = [.1, 1.6, 1.6, 0, 1.5, 0]; return k
def ulur_tangan():
    k = Klip('ulur_tangan', 2.4); B = lambda **u: dari(ubah(BR, u)); k.kunci(0, B()); JB = ((-6, 12, 10, 0), (-2, 14, 10, 7), (0, 16, 12, 4), (2, 20, 14, 4), (4, 24, 16, 7)); JT = ((8, 20, 14, 0), (12, 34, 24, 4), (14, 38, 26, 3), (16, 40, 28, 3), (18, 42, 28, 4))
    R_ = lambda p, h, tl, jr, b=(-8, 8): dict(bahu=b, tapak=p, siku=(-.55, .45, -1), atas=0, bawah=0, tangan=h, telapak=tl, jari=jr, lantai=0, w=1)
    def P(t, pel, rp, sp, kep, R=None, m=-.42): S = B(pinggul=(pel, rp), punggung=sp, kepala=kep, mulut=m, **({} if R is None else dict(lengan=dict(R=R)))); k.kunci(t, S, 'pinggul', 'punggung', 'kepala', 'rahang', *(() if R is None else ('lenganR', 'jariR')))
    P(.25, (.018, .018, .986), (1, -1.5, 1), ((2, 1, 0), (3, 1, 0), (6, 1, 0)), (16, 7, -5)); k.kunci(.18, B(), 'lenganR', 'jariR')
    P(.72, (.020, .000, .984), (3, -2, 4), ((3, 1, 1), (4, 1, 1), (6, 0, 2)), (22, 4, -9), R_((-.20, -.34, 1.02), (.10, -.95, -.10), (.55, .20, .80), JT), -.40)
    P(.98, (.018, .004, .985), (3, -2, 3), ((3, 1, 1), (3, 1, 1), (6, 0, 1)), (12, 7, -3), R_((-.21, -.30, .99), (.10, -.92, -.22), (.62, .10, .75), ((10, 24, 16, 0), (16, 44, 30, 3), (18, 48, 32, 3), (20, 50, 32, 3), (22, 50, 32, 4))), -.36) # ragu, hampir ditarik lagi
    P(1.62, (.012, -.052, .980), (7, -2, 8), ((4, 1, 2), (5, 0, 3), (7, 0, 4)), (5, 13, 1), R_((-.115, -.625, 1.115), (.12, -1, .02), (.20, .06, 1), JB, (-2, 22)), -.30)
    P(1.95, (.012, -.050, .979), (7, -2, 8), ((4, 1, 2), (5, 0, 3), (7, 0, 4)), (6, 15, 2), R_((-.115, -.615, 1.095), (.12, -1, -.03), (.20, .04, 1), JB, (-3, 21)), -.36); P(2.4, (.012, -.050, .979), (7, -2, 8), ((4, 1, 2), (5, 0, 3), (7, 0, 4)), (6, 15, 2), R_((-.115, -.617, 1.098), (.12, -1, -.02), (.20, .04, 1), JB, (-3, 21)), -.40)
    k.kunci(.55, {**telapak('R ', (-.086, -.080, .018), -9, 26)}); k.kunci(.95, {**telapak('R ', (-.086, -.080, .018), -9, 10)}); k.kunci(1.10, {**telapak('R ', (-.088, -.110, .032), -7, 20)}); k.kunci(1.34, {**telapak('R ', (-.092, -.235, .028), -5, 4)}); k.kunci(1.46, {**telapak('R ', (-.092, -.250, .018), -4, 0)}); k.kunci(2.4, {**telapak('R ', (-.092, -.250, .018), -4, 0)})
    k.kunci(1.05, telapak('L ', (.088, -.095, .018), 7, 0)); k.kunci(1.6, telapak('L ', (.088, -.095, .018), 7, 14)); k.kunci(2.4, telapak('L ', (.088, -.095, .018), 7, 14)); g = getar(101, 6, 2.4, 1.); g2 = getar(102, 6, 2.4, 1.); nf = kurva([(0, 0), (.6, .6), (.98, .3), (1.6, 1), (2.4, .4)])
    def f(t, S):
        nafas(S, float(nf(t)) * .7); a = float(np.clip((t - .5) * 3, 0, 1)) * (1 - .5 * float(np.clip((t - 1.7) * 2, 0, 1))); S['R ikp'] = S['R ikp'] + a * .0045 * np.array([g(t), 0, g2(t)]); S['R jari'][1:, 1] += 2.5 * a * float(g2(t))
    k.tambah.append(f); k.kam = ((0, .98, .15), 2.25); k.mata = [.05, 1.6, 1.45, -.02, 1.35, 0]; return k
def panjat():
    T_ = 1.4; v = 1.0 / T_; k = Klip('panjat', T_, True, 0.); CX, CY = 0., -.335
    W = lambda x: x # panjat dunia: dua tarikan, masing-masing dua sentakan dengan selip
    pt = [(0, 0), (.06, -.015), (.15, .24), (.22, .215), (.31, .47), (.38, .455), (.70, .455), (.77, .435), (.85, .70), (.93, .66), (1.02, .985), (1.10, .965), (1.34, .985)]; fz = kurva([(t + o * T_, z + o) for o in (-1, 0, 1, 2) for t, z in pt]); dz = lambda t: float(fz(t)) - v * t
    JG = ((30, 44, 34, 0), (44, 70, 50, 2), (48, 74, 52, 1), (52, 76, 52, 1), (56, 76, 50, 2))
    def genggam(sx, z, h, tl): h, tl = n1(h), n1(tl); tl = n1(tl - h * np.dot(h, tl)); return tuple(np.array([CX, CY, z]) - h * .092 - tl * .028), tuple(h), tuple(tl)
    def T_g(sx, z, buka=0., dx=0., dy=0.): p, h, tl = genggam(sx, z, (-sx * .42, -.86, .30), (-sx * .90, -.36, -.05)); p = (p[0] + sx * dx, p[1] + dy, p[2]); return dict(bahu=(6, 14), tapak=p, siku=(sx * .62, -.55, -.62), atas=0, bawah=0, tangan=h, telapak=tl, jari=tuple(tuple(a * (1 - buka) + b * buka for a, b in zip(q, (-14, 22, 16, 12))) for q in JG), lantai=0, w=1)
    def P(kep=(-38, 0, 0), L=None, R=None, sp=((-4, 0, 0), (-7, 0, 0), (-8, 0, 0)), rp=(4, 0, 0), m=.9): return pose('biasa', pinggul=((0, .02, .87), rp), punggung=sp, kepala=kep, mulut=m, sibak=1.3, lengan=dict(L=L or T_g(1, 1.6), R=R or T_g(-1, 1.6)), kaki=dict(L=dict(bola=(.05, -.30, .3), arah=-34, jinjit=30, lutut=(.95, -.75, .2)), R=dict(bola=(-.10, .10, .3), arah=-14, jinjit=60, lutut=(-.35, -1, 0))))
    TA = 1.97; k.kunci(0, P()); [k.k.pop(n) for g in ('lenganL', 'lenganR', 'jariL', 'jariR') for n in GRUP[g]]
    for sd, sx, t0 in (('R', -1, -.10), ('L', 1, .60)): # t0 saat mencengkeram, dipegang 1.12 dtk
        for t, z, bk, dx, dy in ((t0, TA, .0, 0, 0), (t0 + .56, TA - v * .56, 0, 0, 0), (t0 + 1.12, TA - v * 1.12, .0, 0, 0), (t0 + 1.17, TA - v * 1.17 - .01, 1., .05, .035), (t0 + 1.27, 1.52, .8, .13, .07), (t0 + 1.345, TA + .03, 1., .035, .02)):
            k.kunci(t % T_, P(**{sd: T_g(sx, z, bk, dx, dy)}), 'lengan' + sd, 'jari' + sd)
    kp = lambda t, e, sp, rp, m: k.kunci(t, P(kep=e, sp=sp, rp=rp, m=m), 'kepala', 'punggung', 'pinggul', 'rahang'); [k.k.pop(n) for g in ('kepala', 'punggung', 'pinggul', 'rahang') for n in GRUP[g]]
    s0 = ((-2, 6, -4), (-4, 8, -5), (-5, 7, -6)); s1 = ((3, 9, -6), (2, 10, -8), (-1, 9, -9)); s2 = ((-3, -6, 4), (-4, -8, 5), (-5, -7, 6)); s3 = ((3, -9, 6), (2, -10, 8), (-1, -9, 9))
    kp(0, (-34, 14, -8), s0, (2, 3, -6), .8); kp(.10, (-12, 20, -14), s1, (7, 5, -10), .55); kp(.16, (-50, -4, 4), s1, (6, 5, -9), 1.15); kp(.24, (-30, -8, 4), s0, (6, 3, -7), .9); kp(.32, (-58, -22, 14), s2, (0, 0, 0), 1.2); kp(.44, (-52, -26, 16), s2, (0, -3, 5), 1.0); kp(.70, (-46, -24, 14), s2, (1, -3, 6), .85); kp(.80, (-16, -26, 20), s3, (7, -5, 10), .5); kp(.87, (-48, 6, -2), s3, (6, -5, 9), 1.15); kp(.95, (-28, 12, -4), s2, (6, -3, 7), .9); kp(1.03, (-60, 28, -18), s0, (0, 0, 0), 1.25); kp(1.16, (-54, 26, -18), s0, (0, 3, -5), 1.0)
    gk = kurva([(t + o * T_, z) for o in (-1, 0, 1) for t, z in ((.36, .50), (1.08, .50 - v * .72), (1.14, .06), (1.26, .16), (1.40, .42), (1.70, .52))][0:18]); 
    def f(t, S):
        z = dz(t); S['pel'] = S['pel'] + np.array([.012 * math.sin(2 * math.pi * t / T_), 0, z]); zl = .5 * (dz(t - .07) + dz(t - .14)); u = (t - .36) % T_
        zk = .52 - v * u if u < .72 else float(np.interp((u - .72) / (T_ - .72), [0, .10, .30, .70, .88, 1], [.52 - v * .72, .02, .10, .43, .545, .52])); ay = 0 if u < .72 else .05 * math.sin(math.pi * (u - .72) / (T_ - .72)); S.update(telapak('L ', (.018, CY + .045 + ay, zk), -38, 26)); S['L lutut'] = np.array([.95, -.75, .2])
        sw = math.sin(2 * math.pi * (t / T_ * 2 - .22)); S.update(telapak('R ', (-.125 - .015 * sw, .10 + .055 * sw, .87 + zl - .885), -16, 66 + 8 * sw)); S['R lutut'] = np.array([-.30, -1, 0.])
    k.tambah.append(f); k.kam = ((0, 1.15, .1), 2.9); k.mata = [.35, 3.0, 1.0, 0, 1.45, .15]; k.benda = [[0, 1.5, -CY * K, .024, 5, .024, 'kabel']]; k.ket = 'gantung; naikkan akar %.3f m/dtk; kabel tegak di x 0, z +%.3f m' % (v * K, -CY * K); return k
