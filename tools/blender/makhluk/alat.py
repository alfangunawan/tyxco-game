"""Alat bersama di Blender: adegan, jala dari larik, bahan (dari uji-blender/umum.py), panggang."""
import sys, os; sys.dont_write_bytecode = True; _S = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _S); sys.path.insert(1, _S + '/../../../uji-blender/skrip')
from umum import *; import umum, numpy as np, time
K = os.path.normpath(_S + '/..').replace('\\', '/') + '/'; umum.OUT = K + 'tmp/'
def argumen(): return sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def jala(nama, P, F, m=None, uv=None, halus=True, idx=None):
    """P (n,3); F daftar muka; uv (jumlah sudut,2) menurut urutan sudut."""
    me = bpy.data.meshes.new(nama); me.from_pydata(np.asarray(P, float).tolist(), [], [list(map(int, f)) for f in F]); o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o)
    for q in (m if isinstance(m, (list, tuple)) else [m] if m else []): me.materials.append(q)
    if uv is not None: u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), halus))
    if idx is not None: me.polygons.foreach_set('material_index', np.asarray(idx, np.int32))
    me.update(); return o
def titik(o, n='co'): v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get(n, v); return v.reshape(-1, 3)
def atur(o, P): o.data.vertices.foreach_set('co', np.asarray(P, float).ravel()); o.data.update()
def muka3(o): o.data.calc_loop_triangles(); t = np.empty(len(o.data.loop_triangles) * 3, int); o.data.loop_triangles.foreach_get('vertices', t); return t.reshape(-1, 3)
def pilih(q): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in q]; bpy.context.view_layer.objects.active = q[0]
def terap(o, jenis, **k):
    m = o.modifiers.new('x', jenis)
    for a, v in k.items(): setattr(m, a, v)
    pilih([o]); bpy.ops.object.modifier_apply(modifier='x')
def panggang(o, nama, uk, sampel=8, ao=.05, jenis=('warna', 'orm', 'normal'), dari=None, julur=.01, jauh=.03, tepi=10):
    """Panggang bahan Principled (atau dari objek padat `dari`) ke tek/<nama>_<jenis>.png lewat UV aktif."""
    s = bpy.context.scene; s.cycles.samples = sampel; s.cycles.use_denoising = False; b = s.render.bake; b.margin = tepi; b.use_selected_to_active = bool(dari); b.cage_extrusion = julur; b.max_ray_distance = jauh
    if dari: tj = bpy.data.materials.new('tuj'); tj.use_nodes = True; asal_m = list(o.data.materials); o.data.materials.clear(); o.data.materials.append(tj)
    sumber = {m for q in (dari or [o]) for m in q.data.materials if m}; pilih([o]) if not dari else (pilih(list(dari) + [o]), setattr(bpy.context.view_layer.objects, 'active', o))
    for j in jenis:
        im = bpy.data.images.new(f'{nama}_{j}', uk, uk, alpha=False); im.colorspace_settings.name = 'sRGB' if j == 'warna' else 'Non-Color'; pulih = []
        for m in ({tj} if dari else sumber): x = m.node_tree.nodes.new('ShaderNodeTexImage'); x.image = im; [setattr(n, 'select', False) for n in m.node_tree.nodes]; x.select = True; m.node_tree.nodes.active = x; pulih.append((m.node_tree, None, None, [x]))
        if j != 'normal':
            for m in sumber:
                t = m.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); em = t.nodes.new('ShaderNodeEmission'); baru = [em]; asal = out.inputs[0].links[0].from_socket
                def ambil(sok, ke): t.links.new(sok.links[0].from_socket, ke) if sok.is_linked else setattr(ke, 'default_value', sok.default_value)
                if j == 'warna': ambil(p.inputs['Base Color'], em.inputs[0])
                else: c = t.nodes.new('ShaderNodeCombineColor'); a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 12; a.inputs['Distance'].default_value = ao; baru += [c, a]; t.links.new(a.outputs['AO'], c.inputs[0]); ambil(p.inputs['Roughness'], c.inputs[1]); ambil(p.inputs['Metallic'], c.inputs[2]); t.links.new(c.outputs[0], em.inputs[0])
                t.links.new(em.outputs[0], out.inputs[0]); pulih.append((t, out, asal, baru))
        bpy.ops.object.bake(type='NORMAL' if j == 'normal' else 'EMIT', use_clear=True, margin=tepi, use_selected_to_active=bool(dari), cage_extrusion=julur, max_ray_distance=jauh)
        for t, out, asal, baru in pulih:
            if out: t.links.new(asal, out.inputs[0])
            [t.nodes.remove(n) for n in baru]
        im.filepath_raw = K + f'tek/{nama}_{j}.png'; im.file_format = 'PNG'; im.save(); print('CATAT panggang', nama, j, uk, flush=True)
    if dari: o.data.materials.clear(); [o.data.materials.append(m) for m in asal_m]
