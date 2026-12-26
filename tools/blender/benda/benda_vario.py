"""Motor matik gaya Vario 150 hitam. +X = kiri pengendara, -Y = depan, tanah di z = 0, tengah antara dua roda di y = 0."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from alat import *; from alat import _sepanjang
G = MENTAH + 'gambar/'; AD, AB = V((0, -.64, .25)), V((0, .64, .2575))  # as roda depan, belakang
SK = V((0, .4462, .8949)); SP = V((0, -.605, .25))  # sumbu kemudi: arah dan titik
def bh():
    """Semua bahan. Atlas: badan (panel luar), rangka (mesin, roda, bawah), setang (yang dilihat pengendara)."""
    L = (.10, .26); g = globals(); B = {}
    dk = lambda n, di, u, v, uk, **k: dict(f=G + n + '.png', di=di, u=u, v=v, uk=uk, **k)
    ms = V((0, .895, .446)); a1 = V((0, .905, .425)).normalized(); dek = []
    for s in (1, -1): dek.append(dk('vario_tulisan', (s * .152, .52, .722), (0, s * .915, s * .40) if s > 0 else (0, -.915, -.40), (0, -.40, .915), (.205, .044), dalam=.03, kasar=.2, logam=.75, timbul=.4))
    dek += [dk('stiker_parkir', (.20, -.40, .665), (0, .97, .1), (0, -.1, .97), (.052, .052), dalam=.05, kasar=.3, kelupas=.35), dk('stiker_cicilan', (-.152, .34, .655), (0, -.93, -.33), (0, -.33, .93), (.085, .020), dalam=.04, kasar=.35, kelupas=.3)]
    um = dict(debu=.06, kotor=.32, lumpur=(.05, .36, .8), tetes=1.)
    B['cat'] = cat('v_cat', (.0095, .0105, .013), .16, atlas='badan', ragam=.1, gores=.5, w_gores=(.20, .20, .205), sidik=.45, aus=.25, w_aus=(.16, .16, .16), ao=.02, dekal=dek, butir=('jeruk', .004, .012), **um)
    B['hitam'] = cat('v_hitam', (.026, .026, .027), .52, atlas='badan', ragam=.2, gores=.55, w_gores=(.17, .17, .165), sidik=.3, aus=.35, w_aus=(.15, .15, .145), ao=.025, butir=('pasir', .0022, .05), **um)
    B['dek'] = cat('v_dek', (.022, .022, .022), .66, atlas='badan', ragam=.2, gores=.8, w_gores=(.13, .12, .11), sidik=.2, aus=.5, w_aus=(.11, .105, .10), ao=.018, debu=.45, kotor=.9, w_kotor=(.085, .066, .044), lumpur=(.20, .42, .4), tetes=.6)
    B['jok'] = cat('v_jok', (.018, .018, .0185), .46, atlas='badan', ragam=.25, gores=.4, w_gores=(.09, .088, .085), sidik=.3, ao=.02, debu=.08, kotor=.3, tetes=1., butir=('kulit', .0030, .22), warna2=((.040, .039, .037), 5.))
    B['lakban'] = cat('v_lakban', (.10, .10, .102), .35, atlas='badan', gores=.4, debu=.4, kotor=.8, ao=.01, tetes=.5, tonjol=lambda p: p.kali(p.derau((60., 700., 60.), 3), .35))
    B['plat'] = cat('v_plat', (.012, .012, .012), .4, atlas='badan', gores=.5, debu=.35, kotor=.6, ao=.01, tetes=.6, lumpur=(.10, .5, .5), dekal=[dk('plat', (0, 1.003, .535), (-1, 0, 0), (0, .259, .966), (.240, .100), dalam=.03, kasar=.42, timbul=1.3), dk('plat', (0, -.703, .799), (1, 0, 0), (0, .64, .768), (.200, .083), dalam=.03, kasar=.42, timbul=1.3)])
    B['mika'] = cat('v_mika', (.55, .56, .58), .12, .9, atlas='badan', ragam=.1, gores=.1, debu=.1, kotor=.3, ao=.01, tonjol=lambda p: p.kali(p.mat('PINGPONG', p.jumlah(p.kali(p.pisah(p.pos)[0], 160.), p.kali(p.pisah(p.pos)[1], 90.)), 1.), 1.1))
    B['mika_hitam'] = cat('v_mika_hitam', (.012, .012, .013), .28, atlas='badan', gores=.1, debu=.1, kotor=.3)
    r = dict(atlas='rangka'); lr = dict(lumpur=(.05, .34, .75), debu=.22, kotor=.7)
    B['velg'] = cat('v_velg', (.014, .014, .015), .33, .25, gores=.45, w_gores=(.18, .18, .18), aus=.35, w_aus=(.30, .30, .30), aus_logam=.8, ao=.03, tetes=.5, sidik=.1, **r, **{**lr, 'lumpur': (.02, .62, .55)})
    def tapak(p, w, r, L, h):
        u, v, _ = p.pisah(p.n('UVMap', uv_map='UV').outputs[0]); c = p.n('CombineXYZ'); p.isi(c.inputs[0], p.kali(u, 22.)); p.isi(c.inputs[1], v); t = p.gambar(G + 'tapak.png', data=True, uv=c.outputs[0]).outputs[0]; q = p.gambar(G + 'dinding_ban.png', data=True, uv=p.n('UVMap', uv_map='UV').outputs[0]).outputs[0]; return p.campur(p.kali(t, .75), w, (.004, .004, .004)), r, L, p.jumlah(p.kali(t, -3.2), p.kali(q, .55))
    B['ban'] = cat('v_ban', (.024, .023, .022), .78, ragam=.25, gores=.3, w_gores=(.06, .058, .055), ao=.02, sidik=0, tetes=.25, debu=.35, w_debu=(.10, .085, .065), kotor=.35, lumpur=(.02, .62, .22), ubah=tapak, **r)
    B['cakram'] = cat('v_cakram', (.52, .51, .49), .24, 1., gores=.5, ao=.01, karat=.28, debu=.12, kotor=.3, tetes=.2, tonjol=lambda p: p.kali(p.mat('SINE', p.kali(p.mat('SQRT', p.jumlah(p.mat('POWER', p.jumlah(p.pisah(p.pos)[1], .64), 2.), p.mat('POWER', p.jumlah(p.pisah(p.pos)[2], -.25), 2.))), 5200.)), .012), **r)
    B['krom'] = cat('v_krom', (.62, .61, .60), .15, 1., gores=.4, ao=.012, karat=.33, debu=.2, kotor=.45, tetes=.4, **r)
    B['baja'] = cat('v_baja', (.36, .35, .34), .42, 1., gores=.6, ao=.015, karat=.45, debu=.3, kotor=.6, **r)
    B['alum'] = cat('v_alum', (.40, .40, .40), .48, .9, gores=.4, ao=.02, karat=.05, butir=('pasir', .003, .06), **r, **lr)
    B['mesin'] = cat('v_mesin', (.030, .030, .031), .50, gores=.45, w_gores=(.18, .18, .18), ao=.025, aus=.4, w_aus=(.32, .32, .31), aus_logam=.6, butir=('pasir', .0035, .07), **r, **lr)
    B['plastik'] = cat('v_plastik', (.024, .024, .025), .58, gores=.45, w_gores=(.13, .13, .125), ao=.025, aus=.25, w_aus=(.12, .12, .12), butir=('pasir', .003, .05), tetes=.3, **r, **lr)
    B['karet'] = cat('v_karet', (.018, .018, .018), .75, gores=.2, ao=.015, **r, **lr)
    B['gelap'] = cat('v_gelap', (.008, .008, .008), .9, gores=0, sidik=0, debu=.2, ragam=0, **r)
    B['stikrng'] = cat('v_label', (.70, .68, .60), .5, atlas='badan', s=.4, debu=.2, kotor=.4, dekal=[dk('vario_label', (.0, -.2985, .735), (-1, 0, 0), (0, 0, 1), (.070, .032), dalam=.03, kasar=.4)])
    s = dict(atlas='setang'); st = dict(debu=.05, kotor=.34, tetes=.7)
    B['s_cat'] = cat('v_s_cat', (.0095, .0105, .013), .17, s=.5, gores=.55, w_gores=(.17, .17, .175), sidik=.7, aus=.35, w_aus=(.16, .16, .16), ao=.012, aus_r=.0015, butir=('jeruk', .003, .008), **s, **st)
    B['s_hitam'] = cat('v_s_hitam', (.028, .028, .029), .52, s=.5, gores=.5, w_gores=(.14, .14, .135), sidik=.6, aus=.45, w_aus=(.13, .13, .125), aus_r=.0014, ao=.012, butir=('kulit', .0011, .085), **s, **st)
    B['s_perak'] = cat('v_s_perak', (.33, .33, .34), .30, .75, s=.5, gores=.6, w_gores=(.6, .6, .6), sidik=.6, ao=.010, aus=.5, w_aus=(.05, .05, .05), aus_r=.0012, **s, **st)
    B['s_mika'] = cat('v_s_mika', (.0045, .0045, .005), .10, s=.5, gores=.4, w_gores=(.10, .10, .10), sidik=.8, debu=.04, kotor=.10, ao=.008, tetes=.4, **s)
    B['s_gagang'] = cat('v_s_gagang', (.020, .0195, .019), .70, s=.5, gores=.25, sidik=.3, ragam=.25, ao=.004, aus=.55, w_aus=(.055, .052, .048), aus_r=.001, warna2=((.034, .031, .028), 12.), **s, **{**st, 'tetes': .15})
    B['s_logam'] = cat('v_s_logam', (.42, .42, .42), .36, 1., s=.5, gores=.6, karat=.16, ao=.008, sidik=.4, **s, **st)
    B['s_tuas'] = cat('v_s_tuas', (.022, .022, .023), .36, .3, s=.5, gores=.6, w_gores=(.35, .35, .35), sidik=.5, aus=.75, w_aus=(.42, .42, .42), aus_logam=1., aus_r=.0014, ao=.008, **s, **st)
    B['s_merah'] = cat('v_s_merah', (.42, .018, .012), .38, s=.4, gores=.4, sidik=.5, aus=.4, w_aus=(.25, .06, .05), aus_r=.0008, ao=.004, dekal=[dk('ikon_start', (0, 0, 0), (1, 0, 0), (0, 1, 0), (.01, .01), dalam=0.)], **s, **{**st, 'tetes': .1})
    B['s_ikon'] = cat('v_s_ikon', (.030, .030, .031), .45, s=.4, gores=.3, sidik=.5, aus=.3, w_aus=(.10, .10, .10), aus_r=.0006, ao=.003, **s, **{**st, 'tetes': .1})
    B['s_kabel'] = cat('v_s_kabel', (.014, .014, .014), .55, s=.5, gores=.2, ao=.006, **s, **st)
    B['s_kunci'] = cat('v_s_kunci', (.50, .48, .44), .30, 1., s=.25, gores=.8, karat=.12, sidik=.7, ao=.003, debu=.1, kotor=.4, **s)
    B['spion'] = lewat('vario_kaca_spion', (.75, .77, .78), .03, 1.)
    B['layar'] = lewat('vario_layar', gambar=G + 'layar_vario.png', kasar=.35, pijar=((1, 1, 1), .5))
    B['bening'] = lewat('vario_lensa', (.10, .11, .12), .05, 0., .16)
    B['kaca_panel'] = lewat('vario_kaca_panel', (.10, .11, .12), .06, 0., .07)
    B['led'] = lewat('vario_led', (.50, .53, .57), .2, 0., pijar=((1., .97, .9), .05))
    B['merah'] = lewat('vario_lampu_belakang', gambar=G + 'mika_belakang.png', kasar=.09, pijar=((.8, .05, .03), .04))
    B['sein'] = lewat('vario_sein', gambar=G + 'mika_sein.png', kasar=.09, pijar=((1., .5, .1), .0))
    return B

def bodi(B):
    """Panel badan. Kembali: daftar objek simpul badan."""
    O = []; c, h = B['cat'], B['hitam']; k = O.append
    # ---- moncong: garis gaya dari ujung paruh ke pangkal setang
    C0 = [(0, -.790, .706), (0, -.742, .757), (0, -.645, .826), (0, -.535, .888), (0, -.445, .922)]
    C1 = [(.020, -.785, .702), (.050, -.730, .752), (.080, -.635, .820), (.098, -.530, .876), (.104, -.445, .906)]
    C2 = [(.032, -.781, .696), (.077, -.714, .741), (.117, -.620, .800), (.143, -.520, .853), (.153, -.440, .886)]
    C3 = [(.038, -.778, .689), (.091, -.700, .723), (.137, -.608, .773), (.161, -.512, .827), (.166, -.440, .872)]
    C4 = [(.045, -.771, .673), (.110, -.684, .690), (.163, -.590, .726), (.196, -.492, .780), (.207, -.405, .834)]
    C5 = [(.040, -.758, .660), (.100, -.670, .667), (.151, -.578, .698), (.183, -.480, .750), (.192, -.392, .802)]
    def antar(A, D, *f, ang=0., arah=(0, 0, 1)): return [[tuple(V(a).lerp(V(d), t) + V(arah) * ang * 4 * t * (1 - t)) for t in f] for a, d in zip(A, D)]
    k(tambal(B['mika_hitam'], antar(C0, C1, 0, .5, 1, ang=.002), 3, 2, sisi=0, luar=(0, -.4, 1), lurus=.55)); k(tambal(c, antar(C1, C2, 0, .5, 1, ang=.002), 3, 1, luar=(.3, -.3, 1), lurus=.55))
    k(tambal(c, antar(C3, C4, 0, .5, 1, ang=.0025, arah=(1, -.4, .3)), 3, 1, luar=(1, -.6, .4), lurus=.55)); k(tambal(h, antar(C4, C5, 0, 1), 4, 1, luar=(.4, -.5, -1)))
    # celah lampu alis: dasar reflektor dan lensa bening
    turun = lambda L, d: [tuple(V(p) + V((-.25, .55, -.8)) * d) for p in L]
    k(tambal(B['mika_hitam'], antar(turun(C2, .016), turun(C3, .016), 0, 1), 4, 2, luar=(.5, -.5, 1), tebal=0, bv=0)); k(tambal(B['bening'], antar(turun(C2, .001), turun(C3, .001), 0, .5, 1, ang=.002), 4, 2, luar=(.5, -.5, 1), tebal=0, bv=0))
    for A, D in ((C2, turun(C2, .018)), (turun(C3, .018), C3)): k(tambal(B['mika_hitam'], [[a, d] for a, d in zip(A, D)], 4, 1, luar=(0, 0, 0), tebal=0, bv=0))
    for i in range(9):  # sirip krom di dalam alis
        t = .5 + i * .33; j = int(t); f = t - j; a = V(turun(C2, .013)[j]).lerp(V(turun(C2, .013)[j + 1]), f); d = V(turun(C3, .011)[j]).lerp(V(turun(C3, .011)[j + 1]), f); a, d = a.lerp(d, .12), a.lerp(d, .88); k(cermin(sapu(B['mika'], [a, d], persegi(.0065, .002, .0008, 1), atas=(.2, -.5, .8))))
    # lampu utama: rumah, dua proyektor LED, lensa
    D0 = [(0, -.788, .688), (.045, -.769, .671), (.104, -.676, .672), (.146, -.596, .698)]; D1 = [(0, -.748, .600), (.054, -.728, .606), (.108, -.655, .630), (.147, -.592, .690)]; k(tambal(c, [[C0[0], C1[0], C2[0], C3[0], C4[0]], [(0, -.788, .689), (.014, -.785, .686), (.026, -.780, .682), (.035, -.776, .677), (.045, -.770, .671)]], 1, 2, sisi=0, luar=(0, -1, .2), tebal=.002, bv=0))
    DD = lambda L, d: [tuple(V(p) + V((-.2 * (p[0] > .02), .9, .15)) * d) for p in L]
    k(tambal(B['mika_hitam'], [DD(D0, .05), DD(D1, .045)], 2, 3, sisi=0, luar=(0, -1, 0), tebal=0, bv=0)); k(tambal(B['bening'], [D0, D1], 3, 3, sisi=0, luar=(0, -1, -.2), tebal=0, bv=0))
    for A, D in ((D0, DD(D0, .05)), (D1, DD(D1, .045))): k(tambal(B['mika_hitam'], [A, D], 1, 3, sisi=0, luar=(0, 0, 0), tebal=0, bv=0))
    for s in (1, -1):
        for x, y, z, r in ((.030, -.727, .636, .019), (.083, -.672, .645, .017)):
            mt = arahkan((s * .10, -1, -.06), (s * x, y, z)); k(bubut(B['mika'], [(r * 1.25, .012), (r * 1.1, .010), (r * .95, -.012), (0, -.018)], 20, mt)); k(bubut(B['led'], [(0, .010), (r * .5, .0085), (r * .85, .003), (r * .9, -.004)], 18, mt))
        k(sapu(B['mika'], [(s * .010, -.752, .654), (s * .050, -.741, .652), (s * .098, -.668, .661)], persegi(.004, .0015, .0005, 1), atas=(0, -.3, 1)))
    E0 = D1; E1 = [(0, -.722, .580), (.052, -.704, .588), (.104, -.636, .612), (.146, -.582, .672)]; E2 = [(0, -.660, .596), (.050, -.650, .602), (.098, -.600, .625), (.140, -.556, .680)]
    k(tambal(h, [E0, E1, E2], 2, 3, lu=[1], sisi=0, luar=(0, -.5, -1))); 
    # ---- tameng samping: panah menurun
    k(tambal(c, [[(.170, -.520, .742), (.198, -.445, .775), (.207, -.372, .812)], [(.160, -.545, .690), (.200, -.440, .722), (.222, -.343, .750)], [(.170, -.485, .612), (.200, -.405, .628), (.218, -.333, .640)], [(.176, -.410, .510), (.190, -.368, .515), (.204, -.329, .520)], [(.180, -.345, .405), (.182, -.340, .405), (.185, -.334, .405)]], 3, 3, lv=[1], luar=(1, -.4, 0), lurus=.5))
    k(tambal(h, [[(.150, -.575, .697), (.158, -.560, .702), (.156, -.532, .692)], [(.118, -.575, .640), (.145, -.535, .640), (.164, -.472, .612)], [(.105, -.480, .520), (.145, -.445, .515), (.170, -.398, .510)], [(.098, -.405, .390), (.140, -.375, .395), (.175, -.338, .398)], [(.092, -.378, .280), (.130, -.362, .280), (.172, -.345, .290)], [(.080, -.380, .190), (.112, -.374, .186), (.140, -.362, .190)]], 3, 2, luar=(.6, -1, 0), lurus=.3))
    k(tambal(h, [[(0, -.545, .620), (.06, -.555, .625), (.120, -.572, .640)], [(0, -.430, .520), (.06, -.445, .520), (.106, -.478, .520)], [(0, -.352, .390), (.06, -.365, .390), (.099, -.403, .390)], [(0, -.340, .280), (.055, -.350, .280), (.093, -.376, .280)], [(0, -.352, .175), (.050, -.360, .178), (.081, -.378, .189)]], 3, 2, sisi=0, luar=(0, -1, 0)))
    # tepi samping tameng ke sisi dalam
    k(tambal(h, [[(.207, -.405, .834), (.202, -.386, .842)], [(.209, -.371, .813), (.206, -.342, .812)], [(.223, -.341, .750), (.208, -.312, .748)], [(.219, -.331, .640), (.204, -.302, .640)], [(.205, -.327, .520), (.192, -.300, .520)], [(.186, -.333, .405), (.176, -.302, .405)], [(.173, -.344, .290), (.166, -.312, .300)]], 3, 1, luar=(1, .3, 0)))
    # ---- sisi dalam tameng (dilihat pengendara)
    dalam = [[(0, -.300, .905), (.050, -.305, .903), (.100, -.345, .897), (.152, -.374, .878), (.202, -.386, .842)], [(0, -.288, .850), (.050, -.292, .850), (.085, -.318, .845), (.150, -.338, .835), (.206, -.342, .812)], [(0, -.292, .795), (.050, -.296, .793), (.078, -.312, .788), (.150, -.322, .772), (.208, -.312, .750)], [(0, -.300, .690), (.050, -.302, .690), (.078, -.306, .690), (.150, -.318, .690), (.206, -.306, .690)], [(0, -.306, .560), (.050, -.307, .560), (.080, -.309, .560), (.140, -.318, .560), (.196, -.302, .560)], [(0, -.312, .420), (.050, -.313, .420), (.080, -.314, .420), (.135, -.319, .420), (.178, -.304, .420)], [(0, -.318, .322), (.050, -.318, .322), (.080, -.318, .322), (.130, -.320, .322), (.166, -.314, .322)]]
    k(tambal(h, dalam, 3, 2, lu=[2], lv=[2], sisi=0, luar=(0, 1, .1), tebal=.004))
    return O, dalam
def bodi2(B):
    O = []; k = O.append; c, h = B['cat'], B['hitam']
    # ---- dek rata dengan alur karet
    k(tambal(B['dek'], [[(0, -.325, .312), (.09, -.325, .312), (.158, -.318, .308)], [(0, -.20, .306), (.09, -.20, .306), (.166, -.20, .302)], [(0, -.065, .306), (.09, -.055, .306), (.170, -.03, .304)], [(.0, .03, .306), (.09, .03, .306), (.166, .06, .312)]], 3, 3, sisi=0, luar=(0, 0, 1), tebal=.006))
    for s in (1, -1):
        for i in range(11): y = -.305 + i * .0235; k(sapu(B['dek'], [(s * .018, y, .3095), (s * .070, y + .012, .3095), (s * (.146 + i * .0008), y - .004, .3075)], persegi(.0036, .0022, .0012, 1), atas=(0, 0, 1)))
    for x in (-.007, .007): k(sapu(B['dek'], [(x, -.31, .3105), (x, -.075, .3085)], persegi(.0022, .002, .0008, 1), atas=(0, 0, 1)))
    # ---- dinding bawah jok dan tutup samping hitam
    k(tambal(h, [[(0, -.093, .672), (.045, -.085, .672), (.090, -.045, .668), (.118, .020, .662)], [(0, -.062, .600), (.045, -.056, .600), (.085, -.022, .600), (.114, .040, .600)], [(0, -.048, .500), (.045, -.043, .500), (.085, -.012, .500), (.120, .050, .500)], [(0, -.055, .400), (.050, -.048, .400), (.092, -.014, .400), (.132, .050, .400)], [(0, -.072, .309), (.055, -.064, .309), (.104, -.026, .309), (.146, .050, .309)]], 3, 2, lv=[2], sisi=0, luar=(0, -1, 0)))
    A = [(.096, .905, .845), (.126, .72, .815), (.149, .52, .772), (.157, .36, .716), (.158, .24, .632), (.150, .115, .520)]
    T = [(.100, .905, .792), (.134, .72, .757), (.160, .53, .706), (.165, .37, .648), (.163, .245, .590), (.150, .113, .514)]; T2 = [(.098, .915, .768), (.130, .735, .722), (.155, .56, .664), (.160, .40, .606), (.158, .26, .556), (.149, .111, .508)]
    k(tambal(c, [[a, tuple(V(a).lerp(V(t), .5) + V((.003, 0, 0))), t, u] for a, t, u in zip(A, T, T2)], 4, 2, lv=[2], luar=(1, 0, .3), lurus=.35, tebal=.007)); k(tambal(h, [[(a[0] - .004, a[1], a[2] - .003), (a[0] * .80, a[1], a[2] - .004)] for a in A[:4]], 3, 1, luar=(0, 0, 1), tebal=0, bv=0))
    P = [(.100, .905, .764), (.131, .725, .716), (.156, .565, .650), (.166, .45, .560), (.172, .345, .450), (.175, .22, .360), (.172, .03, .318), (.168, -.16, .306), (.150, -.33, .300)]
    Q_ = [(.094, .915, .742), (.132, .755, .690), (.160, .610, .612), (.172, .50, .515), (.178, .405, .405), (.181, .285, .312), (.178, .06, .270), (.170, -.15, .256), (.140, -.352, .245)]
    R_ = [(.080, .915, .728), (.115, .785, .664), (.140, .665, .575), (.152, .56, .468), (.158, .465, .352), (.162, .33, .258), (.158, .06, .212), (.150, -.16, .196), (.118, -.372, .186)]
    k(tambal(c, [[p, q, r] for p, q, r in zip(P, Q_, R_)], 3, 2, lv=[1], luar=(1, 0, 0), lurus=.25))
    # tutup samping hitam di antara panah atas dan bumerang, dengan rusuk
    k(tambal(h, [[(.119, .022, .664), (.136, .10, .668), (.141, .22, .690), (.144, .36, .724), (.128, .62, .800)], [(.116, .042, .600), (.134, .11, .600), (.146, .22, .606), (.150, .36, .630), (.136, .60, .735)], [(.121, .052, .500), (.139, .11, .500), (.151, .21, .500), (.156, .34, .520), (.145, .58, .690)], [(.133, .052, .400), (.149, .10, .402), (.160, .19, .410), (.164, .30, .435), (.152, .52, .610)], [(.147, .052, .312), (.161, .09, .316), (.169, .16, .335), (.171, .25, .375), (.166, .38, .465)]], 3, 3, luar=(1, 0, 0)))
    for i in range(4): y0 = .13 + i * .040; k(cermin(sapu(h, [(.1500 + i * .0052, y0 - .01, .462 - i * .024), (.1575 + i * .0035, y0 + .045, .474 - i * .020), (.1615 + i * .002, y0 + .108, .500 - i * .012)], persegi(.0085, .0035, .0020, 2), skala=lambda t: (1 - .5 * t, 1), atas=(1, 0, 0))))
    # ekor bawah hitam dan penutup atas ekor
    k(tambal(h, [[(0, .945, .722), (.045, .940, .725), (.080, .915, .728)], [(0, .84, .672), (.060, .835, .672), (.115, .785, .664)], [(0, .70, .600), (.07, .695, .598), (.140, .665, .575)], [(0, .60, .500), (.08, .595, .495), (.152, .56, .468)]], 3, 2, sisi=0, luar=(0, .3, -1)))
    k(tambal(c, [[(0, .80, .838), (.045, .80, .836), (.088, .79, .824)], [(0, .88, .858), (.045, .875, .856), (.094, .85, .832)], [(0, .945, .862), (.045, .935, .860), (.093, .900, .843)]], 3, 2, sisi=0, luar=(0, .1, 1)))
    # lampu belakang: tengah merah, sisi sein bening
    LA = [(0, .952, .856), (.040, .946, .855), (.088, .912, .840)]; LB = [(0, .985, .815), (.042, .975, .812), (.100, .918, .790)]; LC = [(0, .968, .735), (.040, .958, .735), (.090, .918, .742)]
    k(tambal(B['merah'], [LA, LB, LC], 3, 4, lu=[1], sisi=0, luar=(0, 1, 0), tebal=.004, bv=.0015))
    # spatbor belakang dan dudukan plat
    S = [[(0, .93, .722), (.050, .925, .724), (.070, .905, .726)], [(0, .965, .655), (.050, .955, .655), (.068, .925, .655)], [(0, .985, .560), (.048, .977, .560), (.066, .945, .560)], [(0, 1.012, .460), (.045, 1.004, .460), (.064, .972, .460)], [(0, 1.040, .360), (.034, 1.034, .360), (.050, 1.008, .360)], [(0, 1.050, .325), (.022, 1.046, .325), (.034, 1.026, .328)]]
    k(tambal(h, S, 3, 3, sisi=0, luar=(0, 1, 0), tebal=.003, rongga=False)); m = arahkan((0, .966, -.259), (0, 1.000, .535), (-1, 0, 0)); k(pelat(B['plat'], sudut_bulat([(-.125, -.055), (.125, -.055), (.125, .055), (-.125, .055)], .008), .0016, .0004, (), m)); k(pelat(h, sudut_bulat([(-.130, -.060), (.130, -.060), (.130, .060), (-.130, .060)], .009), .003, .0008, [sudut_bulat([(-.119, -.049), (.119, -.049), (.119, .049), (-.119, .049)], .006)], m @ M.Translation((0, 0, .0016))))
    k([baut(B['krom'], m @ V((x, .032, .001)), (0, .966, -.259), .0045, 'plus') for x in (-.085, .085)]); mk = arahkan((0, .9, -.43), (0, .990, .632)); k(pelat(B['merah'], sudut_bulat([(-.028, -.012), (.028, -.012), (.022, .012), (-.022, .012)], .003), .006, .001, (), mk))
    m = arahkan((0, -.768, .640), (0, -.7015, .7960), (1, 0, 0)); k(pelat(B['plat'], sudut_bulat([(-.105, -.046), (.105, -.046), (.105, .046), (-.105, .046)], .007), .0016, .0004, (), m)); k([baut(B['krom'], m @ V((x, .027, .001)), (0, -.768, .640), .0045, 'plus') for x in (-.07, .07)]); k([sapu(h, [(x, -.660, .806), (x, -.690, .799)], persegi(.008, .003, .001, 1)) for x in (-.07, .07)])
    # behel
    jalur = [(.132, .50, .768), (.140, .60, .806), (.137, .72, .842), (.126, .83, .868), (.096, .912, .882), (.044, .946, .887)]; penuh = jalur + [(0, .953, .888)] + [(-x, y, z) for x, y, z in jalur[::-1]]; k(sapu(B['hitam'], lembut(penuh, 4), sudut_bulat([(-.019, -.007), (.019, -.007), (.014, .008), (-.014, .008)], .004, 1), skala=lambda t: (.55 + .45 * min(1, 6 * min(t, 1 - t)), .8 + .2 * min(1, 6 * min(t, 1 - t))), atas=(0, 0, 1)))
    k(cermin(loft(h, [[(.112 + a, .80 + e, .826 + z) for a, e in ((-.012, -.02), (.012, -.02), (.012, .02), (-.012, .02))] for z in (0, .036)]))); k(kotak(h, (-.05, .900, .850), (.05, .935, .884), .006, 1))
    # kait barang, lubang kunci, tutup kecil
    k(sapu(B['hitam'], lembut([(0, -.302, .668), (0, -.262, .668), (0, -.250, .655), (0, -.250, .640), (0, -.262, .632)], 4), persegi(.009, .0035, .0015, 2), atas=(1, 0, 0))); k(pelat(h, sudut_bulat([(-.022, -.026), (.022, -.026), (.018, .026), (-.018, .026)], .006), .006, .0015, (), arahkan((0, 1, 0), (0, -.300, .672), (-1, 0, 0))))
    k(bidang(B['stikrng'], (.035, -.2965, .718), (-.035, -.2965, .718), (-.035, -.2945, .752), (.035, -.2945, .752)))
    kn = V((-.108, -.313, .815)); ar = V((-.12, .93, .35)).normalized(); mt = arahkan(ar, kn); k(bubut(h, [(.030, -.010), (.030, .002), (.027, .006), (.020, .006), (.0185, .002), (.0165, .001)], 28, mt)); k(bubut(B['s_logam'], [(.0165, .002), (.0155, .0045), (.0070, .0045), (.0065, .003), (0, .003)], 28, mt))
    for a, t in ((200, 'x'), (90, 'x'), (330, 'x')): k(kotak(B['s_perak'], (-.0008, .0215, .0055), (.0008, .0255, .0066), 0, 1, mt @ M.Rotation(math.radians(a), 4, 'Z')))
    # kantong kiri terbuka dan kantong kanan bertutup
    kt = [(.092, .640), (.178, .640), (.190, .730), (.092, .742)]
    k(pelat(h, sudut_bulat(kt, .012), .012, .003, [sudut_bulat([(.101, .649), (.171, .649), (.181, .721), (.101, .732)], .008)], M.Translation((0, -.3085, 0)) @ M.Rotation(math.pi / 2, 4, 'X'))); k(pelat(B['gelap'], sudut_bulat([(.099, .647), (.173, .647), (.183, .723), (.099, .734)], .008), .002, .0002, (), M.Translation((0, -.3095, 0)) @ M.Rotation(math.pi / 2, 4, 'X')))
    k(pelat(h, sudut_bulat([(-x, z) for x, z in kt[::-1]], .012), .010, .003, (), M.Translation((0, -.3085, 0)) @ M.Rotation(math.pi / 2, 4, 'X'))); k(kotak(h, (-.150, -.306, .722), (-.120, -.297, .730), .002))
    # inti gelap supaya celah tidak tembus pandang
    k(loft(B['gelap'], [[(x * w, y, z0 + (z1 - z0) * q) for x, q in ((-1, 0), (1, 0), (1, 1), (-1, 1))] for y, w, z0, z1 in ((-.70, .05, .66, .73), (-.60, .10, .66, .78), (-.50, .13, .62, .84), (-.40, .14, .40, .87), (-.34, .13, .32, .87))])); k(loft(B['gelap'], [[(x * w, y, z0 + (z1 - z0) * q) for x, q in ((-1, 0), (1, 0), (1, 1), (-1, 1))] for y, w, z0, z1 in ((-.02, .07, .32, .65), (.08, .11, .32, .66), (.30, .13, .44, .68), (.5, .12, .60, .73), (.70, .09, .68, .79), (.90, .06, .75, .83))])); k(kotak(B['gelap'], (-.13, -.33, .20), (.13, .10, .30), .01))
    return O
def jok(B):
    st = [(-.118, .030, .700, .682), (-.105, .064, .728, .674), (-.070, .092, .756, .668), (0, .118, .776, .664), (.12, .141, .777, .668), (.25, .152, .772, .695), (.34, .151, .776, .722), (.40, .146, .797, .738), (.46, .140, .826, .754), (.58, .132, .842, .782), (.70, .118, .848, .806), (.78, .098, .847, .818), (.825, .066, .840, .824), (.842, .030, .833, .826)]; C = []
    for y, w, zt, zb in st:
        d = zt - zb; pr = [(0, zt), (.35 * w, zt - .0004), (.62 * w, zt - .06 * d - .001), (.82 * w, zt - .20 * d), (.95 * w, zt - .45 * d), (w, zt - .72 * d), (.985 * w, zb + .004), (.93 * w, zb)]; C.append([(x, y, z) for x, z in pr] + [(-x, y, z) for x, z in pr[1:][::-1]])
    C = [np.array(lembut(c, 2, True)) for c in C]; o = loft(B['jok'], C, (True, True), 3); O = [o]
    for z in (0,):  # jahitan samping
        for s in (1, -1): J = [(s * w * .957, y, zt - .44 * (zt - zb)) for y, w, zt, zb in st[2:-2]]; L = lembut(J, 6); O.append(sapu(B['jok'], L, bulat(.0013, 5)))
    L = lembut([(s * w * .80, y, zt - .185 * (zt - zb) + .0006) for s, (y, w, zt, zb) in [(1, st[8])]] + [(.05, .455, .826), (0, .452, .8265), (-.05, .455, .826)] + [(-st[8][1] * .80, st[8][0], st[8][2] - .185 * (st[8][2] - st[8][3]) + .0006)], 6); O.append(sapu(B['jok'], L, bulat(.0013, 5)))
    # tambalan lakban di tepi depan
    T = [[(.040 + .012 * i, -.030 + .022 * j) for i in range(5)] for j in range(4)]; vs = []
    dg = bpy.context.evaluated_depsgraph_get(); bvh = __import__('mathutils.bvhtree', fromlist=['BVHTree']).BVHTree.FromObject(o, dg)
    for j, b in enumerate(T):
        for i, (x, y) in enumerate(b): h = bvh.ray_cast(V((x + .004 * j, y, 1)), V((0, 0, -1))); vs.append(h[0] + h[1] * .0007)
    O.append(modif(dari('_t', vs, [(j * 5 + i, j * 5 + i + 1, (j + 1) * 5 + i + 1, (j + 1) * 5 + i) for j in range(3) for i in range(4)], B['lakban']), 'SOLIDIFY', thickness=.0006, offset=1)); return O
def roda(B, pusat, R, lebar, depan):
    """Roda dibangun di titik nol dengan as X, lalu dipindah."""
    O = []; k = O.append; X = M.Rotation(math.pi / 2, 4, 'Y'); w = lebar / 2; q = .180; Rz = R
    pr = [(q - .002, -w * .66), (q + .006, -w * .82), (q + .022, -w * .99), (R - .034, -w * .985), (R - .020, -w * .86), (R - .009, -w * .62), (R - .0025, -w * .32), (R, 0), (R - .0025, w * .32), (R - .009, w * .62), (R - .020, w * .86), (R - .034, w * .985), (q + .022, w * .99), (q + .006, w * .82), (q - .002, w * .66)]; k(bubut(B['ban'], pr, 56, X))
    v = w * .74; pv = [(q - .004, -v), (q + .003, -v - .003), (q + .003, -v + .003), (q - .006, -v + .009), (q - .012, -v * .55), (q - .022, -v * .30), (q - .023, 0), (q - .022, v * .30), (q - .012, v * .55), (q - .006, v - .009), (q + .003, v - .003), (q + .003, v + .003), (q - .004, v)]; pv = pv[1:-1]; k(bubut(B['velg'], [(q - .010, -v - .001)] + pv + [(q - .010, v + .001)], 48, X)); k(bubut(B['velg'], [(q - .010, -v - .001), (q - .017, -v + .010), (q - .026, -v * .28), (q - .026, v * .28), (q - .017, v - .010), (q - .010, v + .001)], 48, X))
    hb = .032 if depan else .060; k(bubut(B['velg'], [(0, -.036), (hb * .7, -.036), (hb, -.030), (hb, -.012), (hb * .85, 0), (hb, .012), (hb, .030), (hb * .7, .036), (0, .036)], 30, X))
    for i in range(5):
        for s in (-1, 1):
            a = math.radians(i * 72 + 18); P = []
            for t in (0, .25, .5, .75, 1.): rr = hb * .85 + (q - .020 - hb * .85) * t; g = a + s * (.20 - .045 * t) * (1 if t < .9 else .94) - .10 * t; P.append((.010 * (1 - t) ** 2 * 0 + 0, math.cos(g) * rr, math.sin(g) * rr))
            k(sapu(B['velg'], P, sudut_bulat([(-.0075, -.011), (.0075, -.011), (.0055, .011), (-.0055, .011)], .0028, 2), skala=[(1.25, 1.25), (1, 1.1), (.9, .95), (.95, .95), (1.35, 1.1)], atas=(1, 0, 0)))
    k(baut(B['baja'], (0, math.cos(.5) * (q - .012), math.sin(.5) * (q - .012)), (.5, -math.cos(.5), -math.sin(.5)), .003, 'l')); k(pipa(B['karet'], [(0.004, math.cos(.5) * (q - .02), math.sin(.5) * (q - .02)), (.012, math.cos(.5) * (q - .035), math.sin(.5) * (q - .035)), (.022, math.cos(.5) * (q - .044), math.sin(.5) * (q - .044))], .0034, 8, 3))
    if depan:
        # cakram bergelombang berlubang di sisi kiri
        n = 100; rr = [.0945 + .0035 * math.cos(12 * 2 * math.pi * i / n) for i in range(n)]; K = [(math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r) for i, r in enumerate(rr)]; lb = [bulat(.060, 40)] + [[(math.cos(a) * r + math.cos(t) * .0036, math.sin(a) * r + math.sin(t) * .0036) for t in [2 * math.pi * j / 8 for j in range(8)]] for i in range(24) for a, r in [(2 * math.pi * i / 24, (.070, .078, .086)[i % 3])]]; k(pelat(B['cakram'], K, .0035, .0003, lb, M.Translation((.046, 0, 0)) @ X, 1))
        k(pelat(B['velg'], [(math.cos(2 * math.pi * i / 40) * (.066 if i % 8 in (0, 1, 7) else .040), math.sin(2 * math.pi * i / 40) * (.066 if i % 8 in (0, 1, 7) else .040)) for i in range(40)], .006, .001, [bulat(.018, 16)], M.Translation((.043, 0, 0)) @ X, 1)); k([baut(B['baja'], (.046, math.cos(a) * .058, math.sin(a) * .058), (1, 0, 0), .0045, 'l') for a in [2 * math.pi * i / 5 for i in range(5)]])
    else: k(bubut(B['velg'], [(.050, -.060), (.066, -.056), (.068, -.034), (.060, -.030)], 36, X)); k([baut(B['baja'], (-.060, math.cos(a) * .045, math.sin(a) * .045), (-1, 0, 0), .004, 'hex') for a in [2 * math.pi * i / 3 for i in range(3)]])
    O = rata(O); [pindah(o, tuple(pusat)) for o in O]; return O

XY = M(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # pelat 2D (y, z) didirikan, tebal ke X
def mesin(B):
    O = []; k = O.append; ms, al, bj, pl, kr = B['mesin'], B['alum'], B['baja'], B['plastik'], B['krom']
    def kapsul(a, b, ra, rb, n=14):
        d = math.atan2(b[1] - a[1], b[0] - a[0]); f = math.asin((ra - rb) / math.dist(a, b)); P = []
        for i in range(n + 1): t = d + math.pi / 2 - f + (math.pi + 2 * f) * i / n; P.append((a[0] + math.cos(t) * ra, a[1] + math.sin(t) * ra))
        for i in range(n + 1): t = d - math.pi / 2 - f + (math.pi - 2 * f) * i / n; P.append((b[0] + math.cos(t) * rb, b[1] + math.sin(t) * rb))
        return P
    a, b = (.175, .270), (.635, .2575); k(pelat(ms, kapsul(a, b, .086, .092, 10), .075, .010, (), M.Translation((.100, 0, 0)) @ XY, 2)); k(pelat(ms, kapsul(a, b, .078, .084, 10), .030, .012, (), M.Translation((.142, 0, 0)) @ XY, 2)); k(pelat(al, kapsul((.21, .283), (.50, .280), .040, .034, 7), .008, .003, (), M.Translation((.1585, 0, 0)) @ XY, 2))
    for i in range(5): k(sapu(ms, [(.157, .53 + i * .022, .205 + i * .006), (.159, .545 + i * .020, .255), (.157, .54 + i * .018, .312 - i * .005)], persegi(.0025, .004, .0015, 1), atas=(1, 0, 0)))
    P = kapsul(a, b, .080, .086, 3); k([baut(bj, (.126, y, z), (1, 0, 0), .0050, 'hex') for y, z in P[::1]])
    # kotak saringan udara di atas CVT
    k(pelat(pl, sudut_bulat([(.33, .345), (.60, .355), (.715, .400), (.705, .470), (.60, .500), (.42, .492), (.335, .430)], .025, 3), .085, .014, (), M.Translation((.112, 0, 0)) @ XY, 2)); k(pelat(pl, sudut_bulat([(.36, .375), (.58, .380), (.675, .412), (.668, .455), (.59, .474), (.44, .468), (.365, .425)], .02, 3), .012, .005, (), M.Translation((.155, 0, 0)) @ XY, 2)); k([baut(kr, (.153, y, z), (1, 0, 0), .0045, 'plus') for y, z in ((.350, .360), (.690, .405), (.60, .488), (.42, .480))])
    # bak mesin, silinder mendatar, bawah
    k(kotak(al, (-.075, .14, .185), (.070, .40, .385), .022, 2)); k(kotak(al, (-.055, .40, .20), (.045, .52, .33), .02, 1))
    for i in range(7): k(kotak(al, (-.062, -.005 + i * .019, .215), (.060, .006 + i * .019, .335), .003, 1))
    k(kotak(al, (-.045, -.045, .225), (.045, .14, .325), .012, 2)); k(pipa(B['karet'], [(.02, .10, .33), (.03, .16, .42), (.05, .28, .47), (.09, .36, .46)], .020, 12, 4)); k(kotak(pl, (-.05, .16, .385), (.055, .38, .50), .02, 2))
    # tutup radiator kanan dengan sirip
    P = sudut_bulat([(.165, .235), (.335, .190), (.420, .225), (.430, .335), (.345, .405), (.215, .395), (.160, .330)], .018, 3); m = M.Translation((-.128, 0, 0)) @ XY; k(pelat(pl, P, .055, .008, [sudut_bulat([(.200, .250), (.330, .214), (.385, .240), (.392, .318), (.325, .366), (.232, .360), (.195, .318)], .012, 3)], m, 3)); k(kotak(B['gelap'], (-.130, .19, .21), (-.110, .40, .37), 0))
    for i in range(9): y = .205 + i * .0225; k(sapu(pl, [(-.146, y - .012, .235 - i * .003), (-.150, y + .010, .300), (-.146, y + .018, .362 - abs(i - 4) * .004)], persegi(.0022, .007, .001, 1), atas=(1, 0, 0)))
    k([baut(kr, (-.155, y, z), (-1, 0, 0), .0045, 'hex') for y, z in ((.185, .245), (.408, .235), (.412, .338), (.195, .375))])
    # lengan ayun kanan, as belakang
    k(sapu(ms, lembut([(-.095, .36, .285), (-.098, .50, .275), (-.090, .64, .2575)], 4), persegi(.012, .022, .006, 2), atas=(0, 0, 1))); k(baut(bj, (-.102, .64, .2575), (-1, 0, 0), .013, 'hex')); k(bubut(ms, [(0, 0), (.024, 0), (.024, .012), (.018, .018), (0, .018)], 20, M.Translation((-.085, .64, .2575)) @ M.Rotation(-math.pi / 2, 4, 'Y')))
    # rem tromol belakang: lengan dan kabel
    k(sapu(bj, [(.052, .60, .19), (.056, .54, .165)], persegi(.004, .008, .002, 1), atas=(1, 0, 0))); k(pipa(B['karet'], [(.056, .54, .165), (.06, .40, .160), (.05, .20, .175), (.04, .0, .20)], .0042, 8, 5))
    # sokbreker kiri
    p0, p1 = V((.118, .660, .345)), V((.112, .585, .665)); d = (p1 - p0); L = d.length; m = arahkan(d, p0); k(bubut(ms, [(0, 0), (.014, 0), (.014, .03), (.021, .034), (.021, .040), (.013, .042), (.013, L * .55)], 18, m)); k(bubut(kr, [(.0065, L * .5), (.0065, L)], 12, m)); k(bubut(ms, [(.020, L - .045), (.022, L - .040), (.022, L - .02), (.012, L - .01), (.012, L)], 18, m)); H = []; n = 8 * 11
    for i in range(n + 1): t = i / n; e = min(1, 9 * min(t, 1 - t)); th = 2 * math.pi * 8 * t; H.append(m @ V((math.cos(th) * .021, math.sin(th) * .021, .044 + (L - .092) * t)))
    k(sapu(B['cat_pegas'], H, bulat(.0043, 6))); k([cincin(ms, .012, .006, 16, 8, M.Translation(q) @ M.Rotation(math.pi / 2, 4, 'Y')) for q in (p0, p1)]); k(baut(bj, p0 + V((.008, 0, 0)), (1, 0, 0), .009, 'hex'))
    # spatbor dalam di atas roda belakang
    def busur(R0, th, x0): t = math.radians(th); return (x0, AB.y - math.cos(t) * R0, AB.z + math.sin(t) * R0)
    k(tambal(pl, [[busur(.284, th, 0), busur(.282, th, .040), busur(.262, th, .062)] for th in (18, 45, 75, 105, 125)], 4, 2, sisi=0, luar=(0, -.4, 1), rongga=False))
    # knalpot
    J = lembut([(-.030, .02, .215), (-.045, .06, .172), (-.085, .16, .158), (-.130, .27, .170), (-.158, .355, .205)], 6); k(sapu(B['knal'], J, bulat(.0145, 12))); q0, q1 = V((-.172, .345, .222)), V((-.186, .905, .392)); d = q1 - q0; m = arahkan(d, q0, (1, 0, 0)); L = d.length
    def tampang(a, b, e=.35, n=20): return [(math.copysign(abs(math.cos(t)) ** e, math.cos(t)) * a, math.copysign(abs(math.sin(t)) ** e, math.sin(t)) * b) for t in [2 * math.pi * i / n for i in range(n)]]
    k(loft(B['knal'], [[m @ V((x, y, z)) for x, y in tampang(a, b, .75)] for z, a, b in ((-.02, .016, .016), (.02, .026, .028), (.07, .040, .046), (.14, .047, .056), (.30, .050, .060), (.46, .050, .060), (.52, .049, .058), (.535, .045, .054), (.540, .036, .044))], nu=2))
    k(bubut(B['knal'], [(.015, .535), (.0165, .552), (.0145, .552), (.0135, .50), (0, .50)], 18, m)); k(bubut(B['gelap'], [(.0135, .512), (0, .512)], 14, m))
    SH = [(-.075, .030, .050), (-.02, .045, .061), (.10, .055, .066), (.30, .057, .068), (.47, .056, .066), (.50, .050, .058)]; S = []  # pelindung panas
    for z, a, b in SH: S.append([m @ V((-math.cos(t) * a * 1.02, math.sin(t) * b * 1.02, z)) for t in [math.radians(g) for g in (-62, -38, -14, 14, 38, 62)]])
    k(tambal(pl, S, 4, 2, lu=[1], lv=[1, 4], sisi=1, luar=(-1, 0, 0), tebal=.004, bv=.0016, rongga=False)); mi = m.to_3x3()
    for z in (.06, .40): p = m @ V((-.0585 if z > .1 else -.054, .006, z)); k(baut(kr, p, mi @ V((-1, 0, 0)), .008, 'l')); k(bubut(B['gelap'], [(.0125, 0), (.0125, .0012), (0, .0012)], 18, arahkan(mi @ V((-1, 0, 0)), p - mi @ V((-.0004, 0, 0)))))
    for z in (.18, .23, .28): k(sapu(B['gelap'], [m @ V((-.0590, .030, z)), m @ V((-.0592, -.022, z + .045))], persegi(.006, .0016, .0006, 1), atas=mi @ V((-1, 0, 0))))
    k(sapu(ms, [(-.105, .50, .285), (-.140, .55, .290)], persegi(.010, .014, .003, 1)))
    # standar tengah terlipat, pijakan penumpang
    for s in (1, -1):
        k(pipa(bj, [(s * .080, .20, .175), (s * .092, .32, .150), (s * .110, .43, .145), (s * .135, .462, .140)], .0105, 12, 4)); k(kotak(bj, (s * .118 if s > 0 else -.152, .448, .128), (.152 if s > 0 else s * .118, .476, .134), .002, 1)); k(sapu(ms, lembut([(s * .120, .40, .335), (s * .165, .42, .352), (s * .182, .43, .356)], 3), persegi(.011, .008, .003, 2))); k(sapu(B['karet'], [(s * .182, .43, .356), (s * .195, .432, .356), (s * .262, .440, .356), (s * .268, .441, .356)], sudut_bulat([(-.015, -.008), (.015, -.008), (.013, .009), (-.013, .009)], .004, 2), skala=[.8, 1, .95, .7], atas=(0, 0, 1)))
        for i in range(4): k(kotak(B['karet'], (min(s * (.200 + i * .016), s * (.206 + i * .016)), .420, .364), (max(s * (.200 + i * .016), s * (.206 + i * .016)), .448, .3675), .001, 1))
    k(pipa(bj, [(-.085, .32, .150), (.085, .32, .150)], .008, 10, 0)); k(pegas(bj, (.088, .24, .18), (.10, .36, .165), .0065, .0014, 16))
    k(pipa(bj, [(.045, -.10, .235), (.10, -.08, .215), (.128, -.03, .200)], .011, 10, 3)); k(kotak(bj, (.112, -.040, .172), (.134, .0, .212), .004, 2))
    return O
def pegas(m, a, b, R, r, n, k=9):
    a, b = V(a), V(b); L = (b - a).length; T = arahkan(b - a, a); return sapu(m, [T @ V((math.cos(2 * math.pi * i / k) * R, math.sin(2 * math.pi * i / k) * R, L * i / (n * k))) for i in range(n * k + 1)], bulat(r, 5))
PS = V((.142, -.022, .190))  # poros standar samping
def standar(B):
    bj = B['baja']; O = [sapu(bj, lembut([(.142, -.030, .190), (.146, .02, .186), (.158, .09, .180), (.176, .165, .176)], 5), bulat(.0085, 12)), sapu(bj, [(.170, .150, .176), (.178, .172, .174), (.182, .186, .172)], persegi(.017, .0032, .0015, 2), atas=(0, .15, 1)), sapu(bj, lembut([(.152, .055, .183), (.178, .070, .186), (.196, .072, .190)], 4), bulat(.0052, 9)), bubut(bj, [(0, -.013), (.013, -.013), (.013, .013), (0, .013)], 18, arahkan((1, 0, 0), PS)), baut(bj, PS + V((.013, 0, 0)), (1, 0, 0), .008, 'hex'), pegas(bj, (.150, -.012, .204), (.160, .085, .192), .0058, .0012, 16)]; return O

# ---------------------------------------------------------------- setang
def bilah(s): return [V((s * x, y, z)) for x, y, z in ((.110, -.255, .974), (.172, -.2290, .9850), (.215, -.2078, .9833), (.345, -.1500, .9660))]
def rangka_sakelar(s):
    P = bilah(s); a = (P[2] - P[1]).normalized(); c = P[1].lerp(P[2], .52); n = V((0, .80, .60)); n = (n - a * n.dot(a)).normalized(); u = n.cross(a) if s > 0 else a.cross(n); return c, a, n, u  # u ke atas-depan
def setang(B):
    O = []; k = O.append; h, c, pr = B['s_hitam'], B['s_cat'], B['s_perak']
    # batok: penampang (y, z) menurut x
    L = {0: [(-.262, .905), (-.250, .955), (-.285, .985), (-.385, 1.060), (-.415, 1.064), (-.468, 1.004), (-.500, .948), (-.455, .905), (-.36, .885)], .062: [(-.262, .912), (-.247, .958), (-.282, .988), (-.380, 1.057), (-.411, 1.060), (-.461, 1.002), (-.490, .950), (-.45, .908), (-.36, .890)], .100: [(-.250, .930), (-.234, .965), (-.268, .993), (-.355, 1.040), (-.386, 1.041), (-.430, .996), (-.452, .957), (-.42, .920), (-.34, .905)], .136: [(-.240, .946), (-.221, .969), (-.246, .994), (-.312, 1.016), (-.338, 1.016), (-.372, .990), (-.386, .964), (-.362, .939), (-.30, .928)], .166: [(-.236, .960), (-.212, .972), (-.226, 1.000), (-.262, 1.010), (-.276, 1.009), (-.300, .994), (-.306, .974), (-.292, .958), (-.262, .952)]}
    xs = sorted(L); C = [[(-x, y, z) for y, z in L[x]] for x in xs[::-1]] + [[(x, y, z) for y, z in L[x]] for x in xs[1:]]; R = []
    for cc in C:  # tiap ruas penampang dibagi 2 supaya bevel rapi
        R.append(cc)
    A = _sepanjang(np.array(R, float), 3, ()); bt = loft(h, [list(map(tuple, q)) for q in A], (True, True)); bevel(bt, .0030, 2, 22)
    # lubang panel
    E = V((0, -.100, .075)).normalized(); N = V((0, .6, .8)); pc = V((0, -.335, 1.0225)); mp = M((V((1, 0, 0)), E, N)).transposed().to_4x4(); mp = M.Translation(pc) @ mp; garis = [(-.050, -.047), (.050, -.047), (.084, .008), (.073, .043), (-.073, .043), (-.084, .008)]; besar = lambda f, g=0: [(x * f, y * f + g) for x, y in garis]
    lub = pelat(h, sudut_bulat(garis, .007, 3), .05, .0002, (), mp @ M.Translation((0, 0, .0135)), 1); potong(bt, [lub]); k(bt); O.append(pelat(pr, sudut_bulat(besar(1.075), .008, 3), .0030, .0010, [sudut_bulat(besar(.985), .007, 3)], mp @ M.Translation((0, 0, .0008)), 2)); k(pelat(B['s_mika'], sudut_bulat(besar(1.0), .007, 3), .002, .0002, (), mp @ M.Translation((0, 0, -.0110)), 1))
    lw, lh = .098, .0515; k(pelat(B['s_mika'], persegi(lw / 2 + .0035, lh / 2 + .0035, .003, 3), .0022, .0008, [persegi(lw / 2, lh / 2)], mp @ M.Translation((0, -.0005, -.0092)), 2)); lay = bidang(B['layar'], *[mp @ V((-x * lw / 2, y * lh / 2 - .0005, -.0094)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); K = sudut_bulat(besar(.985), .007, 3); kc = dari('_kc', [mp @ V((x, y, -.0012)) for x, y in K[::-1]], [tuple(range(len(K)))], B['kaca_panel'], [(0, 0)] * len(K), False); k(kc)
    for i, x in enumerate((-.066, -.059, .059, .066)): k(bubut(B['s_ikon'], [(.0026, -.0100), (.0024, -.0094), (0, -.0094)], 12, mp @ M.Translation((x, .016 if i in (0, 3) else .004, 0))))
    for x in (-.024, .024): k(bubut(B['s_ikon'], [(.0062, -.0100), (.0060, -.0060), (.0050, -.0050), (0, -.0048)], 18, mp @ M.Translation((x, -.0375, 0))))
    # tameng kecil hitam mengilap di muka batok dan bingkai cat
    k(tambal(B['s_mika'], [[(0, -.425, 1.0665), (.045, -.422, 1.064), (.082, -.402, 1.052)], [(0, -.478, 1.004), (.040, -.474, 1.003), (.070, -.456, 1.000)], [(0, -.509, .948), (.018, -.507, .947), (.030, -.503, .946)]], 3, 3, sisi=0, luar=(0, -1, .5), tebal=.004)); k(tambal(c, [[(.086, -.404, 1.050), (.112, -.380, 1.036), (.140, -.340, 1.020)], [(.073, -.457, .999), (.106, -.434, .994), (.138, -.378, .990)], [(.032, -.504, .945), (.070, -.496, .944), (.108, -.452, .953)]], 3, 2, luar=(.3, -1, .4), tebal=.004))
    [k(sapu(B['s_kabel'], [mp @ V((x, y, .0021)) for x, y in lembut(P_, 4)], persegi(.0007, .0006), atas=N)) for P_ in ([(-.094, -.030), (-.098, .010), (-.080, .055)], [(.094, -.030), (.098, .010), (.080, .055)])]
    # leher
    k(loft(h, [[(math.cos(t) * a, y + math.sin(t) * b, z) for t in [2 * math.pi * i / 20 for i in range(20)]] for y, z, a, b in ((-.360, .925, .075, .085), (-.352, .895, .062, .066), (-.343, .872, .056, .056), (-.332, .846, .054, .052))], nu=2)); k(baut(B['s_logam'], (.0, -.2585, .930), (0, .97, .25), .0042, 'plus'))
    for s in (1, -1):
        P = bilah(s); k(sapu(B['s_logam'], [P[1].lerp(P[0], .22), P[1], P[2], P[3]], bulat(.0111, 16))); ct, a, n, u = rangka_sakelar(s); T = M((a, u, n)).transposed().to_4x4(); T = M.Translation(ct) @ (T if s > 0 else M((a, u, n)).transposed().to_4x4())
        Z = lambda q: M.Translation(ct) @ M((u * (1 if s > 0 else 1), n, a)).transposed().to_4x4() @ M.Translation((0, 0, q))
        sek = sudut_bulat([(-.0225, -.019), (.0225, -.019), (.0245, .006), (.017, .0225), (-.017, .0225), (-.0245, .006)], .006, 3); k(loft(h, [[Z(q) @ V((x * f, y * f, 0)) for x, y in sek] for q, f in ((-.024, .80), (-.0225, .93), (-.019, 1.), (-.0008, 1.), (-.0002, .985), (.0002, .985), (.0008, 1.), (.017, 1.), (.0205, .93), (.022, .78))]))
        # tombol di muka pengendara: a = keluar, u = atas, n = ke mata
        def di(x, y, z=.0): return M.Translation(ct + a * x + u * y + n * z) @ M(((a if s > 0 else -a), u, n)).transposed().to_4x4()
        if s > 0:
            k(pelat(B['s_mika'], persegi(.0135, .0165, .003, 2), .003, .0008, (), di(.0, .0005, .0222))); k(pelat(B['s_ikon'], persegi(.0052, .0042, .0015, 2), .006, .0012, (), di(.001, .0005, .0255))); k(sapu(B['s_ikon'], [di(-.008, .0115, .0215) @ V((0, 0, 0)), di(-.008, .0115, .0275) @ V((0, 0, 0))], persegi(.0045, .0030, .001, 2))); k(sapu(B['s_ikon'], [di(.0055, .0115, .0215) @ V((0, 0, 0)), di(.0055, .0115, .0272) @ V((0, 0, 0))], persegi(.0062, .0032, .001, 2))); k(bubut(B['s_ikon'], [(.0066, .0215), (.0064, .0262), (.0052, .0272), (0, .0268)], 20, di(.0, -.0122)))
        else:
            k(pelat(B['s_mika'], persegi(.0125, .0165, .003, 2), .003, .0008, (), di(.0, .0005, .0222))); k(sapu(B['s_ikon'], [di(.0, .0100, .0215) @ V((0, 0, 0)), di(.0, .0100, .0272) @ V((0, 0, 0))], persegi(.0072, .0034, .001, 2)))
        k([baut(B['s_logam'], ct + a * x - u * .012 - n * .0185, -n, .0026, 'plus') for x in (-.012, .012)])
        # dudukan tuas
        pv = V((s * .180, -.2640, .9815)); k(sapu(h, [P[1].lerp(P[2], .15) + V((0, -.004, -.002)), V((s * .180, -.245, .982)), pv], sudut_bulat([(-.014, -.010), (.014, -.010), (.014, .010), (-.014, .010)], .004, 2), skala=[1.1, 1, .85], atas=(0, 0, 1))); k(baut(B['s_logam'], pv + V((0, 0, .0085)), (0, 0, 1), .0046, 'l'))
        # tangkai spion
        J = lembut([(s * .166, -.243, 1.000), (s * .168, -.246, 1.030), (s * .178, -.252, 1.075), (s * .214, -.264, 1.128), (s * .262, -.276, 1.156), (s * .290, -.284, 1.164)], 5); k(sapu(B['s_hitam'], J, bulat(.0046, 10))); k(sapu(B['s_kabel'], [(s * .166, -.243, .992), (s * .166, -.243, 1.008), (s * .1665, -.2436, 1.020)], bulat(.0105, 12), skala=[1.1, 1, .62])); k(baut(B['s_logam'], V((s * .1665, -.2438, 1.019)), (0, 0, 1), .0068, 'hex')); k(sp_kepala(B, s))
    # minyak rem kanan dengan kaca intip, selang dan kabel
    q = V((-.146, -.272, .990)); k(kotak(B['s_hitam'], q + V((-.030, -.018, -.012)), q + V((.022, .016, .018)), .004, 3)); k(kotak(B['s_hitam'], q + V((-.032, -.020, .018)), q + V((.024, .018, .023)), .002, 2)); k([baut(B['s_logam'], q + V((x, 0, .023)), (0, 0, 1), .0030, 'plus') for x in (-.024, .016)]); k(bubut(B['s_mika'], [(.0075, 0), (.0070, .0016), (.0055, .0008), (0, .0008)], 20, arahkan((0, 1, .1), q + V((-.004, .0155, .002)))))
    k(pipa(B['s_kabel'], [q + V((.018, -.012, 0)), (-.105, -.330, .985), (-.120, -.43, .92), (-.09, -.46, .86), (-.075, -.52, .62), (-.070, -.575, .45), (-.060, -.600, .36)], .0045, 8, 6)); k(pipa(B['s_kabel'], [(.180, -.262, .978), (.150, -.310, .968), (.120, -.40, .925), (.08, -.44, .86)], .0036, 8, 5)); k(pipa(B['s_kabel'], [(-.170, -.245, .966), (-.150, -.300, .950), (-.110, -.40, .915), (-.07, -.42, .86)], .0036, 8, 5)); k(pipa(B['s_kabel'], [(.176, -.236, .968), (.140, -.285, .950), (.10, -.36, .915)], .0048, 8, 4))
    return O, lay
def bingkai_spion(s):
    """Matriks bidang kaca: x = kanan pengendara, y = atas, z = ke pengendara."""
    c = V((s * .335, -.262, 1.170)); n = V((-s * .30, .945, .115)).normalized(); r = (-n).cross(V((0, 0, 1))).normalized(); u = n.cross(r).normalized(); return M.Translation(c) @ M((r, u, n)).transposed().to_4x4()
def garis_spion(s): P = [(-.074, .004), (-.060, -.030), (-.038, -.041), (.040, -.038), (.066, -.016), (.060, .024), (.022, .042), (-.050, .038)]; return P if s < 0 else [(-x, y) for x, y in P][::-1]
# garis dilihat pengendara: untuk spion kiri (s > 0) sisi luar ada di kiri pandangan
def sp_kepala(B, s):
    m = bingkai_spion(s); K = sudut_bulat(garis_spion(-s), .012, 4); f = lambda g, z, dy=0: [m @ V((x * g, y * g + dy, z)) for x, y in K]; return [loft(B['s_hitam'], [f(.955, -.0005), f(1.03, .0035), f(1.075, .001), f(1.085, -.006), f(1.03, -.016), f(.84, -.030, .002), f(.52, -.040, .004), f(.20, -.044, .005)], (False, True), 1), loft(B['s_hitam'], [f(.955, -.0005), f(.955, -.004)], (False, False))]
def kaca_spion(B, s):
    m = bingkai_spion(s); K = sudut_bulat([(x * .957, y * .957) for x, y in garis_spion(-s)], .0115, 4); x0, x1 = min(p[0] for p in K), max(p[0] for p in K); y0, y1 = min(p[1] for p in K), max(p[1] for p in K); return dari('_sp', [m @ V((x, y, -.0010)) for x, y in K], [tuple(range(len(K)))], B['spion'], [((x - x0) / (x1 - x0), (y - y0) / (y1 - y0)) for x, y in K], False)
def tuas(B, s):
    P = lembut([(s * .176, -.262, .9815), (s * .196, -.276, .980), (s * .225, -.280, .977), (s * .270, -.262, .969), (s * .315, -.240, .961), (s * .345, -.222, .956)], 5); n = len(P); O = [sapu(B['s_tuas'], P, sudut_bulat([(-.0075, -.0045), (.0075, -.0045), (.0075, .0045), (-.0075, .0045)], .003, 2), skala=[(1.3, 1.1) if i < 3 else (1. - .25 * i / n, 1.) for i in range(n)], atas=(0, 0, 1))]; b = V(P[-1]); r = .0078; O.append(bubut(B['s_tuas'], [(math.sin(math.pi * i / 8) * r, -math.cos(math.pi * i / 8) * r) for i in range(9)], 14, M.Translation(b))); return O
def grip(B, s):
    P = bilah(s); a, b = P[2] + (P[3] - P[2]) * .02, P[3]; L = (b - a).length; m = arahkan(b - a, a); pr = [(.0115, .0), (.0215, .0), (.0215, .0030), (.0170, .0045)]; n = 17
    for i in range(n): z = .008 + (L - .020) * i / n; q = (L - .020) / n; pr += [(.0166, z), (.0174, z + q * .12), (.0174, z + q * .80), (.0166, z + q * .90)]
    pr += [(.0168, L - .010), (.0182, L - .008), (.0182, L - .001), (.0170, L)]; O = [bubut(B['s_gagang'], pr, 18, m), bubut(B['s_logam'], [(.0165, L), (.0178, L + .001), (.0178, L + .012), (.0150, L + .016), (.0062, L + .016), (.0055, L + .012), (0, L + .012)], 22, m)]
    for i in range(6): t = 2 * math.pi * i / 6; O.append(sapu(B['s_gagang'], [m @ V((math.cos(t) * .0171, math.sin(t) * .0171, z)) for z in (.020, L - .022)], persegi(.0022, .0011, .0004, 1), atas=m.to_3x3() @ V((math.cos(t), math.sin(t), 0))))
    return O
def starter(B):
    ct, a, n, u = rangka_sakelar(-1); m = M.Translation(ct - u * .0085) @ M((-a, u, n)).transposed().to_4x4(); return [bubut(B['s_merah'], [(.0078, .0215), (.0078, .0270), (.0070, .0281), (.0055, .0277), (0, .0274)], 24, m), ], m
def kunci(B):
    kn = V((-.108, -.313, .815)); ar = V((-.12, .93, .35)).normalized(); m = arahkan(ar, kn); s = B['s_kunci']; tg = m @ M.Rotation(math.radians(20), 4, 'Z') @ M.Rotation(math.pi / 2, 4, 'X'); O = [kotak(s, (-.0035, -.0009, .0), (.0035, .0009, .012), .0004, 1, m @ M.Rotation(math.radians(20), 4, 'Z')), pelat(B['s_hitam'], sudut_bulat([(-.0085, .011), (.0085, .011), (.0125, .018), (.0120, .036), (.006, .041), (-.006, .041), (-.0120, .036), (-.0125, .018)], .003, 3), .0085, .0022, [bulat(.0030, 12)[::1] and [(x, y + .0345) for x, y in bulat(.0026, 12)]], tg, 3)]
    c = tg @ V((0, .0345, 0)); O.append(cincin(s, .0115, .0009, 28, 6, M.Translation(c + V((0, .004, -.0105))) @ M.Rotation(math.pi / 2, 4, 'Y') @ M.Rotation(.35, 4, 'X'))); O.append(pelat(B['s_tag'], sudut_bulat([(-.011, 0), (.011, 0), (.011, -.040), (-.011, -.040)], .004, 3), .0022, .0007, [[(x, y - .0045) for x, y in bulat(.0022, 10)]], M.Translation(c + V((.001, .008, -.0180))) @ M.Rotation(.12, 4, 'Y') @ M.Rotation(math.pi / 2 - .15, 4, 'X') @ M.Rotation(math.pi, 4, 'Y'))); return O, m
def garpu(B):
    """Garpu depan, spatbor, kaliper: ikut berputar dengan setang."""
    O = []; k = O.append; ms, kr, al, pl = B['mesin'], B['krom'], B['alum'], B['plastik']; c = B['cat']; d = SK.normalized()
    for s in (1, -1):
        p = V((s * .078, AD.y, AD.z)); m = arahkan(d, p); k(bubut(ms, [(0, -.032), (.014, -.032), (.019, -.026), (.0205, .0), (.0205, .215), (.0225, .222), (.0225, .240), (.0190, .243), (.0145, .243)], 20, m)); k(bubut(kr, [(.0132, .23), (.0132, .50)], 16, m)); k(baut(B['baja'], p + V((s * .018, 0, 0)), (s, 0, 0), .009, 'hex')); k(kotak(ms, (min(s * .060, s * .096), AD.y - .018, AD.z - .018), (max(s * .060, s * .096), AD.y + .018, AD.z + .018), .007, 2)); k(kotak(B['merah_r'], (min(s * .096, s * .101), AD.y + .022, AD.z + .090), (max(s * .096, s * .101), AD.y + .046, AD.z + .130), .002, 2)) if False else None
    k(bubut(B['baja'], [(.008, -.09), (.008, .09)], 12, M.Translation(AD) @ M.Rotation(math.pi / 2, 4, 'Y'))); t = AD + d * .47; k(kotak(ms, t + V((-.098, -.022, -.02)), t + V((.098, .030, .016)), .012, 3)); k(bubut(ms, [(.026, 0), (.026, .20)], 18, arahkan(d, SP + d * .42)))
    # kaliper kiri di belakang garpu
    q = AD + V((.046, .070, .036)); k(kotak(al, q + V((-.024, -.020, -.040)), q + V((.030, .026, .042)), .010, 3)); k(kotak(ms, q + V((.028, -.014, -.030)), q + V((.036, .018, .030)), .004, 2)); k([baut(B['baja'], q + V((.034, 0, z)), (1, 0, 0), .006, 'l') for z in (-.024, .024)]); k(pipa(B['karet'], [(-.060, -.600, .36), (.0, -.575, .345), (.045, -.560, .325), (.055, -.566, .305)], .0045, 8, 5)); k(kotak(ms, (.050, -.640, .215), (.066, -.560, .245), .005, 1))
    # spatbor
    def b(R, th, x): t = math.radians(th); return (x, AD.y - math.cos(t) * R, AD.z + math.sin(t) * R)
    G_ = [[b(.306, 27, 0), b(.302, 28, .014), b(.292, 29, .023)], [b(.299, 37, 0), b(.294, 38, .031), b(.272, 39, .048)], [b(.296, 52, 0), b(.291, 52, .036), b(.262, 53, .058)], [b(.290, 74, 0), b(.285, 74, .040), b(.246, 73, .064)], [b(.287, 98, 0), b(.282, 98, .042), b(.226, 94, .068)], [b(.285, 122, 0), b(.280, 122, .042), b(.236, 120, .066)], [b(.284, 146, 0), b(.279, 146, .040), b(.252, 145, .060)]]
    k(tambal(c, G_, 3, 2, lv=[1], sisi=0, luar=(0, -.3, 1), tebal=.003, rongga=False)); W = [[b(.264, 58, .0600), b(.236, 60, .0640), b(.196, 66, .0660)], [b(.250, 72, .0655), b(.215, 74, .0690), b(.165, 78, .0700)], [b(.232, 90, .0690), b(.200, 90, .0720), b(.150, 88, .0720)], [b(.232, 108, .0690), b(.210, 106, .0710), b(.180, 102, .0720)]]
    k(tambal(c, W, 3, 2, luar=(1, 0, 0), tebal=.003, rongga=False)); k([baut(kr, b(.225, a, s * .0720), (s, 0, 0), .005, 'l') for a in (78, 100) for s in (1, -1)]); return O
def tutup_atas(B, dalam):
    O = []; k = O.append; h = B['hitam']; A = [(0, -.445, .919), (.050, -.445, .911), (.104, -.445, .902), (.153, -.440, .882), (.206, -.405, .832)]; k(tambal(h, [A, [(0, -.37, .915), (.05, -.372, .911), (.102, -.39, .901), (.152, -.41, .885), (.204, -.396, .838)], dalam[0]], 3, 2, sisi=0, luar=(0, 0, 1)))
    k(tambal(h, [[(.150, -.578, .697), (.184, -.480, .748), (.192, -.392, .801)], [(.168, -.520, .740), (.196, -.445, .774), (.206, -.372, .812)]], 1, 3, luar=(1, 0, -.3), tebal=.002)); return O
def ringan(L, q, sudut=0):
    """Kurangi segitiga bagian yang jauh dari mata pengendara."""
    for o in rata([L]):
        n = hitung(o)
        if n > 60: modif(o, 'DECIMATE', decimate_type='COLLAPSE', ratio=q if n > 200 else (1 + q) / 2, use_collapse_triangulate=True)
    return L
def vario():
    mulai(); B = bh(); s = dict(atlas='setang'); B['cat_pegas'] = cat('v_pegas', (.030, .030, .030), .4, atlas='rangka', gores=.4, karat=.25, debu=.4, kotor=.6, ao=.012); B['knal'] = cat('v_knal', (.030, .029, .028), .55, .4, atlas='rangka', gores=.5, w_gores=(.2, .19, .18), karat=.42, debu=.45, kotor=.6, ao=.03, lumpur=(.05, .36, .7))
    ct, a, n, u = rangka_sakelar(-1); ps = ct - u * .0085 + n * .0276; B['s_merah'] = cat('v_s_merah2', (.36, .016, .010), .38, s=.4, gores=.4, sidik=.5, ao=.004, debu=.2, kotor=.5, dekal=[dict(f=G + 'ikon_start.png', di=tuple(ps), u=-a, v=u, uk=(.0115, .0115), dalam=.004)], atlas='setang')
    cl, al, nl, ul = rangka_sakelar(1); B['s_ikon'] = cat('v_s_ikon2', (.034, .034, .035), .45, s=.4, gores=.3, sidik=.5, aus=.3, w_aus=(.10, .10, .10), aus_r=.0006, ao=.003, debu=.25, kotor=.5, dekal=[dict(f=G + 'ikon_klakson.png', di=tuple(cl - ul * .0122 + nl * .027), u=al, v=ul, uk=(.0100, .0100), dalam=.004), dict(f=G + 'ikon_sein.png', di=tuple(cl + ul * .0005 + nl * .0285), u=al, v=ul, uk=(.0085, .0085), dalam=.003), dict(f=G + 'ikon_jauh.png', di=tuple(cl + ul * .0115 + al * .0055 + nl * .0272), u=al, v=ul, uk=(.0070, .0070), dalam=.003)], atlas='setang')
    B['s_tag'] = cat('v_s_tag', (.10, .16, .30), .45, s=.25, gores=.6, sidik=.6, ao=.003, debu=.15, kotor=.6, aus=.6, w_aus=(.35, .38, .42), aus_r=.0006, atlas='setang', dekal=[])
    b = Benda('vario'); O, dl = bodi(B); badan = [O, ringan(bodi2(B), .62), tutup_atas(B, dl), ringan(jok(B), .75), ringan(mesin(B), .42)]; st, lay = setang(B); X = V((1, 0, 0)); Rk = M((X, SK.cross(X).normalized(), SK.normalized())).transposed()  # Z Blender = Y Godot = sumbu kemudi
    b.simpul('badan', badan); b.simpul('setang', [ringan(st, .82), ringan(garpu(B), .60), ringan(grip(B, 1), .75)], SP + SK * ((.95 - SP.z) / SK.z), 'badan', Rk); b.simpul('roda_depan', ringan(roda(B, AD, .250, .090, True), .66), AD, 'setang'); b.simpul('roda_belakang', ringan(roda(B, AB, .2575, .102, False), .72), AB, 'badan')
    for nm, s in (('kiri', 1), ('kanan', -1)): m = bingkai_spion(s); b.simpul('kaca_spion_' + nm, kaca_spion(B, s), m.translation, 'setang', (m.to_3x3() @ M.Rotation(-math.pi / 2, 3, 'X'))); b.simpul('tuas_rem_' + nm, tuas(B, s), (s * .180, -.2640, .9815), 'setang')
    c = sum((v.co for v in lay.data.vertices), V((0, 0, 0))) / 4; b.simpul('layar_panel', lay, c, 'setang'); ku, mk = kunci(B); b.simpul('kunci', ku, mk.translation, 'badan', mk.to_3x3()); sr, ms = starter(B); b.simpul('tombol_starter', sr, ms @ V((0, 0, .0275)), 'setang', ms.to_3x3())
    P = bilah(-1); g = (P[3] - P[2]).normalized(); z = V((0, 0, 1)); y = z.cross(-g).normalized(); b.simpul('grip_kanan', ringan(grip(B, -1), .75), P[2], 'setang', M((-g, y, (-g).cross(y))).transposed()); b.simpul('standar', ringan(standar(B), .6), PS, 'badan')
    b.titik('mata_pengendara', (0, .10, 1.28), 'badan'); b.titik('lampu', (0, -.745, .640), 'badan'); b.titik('boncengan', (0, .58, .845), 'badan')
    for nm, s in (('kiri', 1), ('kanan', -1)): P = bilah(s); g = (P[3] - P[2]).normalized(); x = g if s > 0 else -g; y = z.cross(x).normalized(); b.titik('tangan_' + nm, P[2].lerp(P[3], .48), 'setang', M((x, y, x.cross(y))).transposed())
    return b, dict(atlas={'badan': 2048, 'rangka': 2048, 'setang': 2048}, ao=.10, sela=.0025, sampel=10), 1.
if __name__ == '__main__':
    for n in [a for a in ARG if a in globals()]:
        b, k, s = globals()[n]()
        if LIHAT:
            g = bpy.context.evaluated_depsgraph_get(); t = {n: hitung(d['o']) for n, d in b.S.items()}; print('CATAT segitiga', sum(t.values()), t); S = [((-2.7, -1.6, 1.15), (0, .05, .52), 50), ((2.6, -1.9, 1.1), (0, .05, .52), 50), ((-3.4, .02, .75), (0, .02, .55), 50), ((1.4, 2.7, 1.3), (0, .15, .52), 50), ((0, .10, 1.28), (0, -.36, 1.00), 20), ((0, -3.2, .85), (0, 0, .62), 55)]; tinjau('v', [S[int(i)] for i in (next((a[1:] for a in ARG if a[0] == 's' and a[1:].isdigit()), '012345'))], 1100, 850, 32, lempung='lempung' in ARG)
        else: b.selesai(**k)
