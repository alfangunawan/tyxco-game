"""Simulasi lengan hoodie. -- <benih> <keluaran.npz>"""
import bpy, sys, numpy as np, math, time
W = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/tangan/'; sys.path.insert(0, W + 'skrip'); from bobot_lengan import *
a = sys.argv[sys.argv.index('--') + 1:]; benih = int(a[0]); rng = np.random.default_rng(benih); NU, NV = 84, 128; LEBIH = .058; TEKUK = 60.
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
YA, YB = -.055, -.60; t = np.linspace(0, 1, NV); yb = YA + (YB - YA) * t; yp = YA + LEBIH + (YB - YA - LEBIH) * t   # yb: posisi akhir, yp: panjang kain sebenarnya
def jari(y):  # setengah sumbu (x, z) kain
    q = [-.62, -.54, -.42, -.30, -.26, -.20, -.13, -.09, -.068, -.055]; x = [.078, .070, .060, .055, .054, .050, .0465, .045, .041, .0355]; z = [.080, .072, .061, .055, .054, .050, .045, .041, .034, .0275]; return np.interp(y, q, x), np.interp(y, q, z)
def lengan(y): q = [-.62, -.54, -.42, -.30, -.26, -.18, -.10, -.05, .05]; return np.interp(y, q, [.058, .053, .046, .041, .041, .040, .034, .0305, .030]), np.interp(y, q, [.060, .055, .047, .041, .040, .038, .030, .0235, .022])
th = -np.pi / 2 + 2 * np.pi * np.arange(NU) / NU; PUSATZ = lambda y: np.interp(y, [-.26, -.05], [0, .001])
def tabung(y, f, acak=0.):
    rx, rz = f(y); P = np.stack([np.cos(th)[None] * rx[:, None], np.repeat(y[:, None], NU, 1), np.sin(th)[None] * rz[:, None] + PUSATZ(y)[:, None]], -1)
    if acak:
        for k in range(26):
            u, v, l = rng.uniform(0, 2 * np.pi), rng.uniform(0, 1), rng.uniform(.04, .09); d = np.exp(-((np.angle(np.exp(1j * (th - u))) / .9) ** 2)[None] - ((t - v) / l)[:, None] ** 2) * rng.normal(0, acak); P[..., 0] += d * np.cos(th)[None]; P[..., 2] += d * np.sin(th)[None]
    return P
M = matriks(TEKUK); lurus = tabung(yp, jari); lurus[:, :, 0] *= 1; awal = maju(tabung(yp, jari, .006), bobot(yp)[:, None].repeat(NU, 1), M); akhir = maju(tabung(yb, jari), bobot(yb)[:, None].repeat(NU, 1), M)
# rest: jari-jari sama, panjang penuh (kerut akibat mampat + tekuk)
I = np.arange(NU * NV).reshape(NV, NU); J = np.roll(I, -1, 1); F = np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4)
me = bpy.data.meshes.new('k'); me.from_pydata(lurus.reshape(-1, 3).tolist(), [], F.tolist()); o = bpy.data.objects.new('k', me); s.collection.objects.link(o)
o.shape_key_add(name='Basis'); A = o.shape_key_add(name='A'); A.data.foreach_set('co', awal.astype('f').ravel()); B = o.shape_key_add(name='B'); B.data.foreach_set('co', akhir.astype('f').ravel()); B.relative_key = A; A.value = 1
for fr, v in ((1, 0), (8, .12), (45, 1)): B.value = v; B.keyframe_insert('value', frame=fr)
g = o.vertex_groups.new(name='pin'); g.add([int(i) for i in I[:2].ravel()] + [int(i) for i in I[-2:].ravel()], 1, 'REPLACE')
# penahan: lengan di dalam
yl = np.linspace(.06, -.66, 90); c = bpy.data.meshes.new('l'); lx, lz = lengan(yl); nu = 40; tl = 2 * np.pi * np.arange(nu) / nu; Pl = np.stack([np.cos(tl)[None] * lx[:, None], np.repeat(yl[:, None], nu, 1), np.sin(tl)[None] * lz[:, None]], -1); Pl = maju(Pl, bobot(yl)[:, None].repeat(nu, 1), M); Il = np.arange(nu * 90).reshape(90, nu); Jl = np.roll(Il, -1, 1); c.from_pydata(Pl.reshape(-1, 3).tolist(), [], np.stack([Il[:-1], Jl[:-1], Jl[1:], Il[1:]], -1).reshape(-1, 4).tolist()); L = bpy.data.objects.new('l', c); s.collection.objects.link(L); L.modifiers.new('c', 'COLLISION'); L.collision.thickness_outer = .0025; L.collision.cloth_friction = 12
bpy.context.view_layer.objects.active = o; m = o.modifiers.new('kain', 'CLOTH'); q = m.settings; q.quality = 5; q.mass = .10; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 8; q.bending_model = 'ANGULAR'; q.bending_stiffness = 5.; q.tension_damping = q.compression_damping = 12; q.shear_damping = 8; q.bending_damping = 1.; q.air_damping = 2.5; q.vertex_group_mass = 'pin'; q.rest_shape_key = o.data.shape_keys.key_blocks['Basis']; q.use_pressure = True; q.uniform_pressure_force = .5
cs = m.collision_settings; cs.use_collision = True; cs.distance_min = .003; cs.collision_quality = 2; cs.use_self_collision = True; cs.self_distance_min = .0032; cs.self_friction = 6
s.gravity = (0, .0, -9.8); s.frame_start = 1; s.frame_end = 62; m.point_cache.frame_end = 62; t0 = time.time()
for f in range(1, 63):
    s.frame_set(f)
    if f % 5 == 0: print('CATAT bingkai', f, round(time.time() - t0, 1), flush=True)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; Q = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', Q); Q = Q.reshape(NV, NU, 3).astype(float); print('CATAT kotak', Q.min((0, 1)), Q.max((0, 1)))
P, WW = mundur(Q, M, np.repeat(yb[:, None], NU, 1)); print('CATAT y diam', P[..., 1].min(), P[..., 1].max(), 'galat', np.abs(maju(P, WW, M) - Q).max()); np.savez(a[1], P=P, Q=Q, yb=yb, NU=NU)
np.savez(a[1].replace('.npz', '_l.npz'), P=P.reshape(-1, 3), F=F); np.savez(a[1].replace('.npz', '_t.npz'), P=Q.reshape(-1, 3), F=F)
