"""Alat bersama benda: bahan berlapis, bentuk, kulit panel, panggang satu atlas untuk banyak simpul, GLB mentah + resep bahan.
Koordinat Blender: meter, Z ke atas, muka ke -Y. Setiap objek pembentuk hanya punya satu bahan."""
import bpy, bmesh, math, random, os, sys, json, time
import numpy as np
from mathutils import Vector as V, Matrix as M, Quaternion as Q
AKAR = 'D:/CLAUDE-CODE/tyxco-game/'; DIR = AKAR + '.tools/kerja/benda/'; TEX = AKAR + 'game/aset/tekstur/'; PETA = DIR + 'peta/'; MENTAH = DIR + 'mentah/'
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; DRAF = 'draf' in ARG; LIHAT = 'lihat' in ARG

def mulai():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'CUDA'; p.get_devices()
    for d in p.devices: d.use = d.type == 'CUDA'
    s.cycles.device = 'GPU'; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; random.seed(3); return s

# ---------------------------------------------------------------- bahan
class Pohon:
    """Pembungkus node supaya bahan bisa ditulis sebagai rumus."""
    def __init__(s, nama):
        s.m = bpy.data.materials.new(nama); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.b = s.n('BsdfPrincipled'); s.o = s.n('OutputMaterial'); s.t.links.new(s.b.outputs[0], s.o.inputs[0]); g = s.n('NewGeometry'); s.pos = g.outputs['Position']; s.nor = g.outputs['Normal']; s.asli = g.outputs['True Normal']
    def n(s, j, **k):
        x = s.t.nodes.new('ShaderNode' + j)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def isi(s, sok, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sok)
        else: sok.default_value = (*v, 1) if isinstance(v, (tuple, list)) and len(v) == 3 and sok.type == 'RGBA' else v
    def mat(s, op, a, b=0., c=0., jepit=False):
        x = s.n('Math', operation=op, use_clamp=jepit)
        for i, v in enumerate((a, b, c)): s.isi(x.inputs[i], v)
        return x.outputs[0]
    def kali(s, a, *b):
        for q in b: a = s.mat('MULTIPLY', a, q)
        return a
    def tambah(s, a, *b):
        for q in b: a = s.mat('ADD', a, q, jepit=True)
        return a
    def jumlah(s, a, *b):
        for q in b: a = s.mat('ADD', a, q)
        return a
    def balik(s, a): return s.mat('SUBTRACT', 1., a)
    def maks(s, a, b): return s.mat('MAXIMUM', a, b)
    def campur(s, f, a, b, mode='MIX'): x = s.n('Mix', data_type='RGBA', blend_type=mode); s.isi(x.inputs[0], f); s.isi(x.inputs[6], a); s.isi(x.inputs[7], b); return x.outputs[2]
    def antara(s, f, a, b): x = s.n('Mix', data_type='FLOAT'); s.isi(x.inputs[0], f); s.isi(x.inputs[2], a); s.isi(x.inputs[3], b); return x.outputs[0]
    def rentang(s, v, a, b, c=0., d=1., lurus=False):
        x = s.n('MapRange', interpolation_type='LINEAR' if lurus else 'SMOOTHSTEP')
        for i, q in enumerate((v, a, b, c, d)): s.isi(x.inputs[i], q)
        return x.outputs[0]
    def skala(s, k, p=None): x = s.n('VectorMath', operation='MULTIPLY'); s.t.links.new(p or s.pos, x.inputs[0]); x.inputs[1].default_value = k if isinstance(k, tuple) else (k, k, k); return x.outputs[0]
    def geser(s, p, d): x = s.n('VectorMath', operation='ADD'); s.t.links.new(p, x.inputs[0]); x.inputs[1].default_value = d; return x.outputs[0]
    def titik(s, a, d): x = s.n('VectorMath', operation='DOT_PRODUCT'); s.t.links.new(a, x.inputs[0]); x.inputs[1].default_value = tuple(d); return x.outputs['Value']
    def derau(s, k, detail=5, kasar=.6, p=None, dist=0.): x = s.n('TexNoise'); s.t.links.new(s.skala(k, p), x.inputs['Vector']); x.inputs['Scale'].default_value = 1; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = kasar; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def sel(s, k, jenis='F1', p=None, acak=1., keluar=0): x = s.n('TexVoronoi', feature=jenis); s.t.links.new(s.skala(k, p), x.inputs['Vector']); x.inputs['Scale'].default_value = 1; x.inputs['Randomness'].default_value = acak; return x.outputs[keluar]
    def ao(s, jarak, dalam=False): x = s.n('AmbientOcclusion', samples=8, inside=dalam); x.inputs['Distance'].default_value = jarak; return x.outputs['AO']
    def tepi(s, r):
        """Topeng tepi cembung dan cekung dari node Bevel: 1 di sudut, 0 di bidang datar."""
        b = s.n('Bevel', samples=8); b.inputs[0].default_value = r; x = s.n('VectorMath', operation='DOT_PRODUCT'); s.t.links.new(b.outputs[0], x.inputs[0]); s.t.links.new(s.asli, x.inputs[1]); return s.rentang(x.outputs['Value'], .80, .985, 1, 0)
    def pisah(s, v): x = s.n('SeparateXYZ'); s.t.links.new(v, x.inputs[0]); return x.outputs
    def rgb(s, c): x = s.n('SeparateColor'); s.t.links.new(c, x.inputs[0]); return x.outputs
    def gambar(s, f, k=None, data=False, uv=None, klip=False):
        x = s.n('TexImage'); x.image = bpy.data.images.load(f, check_existing=True)
        if data: x.image.colorspace_settings.name = 'Non-Color'
        if klip: x.extension = 'CLIP'
        if uv is not None: s.t.links.new(s.n('UVMap', uv_map='UV').outputs[0] if uv is True else uv, x.inputs[0])
        else: x.projection = 'BOX'; x.projection_blend = .2; s.t.links.new(s.skala(k), x.inputs[0])
        return x
    def uv(s, ku=1., kv=1.): return s.skala((ku, kv, 1.), s.n('UVMap', uv_map='UV').outputs[0])
    def dekal(s, f, pusat, u, v, uk, dalam=.03):
        """Gambar ditempel dari arah normal u x v. Kembali: (warna, topeng, node)."""
        u, v = V(u).normalized(), V(v).normalized(); n = u.cross(v); q = s.geser(s.pos, tuple(-V(pusat))); c = s.n('CombineXYZ'); s.isi(c.inputs[0], s.mat('ADD', s.titik(q, u / uk[0]), .5)); s.isi(c.inputs[1], s.mat('ADD', s.titik(q, v / uk[1]), .5)); g = s.gambar(f, uv=c.outputs[0], klip=True)
        t = s.kali(g.outputs[1], s.mat('GREATER_THAN', s.titik(s.nor, n), .25), s.mat('LESS_THAN', s.mat('ABSOLUTE', s.titik(q, n)), dalam)); return g.outputs[0], t, g
    def jadi(s, warna, kasar, tinggi=None, bulat=0., **k):
        """tinggi dalam milimeter."""
        s.isi(s.b.inputs['Base Color'], warna); s.isi(s.b.inputs['Roughness'], kasar); nn = None
        if bulat: b = s.n('Bevel', samples=6); b.inputs[0].default_value = bulat; nn = b.outputs[0]
        if tinggi is not None: x = s.n('Bump'); s.isi(x.inputs['Height'], tinggi); x.inputs['Strength'].default_value = 1; x.inputs['Distance'].default_value = .001; nn and s.t.links.new(nn, x.inputs['Normal']); nn = x.outputs[0]
        if nn: s.t.links.new(nn, s.b.inputs['Normal'])
        for a, v in k.items(): s.isi(s.b.inputs[a.replace('_', ' ')], v)
        return s.m

