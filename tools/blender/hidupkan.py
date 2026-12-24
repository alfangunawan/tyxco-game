"""Menambah tulang rahang dan juntaian rambut ke monster supaya wajah dan rambutnya bisa bergerak.
blender -b -P hidupkan.py -- <masuk.glb> <keluar.glb> [folder foto]"""
import bpy, sys, math, mathutils
import numpy as np
arg = sys.argv[sys.argv.index('--') + 1:]; V = mathutils.Vector
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=arg[0])
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); mesh = max((o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups), key=lambda o: len(o.data.vertices))
me = mesh.data; M = mesh.matrix_world; P = np.array([tuple(M @ v.co) for v in me.vertices])
print('AKSI', [(a.name, tuple(a.frame_range)) for a in bpy.data.actions], 'VERT', len(P))
# Warna tiap titik, untuk membedakan rambut dari kulit.
img = None
for m in me.materials:
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            for l in n.inputs['Base Color'].links:
                q = l.from_node
                while q.type != 'TEX_IMAGE' and q.inputs and any(i.links for i in q.inputs): q = next(i for i in q.inputs if i.links).links[0].from_node
                if q.type == 'TEX_IMAGE': img = q.image
W, H = img.size; px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, -1)[:, :, :3]
uv = np.zeros((len(P), 2)); lp = np.array([l.vertex_index for l in me.loops]); u = np.zeros(len(me.loops) * 2); me.uv_layers.active.data.foreach_get('uv', u); uv[lp] = u.reshape(-1, 2)
terang = px[np.clip((uv[:, 1] % 1) * H, 0, H - 1).astype(int), np.clip((uv[:, 0] % 1) * W, 0, W - 1).astype(int)].mean(1)
x, y, z = P.T; smooth = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
# Rahang: bagian muka di bawah garis mulut.
muka = smooth(.045, .06, x) * (1 - smooth(.024, .034, np.abs(y))) * smooth(.838, .85, z)
rahang = muka * (1 - smooth(.872, .884, z)) * (terang > .12)
# Rambut: gelap, di luar muka, dari ubun-ubun sampai dada.
# Bobot kepala lama yang menentukan batasnya, supaya kabel di bahu tidak ikut robek.
kepala_i = {g.index for g in mesh.vertex_groups if g.name in ('Head', 'NeckTwist02', 'NeckTwist01', 'FacialBone')}
bk = np.array([sum(g.weight for g in v.groups if g.group in kepala_i) for v in me.vertices])
rambut = smooth(.35, .95, bk) * (1 - smooth(.86, .925, z)) * smooth(.045, .062, np.hypot(x - .03, y)) * (1 - muka) * (1 - smooth(.055, .07, x) * (1 - smooth(.02, .035, np.abs(y))))
n_untai = 7; sudut = np.arctan2(y, x - .03); ke = np.floor((sudut + math.pi) / (2 * math.pi) * n_untai).astype(int) % n_untai
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); I = arm.matrix_world.inverted(); eb = arm.data.edit_bones
def tulang(nama, induk, a, b): t = eb.new(nama); t.head = I @ V(a); t.tail = I @ V(b); t.parent = eb[induk]; t.use_connect = False
tulang('Rahang', 'Head', (.045, .002, .885), (.095, .002, .86))
for i in range(n_untai):
    a = (i + .5) / n_untai * 2 * math.pi - math.pi; q = (.03 + math.cos(a) * .07, math.sin(a) * .07)
    tulang(f'Rambut{i}a', 'Head', (*q, .915), (*q, .84)); tulang(f'Rambut{i}b', f'Rambut{i}a', (*q, .84), (*q, .74))
bpy.ops.object.mode_set(mode='OBJECT')
lama = {g.index: g for g in mesh.vertex_groups}; baru = {b.name: mesh.vertex_groups.new(name=b.name) for b in arm.data.bones if b.name.startswith(('Rahang', 'Rambut'))}
def pindah(i, bagian): # bagian: {tulang: bobot}, sisanya tetap di tulang lama
    s = 1 - sum(bagian.values())
    for g in list(me.vertices[i].groups):
        if g.group in lama: lama[g.group].add([i], g.weight * s, 'REPLACE')
    for n, w in bagian.items():
        if w > 1e-3: baru[n].add([i], float(w), 'REPLACE')
for i in np.nonzero(rahang > .02)[0]: pindah(int(i), {'Rahang': rahang[i]})
for i in np.nonzero(rambut > .02)[0]:
    b = float(np.clip((.86 - z[i]) / .06, 0, 1)); w = float(rambut[i]) * .92; pindah(int(i), {f'Rambut{ke[i]}a': w * (1 - b), f'Rambut{ke[i]}b': w * b})
print('RAHANG', int((rahang > .02).sum()), 'RAMBUT', int((rambut > .02).sum()))
if len(arg) > 2:
    s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x = s.render.resolution_y = 560; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .7, .72, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.4
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.type = 'ORTHO'; c.ortho_scale = .3; c.clip_start = .001
    ad = arm.animation_data; ad.action = None
    for t in ad.nla_tracks: t.mute = True
    for b in arm.pose.bones: b.matrix_basis = mathutils.Matrix()
    def putar(n, d, sumbu):
        b = arm.pose.bones[n]; bpy.context.view_layer.update(); m = b.matrix.copy(); p = m.to_translation(); r = (I.to_3x3() @ V(sumbu)).normalized(); b.matrix = mathutils.Matrix.Translation(p) @ mathutils.Matrix.Rotation(math.radians(d), 4, r) @ mathutils.Matrix.Translation(-p) @ m; bpy.context.view_layer.update()
    putar('Rahang', 38, (0, 1, 0))
    for i in range(n_untai): putar(f'Rambut{i}a', 14, (1, 0, 0)); putar(f'Rambut{i}b', 16, (1, 0, 0))
    for i, az in enumerate((0, 40, 90)):
        q = V((.03, 0, .87)); a = math.radians(az); co.location = q + V((math.cos(a), math.sin(a), 0)); co.rotation_euler = (q - co.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{arg[2]}/h{i}.png'; bpy.ops.render.render(write_still=True)
    for b in arm.pose.bones: b.matrix_basis = mathutils.Matrix()
    for t in ad.nla_tracks: t.mute = False
    bpy.data.objects.remove(co)
bpy.ops.export_scene.gltf(filepath=arg[1], export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS' if arm.animation_data and arm.animation_data.nla_tracks else 'ACTIONS', export_image_format='AUTO', export_yup=True)
