import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pose_alpa import *; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '')
for v in (sys.argv[1] if len(sys.argv) > 1 else 'abcd'):
    D = np.load(K + f'tmp/alpa_{v}_dasar.npz'); N = [str(n) for n in D['nama']]; E = {}
    for n in POSE: H = pose(D, n, (D['badan_V'][:13380], D['badan_W'][:13380])); E[n + '_R'] = np.array([H[q][0] for q in N]); E[n + '_p'] = np.array([H[q][1] for q in N])
    np.savez(K + f'tmp/pose_{v}.npz', **E)
