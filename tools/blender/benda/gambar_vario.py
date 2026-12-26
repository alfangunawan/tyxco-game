from gambar import *
PT, HT = (238, 238, 232, 255), (12, 12, 12, 255)
K = Kanvas(205, 44, 5); K.teks(70, 22, 'VARIO', 'Exo2-BlackItalic.ttf', 21, PT, lebar=122); K.teks(166, 24, '150', 'Exo2-ExtraBoldItalic.ttf', 15, (190, 30, 26, 255), lebar=50); K.simpan('vario_tulisan')
K = Kanvas(240, 100, 5); K.kotak(3, 3, 237, 97, None, 5, PT, 1.6); K.teks(120, 40, 'D 2317 ZHF', 'BarlowCondensed-SemiBold.ttf', 41, PT, lebar=212); K.teks(120, 80, '04 • 28', 'BarlowCondensed-SemiBold.ttf', 17, PT, lebar=52); K.simpan('plat')
K = Kanvas(52, 52, 10); K.bulat(26, 26, 25, (226, 186, 34, 255)); K.bulat(26, 26, 23.6, None, HT, .6); K.teks(26, 17, 'P', 'Heebo-Black.ttf', 14, HT); K.teks(26, 31, 'MAHASISWA', 'BarlowCondensed-Bold.ttf', 5, HT); K.teks(26, 38, '2025 / 0417', 'BarlowCondensed-Bold.ttf', 4.4, (150, 24, 20, 255)); pudar(K.im, .35, 8).save(G + 'stiker_parkir.png')
K = Kanvas(85, 20, 10); K.kotak(.5, .5, 84.5, 19.5, (240, 236, 224, 255), 2.5); K.teks(42.5, 7, 'SABAR, MASIH', 'BarlowCondensed-Bold.ttf', 4.6, HT); K.teks(42.5, 13.8, 'CICILAN KE-14', 'BarlowCondensed-Black.ttf', 6, (170, 26, 22, 255)); pudar(K.im, .3, 9).save(G + 'stiker_cicilan.png')
K = Kanvas(70, 32, 12, (214, 208, 188, 255)); K.kotak(1, 1, 69, 31, None, .5, HT, .3); K.poli([(3, 9), (7, 2.5), (11, 9)], (230, 160, 20, 255)); K.teks(7, 7, '!', 'Heebo-Black.ttf', 3.4, HT); K.teks(13, 6, 'PERINGATAN', 'ArchivoNarrow-Bold.ttf', 3.6, HT, 'lm'); y = K.paragraf(3, 11, 'Pakai helm dan jaket pelindung. Jangan berkendara dalam keadaan mengantuk. Beban maksimum 150 kg.', 'ArchivoNarrow-Medium.ttf', 2, HT, 64); K.paragraf(3, y + 1, 'Tekanan ban dingin: depan 200 kPa, belakang 225 kPa. Gunakan bensin tanpa timbal RON 92.', 'ArchivoNarrow-Medium.ttf', 1.8, HT, 64); pudar(K.im, .3, 11).save(G + 'vario_label.png')
K = Kanvas(10, 10, 32); K.d.arc([2.2 * 32, 2.2 * 32, 7.8 * 32, 7.8 * 32], -50, 230, fill=PT, width=22); K.poli([(6.2, 1.2), (8.8, 2.6), (6.4, 4.2)], PT); K.garis([(5.4, 3.0), (4.3, 5.2), (5.7, 5.0), (4.6, 7.0)], PT, .55, False); K.simpan('ikon_start')
def ikon(n, f): K = Kanvas(10, 10, 32); f(K); K.simpan(n)
def klakson(K): K.poli([(2, 4.2), (3.6, 4.2), (7, 2), (7, 8), (3.6, 5.8), (2, 5.8)], PT); K.d.arc([6 * 32, 3 * 32, 9 * 32, 7 * 32], -60, 60, fill=PT, width=16)
def sein(K): K.poli([(1, 5), (3.8, 2.6), (3.8, 7.4)], PT); K.poli([(9, 5), (6.2, 2.6), (6.2, 7.4)], PT)
def jauh(K): K.d.pieslice([1 * 32, 2 * 32, 7 * 32, 8 * 32], -90, 90, fill=PT); [K.garis([(1.0, y), (3.4, y)], PT, .6) for y in (2.6, 4.2, 5.8, 7.4)]
ikon('ikon_klakson', klakson); ikon('ikon_sein', sein); ikon('ikon_jauh', jauh)
# layar digital 118 x 62
W, H = 118, 62; K = Kanvas(W, H, 12, (58, 74, 78, 255)); T = (10, 14, 16, 255); S = (50, 65, 69, 255)
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', ' ': ''}
def angka(x, y, h, t, tebal=None):
    w = h * .5; q = tebal or h * .11; s = h * .06
    for c in t:
        for g in 'abcdefg':
            m = lambda px, py: (x + px - (py - h / 2) * .10, y + py); u = T if g in SEG[c] else S; v = q / 2
            P = {'a': [(v, 0), (w - v, 0), (w - q, q), (q, q)], 'd': [(q, h - q), (w - q, h - q), (w - v, h), (v, h)], 'g': [(q, h / 2 - v), (w - q, h / 2 - v), (w - v, h / 2), (w - q, h / 2 + v), (q, h / 2 + v), (v, h / 2)], 'f': [(0, v), (q, q + s), (q, h / 2 - v - s * .3), (0, h / 2 - s * .3)], 'b': [(w, v), (w - q, q + s), (w - q, h / 2 - v - s * .3), (w, h / 2 - s * .3)], 'e': [(0, h / 2 + s * .3), (q, h / 2 + v + s * .3), (q, h - q - s), (0, h - v)], 'c': [(w, h / 2 + s * .3), (w - q, h / 2 + v + s * .3), (w - q, h - q - s), (w, h - v)]}[g]
            K.poli([m(*p) for p in P], u)
        x += w + h * .16
