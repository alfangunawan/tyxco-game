"""lembar.py keluar kolom lebar berkas...  -> satu lembar foto"""
import sys; from PIL import Image, ImageDraw; import os
o, k, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); f = sys.argv[4:]; I = []
for x in f:
    a = Image.open(x).convert('RGB'); a = a.resize((w, round(a.height * w / a.width)), Image.LANCZOS); ImageDraw.Draw(a).text((8, 6), os.path.basename(x)[:-4], fill=(255, 230, 90)); I.append(a)
h = max(a.height for a in I); L = Image.new('RGB', (w * k, h * -(-len(I) // k)))
for i, a in enumerate(I): L.paste(a, (i % k * w, i // k * h))
L.save(o, quality=90)
