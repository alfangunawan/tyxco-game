"""Lembar bukaan rahang: hasil/tes.glb berisi satu klip berdiri dengan mulut yang berbeda tiap bingkai."""
import json; from mesin import *; import klip_c
k = Klip('berdiri_tunggu', 6 / 30); v = [.6, .3, .1, 0, -.12, -.25, -.4]
for i, m in enumerate(v): k.kunci(i / 30, pose(klip_c.BR, mulut=m, kepala=(0, 0, 0)))
k.jadi(); glb.tulis(D + 'hasil/tes.glb', dict(berdiri_tunggu=(30, k.L))); json.dump(dict(berdiri_tunggu=dict(N=6, ulang=False, laju=0, pusat=(0, .98, 0), tinggi=2.25, benda=[], mata=[.1, 1.6, 1.6, 0, 1.5, 0], pena=None)), open(D + 'hasil/tes.json', 'w'))
