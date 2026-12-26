"""Dua tangan tingkat 1: buka UV baru (jahitan pulau asli), kemas ke satu atlas, hitung normal + tangen MikkTSpace."""
import bpy, bmesh, numpy as np, json, math
W = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/tangan/'; bpy.ops.wm.read_factory_settings(use_empty=True); d = np.load(W + 'data/diam1.npz'); P, F, UF, WW = d['P'], d['F'], d['UF'], d['W']
pakai = P[F][:, :, 1].min(1) > -.056; idx = np.nonzero(pakai)[0]; F = F[idx]; UF = UF[idx]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(F.shape); P = P[u]; n = len(P); m = len(F)
Pk = np.r_[P, P * [-1, 1, 1]]; Fk = np.r_[F, F[:, ::-1] + n]; Uk = np.r_[UF, UF[:, ::-1]]
me = bpy.data.meshes.new('t'); me.from_pydata(Pk.tolist(), [], Fk.tolist()); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); t = 0
UV = {f.index: {v.index: Uk[f.index][i] for i, v in enumerate(f.verts)} for f in b.faces}
for e in b.edges:
    if len(e.link_faces) == 2:
        a, c = (UV[f.index] for f in e.link_faces); s = any(np.abs(a[v.index] - c[v.index]).max() > 1e-4 for v in e.verts); e.seam = s; t += s
b.to_mesh(me); b.free(); print('CATAT jahitan', t, 'muka', len(Fk)); me.uv_layers.new(name='UV')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', iterations=60, margin=.002); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT'); L = np.empty(len(me.loops) * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', L); L = L.reshape(-1, 4, 2); cu = Uk.mean(1); strip = (cu[:, 0] < 2.49) & (cu[:, 1] < 2.32); print('CATAT strip', strip.sum())
for k in (np.arange(len(Fk)) < m, np.arange(len(Fk)) >= m): q = strip & k; c = L[q].mean((0, 1)); L[q] = (L[q] - c) * .42 + c
pg = np.where(np.arange(len(Fk)) < m, 0, 1); telapak = (cu[:, 0] > 2.46) & ~strip
for k in (0, 1):
    for t, f in ((telapak, .93), (~telapak & ~strip, 1.07)): q = t & (pg == k); c = L[q].mean((0, 1)); L[q] = (L[q] - c) * f + c
me.uv_layers[0].data.foreach_set('uv', L.astype('f').ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', shape_method='CONCAVE', scale=True, margin_method='FRACTION', margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
L = np.empty(len(me.loops) * 2, 'f'); me.uv_layers[0].data.foreach_get('uv', L); L = L.reshape(-1, 4, 2); lo, hi = L.min((0, 1)), L.max((0, 1)); L = ((L - lo) / (hi - lo) * .992 + .004).astype('f')
# segitiga: diagonal terpendek; (muka segiempat, sudut)
da = np.linalg.norm(Pk[Fk[:, 0]] - Pk[Fk[:, 2]], axis=1) <= np.linalg.norm(Pk[Fk[:, 1]] - Pk[Fk[:, 3]], axis=1); C = np.where(da[:, None, None], [[0, 1, 2], [0, 2, 3]], [[0, 1, 3], [1, 2, 3]]).reshape(-1, 3); fi = np.repeat(np.arange(len(Fk)), 2); T3 = np.take_along_axis(Fk[fi], C, 1); U3 = np.take_along_axis(L[fi], C[:, :, None], 1)
mt = bpy.data.meshes.new('s'); mt.from_pydata(Pk.tolist(), [], T3.tolist()); mt.polygons.foreach_set('use_smooth', [True] * len(T3)); q = mt.uv_layers.new(name='UV'); q.data.foreach_set('uv', U3.astype('f').ravel()); mt.calc_tangents(uvmap='UV'); k = len(mt.loops)
T = np.empty(k * 3, 'f'); mt.loops.foreach_get('tangent', T); S = np.empty(k, 'f'); mt.loops.foreach_get('bitangent_sign', S); N = np.empty(k * 3, 'f'); mt.loops.foreach_get('normal', N)
np.savez(W + 'data/atlas.npz', P=Pk, F=Fk, UV=L, idx=idx, n=n, W=WW[u], u=u, T3=T3, U3=U3, sudut=C, fi=fi, T=T.reshape(-1, 3, 3), S=S.reshape(-1, 3), N=N.reshape(-1, 3, 3))
luas = np.abs(np.cross(U3[:, 1] - U3[:, 0], U3[:, 2] - U3[:, 0])).sum() / 2; a3 = np.linalg.norm(np.cross(Pk[T3[:, 1]] - Pk[T3[:, 0]], Pk[T3[:, 2]] - Pk[T3[:, 0]]), axis=1).sum() / 2; print('CATAT segitiga', len(T3), 'terpakai', round(float(luas), 3), 'teksel/mm', round(2.048 * math.sqrt(luas / a3), 2))
