import sys, json; from PIL import Image, ImageDraw
o, S = sys.argv[1], sys.argv[2]; P = sys.argv[3:]; w, k = 330, 2; L = Image.new('RGB', (w * 3 * k, 300 * -(-len(P) // k)))
for q, n in enumerate(P):
    for i in range(3): a = Image.open(f'hasil/s_{n}_{i}.jpg'); h = a.height; a = a.crop((a.width // 2 - int(h * .55), 0, a.width // 2 + int(h * .55), h)).resize((w, 300), Image.LANCZOS); ImageDraw.Draw(a).text((6, 4), n, fill=(255, 240, 90)); L.paste(a, ((q % k) * w * 3 + i * w, q // k * 300))
L.save(o, quality=90)
