import bpy, sys, numpy as np, json
from mathutils import Vector as V, Matrix
W = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/tangan/'; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; d = np.load(W + 'data/diam3.npz'); K = json.load(open(W + 'data/rangka.json')); me = bpy.data.meshes.new('t'); me.from_pydata(d['P'].tolist(), [], d['F'].tolist()); o = bpy.data.objects.new('t', me); s.collection.objects.link(o)
for p in me.polygons: p.use_smooth = True
s.render.engine = 'BLENDER_WORKBENCH'; h = s.display.shading; h.light = 'STUDIO'; h.show_cavity = True; h.cavity_type = 'BOTH'; h.color_type = 'SINGLE'; h.single_color = (.62, .47, .38); s.render.resolution_x = s.render.resolution_y = 700; s.world = bpy.data.worlds.new('w')
k = bpy.data.cameras.new('k'); k.type = 'ORTHO'; k.ortho_scale = .032; k.clip_start = .001; C = bpy.data.objects.new('k', k); s.collection.objects.link(C); s.camera = C
for j in ('jempol',):
    B = np.array(K['tulang'][j + '3']); L = np.linalg.norm(np.array(K['ujung'][j]) - B[:3, 3]); c = B[:3, 3] + B[:3, 1] * (L - .010); x, y, z = (V(B[:3, i].tolist()) for i in range(3)); print('CATAT', j, 'panjang', round(L * 1000, 1))
    C.matrix_world = Matrix.Translation(V(c.tolist()) + z * .08) @ Matrix((x, y, z)).transposed().to_4x4(); s.render.filepath = W + f'hasil/n_{j}.png'; bpy.ops.render.render(write_still=True)
