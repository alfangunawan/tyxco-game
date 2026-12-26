"""Kucing kampung: badan dari rangkaian kapsul yang dilebur, lalu dihaluskan. Warna titik menyimpan panjang bulu, kulit, dan ekor.
Koordinat ditulis seperti di Godot (x kanan, y atas, z depan) lalu dipindah ke Blender (x, -z, y)."""
import bpy, bmesh, sys, math, numpy as np
from mathutils import Vector as V, Matrix
KELUAR = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
B = lambda p: V((p[0], -p[2], p[1]))
bm = bmesh.new()
def bola(c, r, seg=20):
    r = (r, r, r) if isinstance(r, (int, float)) else r; m = Matrix.Translation(B(c)) @ Matrix.Diagonal((r[0], r[2], r[1], 1)); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1, matrix=m)
def kapsul(a, b, ra, rb, n=7, gepeng=(1, 1, 1)):
    for i in range(n + 1):
        t = i / n; r = ra + (rb - ra) * t; bola([a[k] + (b[k] - a[k]) * t for k in range(3)], tuple(r * g for g in gepeng), 16)
def garis(ps, rs, n=6, gepeng=(1, 1, 1)):
    for i in range(len(ps) - 1): kapsul(ps[i], ps[i + 1], rs[i], rs[i + 1], n, gepeng)
# Badan: dada dalam, perut naik ke belakang, punggung sedikit cekung.
garis([(0, .186, .118), (0, .184, .075), (0, .184, .02), (0, .190, -.045), (0, .196, -.10), (0, .197, -.145)], [.047, .056, .053, .049, .053, .042], 6, (.84, 1.0, 1))
garis([(0, .200, .085), (0, .232, .140), (0, .262, .172)], [.052, .045, .040], 6, (.90, 1, 1))
# Kepala.
bola((0, .287, .203), (.0415, .0375, .043)); bola((0, .296, .192), (.037, .030, .036))
for s in (-1, 1):
    bola((s * .0215, .2745, .214), (.0205, .0185, .021)); bola((s * .0095, .2705, .2435), (.0115, .0090, .0115)); bola((s * .018, .3035, .220), (.0135, .0085, .012))
kapsul((0, .300, .228), (0, .2795, .2515), .0125, .0072, 6); bola((0, .2620, .2385), (.0105, .0078, .0125))
# Kaki depan dan belakang.
for s in (-1, 1):
    garis([(s * .024, .200, .070), (s * .028, .160, .096), (s * .036, .118, .080), (s * .034, .056, .094), (s * .034, .020, .100)], [.028, .031, .0205, .0136, .0132], 9, (.88, 1, 1))
    bola((s * .034, .0125, .112), (.0165, .0118, .0205))
    garis([(s * .020, .196, -.105), (s * .030, .160, -.104), (s * .040, .118, -.076), (s * .038, .094, -.108), (s * .037, .064, -.146), (s * .036, .024, -.130)], [.044, .042, .0265, .0180, .0136, .0126], 9, (.80, 1, 1))
    bola((s * .036, .0120, -.112), (.0160, .0112, .0230))
    for j in range(4):
        x = (j - 1.5) * .0072; bola((s * .034 + x, .0095, .1285 - abs(j - 1.5) * .0030), (.0046, .0072, .0072), 10); bola((s * .036 + x, .0092, -.0925 - abs(j - 1.5) * .0030), (.0044, .0070, .0070), 10)
