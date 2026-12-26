"""python buat.py <klip,...|semua> : hitung klip, simpan di tmp/, lalu susun hasil/alpa.glb dari semua yang ada."""
import sys, os, json, pickle; from mesin import *; import klip_a
MODUL = [klip_a]
for n in ('klip_b', 'klip_c'):
    if os.path.exists(S_ + f'/{n}.py'): MODUL.append(__import__(n))
URUT_K = ['diam', 'jalan', 'menyisir', 'lari', 'lihat', 'masuk_intip', 'mengintip_ulang', 'buka_lemari', 'terkam', 'silau', 'duduk', 'duduk_tulis', 'duduk_tunjuk', 'berdiri_tunggu', 'ulur_tangan', 'panjat']
KAM = dict(diam=((0, .95, .05), 2.2), jalan=((0, .95, 0), 2.2), menyisir=((0, .72, .25), 2.1), lari=((0, .68, .1), 2.45))
def fungsi(n):
    for m in MODUL:
        if hasattr(m, n): return getattr(m, n)
def main():
    mau = [n for n in URUT_K if fungsi(n)] if sys.argv[1] == 'semua' else [] if sys.argv[1] == 'susun' else sys.argv[1].split(',')
    for n in mau:
        k = fungsi(n)().jadi(); pickle.dump(dict(nama=k.nama, N=k.N, ulang=k.ulang, laju=k.laju, L=k.L, W=k.W, lebih=k.lebih, napak=[{q: S.get('_napak' + q, False) for q in 'LR'} for S in k.S], ket=k.ket, benda=getattr(k, 'benda', []), kam=getattr(k, 'kam', KAM.get(n)), maju=getattr(k, 'maju', None), mata=getattr(k, 'mata', None), pena=getattr(k, 'pena', None)), open(D + f'tmp/klip_{k.nama}.pkl', 'wb')); lb = {q: max(x.get(q, -9) for x in k.lebih) for q in k.lebih[0]}; print(f'{k.nama}: {k.N} bingkai, {k.lama:.1f} dtk, jangkauan lebih (bd):', {q: round(v, 3) for q, v in lb.items() if v > 0})
    if len(sys.argv) > 2: return # hanya simpan klip
    kl, dt = {}, {}
    for n in URUT_K:
        n = n.replace('mengintip_ulang', 'mengintip'); f = D + f'tmp/klip_{n}.pkl'
        if os.path.exists(f): q = pickle.load(open(f, 'rb')); kl[n] = (30, q['L']); c, tg = q['kam'] or ((0, .95, 0), 2.2); dt[n] = dict(N=q['N'], ulang=q['ulang'], laju=q['laju'], pusat=c, tinggi=tg, benda=q['benda'], ket=q['ket'], maju=q['maju'], mata=q['mata'] or [0, 1.6, 1.2, 0, 1.5, 0], pena=q.get('pena'))
    os.makedirs(D + 'hasil', exist_ok=True); ge, b = glb.tulis(D + 'hasil/alpa.glb', kl); json.dump(dt, open(D + 'hasil/klip.json', 'w')); print('alpa.glb', round(b / 1e6, 2), 'MB, tulang yang bergeser:', ge)
if __name__ == '__main__': main()