def cat(nama, warna, kasar=.4, logam=0., s=1., atlas='utama', ragam=.12, butir=None, debu=.3, w_debu=(.26, .22, .16), kotor=.5, w_kotor=(.045, .036, .026), ao=.03, gores=.35, w_gores=None, sidik=.35, aus=0., w_aus=(.5, .48, .45), aus_logam=0., aus_r=.0025, tetes=0., lumpur=None, karat=0., dekal=(), bulat=0., warna2=None, tonjol=None, ubah=None):
    """Bahan umum: warna dasar -> dekal -> aus tepi -> gores -> karat -> kotoran celah -> debu -> lumpur -> sidik jari -> tetes air. s = skala pola (1 = motor, .15 = bungkus rokok)."""
    p = Pohon(nama); p.m['atlas'] = atlas; h = 0.; n1 = p.derau(7. / s, 6, .62); n2 = p.derau(45. / s, 4, .6); w = warna; L = logam; r = p.mat('ADD', kasar, p.kali(p.mat('SUBTRACT', n1, .5), .22))
    if warna2: w = p.campur(p.rentang(p.derau(warna2[1] / s, 6, .65), .42, .6), w, warna2[0])
    if ragam: w = p.campur(p.kali(p.rentang(n1, .3, .72), 1.), p.campur(1., w, (1 - ragam,) * 3, 'MULTIPLY'), p.campur(1., w, (1 + ragam,) * 3, 'MULTIPLY'))
    if ubah: w, r, L, h = ubah(p, w, r, L, h)
    for d in dekal:
        g, t, _ = p.dekal(d['f'], d['di'], d['u'], d['v'], d['uk'], d.get('dalam', .03 * s)); t = p.kali(t, p.rentang(p.derau(60. / s, 4), .28, .34, 1 - d.get('kelupas', .0), 1)); w = p.campur(t, w, g)
        if 'kasar' in d: r = p.antara(t, r, d['kasar'])
        if 'logam' in d: L = p.antara(t, L, d['logam'])
        if 'timbul' in d: h = p.jumlah(h, p.kali(t, d['timbul']))
    if butir: j, uk, tg = butir; b = {'jeruk': lambda: p.derau(1 / uk, 2, .5), 'kulit': lambda: p.sel(1 / uk, 'SMOOTH_F1'), 'pasir': lambda: p.derau(1 / uk, 6, .75)}[j](); h = p.jumlah(h, p.kali(b, tg))
    if tonjol is not None: h = p.jumlah(h, tonjol(p))
    G = p.rgb(p.gambar(PETA + 'gores.png', 1 / (.38 * s), True).outputs[0]); S = p.rgb(p.gambar(PETA + 'sidik.png', 1 / (.26 * max(s, .45)), True).outputs[0])
    if aus: t = p.kali(p.tepi(aus_r), p.rentang(p.ao(aus_r * 3), .4, .8), p.rentang(p.tambah(p.kali(n1, .6), p.kali(n2, .5)), .66 - aus * .34, .76 - aus * .25)); w = p.campur(t, w, w_aus); r = p.antara(t, r, .45); L = p.antara(t, L, aus_logam); h = p.jumlah(h, p.kali(t, -.05 * s))
    if gores: t = p.tambah(p.kali(G[0], .35), G[1], p.kali(G[2], .7)); t = p.kali(t, p.rentang(n1, .25, .7, .35, 1), gores); w = p.campur(p.kali(t, .55), w, w_gores or p.campur(.5, w, (.5, .5, .5))); r = p.tambah(r, p.kali(t, .3)); h = p.jumlah(h, p.kali(p.tambah(p.kali(G[1], 1), p.kali(G[2], .4)), -.045 * s * min(1, gores * 2)))
    if karat: f = p.rentang(p.tambah(p.derau(26. / s, 8, .7), p.rentang(p.ao(ao), .3, .95, .25, 0)), .80 - karat * .5, .90 - karat * .45); kr = p.campur(p.rentang(p.derau(110. / s, 5), .35, .65), (.10, .032, .010), (.26, .095, .028)); w = p.campur(f, w, kr); r = p.antara(f, r, .85); L = p.antara(f, L, 0.); h = p.jumlah(h, p.kali(f, p.derau(160. / s, 4), .25 * s))
    celah = p.rentang(p.ao(ao), .25, .92, 1, 0)
    if kotor: f = p.kali(p.tambah(p.kali(celah, p.rentang(n1, .2, .6, .5, 1)), p.kali(p.rentang(n1, .5, .75), .3)), kotor); w = p.campur(f, w, w_kotor); r = p.antara(f, r, .8); L = p.antara(p.kali(f, .8), L, 0.)
    if debu: atas = p.rentang(p.pisah(p.nor)[2], .1, .9, .12, 1); f = p.kali(p.tambah(p.kali(p.rentang(p.derau(16. / s, 7, .7), .38, .72), atas), p.kali(celah, atas, .7), p.kali(S[2], .6)), debu); w = p.campur(f, w, w_debu); r = p.antara(f, r, .92); L = p.antara(p.kali(f, .9), L, 0.)
    if lumpur: z = p.pisah(p.pos)[2]; batas = p.rentang(p.jumlah(z, p.kali(p.derau(9., 5, .6), -.22)), lumpur[0] - .11, lumpur[1] - .11, 1, 0); cip = p.kali(p.rentang(p.sel(130.), .10, .22, 1, 0), p.rentang(z, lumpur[1], lumpur[1] + .22, 1, 0), p.rentang(p.derau(14.), .48, .6)); f = p.kali(p.tambah(p.kali(batas, p.rentang(p.derau(38., 6, .7), .30, .52)), cip), lumpur[2]); w = p.campur(f, w, p.campur(p.derau(30., 5), (.075, .052, .032), (.20, .145, .092))); r = p.antara(f, r, p.rentang(p.derau(8.), .4, .6, .35, .9)); L = p.antara(f, L, 0.); h = p.jumlah(h, p.kali(f, p.rentang(p.derau(90., 5, .7), .2, .8, .3, 1), .55))
    if sidik: t = p.kali(p.tambah(p.kali(S[0], .8), S[1]), sidik); r = p.tambah(r, p.kali(t, .28)); w = p.campur(p.kali(t, .10), w, (.42, .38, .32))
    if tetes: T = p.rgb(p.gambar(PETA + 'tetes.png', 1 / (.26 * max(s, .5)), True).outputs[0]); f = p.kali(T[1], p.rentang(p.derau(5. / s, 3), .40, .46), p.rentang(p.pisah(p.nor)[2], -.5, -.1), tetes); w = p.campur(p.kali(f, .3), w, (0., 0., 0.)); r = p.antara(f, r, .04); h = p.jumlah(h, p.kali(f, T[0], 1.6 * max(s, .5)))
    r = p.mat('MINIMUM', p.maks(r, .04), 1.); return p.jadi(w, r, h if not isinstance(h, float) else None, bulat, Metallic=L)

