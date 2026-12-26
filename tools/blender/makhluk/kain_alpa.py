"""Tahap 3: simulasi kain satu varian dalam satu atau beberapa pose -> tmp/kain_<v>_<pose>.npz (posisi berpose tiap titik rapat). argumen: <v> <pose>...
Kain mulai dari bentuk yang sudah ikut pose (skinning biasa) dengan bentuk rehat = pose ikat, lalu dibiarkan jatuh dan mengerut pada badan yang diam."""
import sys, time, os; sys.path.insert(0, "D:/CLAUDE-CODE/tyxco-game/.tools/kerja/makhluk/skrip")
from alat import *
v, *POSES = argumen(); D = np.load(K + f'tmp/alpa_{v}_dasar.npz'); E = np.load(K + f'tmp/alpa_{v}_kain.npz'); H = np.load(K + f'tmp/pose_{v}.npz'); N = [str(n) for n in D['nama']]; O = D['pangkal']; AKHIR = 24
def lbs(V, W, nm): R, p = H[nm + '_R'], H[nm + '_p']; X = np.zeros_like(V); [X.__iadd__(W[:, j:j + 1] * ((V - O[j]) @ R[j].T + p[j])) for j in range(len(N)) if W[:, j].any()]; return X
if all(os.path.exists(K + f"tmp/kain_{v}_{nm}.npz") for nm in POSES): print("CATAT sudah ada"); sys.exit()
from mathutils.bvhtree import BVHTree
def keluar(X, jarak, F): # dorong titik kain ke luar kulit sebelum simulasi supaya tidak jatuh menembus paha
    X = X.copy(); e = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); dr = np.bincount(e.ravel(), minlength=len(X))[:, None]
    for u in range(3):
        G = np.zeros_like(X)
        for i, x in enumerate(X):
            l, nn, _, d = pohon.find_nearest(x, .07)
            if l is not None:
                s = (x[0] - l[0]) * nn[0] + (x[1] - l[1]) * nn[1] + (x[2] - l[2]) * nn[2]
                if s < jarak: G[i] = np.array(nn) * (jarak - s)
        if u < 2: # sebarkan dorongan ke tetangga agar tidak bergerigi
            for _ in range(3): q = np.zeros_like(G); np.add.at(q, e[:, 0], G[e[:, 1]]); np.add.at(q, e[:, 1], G[e[:, 0]]); q /= np.maximum(dr, 1); m = np.linalg.norm(q, axis=1) > np.linalg.norm(G, axis=1); G[m] = q[m]
        X += G
    return X
for nm in POSES:
    if os.path.exists(K + f'tmp/kain_{v}_{nm}.npz'): continue
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = AKHIR; sc.render.fps = 24
    def buat(n, V, F): m = bpy.data.meshes.new(n); m.from_pydata(V.tolist(), [], F.tolist()); m.update(); o = bpy.data.objects.new(n, m); c = bpy.data.collections.new('k_' + n); sc.collection.children.link(c); c.objects.link(o); return o
    def tabrak(o, tebal): bpy.context.view_layer.objects.active = o; o.modifiers.new('t', 'COLLISION'); c = o.collision; c.thickness_outer = tebal; c.thickness_inner = .012; c.cloth_friction = 15; c.damping = .5; c.use_culling = False
    Xb = lbs(D['badan_V'], D['badan_W'], nm); bd = buat('badan', Xb, D['badan_F']); pohon = BVHTree.FromPolygons(Xb.tolist(), D['badan_F'].tolist()); g = bpy.data.collections.new('diam'); sc.collection.children.link(g); g.objects.link(bd); tabrak(bd, .0035)
    if 'berdiri' not in nm:
        for ps, uk in (((0, .01, .42), (.42, .42, .04)), ((-.27, -.40, .665), (.29, .42, .03))): bpy.ops.mesh.primitive_cube_add(size=1, location=ps); o = bpy.context.object; o.scale = uk; [c.objects.unlink(o) for c in o.users_collection]; g.objects.link(o); tabrak(o, .003)
    kain = {}; urut = sorted([str(n) for n in E['nama']], key=lambda n: ('bawah', 'atas').index(n) if n in ('bawah', 'atas') else 2)
    for n in urut:
        q = 'h' if nm in ('berdiri', 'duduk_tunduk') else 'm'; Vh, Fh, Wh, pin = (E[f'{n}_{b}{q}'] for b in ('V', 'F', 'W', 'pin')); # hanya dua pose yang butuh kerut rapat untuk peta normal
        X = keluar(lbs(Vh, Wh, nm), dict(bawah=.0060, atas=.0115, rambut=.0060).get(n, .0150), Fh); o = buat(n, X, Fh); kain[n] = o; o.shape_key_add(name='mulai'); rk = o.shape_key_add(name='rehat'); rk.data.foreach_set('co', Vh.reshape(-1)); rk.value = 0; vg = o.vertex_groups.new(name='pin'); q = np.round(np.clip(pin, 0, 1), 2)
        for x in np.unique(q):
            if x > 0: vg.add(np.flatnonzero(q == x).tolist(), float(x), 'REPLACE')
        mass, tarik, tekuk, susut = map(float, E[n + '_bahan']); c = o.modifiers.new('kain', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = mass * .3; s.tension_stiffness = s.compression_stiffness = tarik; s.shear_stiffness = tarik * .5; s.bending_stiffness = tekuk * 2.5; s.tension_damping = s.compression_damping = 10; s.bending_damping = .8; s.air_damping = 3.; s.vertex_group_mass = 'pin'; s.pin_stiffness = dict(bawah=14., kerudung=16., tudung=9.).get(n, 4.); s.shrink_min = susut * .7; s.rest_shape_key = o.data.shape_keys.key_blocks['rehat']
        k = c.collision_settings; k.use_collision = True; k.distance_min = .0025; k.collision_quality = 3; k.use_self_collision = False; k.self_distance_min = .002; k.impulse_clamp = 1.; c.point_cache.frame_start = 1; c.point_cache.frame_end = AKHIR; kol = bpy.data.collections.new('tabrak_' + n); sc.collection.children.link(kol); [kol.objects.link(x) for x in g.objects]
        if n != 'bawah': kol.objects.link(kain['bawah'])
        if n not in ('bawah', 'atas'): kol.objects.link(kain['atas'])
        k.collection = kol
        if n in ('bawah', 'atas'): tabrak(o, .002)
    for f in range(1, AKHIR + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); H_ = dict(badan=Xb)
    for n, o in kain.items(): m = o.evaluated_get(dg).to_mesh(); q = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', q); H_[n] = q.reshape(-1, 3)
    np.savez_compressed(K + f'tmp/kain_{v}_{nm}.npz', **H_); print('CATAT', v, nm, 'nan', sum(np.isnan(q).sum() for q in H_.values()), 'detik', round(time.time() - t0, 1))
