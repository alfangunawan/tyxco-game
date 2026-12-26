# Lima pose menurut acuan pemilik (docs/monster/acuan-pose). Muka ke -Y, kiri badan +X.
POSE = {
 'biasa': dict(pinggul=((0, .10, .925), (14, -3, 8)), punggung=((9, -4, -2), (11, -5, -4), (13, -5, -5)), kepala=((.06, -1, -.10), (-.20, -.15, 1)),
    lengan=dict(L=dict(bahu=(-6, 14), atas=(.20, -.16, -1), bawah=(.10, -.36, -1), tangan=(.02, -.22, -1), telapak=(-.9, .35, .1), jari=(18, 26, 18, 5)),
                R=dict(bahu=(12, -16), atas=(-.42, .42, -.72), bawah=(.12, .02, -1), tangan=(.05, -.05, -1), telapak=(.8, .4, .1), jari=(22, 34, 24, 4))),
    kaki=dict(R=dict(bola=(-.085, -.33, .018), arah=-8), L=dict(bola=(.10, .13, .018), arah=10, jinjit=38)),
    kamera=((.05, -4.9, 1.05), (.0, 0, .90), 66), ukuran=(960, 1080), pintu=.22),
 'melihatmu': dict(pinggul=((0, 0, .965), (2, 4, -22)), punggung=((3, -3, 0), (5, -3, 3), (8, -2, 5)), kepala=((-.12, -.92, -.34), (.30, -.42, 1)), mulut=.72, tutup=-1,
    lengan=dict(L=dict(bahu=(-13, 10), atas=(.20, .02, -1), bawah=(.10, -.20, -1), tangan=(.04, -.12, -1), telapak=(-.8, .5, .1), jari=(14, 22, 16, 6)),
                R=dict(bahu=(-13, 8), atas=(-.22, .10, -1), bawah=(-.14, -.14, -1), tangan=(-.06, -.18, -1), telapak=(.75, .6, 0), jari=(20, 30, 22, 5))),
    kaki=dict(L=dict(bola=(.12, -.15, .018), arah=14), R=dict(bola=(-.13, -.10, .018), arah=-34)),
    kamera=((.15, -4.9, 1.05), (.0, 0, .93), 66), ukuran=(960, 1080)),
 'menyisir': dict(pinggul=((0, .02, .845), (18, 2, 4)), punggung=((9, 2, 2), (11, 2, 2), (12, 0, 2)), kepala=((.30, -1, -.06), (.05, -.10, 1)),
    lengan=dict(L=dict(bahu=(4, -10), atas=(.26, .42, -.85), bawah=(.10, .34, -.95), tangan=(.12, .10, -1), telapak=(-.35, .9, .1), jari=(-6, 34, 26, 11)),
                R=dict(bahu=(0, 22), atas=(-.10, -.34, -.94), bawah=(-.04, -.10, -1), tangan=(0, -.22, -1), telapak=(.5, .8, .2), jari=(4, 40, 30, 9))),
    kaki=dict(L=dict(bola=(.075, -.40, .018), arah=6), R=dict(bola=(-.075, .60, .020), arah=-16, jinjit=58)),
    kamera=((4.3, -2.2, 1.0), (0, .06, .88), 66), ukuran=(1200, 1080)),
 'mengejar': dict(pinggul=((0, .12, .545), (36, -4, 14)), punggung=((16, -2, 5), (16, 0, 7), (12, 0, 7)), kepala=((.78, -.86, -.04), (-.22, -.42, 1)), angin=(-.35, 1.65, .80),
    lengan=dict(L=dict(bahu=(16, -18), atas=(.58, .66, .16), bawah=(.36, .74, -.36), tangan=(.26, .46, -.80), telapak=(-.55, -.45, -.45), jari=(-12, 36, 30, 13)),
                R=dict(bahu=(6, 26), atas=(-.40, -.86, -.10), bawah=(.04, -.50, -.86), tangan=(.05, -.84, -.50), telapak=(.10, .50, -.85), jari=(-14, 46, 38, 13))),
    kaki=dict(R=dict(bola=(-.11, -.53, .018), arah=-6), L=dict(bola=(.11, .78, .020), arah=10, jinjit=64, lutut=(.1, -.6, -1))),
    kamera=((3.45, -3.4, .92), (-.02, .06, .60), 64), ukuran=(1040, 860)),
 'mengintip': dict(pinggul=((0, .42, .53), (104, 0, 0)), punggung=((18, 0, 3), (14, -3, 4), (4, -4, 6)), kepala=((-.72, -.68, .08), (.42, -.50, .62)), sibak=1.25, leher=(-.05, -.98, -.02), rebah=1,
    lengan=dict(R=dict(bahu=(18, -8), tapak=(-.40, -.02, .036), siku=(-.75, .55, 1), atas=0, bawah=0, tangan=(-.45, -.85, -.10), telapak=(0, 0, -1), jari=((8, 6, 4, 0), (-20, 30, 26, 14), (-20, 30, 26, 14), (-20, 30, 26, 14), (-20, 30, 26, 14))),
                L=dict(bahu=(10, 10), tapak=(.36, -.38, .036), siku=(.8, .4, 1), atas=0, bawah=0, tangan=(.25, -1, -.10), telapak=(0, 0, -1), jari=((8, 6, 4, 0), (-20, 28, 24, 12), (-20, 28, 24, 12), (-20, 28, 24, 12), (-20, 28, 24, 12)))),
    kaki=dict(R=dict(tumit=(-.17, .90, .029), arah=-8, jinjit=158, jari=0, lutut=(-.25, -1, -.8)), L=dict(tumit=(.12, 1.02, .029), arah=6, jinjit=158, jari=0, lutut=(.15, -1, -.8))),
    kamera=((-3.4, -3.5, .70), (.06, -.04, .47), 74), ukuran=(1040, 860), geser_ranjang=-.13, ranjang=1)}

import copy; KL = copy.deepcopy(POSE['mengintip']); KL.pop('ranjang'); KL.update(kolong=-.13, punggung=((22, 0, 0), (20, 0, 0), (8, 0, 0)), kepala=((.05, -1, .10), (.55, .10, .80)), leher=(.04, -.95, -.28), kamera=((.05, -1.16, .14), (.02, -.10, .155), 25), jauh=3.2, energi=165, eks=.30, ukuran=(1040, 860), rentang=62, rambut=.85); KL['lengan']['L'].update(tapak=(.21, -.50, .036), siku=(1, .6, .8), tangan=(-.22, -1, -.08)); KL['lengan']['R'].update(tapak=(-.44, -.10, .036)); POSE['kolong'] = KL
# Pose ikat: semua tulang lurus, dipakai ringkas.py untuk membuat dan memanggang model ringan.
POSE['ikat'] = dict(ikat=1, pinggul=((0, 0, 0), (0, 0, 0)), sibak=1.1, rambut=1., kabel=.92)
