"""Memotong lengan kanan tokoh Rocketbox dan menekuk jarinya, untuk tangan orang pertama.
blender -b -P tangan.py -- <model.fbx> <folder keluaran> [folder foto periksa]"""
import bpy, sys, math, mathutils
arg = sys.argv[sys.argv.index('--') + 1:]
V = mathutils.Vector
POSE = {  # derajat tekuk tiap ruas: ibu jari, telunjuk, tengah, manis, kelingking
    'senter': [(20, 25, 20), (55, 70, 40), (62, 74, 42), (66, 74, 42), (70, 74, 42)],
    'rokok': [(18, 20, 10), (22, 18, 8), (24, 20, 10), (52, 66, 40), (60, 70, 40)],
}
def muat():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.wm.fbx_import(filepath=arg[0])
    except Exception: bpy.ops.import_scene.fbx(filepath=arg[0])
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); mesh = [o for o in bpy.data.objects if o.type == 'MESH']
    return arm, mesh
for nama, tekuk in POSE.items():
    arm, mesh = muat(); P = arm.pose.bones; awal = P[0].name.split(' ')[0]; H = lambda s: P[awal + ' R ' + s]
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    bpy.context.view_layer.update()
    tangan, siku = H('Hand'), H('Forearm'); ujung = lambda b: arm.matrix_world @ b.head
    print('TULANG', [b.name for b in P if ' R ' in b.name and ('Finger' in b.name or 'Hand' in b.name or 'arm' in b.name.lower())])
    arah = (ujung(H('Finger2')) - ujung(tangan)).normalized(); lintang = (ujung(H('Finger1')) - ujung(H('Finger4'))).normalized()
    telapak = arah.cross(lintang).normalized()  # tanda diperiksa lewat ibu jari
    if telapak.dot(ujung(H('Finger02')) - ujung(H('Finger1'))) < 0: telapak = -telapak
    for i, t in enumerate(tekuk):
        for j, d in enumerate(t):
            b = H('Finger' + str(i) + ('' if j == 0 else str(j)))
            sumbu = arah.cross(telapak).normalized() if i else (arah * .7 + telapak * .3).cross(lintang * -1).normalized()
            m = b.matrix.copy(); r = (arm.matrix_world.inverted().to_3x3() @ sumbu).normalized(); p = m.to_translation()
            b.matrix = mathutils.Matrix.Translation(p) @ mathutils.Matrix.Rotation(math.radians(d), 4, r) @ mathutils.Matrix.Translation(-p) @ m
            bpy.context.view_layer.update()
    asal = ujung(tangan); maju = (asal - ujung(siku)).normalized(); atas = -telapak; kanan = maju.cross(atas).normalized(); atas = kanan.cross(maju).normalized()
    R = mathutils.Matrix((kanan, maju, atas))  # x kanan, y maju, z punggung tangan (glTF: -z maju, y atas)
    simpan = {awal + ' R ' + s for s in ('Hand', 'Forearm', 'ForeTwist', 'ForeTwist1')} | {b.name for b in P if ' R Finger' in b.name}
    dg = bpy.context.evaluated_depsgraph_get(); hasil = []
    for o in mesh:
        grup = {g.index: g.name for g in o.vertex_groups}; ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
        pakai = [sum(g.weight for g in v.groups if grup.get(g.group) in simpan) > .5 for v in o.data.vertices]
        import bmesh
        b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v in b.verts if not pakai[v.index]], context='VERTS')
        for v in b.verts: v.co = R @ ((o.matrix_world @ v.co) - asal)
        b.to_mesh(me); b.free()
        if len(me.vertices) == 0: continue
        n = bpy.data.objects.new(nama, me); bpy.context.collection.objects.link(n); hasil.append(n); print('BAGIAN', o.name, len(me.vertices), [m.name for m in me.materials], [round(x, 3) for x in n.dimensions])
    for o in mesh + [arm]: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in hasil:
        o.select_set(True)
        for m in o.data.materials: # tekstur dipasang di game
            if m.node_tree: m.node_tree.nodes.clear()
    bpy.ops.export_scene.gltf(filepath=f'{arg[1]}/{nama}.glb', use_selection=True, export_format='GLB', export_materials='EXPORT', export_yup=True)
    if len(arg) > 2:
        s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = s.render.resolution_y = 420; c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.type = 'ORTHO'; c.ortho_scale = .45; c.clip_start = .001
        for i, d in enumerate((V((0, 0, 1)), V((-1, 0, .001)), V((.5, -1, .6)))):
            co.location = V((0, -.05, 0)) + d.normalized() * 1; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{arg[2]}/{nama}{i}.png'; bpy.ops.render.render(write_still=True)
