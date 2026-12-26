"""pandang.py -- berkas.npz keluaran [pusatx,y,z ukuran] : potret ortografis 6 arah dengan bahan tanah liat (Workbench)."""
import bpy, sys, numpy as np
from mathutils import Vector as V, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
d = np.load(a[0]); P, F = d['P'], d['F']; me = bpy.data.meshes.new('t'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('t', me); s.collection.objects.link(o)
for p in me.polygons: p.use_smooth = True
if len(a) > 2: c = V([float(x) for x in a[2].split(',')][:3]); uk = float(a[2].split(',')[3])
else: c = V(((P.min(0) + P.max(0)) / 2).tolist()); uk = float((P.max(0) - P.min(0)).max()) * 1.05
arah = {'x+': ((1, 0, 0), (0, 0, 1)), 'x-': ((-1, 0, 0), (0, 0, 1)), 'y+': ((0, 1, 0), (0, 0, 1)), 'y-': ((0, -1, 0), (0, 0, 1)), 'z+': ((0, 0, 1), (0, 1, 0)), 'z-': ((0, 0, -1), (0, 1, 0))}
s.render.engine = 'BLENDER_WORKBENCH'; h = s.display.shading; h.light = 'STUDIO'; h.show_cavity = True; h.cavity_type = 'BOTH'; h.color_type = 'SINGLE'; h.single_color = (.62, .47, .38); s.render.resolution_x = s.render.resolution_y = 1000; s.world = bpy.data.worlds.new('w')
k = bpy.data.cameras.new('k'); k.type = 'ORTHO'; k.ortho_scale = uk; k.clip_start = .001; K = bpy.data.objects.new('k', k); s.collection.objects.link(K); s.camera = K
for n in (a[3].split(',') if len(a) > 3 else arah):
    z, y = (V(q) for q in arah[n]); x = y.cross(z); K.matrix_world = Matrix.Translation(c + z * .5) @ Matrix((x, y, z)).transposed().to_4x4(); s.render.filepath = a[1] + '_' + n.replace('+', 'p').replace('-', 'm') + '.png'; bpy.ops.render.render(write_still=True)
print('CATAT pusat', [round(v, 4) for v in c], 'ukuran', round(uk, 4))
