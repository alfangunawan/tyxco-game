"""tmp/daftar.blend -> tmp/daftar_polos.glb (jala, tulang, blendshape; tanpa gambar dan klip)"""
import sys; sys.path.insert(0, "D:/CLAUDE-CODE/tyxco-game/.tools/kerja/makhluk/skrip")
from alat import *
bpy.ops.wm.open_mainfile(filepath=K + 'tmp/daftar.blend')
for m in bpy.data.materials: m.node_tree.nodes.clear() if m.use_nodes and m.name.startswith('daftar_') else None
for m in bpy.data.materials:
    if m.name.startswith('daftar_'): m.node_tree.links.new(m.node_tree.nodes.new('ShaderNodeBsdfPrincipled').outputs[0], m.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0])
o = [bpy.data.objects[n] for n in ('rangka', 'badan', 'muka')]; pilih(o)
bpy.ops.export_scene.gltf(filepath=K + 'tmp/daftar_polos.glb', use_selection=True, export_format='GLB', export_yup=True, export_materials='EXPORT', export_image_format='NONE', export_tangents=False, export_normals=True, export_animations=False, export_morph=True, export_morph_normal=True, export_skins=True, export_def_bones=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_influence_nb=4, export_rest_position_armature=True)
