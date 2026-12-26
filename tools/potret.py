"""Mengubah empat foto adegan (potret1..4) menjadi cetakan hitam putih Alifio.

Pakai: python tools/potret.py <folder hasil adegan.sh>
Bahannya: UKURAN=1280x720 JEDA=1 BANYAK=4 bash tools/adegan.sh <folder> potret1:30 potret2:30 potret3:33 potret4:33
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

asal = sys.argv[1]
tujuan = os.path.join(os.path.dirname(__file__), "..", "game", "aset", "foto")
os.makedirs(tujuan, exist_ok=True)
g = np.random.default_rng(23)
for i, (gelap, terang, geser) in enumerate([(.02, .8, -.12), (.0, .42, -.1), (.0, .5, .0), (.0, .42, .12)]):
    im = Image.open(os.path.join(asal, f"potret{i + 1}", "03.jpg")).convert("RGB")
    w, h = im.size
    lebar = int(h * 1.469)
    x = int((w - lebar) * (.5 + geser))
    im = im.crop((x, 0, x + lebar, h)).resize((1024, 697), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8))
    a = np.asarray(im, np.float32) / 255
    # Foto terakhir hanya diterangi lampu merah: ambil kanal terkuatnya.
    v = a.max(2) if i == 3 else a @ np.array([.35, .5, .15], np.float32)
    v = np.clip((v - gelap) / (terang - gelap), 0, 1) ** .78
    v = v * v * (3 - 2 * v) * .55 + v * .45
    y, x = np.mgrid[-1:1:697j, -1:1:1024j]
    v *= 1 - .42 * np.clip((x * x + y * y) - .35, 0, 1)
    butir = np.asarray(Image.fromarray((g.random((697, 1024)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255 - .5
    v = np.clip(v + butir * (.34 * (1 - np.abs(v - .45))), 0, 1) * .9 + .045
    rgb = np.stack([v * 1.0, v * .975, v * .93], 2)
    Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(os.path.join(tujuan, f"alifio_{i + 1}.jpg"), quality=90)
