"""Beri nomor bingkai dan susun: python susun.py <daftar> <cahaya> <sudut> <WxH>"""
import sys, json, os; from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__)) + '/../'; dt = json.load(open(D + 'hasil/klip.json')); w, h = map(int, sys.argv[4].split('x')); sd = sys.argv[3].split(','); F = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 20)
for b in sys.argv[1].split(','):
    q = b.split(':'); n, m = q[0], int(q[1]) if len(q) > 1 else 10; f = f'{D}tmp/{n}_{sys.argv[2]}.png'
    if not os.path.exists(f): print('tidak ada', f); continue
    a = Image.open(f); c = dt[n]; p = c['N'] / 30; t0, t1 = 0, p * (m - 1) / m if c['ulang'] else p
    if len(q) > 2: t0, t1 = map(float, q[2].split('-'))
    kol = min(m, int(os.environ.get('KOL', 6))); br = -(-m // kol); o = Image.new('RGB', (kol * w, br * h * len(sd))); d = ImageDraw.Draw(o)
    for i in range(m):
        for s in range(len(sd)): x, y = i % kol * w, (i // kol * len(sd) + s) * h; o.paste(a.crop((i * w, s * h, i * w + w, s * h + h)), (x, y)); d.text((x + 6, y + 4), f'{t0 + (t1 - t0) * i / max(1, m - 1):.2f}s' + (f'  {n}' if i == 0 else ''), font=F, fill=(255, 235, 120), stroke_width=2, stroke_fill=(0, 0, 0))
    k = min(1, 2000 / o.width); o = o.resize((int(o.width * k), int(o.height * k)), Image.LANCZOS); g = f'{D}foto/{n}_{sys.argv[2]}{os.environ.get("AKHIR", "")}.jpg'; o.save(g, quality=88); os.remove(f); print(g, o.size)
