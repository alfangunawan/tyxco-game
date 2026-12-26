import bpy, sys
f = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.open_mainfile(filepath=f)
for o in bpy.data.objects:
    if o.type == 'MESH' and ('hand' in o.name.lower() or 'body' in o.name.lower()): print('CATAT', o.name, len(o.data.vertices), len(o.data.polygons), [m.type + (str(m.total_levels) if m.type == 'MULTIRES' else '') for m in o.modifiers], [u.name for u in o.data.uv_layers], [round(x, 3) for x in o.dimensions], [round(x,3) for x in o.location], [v.name for v in o.vertex_groups][:5], [a.name for a in o.data.attributes][:14])
for a in ('license', 'copyright', 'author', 'description'):
    for c in bpy.data.objects:
        if c.asset_data and getattr(c.asset_data, a, ''): print('CATAT', a, c.name, getattr(c.asset_data, a)[:150]); break
print('CATAT', [i.name for i in bpy.data.images][:20], [t.name for t in bpy.data.texts])