EKOR = [(0, .212, -.168), (0, .222, -.205), (.002, .252, -.240), (.006, .300, -.258), (.012, .350, -.252), (.020, .392, -.228), (.026, .414, -.196)]
garis(EKOR, [.0175, .0145, .0135, .0130, .0125, .0110, .0075], 6)
me = bpy.data.meshes.new('badan'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('badan', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
def pakai(nama, tipe, **k):
    m = o.modifiers.new(nama, tipe)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=nama)
pakai('r', 'REMESH', mode='VOXEL', voxel_size=.0026); pakai('s', 'SMOOTH', factor=.5, iterations=20)
# Telinga: lembar segitiga cekung dengan tebal nyata, ditambahkan setelah penghalusan lalu dilebur ulang.
bt = bmesh.new()
for s in (-1, 1):
    n, m = 14, 12; dalam_ = V((s * .0085, .3170, .1900)); luar = V((s * .0385, .2960, .1850)); ujung = V((s * .0385, .3640, .1830)); L = []
    for lap, t in ((0, 0), (1, .0032)):
        G = []
        for j in range(m + 1):
            v = j / m; brs = []
            for i in range(n + 1):
                u = i / n; k = 1 - (1 - v) ** .80 * (1 + .10 * math.sin(math.pi * v)); alas = dalam_.lerp(luar, u); p = alas.lerp(ujung + V((s * (u - .5) * .0022, 0, 0)), max(0, k)); c = 1 - (2 * u - 1) ** 2; p += V((0, 0, -.0125 * c * (1 - v) ** .6 + (.0011 if lap == 0 else -.0011))); p.x += s * .0030 * c * (1 - v); brs.append(bt.verts.new(B(p)))
            G.append(brs)
        L.append(G)
    for lap in (0, 1):
        for j in range(m):
            for i in range(n):
                q = [L[lap][j][i], L[lap][j][i + 1], L[lap][j + 1][i + 1], L[lap][j + 1][i]]; bt.faces.new(q if lap == 0 else q[::-1])
    for j in range(m):
        for i in (0, n): q = [L[0][j][i], L[0][j + 1][i], L[1][j + 1][i], L[1][j][i]]; bt.faces.new(q if i == 0 else q[::-1])
    for i in range(n):
        for j in (0, m): q = [L[0][j][i], L[1][j][i], L[1][j][i + 1], L[0][j][i + 1]]; bt.faces.new(q if j == 0 else q[::-1])
bmesh.ops.recalc_face_normals(bt, faces=bt.faces); bt.from_mesh(o.data); bt.to_mesh(o.data); n_telinga = 0; bt.free()
pass
pakai('d', 'DECIMATE', ratio=min(1, 11500 / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons))))
for p in o.data.polygons: p.use_smooth = True
# Warna titik: R panjang bulu, G kulit telanjang, B letak di ekor.
me = o.data; n = len(me.vertices); X = np.empty(n * 3); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); X = np.stack([X[:, 0], X[:, 2], -X[:, 1]], 1); N = np.empty(n * 3); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)
hal = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); jar = lambda c, r=(1, 1, 1): np.sqrt((((X - np.array(c)) / np.array(r)) ** 2).sum(1))
E_ = np.array(EKOR); par = np.zeros(n); dmin = np.full(n, 9.); ps = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(E_, axis=0), axis=1))]); ps /= ps[-1]
for i in range(len(E_) - 1):
    d = E_[i + 1] - E_[i]; t = np.clip(((X - E_[i]) @ d) / (d @ d), 0, 1); q = np.linalg.norm(X - E_[i] - t[:, None] * d, axis=1); k = q < dmin; dmin[k] = q[k]; par[k] = (ps[i] + (ps[i + 1] - ps[i]) * t)[k]
ekor = np.where((dmin < .022) & (X[:, 2] < -.170), np.maximum(par, .01), 0)
bulu = np.full(n, .62); bulu += .38 * hal(.16, .20, X[:, 1]) * hal(.13, .02, np.abs(X[:, 2] - .02) - .03) * 0
bulu = np.where(X[:, 1] < .11, .62 - .34 * hal(.11, .03, X[:, 1]), bulu); perut = hal(.0, -.8, N[:, 1]) * hal(.12, .15, X[:, 1]) * hal(.15, .10, np.abs(X[:, 2])); bulu += .35 * perut; bulu = np.where(ekor > 0, .85, bulu)
kep = hal(.17, .20, X[:, 2]) * hal(.235, .25, X[:, 1]); muka = hal(.215, .240, X[:, 2]) * hal(.245, .255, X[:, 1]); bulu = bulu * (1 - kep * .35) * (1 - muka * .55)
kulit = np.zeros(n)
for s in (-1, 1):
    a = np.array([s * .0235, .3065, .1875]); b = np.array([s * .0385, .3640, .1830]); d = b - a; t = ((X - a) @ d) / (d @ d); w = np.abs(X[:, 0] - (a[0] + t * d[0])); telinga = (t > .16) & (w < .020) & (X[:, 2] < .200) & (X[:, 2] > .165); dalam = telinga & (N[:, 2] > .15) & (t < .92) & (w < .0125 * np.clip(1.05 - t, 0, 1) ** .8); bulu[telinga] = np.minimum(bulu[telinga], .16); kulit[dalam] = .75; bulu[dalam] = .05
    bulu *= 1 - .95 * hal(.0150, .0095, jar((s * .0175, .2912, .2395))); 
