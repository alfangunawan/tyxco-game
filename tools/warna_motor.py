# Membuat variasi warna cat Vario untuk motor parkir: python tools/warna_motor.py
# Bagian bercat dikenali dari warnanya yang kebiruan dan permukaannya yang licin. Pelat nomornya ikut diganti.
import numpy as np
from PIL import Image, ImageDraw, ImageFont
B = 'game/aset/benda/'
asal = Image.open(B + 'vario_vario_badan_warna.jpg').convert('RGB'); orm = Image.open(B + 'vario_vario_badan_orm.jpg').convert('RGB').resize(asal.size)
a = np.asarray(asal).astype(float) / 255; kasar = np.asarray(orm).astype(float)[..., 1] / 255; s = a.shape[0] / 900
cat = np.clip((a[..., 2] - a[..., 0] + .012) / .02, 0, 1) * np.clip((.6 - kasar) / .15, 0, 1) * (a.max(-1) < .32)
from scipy.ndimage import gaussian_filter, maximum_filter
cat = np.clip((gaussian_filter(cat, 5) - .66) / .14, 0, 1); cat = gaussian_filter(maximum_filter(cat, 9), 1.2)[..., None]; terang = a.mean(-1, keepdims=True) / .16
WARNA = {'merah': (.42, .025, .03), 'putih': (.72, .72, .7), 'biru': (.03, .09, .3), 'abu': (.2, .22, .24)}; PELAT = {'merah': 'D 4801 UBT', 'putih': 'D 6120 VQA', 'biru': 'D 3357 ABK', 'abu': 'D 5094 YCE'}
huruf = ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf', int(12 * s))
for n, w in WARNA.items():
    g = a * (1 - cat) + np.clip(np.array(w) * np.clip(terang, .55, 1.5) + (1 - np.clip(terang, 0, 1)) * -.05, 0, 1) * cat
    im = Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(im)
    for x, y in ((838, 684), (841, 841)): d.rectangle([(x - 30) * s, (y - 9) * s, (x + 30) * s, (y + 10) * s], fill=(16, 16, 17)); d.text((x * s, (y - 1) * s), PELAT[n], fill=(205, 203, 195), font=huruf, anchor='mm')
    im.resize((1024, 1024), Image.LANCZOS).save(B + f'vario_cat_{n}.jpg', quality=90)
