"""Ambil lengan bawah + tangan kiri tokoh (+X) dari badan pria CC0; simpan tingkat 0..3 sebagai npz."""
import bpy, sys, bmesh, numpy as np
f = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.open_mainfile(filepath=f); B = bpy.data.objects['GEO-body_male_realistic']; n = bpy.data.scenes.new('x'); bpy.context.window.scene = n
q = B.copy(); q.data = B.data.copy(); q.location = (0, 0, 0); n.collection.objects.link(q); md = next(m for m in q.modifiers if m.type == 'MULTIRES')
out = {}
for lv in range(4):
    md.levels = md.render_levels = lv; bpy.context.view_layer.update(); e = q.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    P = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); L = np.empty(len(e.loops), 'i'); e.loops.foreach_get('vertex_index', L); U = np.empty(len(e.loops) * 2, 'f'); e.uv_layers[0].data.foreach_get('uv', U)
    N = np.empty(len(e.polygons), 'i'); e.polygons.foreach_get('loop_total', N); print('CATAT', lv, len(P), len(N), set(N.tolist())); out.update({f'P{lv}': P, f'L{lv}': L, f'U{lv}': U.reshape(-1, 2), f'N{lv}': N})
np.savez(f.rsplit('/unduh', 1)[0] + '/data/badan.npz', **out)
