"""Klip menyerang dan mencari: lihat, masuk_intip, mengintip, buka_lemari, terkam, silau."""
from mesin import *
def geser(S, d):
    S = {k: np.array(v) for k, v in S.items()}; d = np.asarray(d, float)
    for k in ('pel', 'L ank', 'R ank', 'L ikp', 'R ikp'): S[k] = S[k] + d
    return S
def kep_di(C): R, P = jalan_fk(dari(C)); return P['Head'], R['Head']
def di_kepala(C, off): p, R = kep_di(C); return tuple(p + R @ np.array(off, float)) # titik relatif kepala (pangkal tengkorak): -Y ke muka, mata di z .10, y -.075
KENDUR = (22, 30, 22, 5); CAKAR = (-14, 46, 38, 14); BUKA = (-20, 10, 8, 18)
def lihat():
    k = Klip('lihat', 1.0); B = POSE['biasa']; E = pose('melihatmu'); A = pose('biasa'); k.kunci(0, A)
    k.kunci(.07, pose(B, pinggul=((0, .11, .905), (17, -3, 9)), punggung=((11, -4, 0), (13, -6, 2), (15, -6, 3)), kepala=(12, 20, 40), mulut=.38, lengan=dict(L=dict(bahu=(14, 6), atas=(.24, .02, -1), bawah=(.10, -.44, -1), jari=BUKA), R=dict(bahu=(24, -10), atas=(-.46, .46, -.72), bawah=(.10, -.18, -1), jari=BUKA)), kaki=dict(L=B['kaki']['L'], R=B['kaki']['R'])))
    k.kunci(.20, pose(B, pinggul=((0, .11, .903), (17, -3, 9)), punggung=((11, -4, 0), (13, -6, 2), (15, -6, 3)), kepala=(13, 22, 42), mulut=.30, lengan=dict(L=dict(bahu=(15, 6), atas=(.24, .02, -1), bawah=(.10, -.44, -1), jari=BUKA), R=dict(bahu=(25, -10), atas=(-.46, .46, -.72), bawah=(.10, -.18, -1), jari=BUKA))))
    kp = [(.20, (13, 22, 42)), (.245, (9, 10, 25)), (.32, (10, 12, 26)), (.36, (14, -6, 6)), (.44, (13, -5, 7)), (.49, (24, 25, -14)), (.57, (22, 21, -11))]; k.k['kep'] = [x for x in k.k['kep'] if x[0] < .19]; k.k['leher'] = [x for x in k.k['leher'] if x[0] < .19]
    for t, e in kp: S = pose('melihatmu', kepala=e); k.kunci(t, S, 'kepala')
    G1 = pose('melihatmu', pinggul=((0, .06, .925), (10, 0, -6)), punggung=((8, -4, 0), (9, -4, 2), (12, -4, 4))); G2 = pose('melihatmu', pinggul=((0, .00, .978), (-2, 4, -24)), punggung=((-2, -3, 0), (0, -3, 3), (3, -2, 5)))
    k.tahan(.36, .43, G1, 'pinggul', 'punggung'); k.kunci(.52, G2, 'pinggul', 'punggung'); k.kunci(.62, antara(G2, E, .7), 'pinggul', 'punggung')
    kl = lambda b, a, j: telapak('L ', b, a, j); kr = lambda b, a, j: telapak('R ', b, a, j); ld = {'L lutut': E['L lutut'], 'R lutut': E['R lutut']}
    for t, x in ((.30, {**kl((.10, .13, .018), 10, 38), 'L lutut': A['L lutut']}), (.38, {**kl((.12, .02, .075), 12, 40), 'L lutut': A['L lutut']}), (.47, {n: E[n] for n in GRUP['kakiL']}), (.44, {**kr((-.085, -.33, .018), -8, 0), 'R lutut': A['R lutut']}), (.52, {**kr((-.115, -.21, .060), -22, 22), 'R lutut': A['R lutut']}), (.60, {n: E[n] for n in GRUP['kakiR']})): k.kunci(t, x)
    LB, RB = pose('melihatmu', lengan=dict(L=dict(bahu=(4, 0), atas=(.42, .22, -1), bawah=(.22, .06, -1), tangan=(.1, .1, -1), jari=BUKA), R=dict(bahu=(4, 0), atas=(-.46, .26, -1), bawah=(-.26, .06, -1), tangan=(-.1, .1, -1), jari=BUKA))), None
    k.kunci(.50, LB, 'lenganL', 'lenganR', 'jariL', 'jariR'); k.kunci(.72, antara(LB, E, 1.10), 'lenganL', 'lenganR'); k.kunci(.72, pose('melihatmu', lengan=dict(L=dict(jari=CAKAR), R=dict(jari=CAKAR))), 'jariL', 'jariR')
    for t, m in ((.36, .42), (.44, .50), (.53, 1.30), (.72, 1.34), (.86, .95)): k.kunci(t, dict(mulut=np.array([m])))
    k.kunci(.40, dict(tutup=np.array([.2]))); k.kunci(.97, E); k.kunci(1.0, E); g = getar(5, 13, 1., 1.)
    def f(t, S): a = float(g(t)) * (1.4 * (t < .2) * min(1, t * 12) + 1.8 * np.clip((t - .5) * 10, 0, 1) * np.clip((.9 - t) * 5, 0, 1)); tb_(S, 'kep', a, a * .8, 0)
    k.tambah.append(f); k.kam = ((0, 1.02, .02), 2.45); k.mata = [0, 1.55, 1.9, 0, 1.4, 0]; return k
