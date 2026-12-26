"""Sein belakang: mika bening berkisi halus di atas reflektor redup dan bohlam kuning; menimpa sisi kiri dan kanan mika_merah.png."""
import numpy as np, sys; from PIL import Image, ImageFilter; sys.dont_write_bytecode = True
from gambar import derau
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/mentah/gambar/'; a = np.asarray(Image.open(D + 'mika_merah.png').convert('RGB')).astype(np.float32) / 255; H, W, _ = a.shape; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); y = Y / H
t = .245 - .055 * y; u = np.minimum(X, W - 1 - X) / W; sisi = u < t - .006  # batas miring rangka hitam
cx = .105; b = np.exp(-(((u - cx) / .050) ** 2 + ((y - .52) / .20) ** 2)); r = .5 + .5 * np.sin(u * W * .30); q = .5 + .5 * np.sin(Y * .20); g = derau(W, H, 120, 5)
v = (.085 + .050 * g + .10 * np.exp(-((u - .02) / .03) ** 2)) * (.80 + .22 * r) * (.90 + .12 * q); c = v[..., None] * np.array([1.0, .97, .92]); c += b[..., None] * np.array([.42, .17, .025]) * (.72 + .30 * r)[..., None]; c += (np.exp(-(((u - cx) / .016) ** 2 + ((y - .52) / .06) ** 2)) * .20)[..., None] * np.array([1, .75, .4])
k = np.asarray(Image.fromarray((sisi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255
Image.fromarray((np.clip(a * (1 - k) + c * k, 0, 1) * 255).astype(np.uint8)).save(D + 'mika_belakang.png')