def lewat(nama, warna=(1, 1, 1), kasar=.5, logam=0., alfa=1., gambar=None, pijar=None, ganda=False, campur='BLEND'):
    """Bahan yang tidak dipanggang: UV asli dipakai, resep ditulis langsung ke GLB."""
    p = Pohon(nama); w = warna; al = alfa
    if gambar: g = p.gambar(gambar, uv=True); w = g.outputs[0]; al = p.kali(g.outputs[1], alfa)
    p.jadi(w, kasar, Metallic=logam, Alpha=al)
    if pijar: p.isi(p.b.inputs['Emission Color'], w if gambar else pijar[0]); p.b.inputs['Emission Strength'].default_value = pijar[1]
    p.m['lewat'] = json.dumps(dict(warna=warna, kasar=kasar, logam=logam, alfa=alfa, gambar=gambar, pijar=pijar, ganda=ganda, campur=campur)); return p.m

# ---------------------------------------------------------------- bentuk
def taut(o, m=None, halus=True):
    if o.name not in bpy.context.collection.objects: bpy.context.collection.objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if halus and o.type == 'MESH':
        for q in o.data.polygons: q.use_smooth = True
    return o
def pilih(os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def modif(o, jenis, terap=True, **k):
    m = o.modifiers.new('m', jenis)
    for a, v in k.items(): setattr(m, a, v)
    if terap: pilih([o]); bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def bevel(o, w, seg=2, sudut=30): return modif(o, 'BEVEL', width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(sudut), harden_normals=False)
def pindah(o, m):
    m = M.Translation(m) if isinstance(m, (tuple, V)) else m; o.data.transform(m)
    if m.determinant() < 0: o.data.flip_normals()
    return o
def tiru(o, m=None):
    q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); return pindah(q, m) if m is not None else q