def INTIP(**U): return ubah(ubah(POSE['kolong'], dict(mulut=.85, rambut=1., sibak=1.25)), U)
DINTIP = .80 # satuan dasar; 0.875 m ditempuh akar selama 0.50 dtk pertama masuk_intip
def mengintip_ulang():
    T_ = 4.; k = Klip('mengintip', T_, True); B = INTIP(); k.kunci(0, dari(B))
    def H(p, l=(.04, -.95, -.28)): return dari(INTIP(kepala=p, leher=l))
    R0 = dari(INTIP(kepala=((.05, -1, .10), (.55, .10, .80)))); K1 = H(((-.78, -.70, .02), (.42, -.40, .75)), (-.10, -.95, -.28)); K2 = H(((.62, -.80, .06), (.80, .30, .40)), (.12, -.95, -.30)); K3 = H(((-.05, -1, .22), (.80, .02, .50)), (.03, -.97, -.24))
    k.k.pop('kep'); k.k.pop('leher'); k.k.pop('leher_b')
    for a, b, S in ((0, 1.22, R0), (1.30, 2.02, K1), (2.10, 2.72, K2), (3.05, 3.80, K3)): k.tahan(a, b, S, 'kepala')
    # tangan kanan merayap maju lalu terseret balik; tangan kiri mengetuk-ngetukkan jari
    b0 = B['lengan']['R']['tapak']; kR = [(0, b0), (.86, b0), (.95, (-.45, -.18, .085)), (1.05, (-.43, -.30, .036)), (2.2, (-.43, -.30, .036)), (3.0, (-.44, -.20, .036)), (3.6, b0)]; k.k.pop('R ikp')
    for t, p in kR: k.kunci(t, {'R ikp': np.array(p, float)})
    na = kurva([(0, 0), (.7, 1), (.85, .9), (1.6, .05), (2., 0), (2.6, 1), (2.75, .9), (3.5, .1)], T_); en = lambda c, a: [(c - .05, 0), (c, a), (c + .08, a * .1), (c + .11, 0)]; dd = kurva([(0, 0)] + en(.42, 1) + en(.60, 1.2) + en(1.62, 1) + en(1.78, 1.1) + en(2.42, .9), T_); g = getar(5, 12, T_, 1.); mu = kurva([(0, .85), (1.2, .70), (1.3, .95), (2.0, .75), (2.7, .9), (3.05, .55), (3.4, .60), (3.75, 1.2), (3.9, 1.1)], T_)
    tp = [kurva([(0, 0), (1.75 + .07 * (4 - i), 0), (1.83 + .07 * (4 - i), -24), (1.92 + .07 * (4 - i), 0), (2.45 + .07 * (4 - i), 0), (2.53 + .07 * (4 - i), -20), (2.62 + .07 * (4 - i), 0)], T_) for i in range(5)]; px = kurva([(0, 0), (1.0, .006), (1.35, -.022), (2.0, -.018), (2.2, .024), (2.8, .020), (3.3, 0)], T_)
    def f(t, S):
        b, d = float(na(t)), float(dd(t)); tb_(S, 'Spine1', 2.2 * b); tb_(S, 'Spine2', -1.6 * b); S['pel'] += [float(px(t)), .004 * b, .008 * b]; tb_(S, 'kep', -5 * d + .5 * float(g(t)), .6 * float(g(t)), 2 * d); S['mulut'][0] = float(mu(t)) - .18 * d; S['mata'][0] = float(px(t)) * 350
        for i in range(1, 5): S['L jari'][i, 0] += float(tp[i](t)); S['L jari'][i, 1] -= float(tp[i](t)) * .5
        S['_angkat L'] = max(-float(tp[i](t)) for i in range(1, 5)) / 24
    k.tambah.append(f); k.kam = ((0, .42, .05), 1.5); k.benda = [[0, .345, .14 - .70, 2.2, .09, 1.4, 'kayu']] if False else []; k.mata = [.10, .13, .92, .02, .15, .1]; k.ket = 'tepi ranjang di z +0.14 m, kolong setinggi 0.30 m'; return k
