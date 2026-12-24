"""Menambah variasi bunyi horor ke game/aset/bunyi dari dua paket OpenGameArt.
python tools/bunyi_luar.py <folder wav Horror Sound Effects Library> <folder ogg 80 CC0 creature SFX>
Nama berakhiran _1, _2, ... dipilih acak oleh Suara. Jalankan setelah bunyi_bab2.py."""
import concurrent.futures as cf, os, subprocess, sys
import numpy as np
H, M = sys.argv[1:3]; SR = 44100; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'game', 'aset', 'bunyi')
def baca(p):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).copy()
    k = np.flatnonzero(np.abs(x) > .01 * np.abs(x).max()); x = x[k[0]:k[-1] + 1]; return x / np.abs(x).max()
h = lambda n: baca(f'{H}/{n}.wav'); m = lambda n: baca(f'{M}/{n}.ogg'); lama = lambda n: baca(f'{OUT}/{n}.ogg')
def nada(x, r): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)  # r < 1 lebih berat dan lebih panjang
def tumpuk(*q):
    y = np.zeros(max(len(x) + int(t * SR) for x, _, t in q), np.float32)
    for x, g, t in q: i = int(t * SR); y[i:i + len(x)] += x * g
    return y
def gema(x, wet=.25, s=1.2):
    n = int(s * SR); ir = np.random.default_rng(3).normal(size=n) * np.exp(-np.arange(n) / SR * 5); ir = np.convolve(ir, np.ones(6) / 6, 'same'); N = 2 ** int(np.ceil(np.log2(len(x) + n)))
    w = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x) + n]; w *= np.sqrt((x ** 2).sum() / (w ** 2).sum()); w[:len(x)] = w[:len(x)] * wet + x * (1 - wet); w[len(x):] *= wet; return w
def simpan(nama, x, rms=-16, puncak=.89):
    """Kerasnya disamakan, puncaknya dilunakkan supaya tidak pecah."""
    e = np.array([np.mean(x[i:i + 2205] ** 2) for i in range(0, max(1, len(x) - 2205), 2205)]); r = np.sqrt(e[e > e.max() * .03].mean()); x = x * 10 ** (rms / 20) / r; x = np.tanh(x / puncak) * puncak
    f = min(400, len(x) // 4); x[:f] *= np.linspace(0, 1, f); f = min(2000, len(x) // 4); x[-f:] *= np.linspace(1, 0, f)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', f'{OUT}/{nama}.ogg'], input=x.astype(np.float32).tobytes(), check=True)
def putaran(x, s=3):
    k = int(s * SR); f = np.linspace(0, 1, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(f) + x[-k:] * np.sqrt(1 - f); return y
K = []
def B(nama, f, **a): K.append((nama, f, a))
B('geram_1', lambda: lama('geram'), rms=-17)
for i, (n, r) in enumerate([('Monster_00', .8), ('Monster_04', .78), ('Monster_06', .8), ('Zombie_00', .85), ('Zombie_02', .82)]): B(f'geram_{i + 2}', lambda n=n, r=r: gema(nada(h(n), r)), rms=-17)
B('jerit_1', lambda: tumpuk((lama('jerit'), .8, 0), (nada(h('Scream_Male_00'), .72), .5, .05)), rms=-13)
B('jerit_2', lambda: gema(tumpuk((nada(h('Monster_02'), .9)[SR:], 1, 0), (nada(h('Scream_Male_01'), .66), .6, .08), (lama('jerit'), .35, 0)), .2), rms=-13)
B('jerit_3', lambda: gema(tumpuk((nada(h('Monster_03'), .88), 1, 0), (nada(h('Scream_Male_03'), .7), .6, .1), (lama('jerit'), .35, 0)), .2), rms=-13)
B('jerit_gadis_1', lambda: gema(tumpuk((nada(h('Scream_Male_00'), 1.55), 1, 0), (nada(m('scream_02'), .8), .4, 0), (lama('jerit'), .3, 0)), .3), rms=-13)
B('jerit_gadis_2', lambda: gema(tumpuk((nada(h('Scream_Male_01'), 1.62), 1, 0), (nada(h('Scream_Male_01'), 1.5), .5, .04), (nada(m('scream_01'), .75), .35, 0)), .3), rms=-13)
B('jerit_pocong', lambda: gema(tumpuk((nada(h('Monster_05'), .75)[:int(3.2 * SR)], 1, 0), (nada(m('troll_02'), .5), .6, .1)), .3), rms=-13)
B('tulang_1', lambda: lama('tulang'), rms=-20)
for i, (n, r) in enumerate([('00', .8), ('01', .7), ('02', .72), ('03', .75)]): B(f'tulang_{i + 2}', lambda n=n, r=r: gema(tumpuk((nada(h('Bonecrack_' + n), r), 1, 0), (nada(h('Bonecrack_0' + str((int(n) + 1) % 4)), r * .9), .5, .28)), .2, .6), rms=-14)
for i in range(6): B(f'napas_{i + 1}', lambda i=i: h(f'Breath_Scared_0{i}'), rms=-22)
for i in range(6): B(f'terengah_{i + 1}', lambda i=i: h(f'Breath_Scared_{[8, 9, 10, 12, 13, 15][i]:02d}'), rms=-20)
for i in range(8): B(f'tetes_{i + 1}', lambda i=i: gema(h(f'Blood_Drip_0{i}'), .45, 1.6), rms=-18)
B('kejut_1', lambda: lama('kejut'), rms=-13)
B('kejut_2', lambda: tumpuk((lama('kejut'), 1, 0), (nada(h('Stab_Knife_02'), .5), .9, 0), (nada(h('Monster_01'), .5), .5, .03)), rms=-13)
B('gerbang', lambda: gema(nada(h('Gate_Open_00'), .7), .35), rms=-18)
B('neraka', lambda: putaran(h('Ambience_Hell_02')), rms=-20)
B('perut', lambda: putaran(h('Ambience_MonstersBelly_00')[:int(33 * SR)]), rms=-20)
with cf.ThreadPoolExecutor(6) as t: list(t.map(lambda q: simpan(q[0], q[1](), **q[2]), K))
print(len(K), 'bunyi')