CX = M.Diagonal((-1, 1, 1, 1))
def cermin(o): return [o, tiru(o, CX)]
def arahkan(z, pos=(0, 0, 0), x=None):
    """Matriks dengan sumbu Z ke arah z."""
    z = V(z).normalized(); x = V(x) if x is not None else (V((1, 0, 0)) if abs(z.x) < .9 else V((0, 1, 0))); y = z.cross(x).normalized(); x = y.cross(z).normalized(); return M.Translation(pos) @ M((x, y, z)).transposed().to_4x4()
def dari(nama, vs, fs, m=None, uv=None, halus=True):
    me = bpy.data.meshes.new(nama); me.from_pydata([tuple(v) for v in vs], [], fs); u = me.uv_layers.new(name='UV')
    if uv is not None:
        A = np.array(uv, float)[[i for f in fs for i in f]] if len(uv) == len(vs) else np.array(uv, float); u.data.foreach_set('uv', A.ravel())
    me.validate(); me.update(); return taut(bpy.data.objects.new(nama, me), m, halus)
def kotak(m, a, b, r=.002, seg=2, mat=None):
    me = bpy.data.meshes.new('_k'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); a, b = V(a), V(b)
    for x in bm.verts: x.co = V([(a[i] + b[i]) / 2 + x.co[i] * (b[i] - a[i]) for i in range(3)])
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    bm.to_mesh(me); bm.free(); o = taut(bpy.data.objects.new('_k', me), m); o.data.uv_layers.new(name='UV'); return pindah(o, mat) if mat else o
def bubut(m, profil, n=32, mat=None, a0=0, a1=360, sisi=(1, 1)):
    """Bentuk bubut terhadap Z: profil [(jari-jari, tinggi)], UV = (putaran, panjang profil 0-1)."""
    penuh = abs(a1 - a0) >= 360; P = np.array(profil, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s /= max(s[-1], 1e-9); k = n + 1; vs, uv = [], []
    for j, (r, z) in enumerate(P):
        for i in range(k): t = math.radians(a0 + (a1 - a0) * i / n); vs.append((math.cos(t) * r * sisi[0], math.sin(t) * r * sisi[1], z)); uv.append((i / n, s[j]))
    fs = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(len(P) - 1) for i in range(n)]; o = dari('_b', vs, fs, m, uv); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); b.to_mesh(o.data); b.free(); return pindah(o, mat) if mat else o
def lembut(P, k=5, tutup=False):
    """Catmull-Rom lewat semua titik (dimensi bebas)."""
    P = [np.array(q, float) for q in P]; E = [P[-1]] + P + [P[0], P[1]] if tutup else [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; h = []
    for i in range(1, len(E) - 2):
        for j in range(k): t = j / k; h.append(.5 * (2 * E[i] + (E[i + 1] - E[i - 1]) * t + (2 * E[i - 1] - 5 * E[i] + 4 * E[i + 1] - E[i + 2]) * t * t + (3 * E[i] - E[i - 1] - 3 * E[i + 1] + E[i + 2]) * t ** 3))
    return h if tutup else h + [P[-1]]
def sudut_bulat(P, r, k=3, tutup=True):
    """Membulatkan sudut poligon 2D; r angka atau daftar."""
    n = len(P); h = []
    for i in range(n):
        p = np.array(P[i], float); R = r[i] if isinstance(r, (list, tuple)) else r
        if not R or (not tutup and i in (0, n - 1)): h.append(tuple(p)); continue
        a, b = np.array(P[i - 1], float) - p, np.array(P[(i + 1) % n], float) - p; la, lb = np.linalg.norm(a), np.linalg.norm(b); q = min(R, la * .49, lb * .49); A, B = p + a / la * q, p + b / lb * q
        for j in range(k + 1): t = j / k; h.append(tuple((1 - t) ** 2 * A + 2 * t * (1 - t) * p + t * t * B))
    return h
def sapu(m, titik, bentuk, skala=None, tutup=False, ujung=True, atas=None, puntir=None):
    """Menyapu penampang 2D tertutup (daftar (a,b)) sepanjang titik 3D; UV = (keliling, panjang)."""
    T = [V(p) for p in titik]; n = len(T); k = len(bentuk); vs, uv = [], []; tg = [((T[(i + 1) % n] if tutup or i < n - 1 else T[i]) - (T[i - 1] if tutup or i else T[i])).normalized() for i in range(n)]; u = V(atas) if atas else (V((0, 0, 1)) if abs(tg[0].z) < .9 else V((0, 1, 0))); pj = 0.
    for i in range(n):
        if i and not atas: u = tg[i - 1].rotation_difference(tg[i]) @ u
        elif atas: u = V(atas)
        kn = tg[i].cross(u).normalized(); u2 = kn.cross(tg[i]).normalized(); q = (skala(i / (n - 1)) if callable(skala) else skala[i]) if skala else 1; qa, qb = q if isinstance(q, (tuple, list)) else (q, q); pt = puntir(i / (n - 1)) if puntir else 0; pj += (T[i] - T[i - 1]).length if i else 0
        for j, (a, b) in enumerate(bentuk): a, b = a * qa, b * qb; a, b = a * math.cos(pt) - b * math.sin(pt), a * math.sin(pt) + b * math.cos(pt); vs.append(T[i] + kn * a + u2 * b); uv.append((j / k, pj))
        if not atas: u = u2
    fs = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n if tutup else n - 1) for j in range(k)]
    if ujung and not tutup: fs += [tuple(range(k))[::-1], tuple(range((n - 1) * k, n * k))]
    o = dari('_s', vs, fs, m, uv); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def bulat(r, n=10, r2=None): return [(math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * (r2 or r)) for i in range(n)]
