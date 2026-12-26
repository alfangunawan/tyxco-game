"""Bahan yang dipakai bersama oleh beberapa berkas benda."""
from alat import *
G = MENTAH + 'gambar/'; PI = math.pi; TEGAK = M.Rotation(PI / 2, 4, 'X')  # XY -> berdiri, muka +Z -> -Y
def dk(n, di, u, v, uk, **k): return dict(f=G + n + '.png', di=di, u=u, v=v, uk=uk, **k)
def bola(m, c, r, n=16, mat=None):
    r = r if isinstance(r, tuple) else (r,) * 3; o = bubut(m, [(math.sin(PI * i / (n // 2)), -math.cos(PI * i / (n // 2))) for i in range(n // 2 + 1)], n); return pindah(o, M.Translation(c) @ (mat or M.Identity(4)) @ M.Diagonal((*r, 1)))
def kayu(nama, a, b, arah='z', rapat=90., s=.5, tinggi=.05, **k):
    e = {'x': (.05, 1, 1), 'y': (1, .05, 1), 'z': (1, 1, .05)}[arah]
    def ubah(p, w, r, L, h): g = p.derau(tuple(rapat * q for q in e), 6, .7, dist=.4); g2 = p.derau(tuple(rapat * 7 * q for q in e), 3, .6); f = p.rentang(p.jumlah(p.kali(g, .65), p.kali(g2, .35)), .36, .64); return p.campur(f, a, b), p.jumlah(r, p.kali(g2, .14)), L, p.jumlah(h, p.kali(g2, tinggi))
    return cat(nama, a, k.pop('kasar', .5), s=s, ubah=ubah, **k)
def kain(nama, warna, rapat=900., s=.4, tinggi=.12, **k):
    """Tenunan benang silang."""
    def tj(p): x, y, z = p.pisah(p.pos); return p.jumlah(p.kali(p.mat('SINE', p.kali(p.jumlah(x, y), rapat * 4)), p.mat('SINE', p.kali(z, rapat * 6)), tinggi), p.kali(p.derau(rapat, 3, .7), tinggi * 1.6))
    return cat(nama, warna, k.pop('kasar', .88), s=s, gores=0, sidik=0, tonjol=k.pop('tonjol', tj), **k)
def cahaya_tinjau(d, daftar):
    """Bagian utama tiap berkas benda: 'lihat' = pratinjau, tanpa itu = panggang."""
    for n in [a for a in ARG if a in d]:
        b, k, s = d[n]()
        if LIHAT:
            print('CATAT', n, {q: hitung(x['o']) for q, x in b.S.items()}, 'total', sum(hitung(x['o']) for x in b.S.values())); L = daftar.get(n) or [((.7, -1.6, 1.0), (0, 0, .35)), ((-1.2, 1.3, 1.1), (0, 0, .35))]; tinjau(n, [(tuple(q * s for q in a), tuple(q * s for q in c), 45) for a, c in L], 800, 620, 16, skala=s, lempung='lempung' in ARG)
        else: b.selesai(**k)
