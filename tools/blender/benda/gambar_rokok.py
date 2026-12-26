from gambar import *
KR, MR, ED, HT = (236, 222, 190, 255), (150, 20, 24, 255), (198, 152, 62, 255), (28, 22, 20, 255)
def gambar_seram(w, h, k):
    """Gambar peringatan abstrak: paru-paru gelap samar."""
    W, H = round(w * k), round(h * k); y, x = np.mgrid[0:H, 0:W]; u, v = (x / W - .5) * 2 * w / h, (y / H - .5) * 2; n = derau(W, H, 60, 5); n2 = derau(W, H, 22, 6); d = np.minimum(((u - .52) / .42) ** 2 + ((v + .05 - (u - .5) * .3) / .78) ** 2, ((u + .52) / .42) ** 2 + ((v + .05 + (u + .5) * .3) / .78) ** 2) + (n - .5) * .9; m = np.clip((1 - d) * 3, 0, 1)[..., None]; bronki = np.clip(1 - np.abs(np.abs(u) - .10 - np.clip(v + .2, 0, 1) * .5 * n2 * 2) * 14, 0, 1)[..., None] * (np.abs(v) < .7)[..., None]
    a = np.array([34, 30, 30]) * (1 - m) + (np.array([128, 48, 40]) * (1 - n2[..., None]) * 1.4 + np.array([26, 16, 16]) * n2[..., None] * 1.5) * m; a = a * (1 - bronki * .6) + np.array([190, 150, 120]) * bronki * .6; return Image.fromarray(np.clip(a * (.75 + n[..., None] * .5), 0, 255).astype(np.uint8)).convert('RGBA')
def muka(nama, belakang=False):
    K = Kanvas(57, 94, 14, KR); r = random.Random(2)
    for i in range(36): K.garis([(i * 1.62, 38), (i * 1.62, 94)], (224, 206, 168, 255), .25)
    K.im.paste(gambar_seram(57, 27, 14), (0, 0)); K.kotak(0, 27, 57, 38, (12, 12, 12, 255)); K.teks(28.5, 29.6, 'PERINGATAN:', 'ArchivoNarrow-Bold.ttf', 2.1, (255, 255, 255, 255)); K.teks(28.5, 32.6, 'KARENA MEROKOK, SAYA', 'ArchivoNarrow-Bold.ttf', 1.9, (255, 255, 255, 255)); K.teks(28.5, 35.5, 'KEHILANGAN NAPAS SAYA', 'ArchivoNarrow-Bold.ttf', 1.9, (255, 255, 255, 255))
    K.poli([(0, 44), (28.5, 39.5), (57, 44), (57, 45), (28.5, 40.5), (0, 45)], ED); K.kotak(0, 62, 57, 79, MR); K.kotak(0, 61, 57, 61.7, ED); K.kotak(0, 79.3, 57, 80, ED)
    # lambang: garpu (garpit) di dalam cakra
    K.bulat(28.5, 52, 8.2, MR, ED, .55); K.bulat(28.5, 52, 6.9, None, ED, .2)
    for a in range(0, 360, 15): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); K.garis([(28.5 + c * 7.1, 52 + s * 7.1), (28.5 + c * 7.8, 52 + s * 7.8)], ED, .25)
    for dx in (-2, 0, 2): K.kotak(28.5 + dx - .38, 46.6, 28.5 + dx + .38, 51, ED, .3)
    K.d.pieslice([(28.5 - 2.4) * 14, 48.4 * 14, (28.5 + 2.4) * 14, 53.2 * 14], 0, 180, fill=ED); K.kotak(28.0, 52.5, 29.0, 58, ED, .4)
    K.teks(28.8, 70.9, 'GARPIT', 'ROCKB.TTF' if os.path.exists(F + 'ROCKB.TTF') else 'BOOKOSB.TTF', 9.2, (70, 6, 8, 255), lebar=47); K.teks(28.5, 70.5, 'GARPIT', 'ROCKB.TTF' if os.path.exists(F + 'ROCKB.TTF') else 'BOOKOSB.TTF', 9.2, (240, 214, 150, 255), lebar=47)
    K.teks(28.5, 83.6, 'KRETEK FILTER', 'BOOKOSB.TTF', 2.5, MR, jarak=.5); K.teks(28.5, 88.6, '12 BATANG' if not belakang else 'DIBUAT DENGAN CENGKEH PILIHAN', 'BOOKOS.TTF', 1.7 if belakang else 2.1, HT, jarak=.25); pudar(K.im, .16, 3).save(G + nama + '.png')
