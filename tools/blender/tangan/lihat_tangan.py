import bpy, sys, math
from mathutils import Vector as V
f = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.open_mainfile(filepath=f)
for t in bpy.data.texts: print('CATAT TEKS', t.name, t.as_string()[:900].replace('\n', ' | '))
s = bpy.context.scene; H = bpy.data.objects['Hand  - Realistic']; B = bpy.data.objects['GEO-body_male_realistic']
n = bpy.data.scenes.new('x'); bpy.context.window.scene = n; s = n
m = bpy.data.materials.new('clay'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.5, .33, .24, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .5
def salin(o, lv):
    q = o.copy(); q.data = o.data.copy(); s.collection.objects.link(q)
    for d in q.modifiers:
        if d.type == 'MULTIRES': d.levels = d.render_levels = lv
    q.data.materials.clear(); q.data.materials.append(m)
    for p in q.data.polygons: p.use_smooth = True
    return q
h = salin(H, 1); h.location = (0, 0, 0); b = salin(B, 3); b.location = (0, 0, 0); b.rotation_euler = (0, 0, 0)
bpy.context.view_layer.update()
g = bpy.context.evaluated_depsgraph_get()
import numpy as np
for o in (h, b):
    e = o.evaluated_get(g).data; A = np.empty(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', A); A = A.reshape(-1, 3); print('CATAT', o.name, len(A), A.min(0), A.max(0), 'rot', o.rotation_euler[:], 'sk', o.scale[:])
    if o == b:
        k = A[A[:, 0] > A[:, 0].max() - .19]; print('CATAT tangan badan', len(k), k.min(0), k.max(0)); T = V(((k.min(0) + k.max(0)) / 2).tolist())
    else: T0 = V(((A.min(0) + A.max(0)) / 2).tolist())
s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.light = 'STUDIO'; s.display.shading.show_cavity = True; s.display.shading.cavity_type = 'BOTH'; s.display.shading.color_type = 'SINGLE'; s.display.shading.single_color = (.6, .45, .36); s.render.resolution_x = 900; s.render.resolution_y = 900
c = bpy.data.objects.new('k', bpy.data.cameras.new('k')); s.collection.objects.link(c); s.camera = c; c.data.lens = 70; c.data.clip_start = .01
for nm, o, t, d, r in (('hbm_a', h, T0, (0, -1, 0), .6), ('hbm_b', h, T0, (0, 1, 0), .6), ('hbm_c', h, T0, (1, 0, .0), .6), ('body_a', b, T, (0, -.3, 1), .45), ('body_b', b, T, (0, -.3, -1), .45), ('body_c', b, T, (0, -1, .1), .45)):
    h.hide_render = o != h; b.hide_render = o != b
    c.location = t + V(d).normalized() * r; c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = '//'; s.render.filepath = f.rsplit('/unduh', 1)[0] + '/hasil/' + nm + '.png'; bpy.ops.render.render(write_still=True)
