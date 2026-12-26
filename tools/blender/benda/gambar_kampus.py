from gambar import *
import sys
HT, PT, BR, MR = (24, 24, 28, 255), (244, 242, 234, 255), (26, 44, 110, 255), (158, 28, 26, 255); r = random.Random(11)
def kertas(w, h, k, warna=(238, 233, 218), benih=1, noda=.10):
    W, H = round(w * k), round(h * k); n = derau(W, H, 300, benih); s = derau(W, H, 5, benih + 1, 2); a = np.array(warna)[None, None] * (1 - noda * (n[..., None] - .35)) + (s[..., None] - .5) * 7; K = Kanvas(w, h, k); K.im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA'); K.d = ImageDraw.Draw(K.im); return K
def kopi(K, x, y, R, kuat=60):
    """Noda cincin gelas."""
    W, H = K.im.size; yy, xx = np.mgrid[0:H, 0:W] / K.k; d = np.hypot(xx - x, yy - y); n = derau(W, H, 40, 9); m = np.exp(-((d - R - (n - .5) * 1.5) / .7) ** 2) * np.clip(n * 2 - .5, 0, 1) + (d < R) * .10 * n; l = Image.new('RGBA', (W, H), (92, 56, 24, 0)); l.putalpha(Image.fromarray(np.clip(m * kuat, 0, 255).astype(np.uint8))); K.im.alpha_composite(l); K.d = ImageDraw.Draw(K.im)
def tulis(K, x, y, t, u, w, f='segoepr.ttf', goyang=.10):
    """Tulisan tangan: huruf demi huruf, sedikit goyang."""
    q0 = huruf(f, u * K.k * 1.35); X = x
    for c in t:
        q = huruf(f, u * K.k * 1.35 * r.uniform(.96, 1.05)); l = Image.new('RGBA', (int(q.getlength(c)) + 24, int(u * K.k * 3))); ImageDraw.Draw(l).text((10, u * K.k * .6), c, font=q, fill=(*w[:3], r.randint(205, 245))); l = l.rotate(r.gauss(0, 1.6), Image.BICUBIC); K.im.alpha_composite(l, (max(0, int(X * K.k - 10)), max(0, int((y + r.gauss(0, goyang)) * K.k - u * K.k * 1.6)))); X += q0.getlength(c) / K.k * r.uniform(.96, 1.02)
    K.d = ImageDraw.Draw(K.im); return X
def catatan():
    isi = [('Struktur Data & Algoritma', '12 Mei', ['1. Pohon biner (binary tree)', '   - tiap simpul maksimal 2 anak', '   - akar = simpul tanpa induk', '   - daun = simpul tanpa anak', '', 'Penelusuran:', '   preorder  : akar, kiri, kanan', '   inorder   : kiri, akar, kanan', '   postorder : kiri, kanan, akar', '', 'Kompleksitas cari (BST)', '   rata-rata O(log n), terburuk O(n)', '', '* kuis minggu depan, bab 4 - 6', '* kumpul tugas paling lambat 23.59']), ('', '', ['Contoh sisip: 50, 30, 70, 20, 40', '', '', '', '', '', '', '', 'hapus simpul dgn 2 anak ->', '   ganti dgn terkecil di kanan', '', 'fotokopi modul: 14.000', 'galon 6.000, sabun, mi 3', '', 'jam 21.40 kunci pagar kos!!'])]
    for i, (jd, tg, B) in enumerate(isi):
        K = kertas(160, 210, 9, (240, 236, 222), 20 + i); s = 7.4; [K.garis([(0, 24 + j * s), (160, 24 + j * s)], (150, 172, 200, 150), .16) for j in range(25)]; x0 = 24 if i == 0 else 10; K.garis([(20 if i == 0 else 150, 0), (20 if i == 0 else 150, 210)], (206, 110, 110, 150), .2)
        if jd: tulis(K, x0, 21.5, jd, 4.2, (24, 34, 92)); tulis(K, 128, 12, tg, 3, (24, 34, 92)); K.garis([(x0, 27.6), (x0 + 74, 27.1)], (170, 30, 34, 220), .5)
        for j, t in enumerate(B): tulis(K, x0, 24 + (j + 2) * s - .7, t, 3.1, (24, 30, 88) if not t.startswith('*') else (165, 28, 32))
        if i == 1:
            P = {50: (75, 48), 30: (50, 62), 70: (100, 62), 20: (36, 78), 40: (62, 78)}
            for a, b in ((50, 30), (50, 70), (30, 20), (30, 40)): K.garis([P[a], P[b]], (24, 30, 88, 230), .45)
            for v, (x, y) in P.items(): K.bulat(x, y, 5.6, (240, 236, 222, 255), (24, 30, 88, 240), .45); tulis(K, x - 3.2, y + 1.6, str(v), 3.2, (24, 30, 88))
        kopi(K, 118, 172, 34) if i == 0 else None; K.im.convert('RGB').save(G + 'catatan_%d.png' % (i + 1))
    K = Kanvas(160, 210, 8, (30, 46, 88, 255)); [K.garis([(0, 150 + j * 7), (160, 120 + j * 7)], (200, 60, 44, 255), 2.4) for j in range(4)]; K.kotak(35, 60, 125, 100, PT, 2); K.teks(80, 52, 'BUKU TULIS', 'BarlowCondensed-Black.ttf', 9, PT); [K.garis([(42, 74 + j * 10), (118, 74 + j * 10)], (90, 90, 90, 255), .3) for j in range(3)]; tulis(K, 44, 73, 'Strukdat', 4, (24, 30, 88)); pudar(K.im, .3, 6).save(G + 'catatan_sampul.png')