hid = hal(.0085, .0050, jar((0, .2815, .2585), (1.15, .85, 1))); kulit = np.maximum(kulit, hid); bulu *= 1 - hid
bawah = (X[:, 1] < .0055) & (N[:, 1] < -.5); kulit[bawah] = .5; bulu[bawah] = 0
W = np.stack([np.clip(bulu, 0, 1), kulit, ekor, np.ones(n)], 1).astype(np.float32)
for _ in range(2): # haluskan panjang bulu antartitik
    ed = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); S = np.zeros(n); C = np.zeros(n)
    for a, b in ((0, 1), (1, 0)): np.add.at(S, ed[:, a], W[ed[:, b], 0]); np.add.at(C, ed[:, a], 1)
    W[:, 0] = W[:, 0] * .5 + .5 * S / np.maximum(C, 1)
c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', W.reshape(-1)); me.color_attributes.active_color = c; me.attributes.default_color_name = 'Color'
mt = bpy.data.materials.new('kucing_bulu'); me.materials.append(mt)
# Bola mata, dipisah supaya kelopaknya bisa menutup lewat shader.
bm = bmesh.new()
for s in (-1, 1): bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=.0112, matrix=Matrix.Translation(B((s * .0170, .2912, .2322))))
q = bpy.data.meshes.new('mata'); bm.to_mesh(q); bm.free(); mo = bpy.data.objects.new('mata', q); bpy.context.scene.collection.objects.link(mo); q.materials.append(bpy.data.materials.new('kucing_mata'))
for p in q.polygons: p.use_smooth = True
# Kumis: pita sangat tipis yang melengkung.
bm = bmesh.new(); import random; random.seed(4)
for s in (-1, 1):
    for i in range(9):
        r = i // 3; a = V((s * (.012 + (i % 3) * .0028), .2735 - r * .0028, .2505 - (i % 3) * .003)); ar = V((s * 1, .16 - r * .17 + random.uniform(-.05, .05), .16 - (i % 3) * .16)).normalized(); p = random.uniform(.045, .060); titik = [a + ar * p * t + V((0, -.010 * t * t, -.012 * t * t)) for t in (0, .33, .66, 1)]
        for j in range(3):
            w0, w1 = .00034 * (1 - j / 3), .00034 * (1 - (j + 1) / 3); f = [bm.verts.new(B(x)) for x in (titik[j] + V((0, w0, 0)), titik[j] - V((0, w0, 0)), titik[j + 1] - V((0, w1, 0)), titik[j + 1] + V((0, w1, 0)))]; bm.faces.new(f)
q = bpy.data.meshes.new('kumis'); bm.to_mesh(q); bm.free(); ku = bpy.data.objects.new('kumis', q); bpy.context.scene.collection.objects.link(ku); q.materials.append(bpy.data.materials.new('kucing_kumis'))
print('CATAT', len(me.vertices), sum(len(p.vertices) - 2 for p in me.polygons), 'rentang', X.min(0).round(3), X.max(0).round(3))
if 'lihat' in KELUAR:
    import os; sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'VERTEX' if 'warna' in KELUAR else 'SINGLE'; sc.display.shading.show_cavity = True; sc.render.resolution_x = 900; sc.render.resolution_y = 700
    for i, (p, k) in enumerate((((.75, .33, .35), (0, .2, .02)), ((.02, .30, .62), (0, .27, .2)), ((-.5, .5, -.5), (0, .2, 0)), ((.28, .33, .48), (0, .28, .2)))):
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.lens = 60 if i in (0, 2) else 85; cam.location = B(p); cam.rotation_euler = (B(k) - B(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(cam); sc.camera = cam; sc.render.filepath = os.path.abspath(f'tmp/kucing_{i}.png'); bpy.ops.render.render(write_still=True)
else:
    bpy.ops.export_scene.gltf(filepath=KELUAR[0], export_format='GLB', export_yup=True, export_normals=True, export_texcoords=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_animations=False)