def masuk_intip():
    k = Klip('masuk_intip', .8); D_ = DINTIP; mj = lambda t: D_ * float(np.clip(t / .5, 0, 1)); g = mengintip_ulang(); g.siapkan(); E = {n: v for n, v in g.pada(0.).items() if not n.startswith('_')}; Ew = geser(E, (0, -D_, 0)); B = POSE['biasa']; A = pose('biasa'); k.kunci(0, A)
    def P(t, pel, rp, sp, kep, L, R, *g_, m=.9): S = pose(B, pinggul=(pel, rp), punggung=sp, kepala=kep, lengan=dict(L=L, R=R), mulut=m); k.kunci(t, S, *(g_ or ('pinggul', 'punggung', 'kepala', 'lenganL', 'lenganR', 'jariL', 'jariR', 'rahang')))
    JT = ((8, 6, 4, 0), (-24, 20, 16, 15), (-24, 20, 16, 15), (-24, 20, 16, 15), (-24, 20, 16, 15))
    fl = lambda x, y, z, h, sx: dict(bahu=(8, 16), tapak=(x, y, z), siku=(sx * .9, .5, .6), atas=0, bawah=0, tangan=h, telapak=(0, -.15, -1), jari=JT, lantai=1, w=1)
    P(.07, (0, .13, .895), (6, -3, 8), ((3, -4, -2), (5, -5, -4), (8, -5, -5)), (34, -14, 4), dict(bahu=(12, 6), atas=(.34, .10, -1), bawah=(.20, -.40, -1), jari=BUKA), dict(bahu=(18, -6), atas=(-.46, .20, -.9), bawah=(-.15, -.35, -1), jari=BUKA), m=.5)
    P(.20, (.0, .03, .700), (44, -4, 5), ((16, -3, 0), (17, -3, 0), (15, -2, 0)), (30, -20, 0), dict(bahu=(8, 24), atas=(.34, -.62, -.70), bawah=(.12, -.72, -.68), tangan=(.1, -.9, -.5), telapak=(0, .5, -1), jari=JT), dict(bahu=(10, 26), atas=(-.40, -.62, -.70), bawah=(-.12, -.66, -.74), tangan=(-.1, -.9, -.5), telapak=(0, .5, -1), jari=JT))
    P(.31, (.0, -.10, .545), (70, -5, 3), ((20, -4, 0), (18, -3, 0), (12, -2, 0)), (20, -26, -4), fl(.33, -1.08, .10, (.2, -1, -.35), 1), fl(-.42, -.86, .036, (-.45, -.85, -.10), -1), m=1.1)
    P(.40, (.0, -.26, .512), (86, 4, 1), ((20, 3, 0), (18, 3, 0), (10, 2, 0)), (30, -30, -2), fl(.24, -1.24, .036, (-.10, -1, -.08), 1), fl(-.44, -.90, .036, (-.45, -.85, -.10), -1), m=1.2)
    S = antara(Ew, geser(dari(INTIP(pinggul=((0, .40, .50), (106, 2, 0)), kepala=((.10, -1, -.05), (.80, .05, .55)), leher=(.05, -.95, -.34))), (0, -D_, 0)), 1.); S['mulut'] = np.array([1.1]); k.kunci(.54, S, 'pinggul', 'punggung', 'kepala', 'rahang'); k.kunci(.50, Ew, 'lenganL', 'lenganR', 'jariL', 'jariR'); k.kunci(.72, antara(S, Ew, 1.06), 'pinggul', 'punggung', 'kepala'); k.kunci(.8, Ew)
    # kaki: R ditarik ke belakang, keduanya berputar dari telapak ke punggung kaki
    kk = lambda s, a, j, lt, ar, tj: {s + 'ank': np.array(a, float), s + 'kaki': q_(kaki_R(s, ar, j)[0]), s + 'lutut': np.array(lt, float), s + 'toe': np.array([tj], float)}
    k.kunci(.12, bagian(A, 'kakiL', 'kakiR')); k.kunci(.22, kk('R ', (-.10, -.10, .16), 40, (-.1, -1, .1), -8, -20)); k.kunci(.33, kk('R ', (-.15, .06, .13), 105, (-.2, -1, -.5), -8, -10)); k.kunci(.42, {n: Ew[n] for n in GRUP['kakiR']})
    k.kunci(.24, kk('L ', (.10, .165, .175), 66, (.12, -1, -.2), 9, -50)); k.kunci(.36, kk('L ', (.11, .20, .115), 118, (.15, -1, -.6), 7, -12)); k.kunci(.45, {n: Ew[n] for n in GRUP['kakiL']})
    def f(t, S):
        for n in ('pel', 'L ank', 'R ank', 'L ikp', 'R ikp'): S[n] = S[n] + [0, mj(t), 0]
    k.tambah.append(f); k.maju = [mj(i / 30) * K for i in range(k.N + 1)]; k.kam = ((0, .88, .1), 2.4); k.ket = 'akar maju 0.875 m selama 0.50 dtk pertama'; return k
