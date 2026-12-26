"""Gambar sablon buatan sendiri tanpa tulisan."""
import numpy as np; from PIL import Image, ImageDraw, ImageFilter
def tengkorak(H=900, sd=4): # bulan + tengkorak + akar bercabang
    rs = np.random.RandomState(sd); im = Image.new('RGBA', (H, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = H // 2; me, pu, hi = (150, 58, 44, 255), (206, 196, 176, 255), (0, 0, 0, 0)
    d.ellipse([c - 300, 90, c + 300, 690], fill=me)
    for i in range(26): y = 420 + i * 12; d.rectangle([c - 310, y, c + 310, y + max(0, int(i * .42))], fill=hi)
    def cabang(x, y, a, l, w, n):
        if n == 0 or l < 8: return
        x2, y2 = x + np.cos(a) * l, y - np.sin(a) * l
        for s in (1, -1): d.line([c + s * x, y, c + s * x2, y2], fill=pu, width=max(2, int(w)))
        cabang(x2, y2, a + rs.uniform(.15, .55), l * rs.uniform(.68, .84), w * .72, n - 1); cabang(x2, y2, a - rs.uniform(.2, .7), l * rs.uniform(.6, .82), w * .68, n - 1)
    cabang(70, 330, .9, 105, 17, 6); cabang(60, 640, -1.2, 80, 12, 6)
    d.ellipse([c - 132, 270, c + 132, 520], fill=pu); d.polygon([(c - 112, 440), (c + 112, 440), (c + 74, 600), (c + 52, 640), (c - 52, 640), (c - 74, 600)], fill=pu)
    for s in (1, -1): d.ellipse([c + s * 58 - 40, 392, c + s * 58 + 40, 470], fill=hi); d.polygon([(c + s * 6, 488), (c + s * 22, 530), (c + s * 3, 522)], fill=hi)
    for i in range(-4, 5): d.line([c + i * 13, 560, c + i * 12, 606], fill=hi, width=4)
    d.line([c - 62, 583, c + 62, 583], fill=hi, width=5)
    for i in range(16): x = rs.uniform(-110, 110); y = rs.uniform(290, 390); d.line([c + x, y, c + x + rs.uniform(-14, 14), y + rs.uniform(8, 34)], fill=hi, width=2)
    return im.filter(ImageFilter.GaussianBlur(.8))
def lingkar(H=600, sd=2, w=(214, 206, 188, 255)): # gambar partai pudar: lingkaran dan padi abstrak, tanpa tulisan
    im = Image.new('RGBA', (H, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = H // 2; d.ellipse([60, 60, H - 60, H - 60], outline=w, width=22); d.ellipse([110, 110, H - 110, H - 110], outline=w, width=6)
    for s in (1, -1):
        for i in range(9): a = -1.25 + i * .27; x, y = c + s * np.cos(a) * 135, c - np.sin(a) * 135; b = Image.new('RGBA', (60, 30), (0, 0, 0, 0)); ImageDraw.Draw(b).ellipse([4, 4, 56, 26], fill=w); b = b.rotate(np.degrees(a + np.pi / 2) if s > 0 else -np.degrees(a + np.pi / 2), expand=True); im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
    d.regular_polygon((c, c - 6, 78), 5, fill=w); return im