def absen():
    K = kertas(210, 297, 7, (243, 241, 233), 31, .06); K.teks(105, 18, 'DAFTAR HADIR PERKULIAHAN', 'arialbd.ttf', 5, HT); [K.teks(22, 30 + i * 6.5, t, 'arial.ttf', 2.9, HT, 'lm') for i, t in enumerate(('Mata kuliah  :', 'Kelas / Ruang  :', 'Dosen  :', 'Hari, tanggal  :'))]; [K.garis([(58, 32 + i * 6.5), (185, 32 + i * 6.5)], HT, .18) for i in range(4)]
    X = [18, 30, 66, 126, 159, 192]; y0, dy = 62, 9.6; n = 22
    K.kotak(18, y0, 192, y0 + dy, (222, 222, 218, 255)); [K.garis([(18, y0 + i * dy), (192, y0 + i * dy)], HT, .22) for i in range(n + 1)]; [K.garis([(x, y0), (x, y0 + n * dy)], HT, .22) for x in X]
    for a, b, t in zip(X, X[1:], ('No', 'NIM', 'Nama', 'Tanda tangan', 'Ket.')): K.teks((a + b) / 2, y0 + dy / 2, t, 'arialbd.ttf', 2.8, HT)
    [K.teks(24, y0 + (i + .5) * dy, str(i), 'arial.ttf', 2.6, HT) for i in range(1, n)]; K.im.convert('RGB').save(G + 'absen.png')