def buka_lemari():
    k = Klip('buka_lemari', 1.4); B = POSE['biasa']; A = pose('biasa'); k.kunci(0, A); y = -.50 # bidang pintu
    JP = (6, 14, 10, 3); JK = (22, 62, 48, 4)
    def T_(sx, x, z, yy=y + .20, h=None, jr=JP, tl=None, b=(8, 22), siku=None): return dict(bahu=b, tapak=(sx * x, yy, z), siku=siku or (sx * 1., .5, .10), atas=0, bawah=0, tangan=h or (-sx * .22, -1, .10), telapak=tl or (sx * .05, -.10, -1), jari=jr, lantai=0, w=1)
    # mencungkil: ujung jari masuk celah, punggung tangan bertemu, jempol ke bawah, siku terangkat
    C_ = lambda sx, z, yy, x=.045, jr=JK, sk=.8: T_(sx, x, z, yy, h=(-sx * .10, -1, .02), tl=(sx * 1, .05, -.25), jr=jr, b=(16, 24), siku=(sx * 1, .25, sk))
    def P(t, pel, rp, sp, kep, L, R, m=.7): k.kunci(t, pose(B, pinggul=(pel, rp), punggung=sp, kepala=kep, lengan=dict(L=L, R=R), mulut=m), 'pinggul', 'punggung', 'kepala', 'lenganL', 'lenganR', 'jariL', 'jariR', 'rahang')
    s1 = ((8, 0, -1), (9, 0, -1), (10, 0, -1)); s2 = ((10, 3, 1), (11, 4, 2), (12, 4, 3)); JR = (-8, 26, 20, 9)
    P(.18, (0, .08, .915), (13, -1, 4), s1, (6, -24, -6), T_(1, .20, 1.18), T_(-1, .16, .98), .55)
    P(.27, (0, .07, .912), (14, -1, 2), s1, (4, -28, -4), T_(1, .13, 1.15, y + .165, jr=JR), T_(-1, .11, .96, y + .165, jr=JR), .45) # ujung jari menyentuh pintu
    P(.38, (.012, .07, .908), (15, 0, 0), s2, (6, -30, 2), T_(1, .06, 1.27, y + .18, jr=JR), T_(-1, .12, .90, y + .165, jr=JR), .45)
    P(.46, (.014, .065, .906), (15, 0, 0), s2, (6, -31, 3), T_(1, .055, 1.25, y + .165, jr=JR), T_(-1, .04, .90, y + .175, jr=JR), .40)
    P(.55, (-.006, .065, .908), (15, 1, 0), s1, (3, 16, -4), T_(1, .06, 1.15, y + .165, jr=JR), T_(-1, .05, 1.04, y + .165, jr=JR), .5)
    P(.62, (-.008, .062, .908), (15, 1, 0), s1, (2, 20, -4), T_(1, .05, 1.12, y + .160, jr=JR), T_(-1, .04, 1.07, y + .160, jr=JR), .4) # ketemu celahnya
    P(.72, (-.006, .070, .900), (15, 1, 0), s1, (3, 21, -4), C_(1, 1.13, y + .150, jr=JP), C_(-1, 1.05, y + .150, jr=JP), .35)
    P(.87, (0, .145, .862), (4, 0, 0), ((5, 0, 0), (8, 0, 0), (13, 0, 0)), (22, 4, 0), C_(1, 1.13, y + .150, .055), C_(-1, 1.05, y + .150, .050), .25) # menahan, menarik badan ke belakang
    w = lambda sx, x, z, yy, b=(14, -6), sk=.7: T_(sx, x, z, yy, h=(sx * .12, -1, .10), jr=JK, tl=(sx * 1, .25, -.2), b=b, siku=(sx * 1, .35, sk))
    P(.95, (0, .130, .905), (2, 0, 0), ((1, 0, 0), (2, 0, 0), (4, 0, 0)), (4, 0, 0), w(1, .48, 1.17, y + .20), w(-1, .45, 1.07, y + .20), 1.0)
    P(1.01, (0, .080, .915), (12, 0, 0), ((8, 0, 0), (8, 0, 0), (8, 0, 0)), (0, -10, 0), w(1, .66, 1.20, y + .19, (16, -14)), w(-1, .63, 1.09, y + .19, (16, -14)), 1.25)
    P(1.10, (0, .000, .872), (27, 0, 0), ((14, 0, 0), (13, 0, 0), (12, 0, 0)), (-2, -20, 0), w(1, .63, 1.16, y + .20, (16, -18)), w(-1, .60, 1.06, y + .20, (16, -18)), 1.36)
    P(1.22, (0, .010, .880), (24, 0, 0), ((13, 0, 0), (12, 0, 0), (12, 0, 0)), (2, -14, 0), w(1, .64, 1.17, y + .20, (16, -18)), w(-1, .61, 1.07, y + .20, (16, -18)), 1.2)
    P(1.40, (0, .010, .880), (24, 0, 0), ((13, 0, 0), (12, 0, 0), (12, 0, 0)), (4, -17, 0), w(1, .64, 1.17, y + .20, (16, -18)), w(-1, .61, 1.07, y + .20, (16, -18)), 1.0)
    k.kunci(1.4, bagian(A, 'kakiL', 'kakiR', 'rambut', 'mata')); g = getar(8, 13, 1.4, 1.)
    def f(t, S): a = float(g(t)) * (2.0 * np.clip((t - .95) * 10, 0, 1) * np.clip((1.38 - t) * 6, 0, 1) + .8 * (.70 < t < .88)); tb_(S, 'kep', a, a, 0); tb_(S, 'Spine2', a * .3)
    k.tambah.append(f); k.kam = ((0, .95, .15), 2.2); k.pintu = 1; k.ket = 'bidang pintu lemari di z +0.55 m, pegangan 1.15 m; pintu mulai terbuka 0.88 dtk, terbuka penuh 1.00 dtk'; k.mata = [0, 1.25, 1.05, 0, 1.3, 0]; return k
