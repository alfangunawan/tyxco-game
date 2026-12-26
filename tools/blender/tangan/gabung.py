"""Rangka + kulit + lengan baju -> game/aset/tangan/lengan.glb"""
import bpy, numpy as np, json, os, sys
from mathutils import Matrix, Vector as V
W = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/tangan/'; KE = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
K = json.load(open(W + 'data/rangka.json')); JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking']; TUL = ['siku', 'tangan'] + [f'{j}{i}' for j in JARI for i in (1, 2, 3)]
BAHU = np.array([.17, -.02, -.22]); SIKU = BAHU + [0, .28, 0]; PGL = SIKU + [0, .26, 0]
ar = bpy.data.armatures.new('Rangka'); A = bpy.data.objects.new('Rangka', ar); s.collection.objects.link(A); bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT')
def tulang(nm, M, pj, induk): e = ar.edit_bones.new(nm); e.head = (0, 0, 0); e.tail = (0, pj, 0); e.matrix = Matrix(M.tolist()); e.length = pj; e.use_connect = False; e.parent = ar.edit_bones.get(induk) if induk else None
def M4(p, R=np.eye(3)): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p; return M
def cermin(M, kiri):
    if not kiri: return M
    C = np.diag([-1., 1, 1]); R = C @ M[:3, :3]; R[:, 0] *= -1; return M4(C @ M[:3, 3], R)
for S, kr in (('kanan', 0), ('kiri', 1)):
    y = BAHU - np.array([.055, -.045, -.195]); pj = np.linalg.norm(y); y /= pj; z = np.array([0, 0, 1.]); z -= z @ y * y; z /= np.linalg.norm(z); T = lambda n, M, p, i: tulang(f'{n}_{S}', cermin(M, kr), p, f'{i}_{S}' if i else None)
    T('bahu', M4([.055, -.045, -.195], np.stack([np.cross(y, z), y, z], 1)), pj, None); T('lengan', M4(BAHU), .28, 'bahu'); T('lipat', M4(SIKU), .05, 'lengan'); T('siku', M4(SIKU), .26, 'lengan'); T('puntir', M4(SIKU + [0, .13, 0]), .13, 'siku'); T('tangan', M4(PGL), .08, 'siku')
    for j in JARI:
        q = [np.array(K['tulang'][f'{j}{i}']) for i in (1, 2, 3)]; u = np.array(K['ujung'][j])
        for i in range(3): M = q[i].copy(); p = np.linalg.norm((q[i + 1][:3, 3] if i < 2 else u) - M[:3, 3]); M[:3, 3] += PGL; T(f'{j}{i+1}', M, p, 'tangan' if i == 0 else f'{j}{i}')
bpy.ops.object.mode_set(mode='OBJECT')
def bahan(nm):
    m = bpy.data.materials.new(nm); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    def im(f, data): x = t.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(f); x.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return x
    p = W + f'data/{nm}_'; w = im(p + 'warna.jpg', False); t.links.new(w.outputs[0], b.inputs['Base Color']); o = im(p + 'orm.jpg', True); q = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(o.outputs[0], q.inputs[0]); t.links.new(q.outputs[1], b.inputs['Roughness']); t.links.new(q.outputs[2], b.inputs['Metallic'])
    n = im(p + 'normal.png', True); r = t.nodes.new('ShaderNodeNormalMap'); t.links.new(n.outputs[0], r.inputs['Color']); t.links.new(r.outputs[0], b.inputs['Normal'])
    g = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if not g.interface.items_tree: g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    x = t.nodes.new('ShaderNodeGroup'); x.node_tree = g; t.links.new(q.outputs[0], x.inputs['Occlusion']); m.use_backface_culling = nm == 'lengan_kulit'; return m
def buat(nm, P, T3, U3, bobot, S, mat):  # bobot {tulang: larik}; tiap bagian [(P,T3,U3,bobot,mat)]
    me = bpy.data.meshes.new(nm); me.from_pydata(P.tolist(), [], T3.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(T3)); me.uv_layers.new(name='UVMap').data.foreach_set('uv', U3.astype('f').ravel()); o = bpy.data.objects.new(nm, me); s.collection.objects.link(o)
    for m in mat: me.materials.append(m)
    for b, w in bobot.items():
        g = o.vertex_groups.new(name=f'{b}_{S}')
        for i in np.nonzero(w > .004)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
    return o
a = np.load(W + 'data/atlas.npz'); n = int(a['n']); mk = bahan('lengan_kulit'); kain = W + 'data/kain.npz'; mb = bahan('lengan_kain') if os.path.exists(kain) else None; hasil = []
for S, kr in (('kanan', 0), ('kiri', 1)):
    P = a['P'][n * kr:n * (kr + 1)]; k = (a['T3'][:, 0] >= n) == bool(kr); T3 = a['T3'][k] - n * kr; U3 = a['U3'][k]; Ww = a['W']; bb = {t: Ww[:, i].copy() for i, t in enumerate(TUL)}; ramp = np.clip((P[:, 1] + .26) / .26, 0, 1); q = bb['siku']; bb['puntir'] = q * ramp; bb['siku'] = q * (1 - ramp); ck = np.array([(-1.5 if kr == 0 else 1.5), 0, 2.]) / 1000; f = 1 - .24 * np.clip((-.013 - P[:, 1]) / .04, 0, 1); P = P.copy(); P[:, [0, 2]] = (P[:, [0, 2]] - ck[[0, 2]]) * f[:, None] + ck[[0, 2]]; P = P + PGL * ([-1, 1, 1] if kr else [1, 1, 1]); mat = [mk]; im = np.zeros(len(T3), int)
    if mb:
        d = np.load(kain); Pk, Tk, Uk = d[f'P_{S}'], d[f'T_{S}'], d[f'U_{S}']; T3 = np.r_[T3, Tk + len(P)]; U3 = np.r_[U3, Uk]; im = np.r_[im, np.ones(len(Tk), int)]; nb = {t: np.zeros(len(Pk)) for t in bb}
        for t in ('lengan', 'lipat', 'siku', 'puntir', 'tangan', 'bahu'): nb[t] = d[f'W_{S}_{t}'] if f'W_{S}_{t}' in d else np.zeros(len(Pk))
        bb = {t: np.r_[bb.get(t, np.zeros(len(P))), nb[t]] for t in nb}; P = np.r_[P, Pk]; mat.append(mb)
    o = buat(f'lengan_{S}_jaring', P, T3, U3, bb, S, mat); o.data.polygons.foreach_set('material_index', im.tolist()); o.parent = A; o.modifiers.new('r', 'ARMATURE').object = A; hasil.append(o); print('CATAT', o.name, 'titik', len(P), 'segitiga', len(T3))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=KE, export_format='GLB', export_yup=True, export_tangents=True, export_normals=True, export_skins=True, export_influence_nb=4, export_animations=False, export_image_format='AUTO', export_def_bones=False, export_rest_position_armature=True)
bpy.ops.wm.save_as_mainfile(filepath=W + 'lengan.blend'); print('CATAT glb', round(os.path.getsize(KE) / 1e6, 2), 'MB')