def persegi(a, b, r=.0, k=2): return sudut_bulat([(-a, -b), (a, -b), (a, b), (-a, b)], r, k) if r else [(-a, -b), (a, -b), (a, b), (-a, b)]
def pipa(m, titik, r, n=10, halus=4, tutup=False, skala=None, ujung=True): return sapu(m, lembut(titik, halus, tutup) if halus else titik, bulat(r, n), skala, tutup, ujung)
def pelat(m, kontur, tebal, bv=.001, lubang=(), mat=None, seg=2, tengah=True):
    """Pelat dari kontur 2D (XY) berlubang, tebal ke Z, tepi dibulatkan."""
    c = bpy.data.curves.new('_p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(1e-6, tebal / 2 - bv); c.bevel_depth = bv; c.bevel_resolution = seg - 1; c.offset = -bv
    for K in [kontur] + list(lubang):
        s = c.splines.new('POLY'); s.points.add(len(K) - 1); s.use_cyclic_u = True
        for q, t in zip(s.points, K): q.co = (t[0], t[1], 0, 1)
    o = bpy.data.objects.new('_p', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); g = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(g)); bpy.data.objects.remove(o); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name='UV'); q = taut(bpy.data.objects.new('_p', me), m)
    if not tengah: pindah(q, (0, 0, tebal / 2))
    return pindah(q, mat) if mat else q
def bidang(m, a, b, c, d, n=1, nama='_q'):
    """Segi empat UV 0-1 (a kiri bawah, b kanan bawah, c kanan atas, d kiri atas)."""
    a, b, c, d = map(V, (a, b, c, d)); vs, uv = [], []
    for j in range(n + 1):
        for i in range(n + 1): u, v = i / n, j / n; vs.append((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v); uv.append((u, v))
    return dari(nama, vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m, uv, False)
def _spline(t, Y, q):
    """Spline kubik alami."""
    n = len(t)
    if n == 2: a = ((q - t[0]) / (t[1] - t[0]))[:, None]; return Y[0] * (1 - a) + Y[1] * a
    h = np.diff(t); A = np.zeros((n, n)); B = np.zeros((n, Y.shape[1])); A[0, 0] = A[-1, -1] = 1
    for i in range(1, n - 1): A[i, i - 1] = h[i - 1]; A[i, i] = 2 * (h[i - 1] + h[i]); A[i, i + 1] = h[i]; B[i] = 6 * ((Y[i + 1] - Y[i]) / h[i] - (Y[i] - Y[i - 1]) / h[i - 1])
    S = np.linalg.solve(A, B); i = np.clip(np.searchsorted(t, q, 'right') - 1, 0, n - 2); d = (q - t[i])[:, None]; H = h[i][:, None]; return Y[i] + d * ((Y[i + 1] - Y[i]) / H - H * (2 * S[i] + S[i + 1]) / 6) + d ** 2 * S[i] / 2 + d ** 3 * (S[i + 1] - S[i]) / (6 * H)
def _sepanjang(P, n, lipat, lurus=0.):
    """P (a, b, 3) dihaluskan di sumbu 0; n ruas antar titik; lipat = indeks titik yang tetap tajam."""
    d = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1); t = np.r_[0, np.cumsum(np.maximum(d, 1e-6))]; ujung = sorted({0, len(P) - 1} | set(lipat)); R = []; Y = P.reshape(len(P), -1)
    for a, b in zip(ujung[:-1], ujung[1:]):
        q = np.concatenate([np.linspace(t[i], t[i + 1], n, endpoint=False) for i in range(a, b)] + [[t[b]]]); z = _spline(t[a:b + 1], Y[a:b + 1], q); z = z * (1 - lurus) + np.stack([np.interp(q, t[a:b + 1], Y[a:b + 1, c]) for c in range(Y.shape[1])], 1) * lurus if lurus else z; R.append(z[:-1 if b != ujung[-1] else None])
    R = np.concatenate(R); return R.reshape(len(R), P.shape[1], 3)
