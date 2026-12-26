"""Alat menggambar label (PIL). Setiap berkas gambar_*.py memakai ini."""
import math, random, numpy as np, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
G = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/mentah/gambar/'; os.makedirs(G, exist_ok=True); F = 'C:/Windows/Fonts/'
def huruf(f, u): return ImageFont.truetype(F + f, int(u))
class Kanvas:
    """Kanvas satuan milimeter, k piksel per mm."""
    def __init__(s, w, h, k=10, warna=(0, 0, 0, 0)): s.w, s.h, s.k = w, h, k; s.im = Image.new('RGBA', (round(w * k), round(h * k)), warna); s.d = ImageDraw.Draw(s.im)
    def kotak(s, a, b, c, d, w, r=0, garis=None, tebal=0): s.d.rounded_rectangle([a * s.k, b * s.k, c * s.k, d * s.k], r * s.k, fill=w, outline=garis, width=max(1, round(tebal * s.k)) if garis else 0)
    def poli(s, P, w): s.d.polygon([(x * s.k, y * s.k) for x, y in P], fill=w)
    def garis(s, P, w, t=.3, lengkung=True): s.d.line([(x * s.k, y * s.k) for x, y in P], fill=w, width=max(1, round(t * s.k)), joint='curve' if lengkung else None)
    def bulat(s, x, y, r, w, garis=None, tebal=0, ry=None): ry = ry or r; s.d.ellipse([(x - r) * s.k, (y - ry) * s.k, (x + r) * s.k, (y + ry) * s.k], fill=w, outline=garis, width=max(1, round(tebal * s.k)) if garis else 0)
    def teks(s, x, y, t, f, u, w, jangkar='mm', putar=0, lebar=None, miring=0, garis=0, w_garis=None, jarak=0):
        """u = tinggi huruf mm; lebar = paksa lebar mm; miring = geser; jarak = spasi huruf mm."""
        q = huruf(f, u * s.k * 1.35)
        if jarak: W = sum(q.getlength(c) + jarak * s.k for c in t) - jarak * s.k; b = q.getbbox(t); l = Image.new('RGBA', (int(W) + 40, b[3] - b[1] + 40)); d = ImageDraw.Draw(l); X = 20
        else: b = q.getbbox(t, stroke_width=round(garis * s.k)); l = Image.new('RGBA', (int(b[2] - b[0]) + 40, int(b[3] - b[1]) + 40)); d = ImageDraw.Draw(l)
        if jarak:
            for c in t: d.text((X, 20 - b[1]), c, font=q, fill=w); X += q.getlength(c) + jarak * s.k
        else: d.text((20 - b[0], 20 - b[1]), t, font=q, fill=w, stroke_width=round(garis * s.k), stroke_fill=w_garis)
        if miring: l = l.transform((l.width + int(abs(miring) * l.height), l.height), Image.AFFINE, (1, miring, -miring * l.height if miring > 0 else 0, 0, 1, 0), Image.BICUBIC)
        if lebar: f2 = lebar * s.k / (l.width - 40); l = l.resize((round(l.width * f2) , l.height), Image.LANCZOS)
        if putar: l = l.rotate(putar, Image.BICUBIC, expand=True)
        ax = {'l': 20, 'm': l.width / 2, 'r': l.width - 20}[jangkar[0]]; ay = {'t': 20, 'm': l.height / 2, 'b': l.height - 20}[jangkar[1]]; s.im.alpha_composite(l, (max(0, round(x * s.k - ax)), max(0, round(y * s.k - ay)))) if x * s.k - ax > -l.width else None; s.d = ImageDraw.Draw(s.im); return s
    def paragraf(s, x, y, t, f, u, w, lebar, spasi=1.45, jangkar='l'):
        q = huruf(f, u * s.k * 1.35); b = ''; Y = y
        for k in t.split() + [None]:
            if k is None or q.getlength(b + ' ' + k) > lebar * s.k:
                X = x + (lebar - q.getlength(b) / s.k) / 2 if jangkar == 'm' else x; s.d.text((X * s.k, Y * s.k), b, font=q, fill=w); Y += u * spasi; b = k or ''
            else: b = (b + ' ' + k).strip()
        return Y
    def simpan(s, n, latar=None):
        im = s.im
        if latar: q = Image.new('RGBA', im.size, latar); q.alpha_composite(im); im = q.convert('RGB')
        im.save(G + n + '.png'); return im
def derau(w, h, sel, benih=0, okt=4):
    r = np.random.default_rng(benih); s = np.zeros((h, w)); a = 1; t = 0
    for i in range(okt): c = max(1, sel / 2 ** i); g = Image.fromarray((r.random((int(h / c) + 3, int(w / c) + 3)) * 255).astype(np.uint8)); s += a * np.asarray(g.resize((w, h), Image.BICUBIC)) / 255.; t += a; a *= .55
    return s / t
def pudar(im, kuat=.25, benih=1, sel=120):
    """Cetakan tidak rata."""
    a = np.asarray(im).astype(float); n = derau(im.width, im.height, sel, benih); a[..., :3] = a[..., :3] * (1 - kuat * (n[..., None] - .3)); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), im.mode)
