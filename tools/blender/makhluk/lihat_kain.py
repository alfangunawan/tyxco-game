import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import intip; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '')
L = []; W_ = dict(atas=(.55, .55, .6), bawah=(.3, .35, .5), tudung=(.5, .52, .58), kerudung=(.7, .66, .6), rambut=(.2, .17, .15))
for a in sys.argv[2:]:
    v, n = a.split(':'); E = np.load(K + f'tmp/alpa_{v}_kain.npz'); D = np.load(K + f'tmp/alpa_{v}_dasar.npz'); X = np.load(K + f'tmp/kain_{v}_{n}.npz'); L.append([(X['badan'], D['badan_F'], (.75, .6, .5))] + [(X[q], E[q + '_Fh'] if len(X[q]) == len(E[q + '_Vh']) else E[q + '_Fm'], W_[q]) for q in W_ if q in X])
intip.gambar(L, [25, 90, -50, 200], K + sys.argv[1], uk=(460, 640), pusat=(0, -.12, .75 if 'berdiri' not in sys.argv[2] else .85), tinggi=1.45 if 'berdiri' not in sys.argv[2] else 1.9, rapat=2.)
