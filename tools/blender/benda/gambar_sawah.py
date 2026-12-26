import math, random, numpy as np
PETA = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/peta/'
from PIL import Image, ImageDraw, ImageFilter
def senyum(k): return 318 + 108 * (1 - ((k - 4) / 4.) ** 2) + (k - 4) * 4
def wajah():
    """Muka arang: digambar tangan, dua mata digosok berulang dan mulut jahitan."""
    f = PETA + 'muka_arang.png'; r = random.Random(5); im = Image.new('L', (512, 512), 0); d = ImageDraw.Draw(im)
    for cx, cy, R in ((160, 196, 48), (350, 182, 58)):
        for i in range(70):
            a = r.uniform(0, 6.283); q = r.gauss(0, .55); P = [(cx + math.cos(a + t * r.uniform(2, 4)) * R * (q + t * .25), cy + math.sin(a + t * r.uniform(2, 4)) * R * 1.15 * (q + t * .2)) for t in (0, .3, .6, 1)]; d.line(P, fill=r.randint(120, 255), width=r.randint(3, 8))
    for i in range(5): d.line([(92 + 41 * k + r.uniform(-4, 4), senyum(k) + r.uniform(-7, 7)) for k in range(9)], fill=r.randint(170, 255), width=r.randint(3, 7))
    for k in range(9): x = 100 + 39 * k; y = senyum(k); d.line([(x + r.uniform(-6, 6), y - r.uniform(20, 38)), (x + r.uniform(-6, 6), y + r.uniform(20, 38))], fill=r.randint(170, 255), width=r.randint(3, 6))
    lu = im.filter(ImageFilter.GaussianBlur(9)).point(lambda v: v * .45); im = im.filter(ImageFilter.GaussianBlur(1.2)); a = Image.fromarray(np.maximum(np.array(im), np.array(lu)).astype('uint8')); g = Image.new('RGBA', im.size, (10, 8, 7, 0)); g.putalpha(a); g.save(f); return f
wajah()