def ktm():
    K = Kanvas(85.6, 54, 14, (236, 238, 240, 255)); K.poli([(0, 0), (85.6, 0), (85.6, 13), (40, 13), (32, 16), (0, 16)], (150, 26, 30, 255)); K.poli([(0, 16), (32, 16), (40, 13), (85.6, 13), (85.6, 13.8), (40.4, 13.8), (32.3, 16.9), (0, 16.9)], (206, 166, 70, 255)); [K.garis([(50 + i * 4, 54), (85.6, 18 + i * 4)], (222, 226, 230, 255), .5) for i in range(9)]; K.bulat(8.5, 8, 5, PT); K.poli([(8.5, 4.6), (12, 7), (8.5, 9.2), (5, 7)], (150, 26, 30, 255)); K.poli([(6.4, 8.6), (8.5, 10), (10.6, 8.6), (10.6, 11), (6.4, 11)], (150, 26, 30, 255)); K.teks(16, 5.6, 'KARTU TANDA MAHASISWA', 'Exo2-Bold.ttf', 3, PT, 'lm'); K.teks(16, 10, 'STUDENT IDENTITY CARD', 'Exo2-Medium.ttf', 1.9, (240, 220, 190, 255), 'lm')
    K.kotak(5, 20, 25, 46, (176, 40, 40, 255)); K.im.paste(Image.fromarray(np.clip(np.array([150, 60, 56]) * (.8 + .4 * derau(int(20 * 14), int(26 * 14), 90, 4))[..., None], 0, 255).astype(np.uint8)).convert('RGBA'), (70, 280)); K.d.pieslice([8 * 14, 37 * 14, 22 * 14, 55 * 14], 180, 360, fill=(40, 42, 50, 255)); K.kotak(13.4, 34, 16.6, 39, (150, 112, 88, 255)); K.bulat(15, 31, 4.2, (164, 124, 98, 255), ry=5.2); K.d.pieslice([10.4 * 14, 25 * 14, 19.6 * 14, 36 * 14], 180, 360, fill=(22, 18, 18, 255))
    for i, t in enumerate(('NAMA', 'NIM', 'PRODI', 'BERLAKU')): K.teks(29, 23 + i * 6.4, t, 'Exo2-SemiBold.ttf', 1.8, (110, 114, 120, 255), 'lm'); K.garis([(29, 27.2 + i * 6.4), (70, 27.2 + i * 6.4)], (170, 174, 180, 255), .2)
    x = 30.
    while x < 78: t = r.choice((.25, .4, .6)); K.kotak(x, 47.4, x + t, 52, HT); x += t + r.choice((.25, .4))
    pudar(K.im, .10, 3).save(G + 'ktm.png')
def hp():
    W, H = 68, 150; k = 9; y, x = np.mgrid[0:H * k, 0:W * k]; n = derau(W * k, H * k, 260, 5); a = np.stack([14 + 26 * n * (y / (H * k)), 18 + 30 * n * (y / (H * k)), 34 + 52 * n * (.4 + y / (H * k) * .6)], -1); K = Kanvas(W, H, k); K.im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA'); K.d = ImageDraw.Draw(K.im)
    K.teks(34, 32, '21.47', 'Exo2-Light.ttf', 14, PT); K.teks(34, 44, 'Kamis, 25 Desember', 'Heebo-Regular.ttf', 3, PT); K.teks(6, 4.2, 'TRI-O', 'Heebo-Medium.ttf', 2, PT, 'lm'); K.kotak(57, 3, 62, 5.4, None, .5, PT, .3); K.kotak(57.3, 3.3, 58.6, 5.1, (230, 70, 50, 255)); [K.kotak(49 + i * 1.5, 5.4 - .6 * (i + 1), 50 + i * 1.5, 5.4, PT) for i in range(4)]
    for i, (a_, b_) in enumerate((('Ibu Kos', 'Pagar dikunci jam 10 ya.'), ('Grup Kelas', '27 pesan belum dibaca'))): K.kotak(5, 60 + i * 17, 63, 74 + i * 17, (34, 38, 56, 255), 2.4); K.bulat(11, 67 + i * 17, 3.4, ((70, 120, 90, 255), (150, 90, 60, 255))[i]); K.teks(17, 65 + i * 17, a_, 'Heebo-Bold.ttf', 2.5, PT, 'lm'); K.teks(17, 70 + i * 17, b_, 'Heebo-Regular.ttf', 2.2, (196, 200, 210, 255), 'lm')
    K.kotak(24, 145, 44, 146, PT, .5); K.im.convert('RGB').save(G + 'hp_layar.png')
    # retak kaca: garis cerah tembus pandang dari sudut kanan atas
    K = Kanvas(W, H, 12); c = (60, 14); L = []
    for i in range(17):
        a = i / 17 * 2 * math.pi + r.uniform(-.15, .15); p = c; j = r.uniform(8, 60) * (1.3 if math.sin(a) > 0 else .7); P = [p]
        for s in range(9): a += r.gauss(0, .16); p = (p[0] + math.cos(a) * j / 9, p[1] + math.sin(a) * j / 9); P.append(p)
        L.append(P); K.garis(P, (235, 240, 245, 205), .10, False); K.garis([(x + .12, y + .1) for x, y in P], (10, 10, 12, 120), .08, False)
    for m in (2, 4, 6):
        for i in range(17):
            if r.random() < .75 - m * .06: K.garis([L[i][m], ((L[i][m][0] + L[(i + 1) % 17][m][0]) / 2 + r.gauss(0, .4), (L[i][m][1] + L[(i + 1) % 17][m][1]) / 2 + r.gauss(0, .4)), L[(i + 1) % 17][m]], (230, 236, 240, 170), .08, False)
    K.bulat(c[0], c[1], 1.6, (225, 228, 230, 150)); g = np.asarray(Image.open(G + '../../peta/sidik.png').convert('RGB').resize((1024, 1024)))[:K.im.height % 1024 or 1024]; im = K.im; t = np.asarray(im).copy(); s = np.asarray(Image.open(G + '../../peta/sidik.png').convert('RGB')).astype(float); gx = np.tile(s, (2, 1, 1))[:im.height, :im.width]; hz = np.clip(gx[..., 0] * .10 + gx[..., 1] * .10 + gx[..., 2] * .25, 0, 60); m = hz > t[..., 3]; t[m] = np.stack([np.full(m.sum(), 170), np.full(m.sum(), 170), np.full(m.sum(), 165), hz[m]], -1).astype(np.uint8); Image.fromarray(t).save(G + 'hp_retak.png')
    K = Kanvas(74, 160, 8); K.teks(37, 118, 'nexa', 'Exo2-SemiBold.ttf', 5, (150, 154, 160, 255)); K.teks(37, 148, 'Model NX-12  Dibuat di Indonesia', 'Heebo-Regular.ttf', 1.5, (110, 112, 118, 255)); K.simpan('hp_belakang')
