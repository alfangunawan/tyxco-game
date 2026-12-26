"""kisi.py gambar arah cx,cy,cz,uk [keluar]: garis kisi 1 cm + angka."""
import sys; from PIL import Image, ImageDraw
f, n, c = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(',')]; I = Image.open(f).convert('RGB'); D = ImageDraw.Draw(I); W = I.width; uk = c[3]
ax = {'z+': (0, 1, 1, 1), 'z-': (0, -1, 1, 1), 'x+': (1, 1, 2, 1), 'x-': (1, -1, 2, 1), 'y-': (0, 1, 2, 1), 'y+': (0, -1, 2, 1)}[n]
import math
for i in range(-40, 41):
    v = i / 100; p = W / 2 + ax[1] * (v - c[ax[0]]) / uk * W; q = W / 2 - (v - c[ax[2]]) / uk * W; col = (120, 200, 255) if i % 5 == 0 else (90, 110, 120)
    if 0 < p < W: D.line([(p, 0), (p, W)], fill=col); D.text((p + 2, 2), str(i), fill=(255, 255, 0))
    if 0 < q < W: D.line([(0, q), (W, q)], fill=col); D.text((2, q + 1), str(i), fill=(255, 255, 0))
I.save(sys.argv[4] if len(sys.argv) > 4 else f)