def terkam():
    k = Klip('terkam', .9); KM = np.array([0, -.98, 1.46]); JB = (-24, 14, 10, 19); JG = (-4, 40, 30, 13)
    def T_(sx, x, yy, z, h, tl, jr, b): return dict(bahu=b, tapak=(sx * x, yy, z), siku=(sx * 1., .35, .25), atas=0, bawah=0, tangan=h, telapak=tl, jari=jr, lantai=0, w=1)
    def P(t, pel, rp, sp, kep, L, R, m, RK_, LK): k.kunci(t, pose('mengejar', angin=(0, 0, 0), sibak=1.35, pinggul=(pel, rp), punggung=sp, kepala=kep, lengan=dict(L=L, R=R), mulut=m, kaki=dict(R=dict(bola=RK_[0], arah=-8, jinjit=RK_[1]), L=dict(bola=LK[0], arah=10, jinjit=LK[1], lutut=(.1, -1, -.2)))))
    k0R, k0L = ((-.10, -.25, .018), 0), ((.11, .34, .018), 45); kj = ((-.11, -.42, .09), 10); kE = ((-.12, -.56, .018), 0); kLe = ((.11, .30, .018), 58)
    P(0, (0, .10, .800), (30, -3, 6), ((13, -2, 3), (14, -2, 4), (12, -2, 4)), (8, -14, 2), dict(bahu=(8, 10), atas=(.42, .05, -.85), bawah=(.10, -.65, -.75), tangan=(0, -.6, -.8), telapak=(-.1, .8, -.5), jari=JG), dict(bahu=(10, 12), atas=(-.46, .10, -.85), bawah=(-.10, -.60, -.80), tangan=(0, -.6, -.8), telapak=(.1, .8, -.5), jari=JG), .9, k0R, k0L)
    P(.10, (0, .20, .735), (38, -2, 4), ((17, -2, 2), (18, -2, 2), (16, -2, 2)), (-6, -8, 0), dict(bahu=(20, -20), atas=(.66, .62, -.10), bawah=(.36, -.55, .60), tangan=(.1, -.8, .5), telapak=(-.2, -.5, -.9), jari=JB), dict(bahu=(20, -20), atas=(-.68, .62, -.05), bawah=(-.36, -.55, .60), tangan=(-.1, -.8, .5), telapak=(.2, -.5, -.9), jari=JB), .55, k0R, k0L)
    CK = -1.17 # bidang kamera pemain (satuan dasar)
    P(.21, (0, .06, .895), (28, 0, 0), ((13, 0, 0), (13, 0, 0), (12, 0, 0)), (-6, 6, 0), T_(1, .40, -.92, 1.66, (-.10, -1, .35), (-.30, -.4, -1), JB, (14, 30)), T_(-1, .42, -.90, 1.62, (.10, -1, .35), (.30, -.4, -1), JB, (14, 30)), 1.25, kj, kLe)
    e = lambda t, dy, r, m, dz=0., y=0, p=0, gx=.0: P(t, (0, -.12 + dy, .872 + dz), (24, 0, 0), ((13, 0, 0), (14, 0, 0), (13, 0, 0)), (p, r, y), T_(1, .205 + gx, CK + .235, 1.40, (-.22, -1, .20), (-1, .02, -.12), JG, (12, 26)), T_(-1, .205 + gx, CK + .225, 1.37, (.22, -1, .20), (1, .02, -.12), JG, (12, 26)), m, kE, kLe)
    e(.30, .0, 0, 1.36, gx=-.03); e(.38, .045, 5, 1.10, p=4); e(.46, -.055, -14, 1.40, -.005, -3, -3, -.012); e(.58, -.030, -9, 1.28, p=3); e(.65, -.140, 15, 1.42, -.010, 4, -5, -.020); e(.76, -.125, 11, 1.30, p=2); e(.82, -.225, 4, 1.46, p=-5, gx=-.026); e(.9, -.245, 6, 1.44, p=-4, gx=-.026)
    g1, g2, g3 = getar(3, 15, .9, 1.), getar(4, 15, .9, 1.), getar(6, 13, .9, 1.)
    def f(t, S): a = np.clip((t - .30) * 12, 0, 1); tb_(S, 'kep', 2.4 * a * float(g1(t)), 3.5 * a * float(g2(t)), 2. * a * float(g3(t))); S['L ikp'] += a * .006 * np.array([g1(t), g2(t), g3(t)]); S['R ikp'] += a * .006 * np.array([g2(t), g3(t), g1(t)])
    k.tambah.append(f); k.kam = ((0, .95, .25), 2.4); k.mata = [0, 1.57, 1.17 * K, 0, 1.55, 0]; k.ket = 'kamera pemain di (0, 1.57, +1.28) m dari akar, menghadap -Z'; return k
