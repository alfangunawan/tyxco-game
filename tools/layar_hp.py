"""Layar ponsel Alfan di kamar kos bab 4: terkunci, panggilan masuk, dan sedang bicara.
Jalankan: python tools/layar_hp.py <huruf tipis.ttf> <huruf biasa.ttf> <huruf tebal.ttf>
Hasilnya di game/aset/foto/hp_*.jpg, dipakai lewat isi_layar_hp()."""
import os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

T, R, B = sys.argv[1:4]
W, H = 612, 1350
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'aset', 'foto')
KREM, REDUP = (243, 238, 226), (168, 170, 184)


def latar(warna):
    random.seed(2317)
    k = Image.new('RGB', (9, 18))
    k.putdata([tuple(int(c * random.uniform(.45, 1.25)) for c in warna) for _ in range(9 * 18)])
    return k.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(28))


def tengah(d, y, teks, f, warna):
    d.text((W / 2, y), teks, font=f, fill=warna, anchor='mm')


def status(d):
    d.text((54, 38), 'TRI-O', font=ImageFont.truetype(R, 23), fill=KREM, anchor='lm')
    for i in range(4):
        d.rectangle((442 + i * 13, 48 - 5 * (i + 1), 451 + i * 13, 48), fill=KREM if i < 1 else (80, 82, 96))
    d.rounded_rectangle((514, 27, 558, 49), 6, outline=KREM, width=2)
    d.rectangle((518, 31, 523, 45), fill=(222, 60, 44))


def kunci():
    g = latar((20, 24, 56)); d = ImageDraw.Draw(g); status(d)
    tengah(d, 290, '23.17', ImageFont.truetype(T, 172), KREM)
    tengah(d, 396, 'Kamis, 25 Desember', ImageFont.truetype(R, 35), KREM)
    for i, (w, a, b) in enumerate((((76, 128, 92), 'Ibu', '40 panggilan tak terjawab'), ((150, 92, 58), 'Titip Absen', 'Naya: kamu masih hadir ya?'))):
        y = 540 + i * 152
        d.rounded_rectangle((45, y, W - 45, y + 128), 24, fill=(38, 40, 58)); d.ellipse((68, y + 33, 130, y + 95), fill=w)
        d.text((153, y + 45), a, font=ImageFont.truetype(B, 30), fill=KREM, anchor='lm'); d.text((153, y + 87), b, font=ImageFont.truetype(R, 26), fill=REDUP, anchor='lm')
    d.rounded_rectangle((216, 1305, 396, 1314), 5, fill=KREM); return g


def panggilan(bicara):
    g = latar((22, 46, 44)); d = ImageDraw.Draw(g); status(d)
    d.ellipse((206, 190, 406, 390), fill=(76, 128, 92)); tengah(d, 290, 'I', ImageFont.truetype(T, 118), KREM)
    tengah(d, 470, 'Ibu', ImageFont.truetype(T, 92), KREM)
    tengah(d, 556, '23.17' if bicara else 'panggilan masuk', ImageFont.truetype(R, 40), REDUP)
    if bicara:
        for i, s in enumerate(('bisu', 'papan', 'speaker')):
            x = 142 + i * 164; d.ellipse((x - 54, 846, x + 54, 954), fill=KREM if i == 2 else (46, 66, 66)); d.text((x, 990), s, font=ImageFont.truetype(R, 27), fill=REDUP, anchor='mm')
        d.ellipse((240, 1080, 372, 1212), fill=(200, 52, 42)); d.rounded_rectangle((268, 1134, 344, 1158), 12, fill=KREM)
    else:
        for x, w in ((156, (200, 52, 42)), (456, (62, 160, 88))):
            d.ellipse((x - 66, 1060, x + 66, 1192), fill=w); d.rounded_rectangle((x - 38, 1114, x + 38, 1138), 12, fill=KREM)
        d.text((156, 1232), 'tolak', font=ImageFont.truetype(R, 27), fill=REDUP, anchor='mm'); d.text((456, 1232), 'jawab', font=ImageFont.truetype(R, 27), fill=REDUP, anchor='mm')
    return g


for n, g in (('hp_kunci', kunci()), ('hp_panggil', panggilan(False)), ('hp_bicara', panggilan(True))):
    g.save(os.path.join(D, n + '.jpg'), quality=92); print(n)
