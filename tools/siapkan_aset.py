"""Mengolah aset mentah (.tools/mentah dan public/assets) menjadi game/aset. Aman dijalankan berulang."""
import concurrent.futures as cf, glob, os, shutil, subprocess
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OLD, OUT = (os.path.join(ROOT, *p) for p in (('.tools', 'mentah'), ('public', 'assets'), ('game', 'aset')))
STUB = '''[remap]

importer="texture"
type="CompressedTexture2D"

[params]

compress/mode=2
compress/high_quality=false
compress/normal_map=1
mipmaps/generate=true
detect_3d/compress_to=0
'''
def stub(path):
    if not os.path.exists(path + '.import'):
        with open(path + '.import', 'w') as f: f.write(STUB)
def put(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if not os.path.exists(dst): shutil.copyfile(src, dst)

# --- Orang. Kulit disesuaikan ke sawo matang; angka per tokoh karena warna asalnya berbeda-beda. ---
NEW = {'anak_jilbab': ('Female_Child_02', .92), 'bocah': ('Male_Child_01', .74), 'bapak_peci': ('Male_Adult_15', .95), 'ibu_gamis': ('Female_Adult_10', .82),
       'mahasiswi_hoodie': ('Female_Adult_12', .82), 'mang_topi': ('Wood_Male_01', .9),
       'gondrong': ('Male_Adult_09', .8), 'raka': ('Male_Adult_18', 1.75), 'hansip': ('Security_Male_01', .74)}
OLDER = {'jaket_biru': ('pemain', 1.0), 'jaket_merah': ('ario', .82), 'kaus_garis': ('danis', .74), 'kemeja_biru': ('zharif', .74), 'keriting': ('alifio', 1.25),
         'kaus_cokelat': ('fadhlan', .74), 'ibu_kantor': ('ratna', .78), 'bapak_a': ('hendra', .76), 'bapak_b': ('surya', .76), 'bapak_c': ('rektor', .76),
         'mbak_a': ('wisuda1', .78), 'mbak_b': ('wisuda2', .78), 'mbak_c': ('wisuda3', .78)}
def skin(im, k, head):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    y = a @ [.299, .587, .114]; cb = (a[..., 2] - y) * .564; cr = (a[..., 0] - y) * .713
    s = np.clip((cr - .025) / .04, 0, 1) * np.clip((.27 - cr) / .06, 0, 1) * np.clip((-cb - .01) / .03, 0, 1) * np.clip((y - .06) / .08, 0, 1)
    s = gaussian_filter(s, 1.5)[..., None]
    if k < 1: tone = a * np.array([k, k * .86, k * .74], np.float32)
    else: tone = a ** (1 / (1 + (k - 1) * .55)) * np.array([1.0, .93, .84], np.float32)
    # Rambut pirang atau cokelat muda digelapkan di kepala.
    out = a * (1 - s) + tone * s
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
def person(job):
    id, files, fbx, k = job; d = os.path.join(OUT, 'orang', id); os.makedirs(d, exist_ok=True)
    put(fbx, os.path.join(d, 'model.fbx'))
    for f in files:
        b = os.path.basename(f).lower()
        part = next((v for q, v in (('body', 'badan'), ('head', 'kepala'), ('opacity', 'rambut'), ('equipment', 'alat')) if q in b), None)
        if not part: continue
        if 'normal' in b:
            o = os.path.join(d, part + '_n.jpg'); stub(o)
            if not os.path.exists(o): Image.open(f).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(o, quality=92)
        elif part == 'rambut':
            o = os.path.join(d, 'rambut.png')
            if not os.path.exists(o):
                im = Image.open(f).convert('RGBA').resize((1024, 1024), Image.LANCZOS); a = np.asarray(im).astype(np.float32)
                a[..., :3] = a[..., :3].mean(-1, keepdims=True) * np.array([.62, .5, .42]); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(o)
        else:
            o = os.path.join(d, part + '.jpg')
            if not os.path.exists(o):
                im = Image.open(f); im = im.resize((min(2048, im.width),) * 2, Image.LANCZOS) if im.width > 2048 else im
                skin(im, k, part == 'kepala').save(o, quality=92)
jobs = [(i, glob.glob(f'{RAW}/orang/{n}/*.tga'), f'{RAW}/orang/{n}/model.fbx', k) for i, (n, k) in NEW.items()]
jobs += [(i, glob.glob(f'{OLD}/karakter/{n}/*.*g'), f'{OLD}/karakter/{n}/model.fbx', k) for i, (n, k) in OLDER.items()]
with cf.ThreadPoolExecutor(5) as ex: list(ex.map(person, jobs))
for f in glob.glob(f'{RAW}/gerak/*.fbx'): put(f, f'{OUT}/gerak/{os.path.basename(f)}')
def nor(p):
    if '_nor' in os.path.basename(p) and p.endswith(('.jpg', '.png')): stub(p)
for base, d in ((f'{RAW}/model', 'model'), (f'{OLD}/perabot', 'perabot')):
    for f in glob.glob(base + '/**/*.*', recursive=True):
        o = os.path.join(OUT, d, os.path.relpath(f, base)); put(f, o); nor(o)
for base in (f'{RAW}/tekstur', f'{OLD}/tekstur'):
    for f in glob.glob(base + '/*.jpg'): o = f'{OUT}/tekstur/{os.path.basename(f)}'; put(f, o); nor(o)
put(f'{OLD}/langit/qwantani_moonrise_puresky.hdr', f'{OUT}/langit/malam.hdr')
os.makedirs(f'{OUT}/bunyi', exist_ok=True)
for f in glob.glob(f'{OLD}/bunyi/*.ogg') + [f'{OLD}/musik/malam.ogg']:  # Opus; Godot hanya membaca Vorbis.
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-vn', '-c:a', 'libvorbis', '-q:a', '4', f'{OUT}/bunyi/{os.path.basename(f)}'], check=True)
# --- Derau berulang empat kanal untuk noda, genangan, dan riak. ---
rng = np.random.default_rng(7); n = 512; ch = []
for c in range(4):
    acc = 0
    for o in range(6):
        g = 4 * 2 ** o; k = gaussian_filter(rng.random((n, n)), n / g / 2, mode='wrap'); k = (k - k.mean()) / k.std(); acc = acc + k * .55 ** o
    r = acc.argsort(axis=None).argsort().reshape(n, n) / n ** 2; ch.append(r * .6 + np.clip((acc / acc.std()) * .16 + .5, 0, 1) * .4)
Image.fromarray((np.stack(ch, -1) * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/tekstur/derau.png')
# --- Bunyi buatan sendiri. ---
SR = 44100
def save(name, x, peak=.8):
    x = np.asarray(x, np.float32); x = x / (np.abs(x).max() + 1e-9) * peak
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f'{OUT}/bunyi/{name}.ogg'], stdin=subprocess.PIPE)
    p.communicate(x.tobytes())
def loop(x, s=1.0):
    k = int(s * SR); f = np.linspace(0, 1, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(f) + x[-k:] * np.sqrt(1 - f); return y
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * np.exp(-((np.log(f + 1) - np.log((lo * hi) ** .5)) / (np.log(hi / lo) / 2 + .01)) ** 2), len(x))
def t(s): return np.arange(int(s * SR)) / SR
w = rng.normal(size=int(26 * SR)); T = t(26)
save('angin', loop(band(w, 120, 500) * (1 + .6 * np.sin(T * .7) + .3 * np.sin(T * 1.9)), 2), .5)
drone = sum(np.sin(2 * np.pi * f * T + np.sin(T * r) * 2) * a for f, r, a in ((41.2, .21, 1), (43.7, .13, .8), (61.7, .31, .5), (87.3, .17, .25), (123.5, .23, .12))) + band(w, 200, 900) * .25 * (1 + np.sin(T * .4))
save('dengung_gelap', loop(drone, 3), .7)
T = t(8); save('trafo', loop(sum(np.sign(np.sin(2 * np.pi * 50 * k * T)) / k ** 1.4 for k in (1, 2, 4, 6)) * .3 + band(w[:len(T)], 3000, 7000) * .1, .5), .35)
crack = np.zeros(int(12 * SR))
for _ in range(900):
    i = rng.integers(0, len(crack) - 600); e = np.exp(-np.arange(600) / rng.uniform(20, 160)); crack[i:i + 600] += rng.normal(size=600) * e * rng.random() ** 3
save('sate', loop(crack + band(w[:len(crack)], 2500, 9000) * .12, 1), .6)
T = t(1.1); hb = lambda o: np.where(T > o, np.exp(-(T - o) * 16) * np.sin(2 * np.pi * (58 - 18 * (T - o)) * (T - o)), 0); save('jantung', hb(.02) + .7 * hb(.27), .95)
T = t(3); save('padam', np.exp(-T * 5) * rng.normal(size=len(T)) * .5 * (T < .05) * 3 + np.sin(2 * np.pi * np.cumsum(120 * np.exp(-T * 1.6)) / SR) * np.exp(-T * 1.3), .95)
T = t(2.5); save('nyala', np.exp(-((T - .1) * 30) ** 2) * rng.normal(size=len(T)) + np.sin(2 * np.pi * 100 * T) * np.exp(-T * 2) * .4 * (T > .1), .7)
def voice(dur, f0, forms, breath):
    T = t(dur); f = f0(T / dur) * (1 + .012 * np.sin(2 * np.pi * 5.1 * T)); ph = np.cumsum(f) / SR * 2 * np.pi
    src = sum(np.sin(ph * k) / k for k in range(1, 30)) + rng.normal(size=len(T)) * breath
    y = sum(band(src, fr * .88, fr * 1.13) * a for fr, a in forms); e = np.clip(T / .12, 0, 1) * np.clip((dur - T) / .5, 0, 1); return y * e
v = voice(2.2, lambda u: 235 - 45 * u + 30 * np.sin(u * 3), ((820, 1), (1250, .6), (2900, .25)), 2.5)
tail = np.concatenate([v, np.zeros(int(2.2 * SR))]); ir = rng.normal(size=int(2 * SR)) * np.exp(-t(2) * 3)
save('panggil', np.fft.irfft(np.fft.rfft(tail, 2 ** 19) * np.fft.rfft(ir, 2 ** 19))[:len(tail)] * .02 + tail * .5, .8)
v = voice(.7, lambda u: 520 + 260 * np.sin(np.pi * u ** .7), ((1100, 1), (1900, .8), (3400, .4)), .3); save('meong', v, .5)
T = t(5); g = rng.normal(size=len(T)); save('guntur', (band(g, 30, 110) + band(g, 80, 300) * .5 * np.exp(-T * 2)) * np.clip(T / .05, 0, 1) * np.exp(-T * .8) * (1 + .5 * np.sin(T * 9)), .9)
T = t(2.4); save('tegang', sum(np.sin(2 * np.pi * f * T * (1 + .02 * T)) for f in (311, 329.6, 466, 493.9, 698)) * np.clip(T / 1.6, 0, 1) ** 3 * np.clip((2.4 - T) / .5, 0, 1) + band(g[:len(T)], 2000, 6000) * np.clip(T / 1.6, 0, 1) ** 4, .8)
T = t(1.6); save('senter', np.exp(-T * 180) * rng.normal(size=len(T)) + .5 * np.exp(-np.abs(T - .06) * 300) * rng.normal(size=len(T)), .5)
print('selesai', sum(os.path.getsize(f) for f in glob.glob(f'{OUT}/**/*.*', recursive=True) if os.path.isfile(f)) // 1000000, 'MB')
