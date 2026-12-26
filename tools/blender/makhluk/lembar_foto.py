"""lembar_foto.py keluar.jpg kolom lebar berkas...: susun gambar berdampingan."""
import sys; from PIL import Image, ImageDraw, ImageFont
o, k, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); A = []
for f in sys.argv[4:]:
    f, _, t = f.partition('='); i = Image.open(f).convert('RGB'); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    if t: d = ImageDraw.Draw(i); d.text((10, 8), t, font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', max(16, w // 30)), fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0))
    A.append(i)
B = [A[i:i + k] for i in range(0, len(A), k)]; H = [max(i.height for i in b) for b in B]; C = Image.new('RGB', (w * k + 6 * (k - 1), sum(H) + 6 * (len(B) - 1)), (12, 12, 14)); y = 0
for b, h in zip(B, H):
    for j, i in enumerate(b): C.paste(i, (j * (w + 6), y))
    y += h + 6
C.save(o, quality=90)