def tambal(m, P, nu=4, nv=4, lu=(), lv=(), tebal=.003, bv=.0012, sisi=2, luar=None, seg=1, rongga=True, lurus=0.):
    """Kulit panel lewat kisi titik kendali P[baris][kolom]. sisi: 2 = kiri dan cermin kanan, 1 = apa adanya, 0 = kolom pertama di garis tengah, disambung utuh ke sisi kanan.
    luar: arah luar panel; tebal ke dalam."""
    A = np.array([[tuple(q) for q in b] for b in P], float)
    if sisi == 0: K = A[:, 1:][:, ::-1] * (-1, 1, 1); A = np.concatenate([K, A], 1); c = K.shape[1]; lv = sorted({c + i for i in lv} | {c - i for i in lv})
    G = _sepanjang(A, nu, lu, lurus); G = _sepanjang(G.transpose(1, 0, 2), nv, lv, lurus).transpose(1, 0, 2); a, b = G.shape[:2]; vs = G.reshape(-1, 3); uv = [(j / (b - 1), i / (a - 1)) for i in range(a) for j in range(b)]; o = dari('_t', vs, [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)], m, uv)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.normal_update(); L = V(luar) if luar is not None else V((1, 0, .3)); balik = sum(f.normal.dot(L) * f.calc_area() for f in bm.faces) < 0
    if balik: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    if tebal: modif(o, 'SOLIDIFY', thickness=tebal, offset=-1, use_even_offset=False, use_rim_only=rongga)
    if bv: bevel(o, bv, seg, 28)
    return cermin(o) if sisi == 2 else [o]
def loft(m, C, tutup=(True, True), nu=1, k=None, lipat=()):
    """Menyambung cincin tertutup (jumlah titik sama)."""
    A = np.array([[tuple(q) for q in c] for c in C], float); A = _sepanjang(A, nu, lipat) if nu > 1 else A; a, b = A.shape[:2]; fs = [(i * b + j, i * b + (j + 1) % b, (i + 1) * b + (j + 1) % b, (i + 1) * b + j) for i in range(a - 1) for j in range(b)]
    if tutup[0]: fs.append(tuple(range(b))[::-1])
    if tutup[1]: fs.append(tuple(range((a - 1) * b, a * b)))
    o = dari('_l', A.reshape(-1, 3), fs, m, [(j / b, i / max(1, a - 1)) for i in range(a) for j in range(b)]); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def tempel(o, sasaran, jarak=.001):
    """Titik o dilekatkan ke permukaan sasaran terdekat, melayang sejauh jarak."""
    from mathutils.bvhtree import BVHTree; b = BVHTree.FromObject(sasaran, bpy.context.evaluated_depsgraph_get())
    for v in o.data.vertices: p, n, _, _ = b.find_nearest(v.co); v.co = p + n * jarak
    return o
def hitung(L):
    g = bpy.context.evaluated_depsgraph_get(); return sum(sum(len(p.vertices) - 2 for p in o.evaluated_get(g).data.polygons) for o in rata([L]))
def potong(o, alat, op='DIFFERENCE'):
    for a in alat: x = o.modifiers.new('b', 'BOOLEAN'); x.object = a; x.operation = op; x.solver = 'EXACT'; pilih([o]); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(a)
    return o
def baut(m, pos, arah, r=.005, jenis='hex', t=None):
    t = t or r * .8; mt = arahkan(arah, pos)
    if jenis == 'hex': return [pelat(m, bulat(r, 6), t, r * .12, (), mt @ M.Translation((0, 0, t / 2)), 1), bubut(m, [(0, .0003), (r * 1.35, .0003), (r * 1.35, .0010), (0, .0010)][1:], 12, mt)]
    if jenis == 'plus': k = r * .16; j = r * .62; return [pelat(m, bulat(r, 14), t, r * .3, [[(k, k), (j, k), (j, -k), (k, -k), (k, -j), (-k, -j), (-k, -k), (-j, -k), (-j, k), (-k, k), (-k, j), (k, j)]], mt @ M.Translation((0, 0, t / 2)), 1), bubut(m, [(0, t * .35), (r * .8, t * .35)], 10, mt)]
    if jenis == 'l': return [pelat(m, bulat(r, 14), t, r * .15, [bulat(r * .5, 6)], mt @ M.Translation((0, 0, t / 2)), 1), bubut(m, [(0, t * .3), (r * .7, t * .3)], 8, mt)]
def cincin(m, R, r, n=32, k=8, mat=None): return bubut(m, [(R + math.cos(2 * math.pi * i / k) * r, math.sin(2 * math.pi * i / k) * r) for i in range(k + 1)], n, mat)

# ---------------------------------------------------------------- jadi satu
def polos(o):
    g = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(g), preserve_all_data_layers=True, depsgraph=g); me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
    if me.uv_layers: me.uv_layers[0].name = 'UV'
    else: me.uv_layers.new(name='UV')
    n = bpy.data.objects.new('_r', me); bpy.context.collection.objects.link(n); return n
def gabung(os_, nama):
    pilih(os_); len(os_) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = nama; return o
def rata(L):
    h = []
    for x in L: h += rata(x) if isinstance(x, (list, tuple)) else [x]
    return h