angka(43, 13, 26, ' 0'); K.teks(83, 35, 'km/h', 'Exo2-Medium.ttf', 4, T)
angka(66, 47.5, 7, '34817', .9); K.teks(61, 51, 'ODO', 'Exo2-SemiBold.ttf', 2.6, T); K.teks(107, 52.5, 'km', 'Exo2-Medium.ttf', 2.8, T)
for i in range(6): K.kotak(8 + i * 5.2, 50 - i * .9, 12.2 + i * 5.2, 56, T if i < 2 else S, .4)
K.teks(8, 44, 'F', 'Exo2-Bold.ttf', 3, S); K.teks(6, 57.5, 'E', 'Exo2-Bold.ttf', 3, T, 'lm'); angka(9, 12, 9, '21', 1.2); K.garis([(20.6, 15), (20.6, 18)], T, .6); angka(23, 12, 9, '47', 1.2); K.teks(15, 28, 'ECO', 'Exo2-BoldItalic.ttf', 4.4, S); K.teks(100, 15, 'ISS', 'Exo2-Bold.ttf', 4, S); K.kotak(95, 24, 107, 31, None, .8, S, .5); K.teks(101, 27.5, '12.4V', 'Exo2-SemiBold.ttf', 2.6, S)
im = K.im.convert('RGB'); a = np.asarray(im).astype(float); n = derau(im.width, im.height, 200, 3)[..., None]; v = 1 - .25 * np.abs(np.linspace(-1, 1, im.width))[None, :, None] ** 3; Image.fromarray(np.clip(a * (.85 + .3 * n) * v, 0, 255).astype(np.uint8)).save(G + 'layar_vario.png')
# mika lampu belakang: gambar faset
def mika(n, w, h, dasar, terang, bagi=None):
    y, x = np.mgrid[0:h, 0:w]; f = np.abs(((x + y * .3) / 26) % 2 - 1) * .5 + np.abs((y / 22) % 2 - 1) * .5; d = derau(w, h, 160, 4); a = np.array(dasar) * (.5 + .6 * f[..., None]) + np.array(terang) * (f[..., None] > .82) * .8
    if bagi: u = np.abs(x / w - .5) * 2; m = np.clip((u - .52 - .10 * (y / h)) * 40, 0, 1)[..., None]; k = np.abs(((x * .7 - y) / 20) % 2 - 1); a = a * (1 - m) + (np.array([150, 152, 156]) * (.35 + .75 * k[..., None])) * m; g = np.abs(u - .52 - .10 * (y / h)) < .012; a[g] = (14, 12, 12); s = (np.abs(y / h - .5) < .10) & (u < .40); a[s] = a[s] * .5 + np.array([200, 40, 30]) * .6
    Image.fromarray(np.clip(a * (.75 + .5 * d[..., None]), 0, 255).astype(np.uint8)).save(G + n + '.png')
mika('mika_merah', 1024, 512, (96, 6, 8), (170, 30, 24), True); mika('mika_sein', 512, 256, (150, 74, 14), (220, 150, 60))
# tapak ban: ubin satu periode; v = lintang profil 0-1. putih = alur
U, Vv = 256, 1024; im = Image.new('L', (U * 4, Vv * 2)); d = ImageDraw.Draw(im); X = lambda u, v: (u * U * 4, v * Vv * 2)
for ox in (-1, 0, 1):
    for P, w in (([(.10, .50), (.30, .44), (.52, .33), (.60, .27)], 40), ([(.60, .50), (.80, .56), (1.02, .67), (1.10, .73)], 40), ([(.45, .47), (.72, .40), (.86, .34)], 26), ([(-.05, .53), (.22, .60), (.36, .66)], 26), ([(.0, .30), (.14, .26)], 24), ([(.5, .70), (.64, .74)], 24)): d.line([X(u + ox, v) for u, v in P], fill=255, width=w, joint='curve')
im.resize((U, Vv), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)).save(G + 'tapak.png')
# dinding ban: tulisan timbul keliling
W, H = 6144, 768; im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
for v, balik in ((.155, False), (.845, True)):
    y = int(v * H)
    for i, t in enumerate(('90/80-14 M/C 43P', 'TUBELESS', 'KEMBANG RAYA', 'MADE IN INDONESIA', 'TUBELESS')):
        q = huruf('Exo2-Black.ttf' if i == 2 else 'BarlowCondensed-Bold.ttf', 54 if i == 2 else 38); l = Image.new('L', (int(q.getlength(t)) + 10, 70)); ImageDraw.Draw(l).text((5, 4), t, font=q, fill=255)
        if balik: l = l.rotate(180)
        im.paste(l, (int((i + .2) / 5 * W), y - 34), l)
    for a in (-.05, .05): yy = int((v + a) * H); d.line([(0, yy), (W, yy)], fill=150, width=4)
im.filter(ImageFilter.GaussianBlur(.8)).save(G + 'dinding_ban.png')
S = Image.new('RGB', (1500, 1000), (90, 90, 90)); x = y = 0
for n, w in (('vario_tulisan', 700), ('plat', 700), ('stiker_parkir', 250), ('stiker_cicilan', 400), ('vario_label', 500), ('ikon_start', 100), ('ikon_klakson', 100), ('layar_vario', 600), ('mika_merah', 500), ('tapak', 100)):
    i = Image.open(G + n + '.png').convert('RGBA'); i = i.resize((w, i.height * w // i.width))
    if x + w > 1500: x = 0; y += 300
    S.paste(i, (x, y), i); x += w + 10
S.save(G + '../../tmp/gv.jpg')