def sisi():
    K = Kanvas(21, 94, 14, MR); K.im.paste(gambar_seram(57, 27, 14).crop((0, 0, 21 * 14, 27 * 14)), (0, 0)); K.kotak(0, 27, 21, 38, (12, 12, 12, 255)); K.kotak(1.2, 40, 19.8, 92.5, None, 0, ED, .3); K.teks(10.5, 66, 'GARPIT', 'ROCKB.TTF' if os.path.exists(F + 'ROCKB.TTF') else 'BOOKOSB.TTF', 7, (240, 214, 150, 255), putar=90, lebar=44); pudar(K.im, .16, 4).save(G + 'garpit_sisi1.png')
    K = Kanvas(21, 94, 14, KR); K.kotak(0, 27, 21, 38, (12, 12, 12, 255)); K.im.paste(gambar_seram(57, 27, 14).crop((36 * 14, 0, 57 * 14, 27 * 14)), (0, 0)); y = K.paragraf(1.5, 41, 'Tidak ada batas aman. Mengandung lebih dari 4000 zat kimia berbahaya serta 43 zat penyebab kanker. Dilarang menjual atau memberi kepada anak berusia di bawah 21 tahun dan perempuan hamil.', 'ArchivoNarrow-Medium.ttf', 1.45, HT, 18.2); K.paragraf(1.5, y + 1.5, 'PR. TIGA GARPU, KUDUS. KANDUNGAN TAR 34 mg NIKOTIN 2,0 mg', 'ArchivoNarrow-Medium.ttf', 1.3, HT, 18.2); r = random.Random(4); x = 3
    while x < 18: t = r.choice((.18, .3, .45)); K.kotak(x, 80, x + t, 89, HT); x += t + r.choice((.2, .35))
    K.teks(10.5, 90.6, '8 991002 334417', 'ArchivoNarrow-Medium.ttf', 1.2, HT); pudar(K.im, .16, 5).save(G + 'garpit_sisi2.png')
def atas():
    K = Kanvas(57, 21, 14, MR); K.kotak(1.2, 1.2, 55.8, 19.8, None, 0, ED, .3); K.teks(28.5, 10.5, 'GARPIT', 'ROCKB.TTF' if os.path.exists(F + 'ROCKB.TTF') else 'BOOKOSB.TTF', 7, (240, 214, 150, 255), lebar=38); pudar(K.im, .16, 6).save(G + 'garpit_atas.png')
    K = Kanvas(38, 12, 16); K.kotak(2, 1, 36, 11, (236, 232, 214, 255)); K.garis([(2 + i * .7, 1) for i in range(1)], ED); [K.garis([(2 + i * 1.1, 1), (2 + i * 1.1 - 3, 11)], (150, 170, 150, 160), .12) for i in range(35)]; K.teks(19, 4.2, 'CUKAI HASIL TEMBAKAU', 'ArchivoNarrow-Bold.ttf', 1.4, (40, 70, 60, 255)); K.teks(19, 7.6, '2025  12 BTG  SKM', 'ArchivoNarrow-Bold.ttf', 1.6, (120, 30, 40, 255)); K.simpan('garpit_cukai')
muka('garpit_depan'); muka('garpit_belakang', True); sisi(); atas()
s = Image.new('RGB', (57 * 14 * 2 + 21 * 14 * 2, 94 * 14)); x = 0
for n in ('garpit_depan', 'garpit_belakang', 'garpit_sisi1', 'garpit_sisi2'): i = Image.open(G + n + '.png').convert('RGB'); s.paste(i, (x, 0)); x += i.width
s.resize((s.width // 2, s.height // 2)).save(G + '../../tmp/garpit.jpg')

K = Kanvas(12, 4, 40); K.teks(6, 2, 'GARPIT', 'ROCKB.TTF', 1.5, (150, 24, 24, 255), lebar=8.5); K.garis([(.6, .3), (.6, 3.7)], ED, .15); K.garis([(11.4, .3), (11.4, 3.7)], ED, .15); K.simpan('garpit_ring')
K = Kanvas(20, 30, 24, (232, 224, 200, 255)); K.kotak(0, 0, 20, 9, (22, 92, 52, 255)); K.teks(10, 4.6, 'NYALA', 'Exo2-BlackItalic.ttf', 3.6, (240, 226, 150, 255), lebar=16); K.poli([(10, 11), (13.6, 17), (12.6, 21), (10, 22.4), (7.4, 21), (6.4, 17), (8.4, 15)], (206, 74, 28, 255)); K.poli([(10, 15), (11.6, 18.4), (10.8, 20.8), (10, 21.4), (9.2, 20.8), (8.4, 18.6)], (240, 190, 60, 255)); K.teks(10, 25, 'GAS KOREK', 'BarlowCondensed-Bold.ttf', 1.8, HT); K.teks(10, 27.9, 'JAUHKAN DARI ANAK', 'BarlowCondensed-Bold.ttf', 1.1, HT); pudar(K.im, .3, 7).save(G + 'korek_label.png')