def kos():
    K = Kanvas(30, 30, 20); K.teks(15, 11, 'KOS', 'BarlowCondensed-Bold.ttf', 6, (40, 36, 30, 255)); K.teks(15, 20, '07', 'BarlowCondensed-Black.ttf', 9, (40, 36, 30, 255)); K.simpan('tag_kos')
    K = Kanvas(50, 40, 20); K.teks(25, 13, 'GARUDA', 'BarlowCondensed-Black.ttf', 7, (60, 46, 20, 255), jarak=.8); K.teks(25, 23, '50 MM', 'BarlowCondensed-Bold.ttf', 4.4, (60, 46, 20, 255)); K.teks(25, 31, 'HARDENED', 'BarlowCondensed-Bold.ttf', 3, (60, 46, 20, 255), jarak=.4); K.simpan('gembok_cap')
def kunci_pena(): K = Kanvas(40, 8, 24); K.teks(20, 4, 'STANDARD  AX-5   0.5', 'BarlowCondensed-SemiBold.ttf', 2.2, (235, 235, 230, 255)); K.simpan('pena_cap')
def map_(): K = Kanvas(120, 50, 10); K.kotak(1, 1, 119, 49, (238, 234, 220, 255), 1); K.teks(60, 14, 'PRESENSI KELAS', 'BarlowCondensed-Bold.ttf', 8, HT); K.garis([(10, 28), (110, 28)], HT, .3); K.garis([(10, 40), (110, 40)], HT, .3); pudar(K.im, .25, 8).save(G + 'map_label.png')
for f in (sys.argv[1:] or ['catatan', 'absen', 'ktm', 'hp', 'kos', 'kunci_pena', 'map_']): globals()[f]()
S = Image.new('RGB', (1800, 1100), (80, 80, 80)); x = y = 0; hh = 0
for n, w in (('catatan_1', 440), ('catatan_2', 440), ('absen', 380), ('ktm', 420), ('hp_layar', 230), ('hp_retak', 230), ('catatan_sampul', 300), ('gembok_cap', 200), ('map_label', 300), ('pena_cap', 200)):
    i = Image.open(G + n + '.png').convert('RGBA'); i = i.resize((w, i.height * w // i.width))
    if x + w > 1800: x = 0; y += hh; hh = 0
    S.paste(i, (x, y), i); x += w + 10; hh = max(hh, i.height)
S.save(G + '../../tmp/gk.jpg')
