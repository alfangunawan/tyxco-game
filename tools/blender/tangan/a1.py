import numpy as np
d = np.load('data/badan.npz'); P = d['P0']
# tangan kiri tokoh: rentang tinggi di x besar
for z in np.arange(.55, 1.3, .05):
    s = P[(P[:, 0] > .2) & (abs(P[:, 2] - z) < .025)]
    if len(s): print(round(z, 2), len(s), s.min(0).round(3), s.max(0).round(3))
