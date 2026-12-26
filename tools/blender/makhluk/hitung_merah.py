"""Hitung piksel merah (normal menjauhi mata) terhadap piksel kain pada foto opsi normal."""
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = (r > 180) & (g < 70) & (b < 70); k = ((g > 120) & (r < 170) & (b < 110)) | ((b > 120) & (r < 90) & (g < 90)); print(f.split('/')[-1][:60], 'merah', m.sum(), 'kain', k.sum(), f'{100 * m.sum() / max(1, (m | k).sum()):.2f}%')
