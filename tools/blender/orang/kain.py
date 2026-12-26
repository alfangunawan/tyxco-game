"""Blender: jatuhkan kain di atas badan, lalu sederhanakan. masukan.npz -> keluaran.npz"""
import bpy, sys, numpy as np, time
a = sys.argv[sys.argv.index('--') + 1:]; d = np.load(a[0], allow_pickle=True); t0 = time.time()
Z = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); Y = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def jala(n, V, F, uv=None):
    m = bpy.data.meshes.new(n); m.from_pydata(Z(V).tolist(), [], [[int(i) for i in f if i >= 0] for f in F]); m.update()
    if uv is not None:
        l = m.uv_layers.new(name='uv'); l.data.foreach_set('uv', uv.reshape(-1).astype(np.float32))
    o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
for i in range(int(d['n_tubruk'])):
    o = jala(f'badan{i}', d[f'TV{i}'], d[f'TF{i}']); bpy.context.view_layer.objects.active = o; o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = float(d['tebal']); o.collision.thickness_inner = .02; o.collision.cloth_friction = float(d['gesek']); o.collision.damping = .6
V, F, UV = d['V'], d['F'], d['UV']; o = jala('kain', V, F, UV); p = d['pin']
g = o.vertex_groups.new(name='pin')
for i in np.nonzero(p > .001)[0]: g.add([int(i)], float(p[i]), 'REPLACE')
if d['susut'].max() > 0:
    s = o.vertex_groups.new(name='susut')
    for i in np.nonzero(d['susut'] > .001)[0]: s.add([int(i)], float(d['susut'][i]), 'REPLACE')
n = int(d['bingkai'])
if not n: H = Z(d['HS']) if 'HS' in d.files else Z(V)
m = o.modifiers.new('k', 'CLOTH'); c = m.settings; c.quality = int(d['mutu']); c.mass = float(d['massa']); c.tension_stiffness = c.compression_stiffness = float(d['tarik']); c.shear_stiffness = float(d['tarik']) * .35; c.bending_model = 'ANGULAR'; c.bending_stiffness = float(d['lentur']); c.tension_damping = c.compression_damping = 8; c.shear_damping = 5; c.bending_damping = .6; c.air_damping = 1.2; c.vertex_group_mass = 'pin'; c.pin_stiffness = float(d['kuat_pin'])
if d['susut'].max() > 0: c.vertex_group_shrink = 'susut'; c.shrink_min = 0.; c.shrink_max = float(d['susut_maks'])
q = m.collision_settings; q.collision_quality = 3; q.distance_min = float(d['jarak']); q.use_self_collision = bool(d['sendiri']); q.self_distance_min = .003; q.impulse_clamp = 0
sc.frame_start, sc.frame_end = 1, n; m.point_cache.frame_start, m.point_cache.frame_end = 1, n
if 'angin' in d.files: sc.gravity = d['angin']
for k in range(1, n + 1): sc.frame_set(k)
if n:
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); H = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', H); H = H.reshape(-1, 3).astype(float); e.to_mesh_clear(); print('CATAT kain', len(V), 'titik', n, 'bingkai', round(time.time() - t0, 1), 'dtk; geser rata', np.linalg.norm(H - Z(V), axis=1).mean().round(4), 'maks', np.linalg.norm(H - Z(V), axis=1).max().round(3))
# sederhanakan
o2 = jala('ringan', Y(H), F, UV); bpy.context.view_layer.objects.active = o2; o2.select_set(True); m = o2.modifiers.new('t', 'TRIANGULATE'); 
nt = sum(len([i for i in f if i >= 0]) - 2 for f in F); 
gb = o2.vertex_groups.new(name='bebas'); bb = d['bebas'] if 'bebas' in d.files else np.ones(len(V))
for q in np.unique(np.round(bb, 1)): gb.add(np.nonzero(np.round(bb, 1) == q)[0].tolist(), float(q), 'REPLACE')
if int(d['halus']): s = o2.modifiers.new('sm', 'SMOOTH'); s.factor = .35; s.vertex_group = 'bebas'; s.iterations = int(d['halus'])
w = o2.modifiers.new('d', 'DECIMATE'); w.vertex_group = 'bebas'; w.vertex_group_factor = 12.; w.ratio = min(1., float(d['target']) / nt); w.use_collapse_triangulate = True
dg = bpy.context.evaluated_depsgraph_get(); e = o2.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); LV = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', LV); LF = np.array([t.vertices[:] for t in me.loop_triangles]); LL = np.array([t.loops[:] for t in me.loop_triangles]); u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)
np.savez(a[1], H=Y(H), LV=Y(LV.reshape(-1, 3).astype(float)), LF=LF, LU=u[LL]); print('CATAT ringan', len(LF), 'segitiga', round(time.time() - t0, 1), 'dtk')
