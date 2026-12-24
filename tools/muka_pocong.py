"""Kulit muka pocong dari tekstur kepala Rocketbox: kering, abu-abu, rongga mata dan mulut hitam.
python muka_pocong.py <kepala.jpg> <keluar.png>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
N = 1024; im = Image.open(sys.argv[1]).convert('RGB').resize((N, N)); a = np.asarray(im, np.float32) / 255; g = a.mean(2, keepdims=True)
yy, xx = np.mgrid[0:N, 0:N] / N * 700
def halus(n, b): r = np.random.default_rng(b).random((n, n)); return np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), np.float32) / 255
n = halus(9, 1) * .5 + halus(33, 2) * .3 + halus(130, 3) * .2
kulit = (g * .9 + .1) * np.array([1.0, .95, .82]) * 1.05; kulit *= (.6 + .75 * n[..., None])
bercak = np.clip((halus(14, 5) * .6 + halus(60, 6) * .4 - .52) * 5, 0, 1)[..., None]; kulit = kulit * (1 - bercak * .75) + np.array([.1, .075, .05]) * bercak * .75
retak = np.abs(halus(40, 8) - .5); kulit *= (.45 + .55 * np.clip(retak / .05, 0, 1))[..., None] * .5 + .5
def lubang(cx, cy, rx, ry, k): return np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) ** k)[..., None]
gelap = np.clip(lubang(303, 199, 34, 25, 1.4) + lubang(398, 199, 34, 25, 1.4) + lubang(350, 284, 44, 17, 1.5) + lubang(350, 246, 20, 7, 1.2) * .7, 0, 1); hasil = kulit * (1 - gelap) + np.array([.012, .009, .008]) * gelap
hasil[yy[:, 0] > 410] = (.015, .012, .01)
Image.fromarray((np.clip(hasil, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)).save(sys.argv[2])
