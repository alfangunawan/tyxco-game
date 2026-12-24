"""Membuat pocong: kain kafan berlipat yang diikat di lima tempat, dengan muka tokoh Rocketbox di dalamnya.
blender -b -P pocong.py -- <model.fbx untuk muka> <folder keluaran> [folder foto]"""
import bpy, sys, math, bmesh, mathutils
import numpy as np
arg = sys.argv[sys.argv.index('--') + 1:]; V = mathutils.Vector; rng = np.random.default_rng(13)
bpy.ops.wm.read_factory_settings(use_empty=True)
def noise(a, h, benih):  # derau halus dari jumlah sinus
    r = np.random.default_rng(benih); s = 0
    for k in range(9): f1, f2, p, w = r.integers(1, 5 + k), r.uniform(.6, 3 + k * 1.6), r.uniform(0, 6.28), 1 / (1 + k * .45); s = s + w * np.sin(a * f1 + h * f2 * 6.28 + p)
    return s / 3.2
# Penampang dari kaki ke ujung ikatan: tinggi, jari-jari x, jari-jari y, geser depan.
PROFIL = [(.0, .115, .15, .02), (.05, .125, .165, .02), (.13, .10, .11, .0), (.17, .078, .085, .0), (.21, .10, .105, 0), (.4, .135, .125, 0), (.62, .15, .135, .005), (.70, .132, .118, .0), (.78, .155, .14, 0), (.98, .19, .15, 0), (1.12, .172, .138, 0), (1.18, .178, .142, 0), (1.32, .215, .155, 0), (1.42, .22, .15, 0), (1.49, .155, .12, .005), (1.535, .108, .105, .015), (1.58, .115, .118, .02), (1.66, .128, .138, .02), (1.75, .122, .135, .012), (1.80, .085, .095, .0), (1.83, .04, .042, -.005), (1.86, .034, .034, -.01), (1.91, .075, .06, -.02), (1.97, .095, .05, -.035), (1.985, .06, .02, -.04)]
P = np.array(PROFIL); NH, NA = 210, 128; hs = np.linspace(0, P[-1, 0], NH); ang = np.linspace(0, 2 * math.pi, NA, endpoint=False)
interp = lambda k: np.interp(hs, P[:, 0], P[:, k]); rx, ry, gx = interp(1), interp(2), interp(3)
for q in (rx, ry): q[:] = np.convolve(np.pad(q, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
ikat = np.array([.17, .70, 1.12, 1.52, 1.845]); jarak = np.min(np.abs(hs[:, None] - ikat), 1)
A, Hh = np.meshgrid(ang, hs)
lipat = np.zeros_like(A)
for i, h in enumerate(ikat): d = np.abs(Hh - h); lipat += np.exp(-(d / .11) ** 2) * (np.abs(np.sin(A * (9 + i % 3) + 5 * noise(A, Hh, i + 3))) - .5) * .024
silang = np.sin(A * 2 + Hh * 9 + 2.2 * noise(A, Hh, 21)); dal = noise(A, Hh, 5) * .009 + (np.abs(silang) ** .6 * np.sign(silang)) * .006 + noise(A * 2, Hh * 3, 9) * .004
r = 1 + (lipat + dal) / np.maximum(.03, rx)[:, None]; mu = np.cos(A)
# Lubang muka: kain terbuka di depan kepala.
hl = (Hh - 1.652) / .082; al = np.angle(np.exp(1j * A)) / .62; buka = np.sqrt(hl ** 2 + al ** 2)
luar = buka >= 1; sisi = np.zeros_like(luar)
for di in (-1, 0, 1):
    for dj in (-1, 0, 1): sisi |= np.roll(np.roll(luar, di, 0), dj, 1)
sisi &= ~luar; sk = 1 / np.maximum(buka, .3); A = np.where(sisi, al * sk * .62, A); Hh = np.where(sisi, 1.652 + hl * sk * .082, Hh); buka = np.where(sisi, 1.0, buka)  # tepi lubang dirapatkan ke elips
X = np.cos(A) * ry[:, None] * r + gx[:, None]; Y = np.sin(A) * rx[:, None] * r  # +x depan
bibir = np.exp(-((buka - 1.08) / .16) ** 2) * .016; X += bibir * np.cos(A); Y += bibir * np.sin(A)
me = bpy.data.meshes.new('kafan'); v = np.stack([X, Y, Hh], -1).reshape(-1, 3); f = []
for i in range(NH - 1):
    for j in range(NA):
        k = (j + 1) % NA; q = (i * NA + j, i * NA + k, (i + 1) * NA + k, (i + 1) * NA + j)
        if min(buka.reshape(-1)[list(q)]) < .999: continue
        f.append(q)
me.from_pydata(v.tolist(), [], f); uvl = me.uv_layers.new(name='uv')
for p in me.polygons:
    js = [me.loops[l].vertex_index % NA for l in p.loop_indices]; lebar = max(js) - min(js) > NA // 2
    for l, j in zip(p.loop_indices, js): vi = me.loops[l].vertex_index; uvl.data[l].uv = ((j + (NA if lebar and j < NA // 2 else 0)) / NA, hs[vi // NA] / 2)
kain = bpy.data.objects.new('kafan', me); bpy.context.collection.objects.link(kain); me.materials.append(bpy.data.materials.new('kafan'))
for p in me.polygons: p.use_smooth = True
# Tali pengikat.
for n, h in enumerate(ikat):
    i = int(np.argmin(np.abs(hs - h)))
    for putaran in range(2 if n < 4 else 3):
        cu = bpy.data.curves.new('tali', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0065; cu.bevel_resolution = 2; sp = cu.splines.new('NURBS'); sp.points.add(31); sp.use_cyclic_u = True
        for j in range(32): a = j / 32 * 2 * math.pi; q = j * NA // 32; sp.points[j].co = (X[i, q] + math.cos(a) * .006, Y[i, q] + math.sin(a) * .006, h + (putaran - .5) * .014 + math.sin(a * 2 + putaran) * .004, 1)
        o = bpy.data.objects.new('tali', cu); bpy.context.collection.objects.link(o); cu.materials.append(bpy.data.materials.get('tali') or bpy.data.materials.new('tali'))
# Muka.
try: bpy.ops.wm.fbx_import(filepath=arg[0])
except Exception: bpy.ops.import_scene.fbx(filepath=arg[0])
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); mm = [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'kafan']; aw = arm.pose.bones[0].name.split(' ')[0]
kp = arm.matrix_world @ arm.data.bones[aw + ' Head'].head_local; bpy.context.view_layer.update()
print('KEPALA', kp, [b.name for b in arm.data.bones if 'outh' in b.name or 'aw' in b.name or 'Eye' in b.name][:12])
for o in mm:
    ki = {g.index for g in o.vertex_groups if g.name not in (aw,) and ('Head' in g.name or 'Mouth' in g.name or 'Eye' in g.name or 'Lip' in g.name or 'Cheek' in g.name or 'Nose' in g.name or 'Tongue' in g.name or 'Jaw' in g.name or 'Masseter' in g.name or 'Caninus' in g.name or 'Neck' in g.name)}
    head_mat = [i for i, m in enumerate(o.data.materials) if 'head' in m.name.lower()]
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); mw = o.matrix_world
    # Rahang bawah turun: mulut menganga.
    for x in b.verts: x.co = mw @ x.co
    maju = max((x.co for x in b.verts if any(g in ki for g in x[b.verts.layers.deform.active].keys())), key=lambda c: -c.y); depan = V((0, -1, 0))
    mulut_z = kp.z + .0; 
    for x in b.verts:
        rel = x.co - kp; dp = rel.dot(depan); sm = lambda a, c, t: min(1, max(0, (t - a) / (c - a)))
        w = sm(.03, .075, dp) * (1 - sm(-.002, .006, rel.z - .012)) * sm(-.10, -.05, rel.z); x.co.z -= w * .03; x.co += depan * (-w * .008)
    bmesh.ops.delete(b, geom=[q for q in b.faces if q.material_index not in head_mat or min(x.co.z for x in q.verts) < kp.z - .075], context='FACES')
    for x in b.verts: rel = x.co - kp; x.co = V((-rel.y * .9 + .012, rel.x * .9, rel.z * .86 + 1.606))  # depan = +x
    b.to_mesh(o.data); b.free(); n = bpy.data.objects.new('muka', o.data.copy()); bpy.context.collection.objects.link(n); print('MUKA', len(n.data.vertices), [round(q, 3) for q in n.dimensions]); m = bpy.data.materials.new('muka'); n.data.materials.clear(); n.data.materials.append(m)
    for p in n.data.polygons: p.material_index = 0; p.use_smooth = True
for o in mm + [arm]: bpy.data.objects.remove(o)
# Tekstur kain: katun kusam, noda tanah dari bawah, bercak.
N = 1024; yy, xx = np.mgrid[0:N, 0:N] / N; yy = 1 - yy; a = xx * 2 * math.pi; h = yy * 2
def fbm(b): 
    s = np.zeros((N, N)); w = 1
    for o in range(5):
        k = 4 * 2 ** o; g = np.random.default_rng(b + o).random((k + 1, k)); g = np.concatenate([g, g[:, :1]], 1); y, x = yy * k, xx * k; i, j = np.minimum(y.astype(int), k - 1), np.minimum(x.astype(int), k - 1); u, t = y - i, x - j; u, t = u * u * (3 - 2 * u), t * t * (3 - 2 * t); s += w * (g[i, j] * (1 - u) * (1 - t) + g[i + 1, j] * u * (1 - t) + g[i, j + 1] * (1 - u) * t + g[i + 1, j + 1] * u * t); w *= .55
    return s / 2.1
n1, n2, n3 = fbm(1), fbm(20), fbm(40); tenun = .5 + .25 * np.sin(xx * N * 1.7) + .25 * np.sin(yy * N * 1.7); tanah = np.clip((.42 - h) / .5 + (n1 - .5) * 2.2, 0, 1) * .85 + np.clip((n2 - .62) * 5, 0, 1) * .5; tanah += np.clip(1 - np.min(np.abs(h[..., None] - ikat), -1) / .05, 0, 1) * .35; tanah = np.clip(tanah, 0, 1); basah = np.clip((n3 - .6) * 4, 0, 1)
base = np.array([.62, .59, .52]) * (.82 + .3 * n2[..., None]) * (.93 + .1 * tenun[..., None]); warna = base * (1 - tanah[..., None]) + np.array([.17, .125, .085]) * (.7 + .6 * n3[..., None]) * tanah[..., None]; warna *= (1 - .35 * basah[..., None])
def simpan(nama, w):
    im = bpy.data.images.new(nama, N, N); im.pixels[:] = np.concatenate([w[::-1], np.ones((N, N, 1))], -1).astype(np.float32).ravel(); im.filepath_raw = f'{arg[1]}/{nama}.png'; im.file_format = 'PNG'; im.save(); return im
im = simpan('kafan', np.clip(warna, 0, 1)); t = n2 * .5 + tenun * .04 + n1 * .3; dx, dy = np.gradient(t, axis=1) * N * .012, np.gradient(t, axis=0) * N * .012; nn = np.stack([-dx, dy, np.ones_like(dx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); simpan('kafan_n', nn * .5 + .5)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{arg[1]}/pocong.glb', use_selection=True, export_format='GLB', export_yup=True)
if len(arg) > 2:
    m = bpy.data.materials['kafan']; m.use_nodes = True; tx = m.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = im; m.node_tree.links.new(tx.outputs[0], next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Base Color']); s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.resolution_x, s.render.resolution_y = 420, 800; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.1, .12, .16, 1); L = bpy.data.lights.new('l', 'SUN'); L.energy = 3; lo = bpy.data.objects.new('l', L); lo.rotation_euler = (.9, .3, 1.1); s.collection.objects.link(lo); c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.type = 'ORTHO'
    for i, (az, sk, z) in enumerate(((0, 2.1, 1.0), (40, 2.1, 1.0), (15, .55, 1.65))):
        q = V((0, 0, z)); a = math.radians(az); c.ortho_scale = sk; co.location = q + V((math.cos(a), math.sin(a), 0)) * 3; co.rotation_euler = (q - co.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{arg[2]}/p{i}.png'; bpy.ops.render.render(write_still=True)
