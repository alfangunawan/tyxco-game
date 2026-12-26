import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bahan import *; from benda_makan import ns; from benda_lain import anyam
from mathutils.bvhtree import BVHTree
Z0 = -.115  # garis bahu terhadap kait gantungan (titik nol)
def jaket_kurir():
    """Jaket ritsleting di gantungan kawat. Kain disimulasikan jatuh dari bahu, lalu dipanggang ke jala ringan."""
    mulai(); b = Benda('jaket_kurir'); c = bpy.context.scene; s = .8; st = dict(debu=.18, kotor=.6, w_kotor=(.055, .044, .030), ao=.03)
    n = 48; EL = lambda w, d, z, dy=0: [(math.copysign(abs(math.cos(t)) ** .8, math.cos(t)) * w, math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * d + dy, z) for t in [2 * PI * i / n for i in range(n)]]
    m0 = bpy.data.materials.new('_x'); bd = loft(m0, [EL(*q) for q in ((.196, .062, -.720), (.204, .068, -.62), (.200, .062, -.45), (.196, .058, -.30), (.198, .056, -.20), (.206, .050, -.125), (.178, .046, -.068), (.120, .050, -.024), (.084, .054, .002), (.076, .054, .030), (.080, .060, .085))], (True, True), 2); L = [bd]
    for q in (-1, 1): L.append(sapu(m0, lembut([(q * .140, .0, -.082), (q * .194, -.001, -.112), (q * .240, -.004, -.180), (q * .268, -.010, -.310), (q * .276, -.022, -.450), (q * .270, -.045, -.620)], 6), bulat(1, 24), skala=lambda t: (float(np.interp(t, [0, .25, .6, .93, 1], [.034, .046, .050, .044, .041])),) * 2))
    o = gabung(L, '_kain'); modif(o, 'REMESH', mode='VOXEL', voxel_size=.0085, use_smooth_shade=True); modif(o, 'SMOOTH', factor=.5, iterations=3)
    bm = bmesh.new(); bm.from_mesh(o.data)
    def iris(syarat, titik, arah):  # potongan rapi: leher, keliman, ujung lengan
        F = [f for f in bm.faces if syarat(f.calc_center_median())]; g = list({e for f in F for e in (*f.verts, *f.edges)}) + F; bmesh.ops.bisect_plane(bm, geom=g, plane_co=titik, plane_no=arah, clear_outer=True)
    iris(lambda p: p.z < -.60 and abs(p.x) < .30, (0, 0, -.690), (0, 0, -1)); iris(lambda p: p.z > 0, (0, 0, .056), (0, 0, 1))
    for q in (-1, 1): iris(lambda p: p.x * q > .222 and p.z < -.4, (q * .27, -.042, -.592), (0, -.12, -.99))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.normal_update(); u = bm.loops.layers.uv.get('UV') or bm.loops.layers.uv.new('UV')
    for f in bm.faces:
        g = 0 if f.normal.y < 0 else 2
        for l in f.loops: l[u].uv = (l.vert.co.x + g, l.vert.co.z)
    bm.to_mesh(o.data); bm.free(); print('CATAT kain', len(o.data.polygons))
    # lipatan kain menggantung: medan lipatan menurut arah tarikan (bahu, badan, siku, manset), bukan derau seragam
    nz = lambda x, y, z, k, sd_: ns(x + sd_ * 3.1, y + sd_ * 1.7, z, k, 2); hl = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rid = lambda n: 1 - min(1, abs(n) * 2.6)
    o.data.update(); nrm = [v.normal.copy() for v in o.data.vertices]
    for v, nv in zip(o.data.vertices, nrm):
        x, y, z = v.co; ax = abs(x); q = 1 if x > 0 else -1; sd = 3. if y > 0 else 0.; w = hl(.208, .228, ax) * hl(-.10, -.15, z); r = math.hypot(ax - .185, z + .095); ph = math.atan2(z + .095, ax - .185)
        jt = nz(x * 1. + .03 * nz(x, sd, z, 7, 5), sd + y * .25, z * .13, 15, 1) * .040 * hl(-.12, -.62, z) + nz(x + sd, 0, z * .10, 34, 2) * .012 * hl(-.26, -.66, z)
        dg = (rid(nz(ph * .16 + q * 2 + sd, r * .10, 0, 11, 3)) - .5) * .024 * math.exp(-((r - .14) / .12) ** 2) + (rid(nz(x * .5 + z * q * .5 + sd, z * .12, 0, 15, 6)) - .5) * .013 * hl(-.06, -.20, z)
        yc = float(np.interp(-z, [.10, .18, .31, .45, .62], [0, -.004, -.010, -.022, -.045])); fi = math.atan2(y - yc, ax - .272); m1 = .30 + 1.0 * math.exp(-((z + .335) / .085) ** 2) + .9 * hl(-.49, -.58, z)
        ln = ((rid(nz(math.cos(fi) * .035 + q * 3, math.sin(fi) * .035, z + .10 * math.cos(fi * 1. + q) * .5, 21, 4)) - .55) * .019 * m1 + nz(math.cos(fi) * .05 + q, math.sin(fi) * .05, z * .4, 17, 7) * .016)
        hm = -.007 * math.exp(-((z + .665) / .020) ** 2) * (1 - w) + (rid(nz(x + sd, 0, z * .1, 46, 9)) - .5) * .006 * math.exp(-((z + .635) / .035) ** 2) * (1 - w)
        kr = hl(-.045, .0, z); d = ((jt + dg) * (1 - w) + ln * w) * (1 - kr) + hm + nz(x, y, z, 30, 8) * .0060 + kr * nz(x, y, z * .6, 18, 11) * .022
        v.co = v.co + nv * d + V((.012 * math.sin(z * 4.2) * hl(-.1, -.6, z), .014 * hl(-.15, -.68, z) * math.sin(x * 9 + .6), 0))
    pilih([o]); modif(o, 'SMOOTH', factor=.4, iterations=1); pindah(o, (0, 0, Z0)); o.data.materials.clear()
    def corak(p, w, r, L_, h):
        q = p.uv(); a, z, _ = p.pisah(q); dep = p.mat('LESS_THAN', a, 1.); ax = p.mat('ABSOLUTE', p.jumlah(a, p.kali(p.mat('SUBTRACT', 1., dep), -2.))); wk = p.kali(p.derau(3., 2), .01)
        yoke = p.mat('GREATER_THAN', p.jumlah(z, p.kali(ax, .30)), -.108); lengan = p.kali(p.mat('GREATER_THAN', ax, .262), p.mat('LESS_THAN', z, -.12)); tepi = p.maks(p.mat('LESS_THAN', z, -.655), p.kali(p.mat('GREATER_THAN', ax, .222), p.mat('LESS_THAN', z, -.560))); lis = p.mat('LESS_THAN', p.mat('ABSOLUTE', p.jumlah(z, p.kali(ax, .30), .1125)), .0038); pantul = p.mat('LESS_THAN', p.mat('ABSOLUTE', p.jumlah(z, .335)), .013); w = p.campur(p.maks(yoke, tepi), w, (.012, .013, .014)); w = p.campur(lis, w, (.50, .20, .025)); w = p.campur(p.kali(pantul, p.rentang(p.derau(60., 5, .7), .34, .44)), w, (.50, .52, .53)); r = p.antara(pantul, r, .32)
        for f, kol, pus, uk in (('kurir_logo', 2., (0, -.245), (.30, .16)), ('jaket_dada', 0., (.115, -.225), (.088, .039))):
            g = p.gambar(G + f + '.png', uv=p.geser(p.skala(((1 if kol == 0 else -1) / uk[0], 1 / uk[1], 1.), q), (.5 - (1 if kol == 0 else -1) * (kol + pus[0]) / uk[0], .5 - pus[1] / uk[1], 0)), klip=True); t_ = p.kali(g.outputs[1], p.mat('LESS_THAN' if kol == 0 else 'GREATER_THAN', a, 1.), p.rentang(p.derau(80., 5), .34, .42)); w = p.campur(t_, w, g.outputs[0])
        rib = p.kali(tepi, p.mat('SINE', p.kali(ax, 1500.)), .7); jh = p.maks(p.mat('LESS_THAN', p.mat('ABSOLUTE', p.jumlah(z, p.kali(ax, .30), .1190)), .0011), p.mat('LESS_THAN', p.mat('ABSOLUTE', p.jumlah(z, p.kali(ax, .30), .1060)), .0011)); return w, r, L_, p.jumlah(rib, p.kali(jh, -.8), p.kali(anyam(p, 2600.), .10), p.kali(p.derau(70., 6, .65), 1.0))
    kh = cat('kain_hi', (.012, .042, .026), .55, s=s, gores=0, sidik=0, atlas='kain', lumpur=(-.95, -.62, .55), ubah=corak, **st); kl = cat('kain_lo', (.012, .042, .026), .55, atlas='kain'); dlm = cat('dalam', (.030, .031, .033), .7, s=s, gores=0, sidik=0, **st); lg = cat('logam', (.50, .49, .47), .3, 1., s=.3, gores=.4, karat=.45, ao=.006, debu=.15); rs = cat('ritsleting', (.03, .03, .032), .4, .3, s=.3, gores=.3, debu=.2, tonjol=lambda p: p.kali(p.mat('SINE', p.kali(p.pisah(p.pos)[2], 2400.)), .5)); kw = cat('kawat', (.46, .45, .43), .34, 1., s=.4, gores=.5, karat=.55, ao=.01, debu=.15)
    hi = tiru(o); hi.data.materials.clear(); hi.data.materials.append(kh); modif(hi, 'SUBSURF', levels=1); lo = o; lo.data.materials.append(kl); modif(lo, 'DECIMATE', decimate_type='COLLAPSE', ratio=.36, use_collapse_triangulate=True); dl = tiru(lo); dl.data.materials.clear(); dl.data.materials.append(dlm); bpy.context.view_layer.update()
    for v in dl.data.vertices: v.co -= v.normal * .0032
    dl.data.flip_normals(); modif(dl, 'DECIMATE', decimate_type='COLLAPSE', ratio=.35, use_collapse_triangulate=True); g_ = bpy.context.evaluated_depsgraph_get(); bv = BVHTree.FromObject(hi, g_)
    def depan(x, z):
        h, nr, _, _ = bv.ray_cast(V((x, -1, z)), V((0, 1, 0))); return (h, nr) if h else (None, None)
    J = [q for q in (depan(0, z)[0] for z in np.linspace(Z0 + .045, Z0 - .72, 46)) if q]; O = [lo, dl, sapu(rs, [q + V((0, -.0006, 0)) for q in J], persegi(.0058, .0014, .0006, 1), atas=(0, -1, 0)), sapu(lg, [q + V((0, -.0020, 0)) for q in J], persegi(.0021, .0009, .0003, 1), atas=(0, -1, 0))]; q = J[3]; O += [pindah(kotak(lg, (-.0042, -.0040, -.0060), (.0042, .0002, .0060), .0010, 1), M.Translation(q + V((0, -.0016, 0)))), pindah(kotak(lg, (-.0024, -.0016, -.0260), (.0024, 0, -.0040), .0007, 1), M.Translation(q + V((0, -.0052, 0))))]
    for a in (-1, 1): P = [w_ for w_ in (depan(a * x, Z0 + z)[0] for x, z in zip(np.linspace(.125, .160, 7), np.linspace(-.44, -.56, 7))) if w_]; print('CATAT saku', a, len(P)); len(P) > 2 and O.append(sapu(rs, [w_ + V((0, -.0008, 0)) for w_ in P], persegi(.0042, .0012, .0005, 1), atas=(0, -1, 0)))
    # gantungan kawat: kait di titik nol
    K = lembut([(.020, 0, -.012), (.0195, 0, .004), (.010, 0, .0155), (-.006, 0, .0150), (-.0165, 0, .002), (-.012, 0, -.018), (0, 0, -.034), (0, 0, -.075)], 5); K = [V(p) + V((0, 0, -.0155)) for p in K]; O.append(sapu(kw, K, bulat(.0016, 8))); B_ = [(0, 0, Z0 + .010), (.09, 0, Z0 - .022), (.185, 0, Z0 - .092), (.198, 0, Z0 - .108), (.185, 0, Z0 - .116), (-.185, 0, Z0 - .116), (-.198, 0, Z0 - .108), (-.185, 0, Z0 - .092), (-.09, 0, Z0 - .022)]; O.append(sapu(kw, B_, bulat(.0016, 8), tutup=True)); O.append(sapu(kw, [(math.cos(t) * .0032, math.sin(t) * .0032, Z0 + .012 + t * .0012) for t in [2 * PI * i / 9 for i in range(46)]], bulat(.0014, 6)))
    b.simpul('jaket', O); b.tinggi['kain'] = [hi]; b.sudut = 75; return b, dict(atlas={'utama': 1024, 'kain': 2048}, ao=.05, kandang=.009, ganda=('kain',)), .9
if __name__ == '__main__':
    if LIHAT and 'jaket_kurir' in ARG:
        b, k, s = jaket_kurir(); H = b.tinggi['kain'] ; b.S['jaket']['o'][0].hide_render = True; b.S['jaket']['o'][1].hide_render = False; print('CATAT', hitung(b.S['jaket']['o'])); tinjau('jaket_kurir', [((.35, -1.35, -.25), (0, 0, -.42), 36), ((-.6, 1.25, -.2), (0, 0, -.42), 36)], 700, 800, 20, 1., tanah=False)
    else: cahaya_tinjau(globals(), {})