def segitiga(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

class Benda:
    """Kumpulan simpul. b.simpul('setang', objek, titik=..., induk='badan', putar=Matrix); b.titik('lampu', pos)."""
    def __init__(s, nama): s.nama = nama; s.S = {}; s.T = []; s.tinggi = {}; s.sudut = 40
    def simpul(s, nama, objek, titik=(0, 0, 0), induk=None, putar=None): s.S[nama] = dict(o=rata([objek]), t=V(titik), i=induk, r=putar or M.Identity(3)); return s
    def titik(s, nama, pos, induk=None, putar=None): s.T.append((nama, V(pos), induk, putar or M.Identity(3))); return s
    def selesai(s, atlas=1024, ao=.05, sampel=16, sela=.004, ganda=(), normal=1., kandang=.01):
        """atlas: ukuran, atau {nama atlas: ukuran}."""
        t0 = time.time(); atlas = atlas if isinstance(atlas, dict) else {'utama': atlas}; bpy.context.view_layer.update(); kelompok = {}; asal = [o for o in bpy.data.objects]
        for i, (n, d) in enumerate(s.S.items()):
            for o in d['o']:
                mt = o.data.materials[0]; q = polos(o); q.data.materials.clear(); q.data.materials.append(mt); a = q.data.attributes.new('simpul', 'INT', 'FACE'); a.data.foreach_set('value', [i] * len(q.data.polygons)); kelompok.setdefault(('lewat', mt.name) if 'lewat' in mt else ('atlas', mt['atlas']), []).append(q)
        sim = set(asal) - set(rata(s.tinggi.values()))
        for o in sim: bpy.data.objects.remove(o)
        for o in rata(s.tinggi.values()): o.hide_render = False
        os.makedirs(MENTAH + s.nama, exist_ok=True); resep = {}; bagian = {n: [] for n in s.S}; gab = {}
        for (j, k), l in kelompok.items():
            for q in l: modif(q, 'TRIANGULATE')
            gab[(j, k)] = o = gabung(l, '_' + k); o.data.set_sharp_from_angle(angle=math.radians(s.sudut))
            for f in o.data.polygons: f.use_smooth = True
        for (j, k), o in gab.items():
            if j == 'lewat': resep[k] = dict(json.loads(bpy.data.materials[k]['lewat'])); continue
            uk = atlas[k]; uk = uk // 4 if DRAF else uk; nm = s.nama + '_' + k; u = o.data.uv_layers.new(name='P'); o.data.uv_layers.active = u; o.data.uv_layers['UV'].active_render = True; pilih([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=sela, area_weight=.3, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=sela * .5, shape_method='AABB' if DRAF else 'CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
            modif(o, 'WEIGHTED_NORMAL', keep_sharp=True, weight=60); A = np.zeros(len(o.data.loops) * 2); o.data.uv_layers['P'].data.foreach_get('uv', A); A = A.reshape(-1, 3, 2); luas = np.abs(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])).sum() / 2
            for x in gab.values(): x.hide_render = x is not o and k in s.tinggi
            s.panggang(o, nm, uk, 4 if DRAF else sampel, ao, k, kandang); resep[nm] = dict(atlas=nm, uk=uk, normal=normal, ganda=k in ganda); print('CATAT atlas', nm, uk, 'segitiga', segitiga(o), 'isi UV %.2f' % luas, round(time.time() - t0, 1), 'dtk')
            o.data.uv_layers.remove(o.data.uv_layers['UV']); o.data.uv_layers['P'].name = 'UV'; m = bpy.data.materials.new(nm); o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
        for (j, k), o in gab.items():
            v = np.zeros(len(o.data.polygons), int); o.data.attributes['simpul'].data.foreach_get('value', v)
            for i, n in enumerate(s.S):
                if not (v == i).any(): continue
                q = tiru(o); q.data.free_normals_split() if hasattr(q.data, 'free_normals_split') else None
                if q.data.has_custom_normals: pilih([q]); bpy.ops.mesh.customdata_custom_splitnormals_clear()
                b = bmesh.new(); b.from_mesh(q.data); at = b.faces.layers.int['simpul']; bmesh.ops.delete(b, geom=[f for f in b.faces if f[at] != i], context='FACES'); b.to_mesh(q.data); b.free(); bagian[n].append(q)
        for o in list(gab.values()) + rata(s.tinggi.values()): bpy.data.objects.remove(o)
        hasil = {}; tot = 0; lap = {}
        for n, d in s.S.items():
            o = gabung(bagian[n], n); o.data.attributes.remove(o.data.attributes['simpul']); D = M.Translation(d['t']) @ d['r'].to_4x4(); o.data.transform(D.inverted()); o.matrix_world = D; modif(o, 'WEIGHTED_NORMAL', keep_sharp=True, weight=60); hasil[n] = o; lap[n] = segitiga(o); tot += lap[n]
        for n, pos, ind, r in s.T: e = bpy.data.objects.new(n, None); bpy.context.collection.objects.link(e); e.matrix_world = M.Translation(pos) @ r.to_4x4(); hasil[n] = e; s.S[n] = dict(i=ind)
        bpy.context.view_layer.update()
        for n, o in hasil.items():
            ind = s.S[n].get('i')
            if ind: w = o.matrix_world.copy(); o.parent = hasil[ind]; o.matrix_parent_inverse = M.Identity(4); o.matrix_basis = hasil[ind].matrix_world.inverted() @ w; bpy.context.view_layer.update()
        pilih(list(hasil.values())); f = MENTAH + s.nama + '/' + s.nama; bpy.ops.export_scene.gltf(filepath=f + '.glb', use_selection=True, export_format='GLB', export_yup=True, export_materials='EXPORT', export_image_format='NONE', export_tangents=False, export_normals=True, export_apply=False, export_extras=False)
        json.dump(dict(nama=s.nama, bahan=resep, segitiga=lap), open(f + '.json', 'w'), indent=1); print('CATAT jadi', s.nama, 'segitiga', tot, lap, round(time.time() - t0, 1), 'dtk')
    def panggang(s, o, nm, uk, sampel, ao, k, kandang):
        c = bpy.context.scene; c.cycles.samples = sampel; c.cycles.use_denoising = False; c.render.bake.margin = max(4, uk // 128); tg = s.tinggi.get(k); c.render.bake.use_selected_to_active = bool(tg); c.render.bake.cage_extrusion = kandang; c.render.bake.max_ray_distance = kandang * 2.5
        bahan = list({m for q in (tg or [o]) for m in q.data.materials if m})
        if tg: mt = bpy.data.materials.new('_sasar'); mt.use_nodes = True; o.data.materials.clear(); o.data.materials.append(mt); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); pilih([o] + tg)
        else: pilih([o])
        o.data.uv_layers.active = o.data.uv_layers['P']; bpy.context.view_layer.objects.active = o
        for jenis in ('warna', 'orm', 'normal'):
            im = bpy.data.images.new(nm + '_' + jenis, uk, uk, alpha=False); im.colorspace_settings.name = 'sRGB' if jenis == 'warna' else 'Non-Color'; pulih = []
            if tg: x = mt.node_tree.nodes.new('ShaderNodeTexImage'); x.image = im; mt.node_tree.nodes.active = x
            for m in bahan:
                t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); baru = []
                if not tg: x = t.nodes.new('ShaderNodeTexImage'); x.image = im; baru.append(x); [setattr(n, 'select', False) for n in t.nodes]; x.select = True; t.nodes.active = x
                if jenis == 'normal': pulih.append((t, None, None, baru)); continue
                em = t.nodes.new('ShaderNodeEmission'); baru.append(em); asal = out.inputs[0].links[0].from_socket
                def ambil(sok, ke): t.links.new(sok.links[0].from_socket, ke) if sok.is_linked else setattr(ke, 'default_value', sok.default_value)
                if jenis == 'warna': ambil(b.inputs['Base Color'], em.inputs[0])
                else: g = t.nodes.new('ShaderNodeCombineColor'); a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inputs['Distance'].default_value = ao; baru += [g, a]; t.links.new(a.outputs['AO'], g.inputs[0]); ambil(b.inputs['Roughness'], g.inputs[1]); ambil(b.inputs['Metallic'], g.inputs[2]); t.links.new(g.outputs[0], em.inputs[0])
                t.links.new(em.outputs[0], out.inputs[0]); pulih.append((t, out, asal, baru))
            bpy.ops.object.bake(type='NORMAL' if jenis == 'normal' else 'EMIT', use_clear=True, margin=max(4, uk // 128), use_selected_to_active=bool(tg), cage_extrusion=kandang, max_ray_distance=kandang * 2.5)
            for t, out, asal, baru in pulih:
                if out: t.links.new(asal, out.inputs[0])
                for n in baru: t.nodes.remove(n)
            im.filepath_raw = MENTAH + s.nama + '/' + im.name + '.png'; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)

# ---------------------------------------------------------------- tinjau bentuk di Blender
def lampu(j, p, ke, w, e, uk=.05, sudut=50):
    l = bpy.data.lights.new('l', j); l.color = w; l.energy = e
    if j == 'AREA': l.size = uk
    else: l.shadow_soft_size = uk
    if j == 'SPOT': l.spot_size = math.radians(sudut); l.spot_blend = .8
    o = bpy.data.objects.new('l', l); o.location = p; o.rotation_euler = (V(ke) - V(p)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def tinjau(nama, sudut, x=900, y=700, n=24, skala=1., tanah=True, terang=1., lempung=False):
    """sudut: [(posisi, sasaran, mm)]. Untuk melihat bentuk sebelum dipanggang."""
    c = bpy.context.scene; w = c.world.node_tree; b = w.nodes.get('Background') or w.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.5, .55, .62, 1); b.inputs[1].default_value = .35 * terang; o = next((q for q in w.nodes if q.type == 'OUTPUT_WORLD'), None) or w.nodes.new('ShaderNodeOutputWorld'); w.links.new(b.outputs[0], o.inputs[0]); K = skala; baru = []
    baru += [lampu('AREA', (1.6 * K, -1.8 * K, 2.4 * K), (0, 0, .5 * K), (1, .93, .85), 90 * K * K * terang, 1.2 * K), lampu('AREA', (-2.2 * K, 1.2 * K, 1.6 * K), (0, 0, .4 * K), (.75, .85, 1), 50 * K * K * terang, 1.5 * K)]
    if tanah: p = Pohon('_tanah'); p.jadi((.16, .155, .15), .7); baru.append(bidang(p.m, (-6 * K, -6 * K, 0), (6 * K, -6 * K, 0), (6 * K, 6 * K, 0), (-6 * K, 6 * K, 0)))
    if lempung: p = Pohon('_lempung'); p.jadi((.42, .42, .43), .38); bpy.context.view_layer.material_override = p.m
    c.render.resolution_x = x; c.render.resolution_y = y; c.cycles.samples = n; c.cycles.use_denoising = True; c.render.image_settings.file_format = 'JPEG'; c.render.image_settings.quality = 88
    for i, (a, k, mm) in enumerate(sudut):
        cam = bpy.data.cameras.new('k'); cam.lens = mm; cam.clip_start = .003; q = bpy.data.objects.new('k', cam); q.location = a; q.rotation_euler = (V(k) - V(a)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(q); c.camera = q; c.render.filepath = DIR + 'tmp/%s_%d.jpg' % (nama, i); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(q)
    for q in baru: bpy.data.objects.remove(q)
    bpy.context.view_layer.material_override = None
