"""npz -> objek Blender + AO ke warna titik + rangka. Simpan tmp/daftar.blend. -- [lihat sudut,...]"""
import sys; sys.path.insert(0, "D:/CLAUDE-CODE/tyxco-game/.tools/kerja/makhluk/skrip")
from alat import *
a = argumen(); s = mulai(); d = np.load(K + 'tmp/daftar.npz'); TEKS = {'kertas': 'daftar', 'mulut': 'daftar_mulut'}; WN = {'tali': (.20, .15, .09), 'alat': (.30, .20, .09)}
def bahan(n):
    p = Pohon('daftar_' + n); at = p.n('Attribute', attribute_name='Color'); sc = p.n('SeparateColor'); p.t.links.new(at.outputs[0], sc.inputs[0]); ao, kt = sc.outputs[0], sc.outputs[1]
    if n in TEKS:
        t = lambda j, dt: p.gambar(K + f'tek/{TEKS[n]}_{j}.png', uv=True, data=dt).outputs[0]; o = p.n('SeparateColor'); p.t.links.new(t('orm', True), o.inputs[0]); w = t('warna', False)
        if n == 'kertas': w = p.campur(p.kali(o.outputs[2], .9), w, (.02, .025, .09))
        r = o.outputs[1]
    else: w, r = WN[n], .8
    w = p.campur(p.kali(kt, .85), w, p.campur(1., w, (.10, .075, .05), 'MULTIPLY')); w = p.campur(1., w, p.campur(ao, (.05, .04, .035), (1., 1., 1.)), 'MULTIPLY'); m = p.jadi(w, r)
    if n in TEKS: nm = p.n('NormalMap'); p.t.links.new(t('normal', True), nm.inputs[1]); p.t.links.new(nm.outputs[0], p.b.inputs['Normal'])
    return m
BM = [bahan(n) for n in ('kertas', 'tali', 'alat', 'mulut')]; OB = {}; nama = [str(x) for x in d['nama']]
for n in ('badan', 'muka'):
    g = lambda q: d[f'{n}_{q}']; F = g('F'); uv = g('UV')[F.ravel()] * [1, -1] + [0, 1]; pakai = np.unique(g('M')); o = jala(n, g('V'), F, [BM[i] for i in pakai], uv=uv, idx=np.searchsorted(pakai, g('M'))); u = o.data.uv_layers.new(name='L'); u.data.foreach_set('uv', (g('L')[F.ravel()] * [1, -1] + [0, 1]).astype(np.float32).ravel()); C = g('C').astype(np.float32); ca = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', C.ravel()); ao = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); OB[n] = o
s.world.light_settings.distance = .22; s.cycles.samples = 64; s.render.bake.target = 'VERTEX_COLORS'
for n, o in OB.items():
    o.data.color_attributes.active_color = o.data.color_attributes['AO']; pilih([o]); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); v = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['AO'].data.foreach_get('color', v); v = v.reshape(-1, 4); C = d[f'{n}_C'].astype(np.float32); C[:, 0] *= np.clip(.16 + 1.9 * v[:, 0], 0, 1); o.data.color_attributes['Color'].data.foreach_set('color', C.ravel()); o.data.color_attributes.remove(o.data.color_attributes['AO']); o.data.color_attributes.active_color = o.data.color_attributes['Color']; print('CATAT AO', n, v[:, 0].mean().round(3))
s.render.bake.target = 'IMAGE_TEXTURES'
# Rangka: semua tulang tegak (sumbu sama dengan dunia) supaya klip mudah ditulis sebagai matriks.
ad = bpy.data.armatures.new('rangka'); ar = bpy.data.objects.new('rangka', ad); s.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode='EDIT'); NM = [n for n in nama if n[0] != '_']
for n, p, i in zip(nama, d['pangkal'], d['induk']):
    if n[0] == '_': continue
    e = ad.edit_bones.new(n); e.head = V(p.tolist()); e.tail = V(p.tolist()) + V((0, 0, .06)); e.roll = 0; e.parent = ad.edit_bones[str(i)] if i else None
bpy.ops.object.mode_set(mode='OBJECT')
for n, o in OB.items():
    WI, WT = d[f'{n}_WI'], d[f'{n}_WT']
    for j, q in enumerate(NM):
        m = np.where(WI == j, WT, 0).sum(1); k = np.nonzero(m > .001)[0]
        if len(k):
            g = o.vertex_groups.new(name=q); bk = np.round(m[k] * 50) / 50
            for x in np.unique(bk):
                if x > 0: g.add(k[bk == x].tolist(), float(x), 'REPLACE')
    md = o.modifiers.new('a', 'ARMATURE'); md.object = ar; o.parent = ar
    kel = [q[len(n) + 3:] for q in d.files if q.startswith(f'{n}_D_')]
    if kel:
        o.shape_key_add(name='Basis')
        for q in ('mulut_a', 'mulut_b', 'mulut_c', 'rongga'): sk = o.shape_key_add(name=q, from_mix=False); sk.data.foreach_set('co', (d[f'{n}_V'] + d[f'{n}_D_{q}']).astype(np.float32).ravel()); sk.value = 0
bpy.ops.wm.save_as_mainfile(filepath=K + 'tmp/daftar.blend')
if a and a[0] == 'lihat': exec(open(K + 'skrip/potret_daftar.py', encoding='utf8').read())
