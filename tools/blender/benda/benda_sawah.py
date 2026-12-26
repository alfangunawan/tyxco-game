import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bahan import *; from benda_makan import ns; from benda_lain import anyam
def orang_sawah():
    """Orang-orangan sawah: bambu bersilang, kemeja lapuk yang disimulasikan jatuh, kepala karung, caping."""
    mulai(); b = Benda('orang_sawah'); c = bpy.context.scene; st = dict(debu=.35, kotor=.8, w_kotor=(.040, .032, .020), ao=.05); m0 = bpy.data.materials.new('_x'); r = random.Random(11); LB = 1.40  # tinggi bambu lintang
    bb = cat('bambu', (.24, .185, .085), .5, s=.7, lumpur=(.05, .55, .8), warna2=((.13, .115, .06), 3.), gores=.6, sidik=0, **st)
    def bambu(a, z, R):
        a, z = V(a), V(z); L = (z - a).length; n = max(2, int(L / .26)); U = sorted({min(n, max(0, i + d)) for i in range(n + 1) for d in (-.05, 0, .05)}); return sapu(bb, [a.lerp(z, i / n) for i in U], bulat(1, 9), skala=[R * (1.13 if abs(i - round(i)) < .01 else 1.) * (1 - .12 * i / n) for i in U])
    tg = bambu((0, .035, -.45), (.012, .03, 1.62), .021); ln = bambu((-.80, 0, LB - .035), (.79, 0, LB + .03), .017); tali = cat('tali', (.20, .155, .09), .9, s=.3, gores=0, sidik=0, tonjol=lambda p: p.kali(p.mat('SINE', p.kali(p.jumlah(p.pisah(p.pos)[0], p.pisah(p.pos)[2]), 900.)), .5), **st)
    O = [tg, ln]
    for q in (-1, 1): O.append(sapu(tali, [(math.cos(t) * .030 * q, .016 + math.sin(t) * .036, LB + math.sin(t + q * .8) * .030 + t * .0008) for t in [2 * PI * i / 14 for i in range(50)]], bulat(.0036, 6)))
    # kemeja: jala tertutup, dipotong, lalu dijatuhkan di atas bambu
    n = 48; EL = lambda w, d, z: [(math.copysign(abs(math.cos(t)) ** .8, math.cos(t)) * w, math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * d + .008, z) for t in [2 * PI * i / n for i in range(n)]]
    bd = loft(m0, [EL(*q) for q in ((.285, .150, .56), (.275, .145, .72), (.262, .135, .95), (.255, .125, 1.16), (.250, .105, 1.30), (.215, .080, 1.395), (.125, .072, 1.445), (.088, .068, 1.475), (.080, .066, 1.52))], (True, True), 2); L = [bd]
    for q in (-1, 1): L.append(sapu(m0, lembut([(q * .15, .004, LB - .03), (q * .30, .004, LB - .045), (q * .50, .004, LB - .05), (q * .75, .004, LB - .05)], 6), bulat(1, 24), skala=lambda t: (float(np.interp(t, [0, .4, 1], [.090, .088, .076])),) * 2))
    o = gabung(L, '_kemeja'); modif(o, 'REMESH', mode='VOXEL', voxel_size=.0125, use_smooth_shade=True); modif(o, 'SMOOTH', factor=.5, iterations=4); bm = bmesh.new(); bm.from_mesh(o.data)
    def buang(f):
        p = f.calc_center_median(); x, y, z = p
        if z > 1.50: return True
        if abs(x) < .32 and z < .66 + .085 * ns(x * 1. + (3 if y > 0 else 0), y * .3, 0, 9, 3) + .05 * ns(x, y, 5, 34, 2): return True
        if abs(x) > .67 + .030 * ns(y, z, x > 0, 24, 3): return True
        if y < 0 and abs(x - .004) < .011 * (1.32 - z) * 7 and z < 1.20: return True  # bagian depan terbuka, kancing tinggal di atas
        return ns(x + 7, y * .4, z, 11, 3) > .60
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if buang(f)], context='FACES'); sisa = set(bm.verts); besar = []
    while sisa:  # hanya potongan terbesar
        T = [sisa.pop()]; k = list(T)
        while T:
            for e in T.pop().link_edges:
                for v in e.verts:
                    if v in sisa: sisa.remove(v); T.append(v); k.append(v)
        besar.append(k)
    besar.sort(key=len); bmesh.ops.delete(bm, geom=[v for k in besar[:-1] for v in k], context='VERTS'); u = bm.loops.layers.uv.get('UV') or bm.loops.layers.uv.new('UV')
    for f in bm.faces:
        g = 0 if f.calc_center_median().y < .008 else 3
        for l in f.loops: l[u].uv = (l.vert.co.x + g, l.vert.co.z)
    bm.to_mesh(o.data); bm.free(); print('CATAT kemeja', len(o.data.polygons)); gp = o.vertex_groups.new(name='tahan')
    for v in o.data.vertices:
        w = max(0., min(1., (v.co.z - 1.43) / .04)) if abs(v.co.x) < .16 else 0.
        if w: gp.add([v.index], w, 'REPLACE')
    ck = [tiru(tg), tiru(ln), bola(m0, (0, .02, 1.02), (.150, .062, .36), 20)]
    for x in ck: x.modifiers.new('c', 'COLLISION'); x.collision.thickness_outer = .006; x.collision.cloth_friction = 12
    cl = o.modifiers.new('k', 'CLOTH'); q = cl.settings; q.quality = 7; q.mass = .25; q.tension_stiffness = q.compression_stiffness = 12; q.shear_stiffness = 4; q.bending_stiffness = .12; q.air_damping = 2; q.vertex_group_mass = 'tahan'; q.pin_stiffness = 1; k = cl.collision_settings; k.distance_min = .006; k.use_self_collision = True; k.self_distance_min = .004; k.collision_quality = 3
    bpy.ops.object.effector_add(type='WIND', location=(-.6, 2.2, 1.0), rotation=(math.radians(82), 0, math.radians(14))); an = bpy.context.object; an.field.strength = 170; an.field.noise = 2.5; an.field.flow = .4; c.frame_start = 1; c.frame_end = 46; cl.point_cache.frame_start = 1; cl.point_cache.frame_end = 46
    for f in range(1, 47): c.frame_set(f)
    hi = polos(o); bpy.data.objects.remove(o); [bpy.data.objects.remove(x) for x in ck + [an]]; c.frame_set(1); pilih([hi]); modif(hi, 'SMOOTH', factor=.3, iterations=1); z_ = [v.co.z for v in hi.data.vertices]; print('CATAT jatuh', round(min(z_), 2), round(max(z_), 2))
    def kotak2(p, w, r_, L_, h):  # kemeja kotak-kotak pudar, saku, dan plaket
        x, y, z = p.pisah(p.uv()); g = lambda a, k, t: p.rentang(p.mat('ABSOLUTE', p.mat('SINE', p.kali(a, k))), t, t + .12); w = p.campur(p.kali(g(x, 60., .72), .75), w, (.105, .028, .022)); w = p.campur(p.kali(g(z, 60., .72), .65), w, (.075, .020, .018)); w = p.campur(p.kali(g(x, 60., .985), .7), w, (.30, .27, .20)); w = p.campur(p.rentang(p.derau(4., 6, .7), .45, .72), w, (.20, .175, .13)); w = p.campur(p.kali(p.rentang(z, .62, 1.05, 1, 0), p.rentang(p.derau(9., 6, .7), .34, .56)), w, (.050, .036, .020)); return w, r_, L_, p.jumlah(p.kali(anyam(p, 2200.), .14), p.kali(p.derau(60., 6, .65), 1.2))
    kh = cat('kemeja_hi', (.16, .135, .105), .9, s=.9, gores=0, sidik=0, atlas='kain', ubah=kotak2, **st); kl = cat('kemeja_lo', (.16, .135, .105), .9, atlas='kain'); lo = tiru(hi); lo.data.materials.clear(); lo.data.materials.append(kl); hi.data.materials.clear(); hi.data.materials.append(kh); modif(lo, 'DECIMATE', decimate_type='COLLAPSE', ratio=.13, use_collapse_triangulate=True); O.append(lo)
    # jerami keluar dari lengan, kerah, dan keliman
    jr = cat('jerami', (.34, .255, .115), .85, s=.4, gores=0, sidik=0, warna2=((.17, .13, .065), 6.), **st)
    def helai(p, ar, pj): ar = V(ar).normalized(); s_ = ar.orthogonal().normalized(); s_ = Q(ar, r.uniform(0, 6.28)) @ s_; t = V(p); w = r.uniform(.0022, .0042); j = V((0, 0, -pj * r.uniform(.1, .5))); P = [t, t + ar * pj * .5 + j * .25, t + ar * pj + j]; return dari('_j', [P[0] - s_ * w, P[0] + s_ * w, P[1] - s_ * w, P[1] + s_ * w, P[2]], [(0, 1, 3, 2), (2, 3, 4)], jr, [(0, 0), (1, 0), (0, .5), (1, .5), (.5, 1)])
    for q in (-1, 1):
        for i in range(46): a = r.uniform(0, 6.28); R = r.uniform(0, .034); O.append(helai((q * r.uniform(.60, .66), math.cos(a) * R, LB - .02 + math.sin(a) * R), (q, math.cos(a) * .28, math.sin(a) * .28 - .1), r.uniform(.10, .24)))
    for i in range(30): a = r.uniform(0, 6.28); O.append(helai((math.cos(a) * .05, .01 + math.sin(a) * .05, 1.43), (math.cos(a), math.sin(a), r.uniform(-.1, .9)), r.uniform(.06, .13)))
    for i in range(36): a = r.uniform(0, 6.28); O.append(helai((math.cos(a) * r.uniform(.02, .16), .01 + math.sin(a) * .06, r.uniform(.68, .80)), (math.cos(a) * .4, math.sin(a) * .3, -1), r.uniform(.12, .26)))
    # papan kardus di dada
    kd = cat('kardus', (.255, .175, .095), .9, s=.3, gores=.3, sidik=0, debu=.2, kotor=.7, w_kotor=(.05, .036, .02), ao=.02); O.append(pindah(kotak(kd, (-.145, -.0028, -.095), (.145, .0028, .095), .0012, 1), M.Translation((.006, -.170, 1.10)) @ M.Rotation(math.radians(-6), 4, 'X') @ M.Rotation(math.radians(5), 4, 'Y')))
    for q in (-1, 1): O.append(sapu(tali, lembut([(q * .12, -.158, 1.185 - q * .010), (q * .105, -.140, 1.33), (q * .072, -.060, 1.475), (0, .070, 1.490)], 6), bulat(.0018, 5)))
    b.simpul('badan', O)
    # kepala karung: benjol, diikat di leher, muka digambar arang
    kr = cat('karung', (.235, .175, .100), .93, s=.45, gores=0, sidik=0, warna2=((.13, .10, .06), 4.), dekal=[dict(f=PETA + 'muka_arang.png', di=(.004, -.13, 1.590), u=(1, 0, 0), v=(0, .06, 1), uk=(.225, .225), dalam=.10)], tonjol=lambda p: p.jumlah(p.kali(anyam(p, 1150.), .55), p.kali(p.derau(420., 4, .7), .7), p.kali(p.derau(26., 5, .6), 4.)), **st)
    P = [(.050, 1.425), (.066, 1.445), (.040, 1.480), (.046, 1.495), (.092, 1.525), (.124, 1.575), (.133, 1.630), (.124, 1.690), (.094, 1.740), (.045, 1.768), (0, 1.775)]; kp = bubut(kr, [tuple(q) for q in lembut(P, 3)], 26, sisi=(.93, 1.02))
    for v in kp.data.vertices:
        x, y, z = v.co; a = math.atan2(y, x); l = max(0., 1 - abs(z - 1.485) / .07); f = 1 + .10 * l * math.sin(a * 11 + 3 * math.sin(a * 2)) + .16 * ns(x, y, z, 9, 2) + .04 * ns(x, y, z, 28, 2); v.co.x *= f; v.co.y *= f; v.co.z += .012 * ns(x, y, z + 4, 8, 2)
    bpy.context.view_layer.update(); H = [kp]; H.append(sapu(tali, [(math.cos(t) * .046, math.sin(t) * .050, 1.480 + .0012 * t + .003 * math.sin(3 * t)) for t in [2 * PI * i / 16 for i in range(60)]], bulat(.0042, 6)))
    cp = cat('caping', (.235, .175, .085), .82, s=.6, sidik=0, gores=.2, warna2=((.10, .078, .045), 5.), tonjol=lambda p: p.jumlah(p.kali(p.mat('SINE', p.kali(p.pisah(p.pos)[2], 1500.)), .5), p.kali(anyam(p, 700.), .8)), **st); T = M.Translation((0, .012, 1.712)) @ M.Rotation(math.radians(5), 4, 'X') @ M.Rotation(math.radians(-5), 4, 'Y')
    ht = bubut(cp, [(.262, -.006), (.258, 0), (.17, .062), (.09, .112), (.03, .142), (0, .148)], 36); hd = bubut(cp, [(0, .140), (.03, .134), (.09, .104), (.17, .054), (.256, -.004), (.262, -.006)], 36)
    for x in (ht, hd):
        for v in x.data.vertices: a = math.atan2(v.co.y, v.co.x); R = math.hypot(v.co.x, v.co.y); v.co.z += .10 * R * R * math.sin(a * 2 + 1) + .05 * R * ns(math.cos(a), math.sin(a), 0, 2.5, 2)
        pindah(x, T)
    H += [ht, hd]
    for i in range(16): a = r.uniform(0, 6.28); H.append(helai(T @ V((math.cos(a) * .245, math.sin(a) * .245, 0)), (math.cos(a), math.sin(a), -.2), r.uniform(.03, .10)))
    b.simpul('kepala', H, (0, .02, 1.48)); b.tinggi['kain'] = [hi]; b.sudut = 60; return b, dict(atlas={'utama': 1024, 'kain': 1024}, ao=.06, kandang=.022, ganda=('kain', 'utama')), 1.
if __name__ == '__main__': cahaya_tinjau(globals(), dict(orang_sawah=[((.9, -3.0, 1.35), (0, 0, 1.02)), ((-.75, -.95, 1.6), (0, 0, 1.45)), ((-2.2, 2.4, 1.3), (0, 0, 1.0))]))