def silau():
    k = Klip('silau', 1.2); B = POSE['biasa']; A = pose('biasa'); k.kunci(0, A)
    def P(t, pel, rp, sp, kep, lR, lL, m, bR=(16, 18), bL=(16, 18), jr=(-6, 16, 12, 15), sikuR=(-1, -.3, -.4), sikuL=(1, -.3, -.5)):
        C = ubah(B, dict(pinggul=(pel, rp), punggung=sp, kepala=kep, mulut=m)); Hp, Rk = kep_di(C); tR, tL = tuple(Hp + Rk @ np.array(lR[0], float)), tuple(Hp + Rk @ np.array(lL[0], float)); d = lambda v: tuple(Rk @ np.array(v, float))
        C = ubah(C, dict(lengan=dict(R=dict(bahu=bR, tapak=tR, siku=sikuR, atas=0, bawah=0, tangan=d(lR[1]), telapak=d(lR[2]), jari=jr, lantai=0, w=1), L=dict(bahu=bL, tapak=tL, siku=sikuL, atas=0, bawah=0, tangan=d(lL[1]), telapak=d(lL[2]), jari=jr, lantai=0, w=1)))); k.kunci(t, dari(C), 'pinggul', 'punggung', 'kepala', 'lenganL', 'lenganR', 'jariL', 'jariR', 'rahang')
    # lengan kanan (kerangka kepala) melintang di depan mata; tangan kiri (kerangka dunia) terentang ke arah cahaya, telapak keluar
    def Q(t, pel, rp, sp, kep, m, dx=0., dl=(0, 0, 0), jl=(-16, 12, 8, 17), bL=(18, 22)):
        C = ubah(B, dict(pinggul=(pel, rp), punggung=sp, kepala=kep, mulut=m)); Hp, Rk = kep_di(C); d = lambda v: tuple(Rk @ np.array(v, float)); tR = tuple(Hp + Rk @ np.array([.085 + dx, -.200, .092])); tL = tuple(Hp + np.array([.10, -.47, .02]) + dl)
        C = ubah(C, dict(lengan=dict(R=dict(bahu=(20, 30), tapak=tR, siku=d((-1, -.45, -.30)), atas=0, bawah=0, tangan=d((.80, .55, .30)), telapak=d((.45, -.85, .1)), jari=(16, 26, 20, 6), lantai=0, w=1), L=dict(bahu=bL, tapak=tL, siku=(1, .1, -.7), atas=0, bawah=0, tangan=(-.22, .12, 1), telapak=(-.12, -1, .12), jari=jl, lantai=0, w=1)))); k.kunci(t, dari(C), 'pinggul', 'punggung', 'kepala', 'lenganL', 'lenganR', 'jariL', 'jariR', 'rahang')
    Q(.13, (0, .02, .880), (-8, -2, 4), ((-10, -2, 2), (-11, -2, 4), (-9, -2, 5)), (-20, 12, 14), 1.25)
    Q(.24, (0, -.03, .840), (-14, -2, 6), ((-15, -2, 4), (-16, -3, 6), (-13, -3, 7)), (-28, 16, 20), 1.36, .02, (.02, .03, .03))
    Q(.40, (0, .02, .850), (-9, 0, 9), ((-11, 0, 5), (-12, -2, 7), (-10, -3, 8)), (-17, 14, 24), 1.15, .01, (0, -.05, .0), (-8, 24, 16, 15))
    Q(.56, (.02, .10, .800), (-12, 4, 14), ((-13, 3, 6), (-14, 2, 8), (-12, 0, 9)), (-20, 18, 30), 1.3, .03, (.02, .02, -.02))
    Q(.80, (.02, .11, .765), (-10, 5, 16), ((-14, 4, 7), (-16, 3, 9), (-13, 1, 10)), (-10, 20, 34), .95, .035, (.0, .06, -.06), (0, 36, 26, 12), (14, 14))
    Q(1.2, (.02, .11, .770), (-10, 5, 16), ((-14, 4, 7), (-15, 3, 9), (-12, 1, 10)), (-8, 21, 36), .85, .035, (.0, .07, -.07), (2, 40, 28, 11), (14, 14))
    kl = lambda t, b, a, j: k.kunci(t, {**telapak('L ', b, a, j), 'L lutut': np.array([.35, -1, 0.])}); kr = lambda t, b, a, j: k.kunci(t, {**telapak('R ', b, a, j), 'R lutut': np.array([-.35, -1, 0.])}); k.k['L lutut'] = [(0, np.array([.1736, -.985, 0]))]; k.k['R lutut'] = [(0, np.array([-.139, -.99, 0]))]
    kl(.08, (.10, .13, .018), 10, 38); kl(.16, (.10, .13, .018), 10, 6); kl(.38, (.10, .13, .018), 10, 0); kl(.46, (.15, .22, .075), 20, 24); kl(.55, (.17, .34, .018), 26, 6); kl(1.2, (.17, .34, .018), 26, 0)
    kr(.20, (-.085, -.33, .018), -8, 0); kr(.28, (-.10, -.22, .06), -14, -6); kr(.36, (-.12, -.14, .018), -18, 0); kr(1.2, (-.12, -.14, .018), -18, 0); k.kunci(1.2, bagian(A, 'mata')); k.kunci(1.2, pose(B, sibak=1.3), 'rambut'); g1, g2 = getar(13, 11, 1.2, 1.), getar(14, 11, 1.2, 1.)
    def f(t, S): a = np.clip((t - .10) * 8, 0, 1) * (1 - .45 * np.clip((t - .8) / .3, 0, 1)); tb_(S, 'kep', 1.6 * a * float(g1(t)), 2.0 * a * float(g2(t))); tb_(S, 'Spine2', .9 * a * float(g2(t))); q = a * .005 * np.array([g1(t), g2(t), -g1(t)]); S['L ikp'] += q; S['R ikp'] -= q
    k.tambah.append(f); k.kam = ((0, .95, -.05), 2.2); k.mata = [0, 1.6, 2.0, 0, 1.35, 0]; return k
