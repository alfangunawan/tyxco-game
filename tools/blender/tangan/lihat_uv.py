import numpy as np; from PIL import Image, ImageDraw
d = np.load('data/diam1.npz'); U, F, P = d['UF'], d['F'], d['P']; u0 = np.floor(U.mean(1)); print(np.unique(u0, axis=0, return_counts=True)); I = Image.new('RGB', (1800, 900), (30, 30, 30)); D = ImageDraw.Draw(I)
C = P[F].mean(1)
for q, c in zip(U, C): D.polygon([((x - 2) * 900, (3 - y) * 900) for x, y in q], outline=(255, int(np.clip((c[2] + .03) / .06, 0, 1) * 255), 120) if c[1] > 0 else (90, 160, 255))
I.save('hasil/uv0.png')
