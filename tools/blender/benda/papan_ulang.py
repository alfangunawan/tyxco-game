"""Mengganti gambar papan tulis di papan_tulis.glb: tulisan lama terhapus separuh, tulisan baru di atasnya."""
import json, struct, io, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
F = 'D:/CLAUDE-CODE/tyxco-game/game/aset/benda/papan_tulis.glb'; b = open(F, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); d = b[28 + L:]
W, H = 2048, 666; random.seed(40); bv = j['bufferViews'][j['images'][3]['bufferView']]; lama = Image.open(io.BytesIO(d[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB'); W, H = lama.size
dasar = Image.new('RGB', (W, H), (176, 175, 166)); n = Image.effect_noise((W // 8, H // 8), 26).resize((W, H), Image.BICUBIC).convert('L'); dasar = Image.composite(dasar, Image.new('RGB', (W, H), (150, 149, 141)), n)
def huruf(nama, u): return ImageFont.truetype('C:/Windows/Fonts/' + nama, u)
def tinta(teks, p, u, warna, kuat=1., miring=0, font='segoepr.ttf', buram=0.):
    global dasar
    m = Image.new('L', (W, H), 0); g = ImageDraw.Draw(m); g.text(p, teks, font=huruf(font, u), fill=255, stroke_width=1)
    if miring: m = m.rotate(miring, center=p, resample=Image.BICUBIC)
    if buram: m = m.filter(ImageFilter.GaussianBlur(buram))
    aus = Image.effect_noise((W // 3, H // 3), 60).resize((W, H), Image.BICUBIC).point(lambda x: min(255, int(150 + x * .7))); m = ImageChops.multiply(m, aus).point(lambda x: int(x * kuat)); dasar = Image.composite(Image.new('RGB', (W, H), warna), dasar, m)
def hapus(titik, lebar, kuat):
    """Bekas penghapus: pita kabur yang membawa sisa tinta."""
    global dasar
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).line(titik, fill=int(255 * kuat), width=lebar, joint='curve'); m = m.filter(ImageFilter.GaussianBlur(lebar * .16)); kabur = dasar.filter(ImageFilter.GaussianBlur(17)); kabur = Image.blend(kabur, Image.new('RGB', (W, H), (158, 158, 153)), .25); dasar = Image.composite(kabur, dasar, m)
H_, B_, M_ = (30, 31, 36), (38, 62, 128), (142, 34, 30)
# Sisa kuliah lama, sudah dihapus berkali-kali.
tinta('f(n) = g(n) + h(n)', (190, 250), 62, B_, .55); tinta('O(n log n) ???', (250, 360), 60, H_, .5); tinta('pertemuan 39', (120, 150), 66, H_, .75); tinta('KUIS MINGGU DEPAN', (1180, 60), 70, M_, .6)
for _ in range(5):
    y = random.randint(90, 460); x = random.randint(60, 900); hapus([(x + k * 95, y + (55 if k % 2 else -30) + random.randint(-14, 14)) for k in range(9)], 92, .62)
for y in (90, 140): hapus([(1150 + k * 90, y + (34 if k % 2 else -20)) for k in range(9)], 84, .72)
hapus([(100, 190), (300, 170), (520, 205)], 88, .85)
# Tulisan malam ini.
tinta('Metodologi Riset', (112, 52), 58, H_, .93); tinta('pertemuan 40', (118, 140), 72, H_, .97, 1); tinta('Yang tidak hadir,', (150, 300), 92, H_, .97, 1); tinta('tidak dihitung.', (250, 420), 92, H_, .97, 2); tinta('jangan dihapus', (78, 566), 44, M_, .9, 1)
g0 = Image.new('L', (W, H), 0); g = ImageDraw.Draw(g0); T = {'Ar': (1290, 230), 'Zh': (1560, 190), 'Fa': (1470, 350), 'Al': (1250, 440), 'Na': (1640, 480)}
for a, c in (('Ar', 'Fa'), ('Zh', 'Fa'), ('Fa', 'Al'), ('Fa', 'Na'), ('Ar', 'Al')): g.line([T[a], T[c]], fill=255, width=5)
for (x, y) in T.values(): g.ellipse([x - 46, y - 44, x + 46, y + 44], fill=0, outline=255, width=6)
dasar = Image.composite(Image.new('RGB', (W, H), B_), dasar, g0.filter(ImageFilter.GaussianBlur(.8)).point(lambda x: int(x * .85)))
for a, (x, y) in T.items(): tinta(a, (x - 34, y - 44), 50, H_, .95)
g1 = Image.new('L', (W, H), 0); g = ImageDraw.Draw(g1); g.ellipse([1804, 300, 1896, 388], outline=255, width=6); g.line([(1516, 350), (1804, 344)], fill=255, width=5); dasar = Image.composite(Image.new('RGB', (W, H), B_), dasar, g1.point(lambda x: int(x * .8))); hapus([(1700, 330), (1790, 372), (1850, 318), (1905, 372)], 80, .8) # lingkaran keenam, dihapus
tepi = Image.new('L', (W, H), 255); ImageDraw.Draw(tepi).rectangle([26, 26, W - 26, H - 26], fill=0); dasar = Image.composite(Image.blend(dasar, Image.new('RGB', (W, H), (70, 68, 62)), .5), dasar, tepi.filter(ImageFilter.GaussianBlur(26))); o = io.BytesIO(); dasar.save(o, 'JPEG', quality=92, subsampling=0); baru = o.getvalue(); dasar.resize((1024, 333)).save('D:/Temp/tx1/papan.jpg')
# Tulis ulang GLB dengan gambar baru.
keluar = bytearray()
for i, v in enumerate(j['bufferViews']):
    s = baru if i == j['images'][3]['bufferView'] else d[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(keluar) % 4: keluar.append(0)
    v['byteOffset'] = len(keluar); v['byteLength'] = len(s); keluar += s
while len(keluar) % 4: keluar.append(0)
j['buffers'][0]['byteLength'] = len(keluar); q = json.dumps(j, separators=(',', ':')).encode(); q += b' ' * (-len(q) % 4); open(F, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(q) + len(keluar)) + struct.pack('<I4s', len(q), b'JSON') + q + struct.pack('<I4s', len(keluar), b'BIN\0') + bytes(keluar)); print('CATAT', len(baru))
