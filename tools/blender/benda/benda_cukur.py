import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bahan import *
def helai(m, P, r, k=4): return sapu(m, lembut(P, k), bulat(r, 4), skala=lambda t: (.45 + .55 * math.sin(math.pi * min(1, .12 + t * .8)) ** .5,) * 2)
def bahan_rambut(n='rambut'): return cat(n, (.012, .010, .010), .32, s=.1, gores=0, sidik=0, debu=.02, kotor=.1, ao=.004)
def sisir():
    """Sisir kayu tua: punggung melengkung, gigi patah dua, rambut basah melilit."""
    mulai(); b = Benda('sisir'); r = random.Random(5); W, T = .152, .0042
    k = kayu('kayu', (.34, .17, .07), (.15, .065, .025), 'x', 120., .28, .06, gores=.7, w_gores=(.48, .30, .15), sidik=.5, aus=.7, w_aus=(.52, .33, .17), aus_r=.0009, kotor=.8, ao=.004)
    U = [(-W / 2, 0)] + [(-W / 2 + W * i / 24, 0) for i in range(1, 24)] + [(W / 2, 0)] + [(W / 2 * math.cos(math.pi * i / 22) * (1 if 1 else 1), .010 + .015 * math.sin(math.pi * i / 22) ** .7) for i in range(0, 23)]
    O = [pelat(k, U, T, .0011, (), None, 2)]; n = 40
    for i in range(n):
        x = -W / 2 + .004 + (W - .008) * i / (n - 1); L = .031 - .004 * abs(2 * i / (n - 1) - 1) ** 3; w = .0021 if i in (0, n - 1) else .00095
        if i in (11, 27, 28): L *= r.uniform(.25, .55)
        O.append(sapu(k, [(x, .002, 0), (x, -L * .6, 0), (x + r.uniform(-.0003, .0003), -L * .93, 0), (x, -L, 0)], persegi(w, T * .40, .0003, 1), skala=lambda t: (1 - .30 * t - .35 * max(0, t - .92) / .08,) * 2))
    h = bahan_rambut()
    for i in range(26):
        x = r.uniform(-.05, .055); P = [(x + r.uniform(-.012, .012), -.010 - .004 * math.sin(j * 1.3), .0032 * (1 if j % 2 else -1)) if j < 5 else None for j in range(5)]
        P = [(x + j * r.uniform(.0025, .0055), r.uniform(-.018, -.006), .0030 * (1 if j % 2 else -1)) for j in range(r.randint(4, 8))]; e = P[-1]; a = r.uniform(-.7, .7); L = r.uniform(.03, .11); P += [(e[0] + math.sin(a) * L * t + r.uniform(-.003, .003), e[1] - L * t, e[2] * (1 - t) + .006 * math.sin(t * 5 + i)) for t in (.3, .6, 1)]; O.append(helai(h, P, .00042))
    b.simpul('sisir', O); return b, dict(atlas=1024, ao=.01, sampel=24), .12
def ikat_rambut():
    """Seikat rambut basah, dililit benang merah."""
    mulai(); b = Benda('ikat_rambut'); r = random.Random(9); h = bahan_rambut(); O = []
    for i in range(96):
        a = r.uniform(0, 2 * math.pi); q = r.random() ** .5 * .0062; P = []
        for j in range(9):
            t = j / 8; lb = 1 + 1.5 * abs(t - .42) ** 1.3 * 1.8; s = a + t * 1.6; mx = .010 * math.sin(t * 2.6) ; P.append((mx + math.cos(s) * q * lb, -.058 + .125 * t * (1 + (r.random() - .5) * .10), math.sin(s) * q * lb * .8 + .004 * math.sin(t * 3)))
        O.append(helai(h, P, .00055, 3))
    m = cat('benang', (.45, .025, .02), .85, s=.1, gores=0, sidik=0, debu=.05, kotor=.4, ao=.002, tonjol=lambda p: p.kali(p.derau(2600., 2), .25)); y = -.058 + .125 * .42; cx = .010 * math.sin(.42 * 2.6)
    O.append(sapu(m, [(cx + math.cos(t) * .0074, y + .0016 * math.sin(t * .37) + (t - 26) * .00016, math.sin(t) * .0064 + .003) for t in [i * .30 for i in range(174)]], bulat(.00075, 6)))
    for s in (-1, 1): O.append(helai(m, [(cx + .004 * s, y, .0092), (cx + .010 * s, y + .004, .012), (cx + .017 * s, y - .006, .010), (cx + .020 * s, y - .022, .007), (cx + .018 * s, y - .036, .008)], .0007, 5))
    b.simpul('ikat', O); return b, dict(atlas=1024, ao=.006, sampel=24), .10
def rambut_lantai():
    """Potongan rambut panjang yang basah, menggulung di lantai."""
    mulai(); b = Benda('rambut_lantai'); r = random.Random(21); h = bahan_rambut(); O = []
    for i in range(30):  # ikal: beberapa helai mengikuti satu alur
        a = r.uniform(0, 2 * math.pi); R = r.random() ** .8 * .13; x, y = math.cos(a) * R, math.sin(a) * R * .8; d = a + r.choice((-1, 1)) * r.uniform(1.1, 1.9); A = []; k = r.uniform(-.42, .42); z = .001 + r.random() * .014 * (1 - R / .15)
        for j in range(r.randint(7, 12)): A.append((x, y, d)); d += k + r.uniform(-.25, .25); x += math.cos(d) * .032; y += math.sin(d) * .032
        for q in range(9):
            s0 = r.uniform(-.006, .006); f = r.uniform(-1, 1) * .012; P = []; h0 = z + r.random() * .004
            for j, (x, y, d) in enumerate(A[:len(A) - r.randint(0, 2)]): t = j / len(A); o = s0 * (1 - .5 * math.sin(math.pi * t)) + f * max(0, t - .6) ** 1.5 * 3 + r.uniform(-.0012, .0012); P.append((x - math.sin(d) * o, y + math.cos(d) * o, h0 * (.6 + .4 * math.sin(j * .9 + i)) + .0006))
            O.append(sapu(h, lembut(P, 2), bulat(r.uniform(.00035, .0006), 3), skala=lambda t: (1 - .6 * t,) * 2))
    b.simpul('rambut', O); return b, dict(atlas=1024, ao=.01, sampel=16), .30
if __name__ == '__main__':
    for n in [a for a in ARG if a in globals()]:
        b, k, s = globals()[n]()
        if LIHAT: tinjau(n, [((.3 * s, -.9 * s, 1.7 * s), (0, 0, 0), 50), ((-1.0 * s, -1.2 * s, .8 * s), (0, 0, 0), 60)], skala=s)
        else: b.selesai(**k)
