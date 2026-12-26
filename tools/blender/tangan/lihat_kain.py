import sys; from splat import *
a = np.load(f'../data/kain{sys.argv[1]}_l.npz'); b = np.load(f'../data/kain{sys.argv[1]}_t.npz'); w = (.62, .6, .58); G = []
for d in ((1, 0, 0), (0, 0, -1), (-1, 0, 0), (0, 0, 1)): G.append(potret([(a['P'], a['F'], w)], d, (0, -.32, 0), .6, 620))
for d in ((1, 0, 0), (0, 0, -1), (-1, 0, 0), (.4, .3, -1)): G.append(potret([(b['P'], b['F'], w)], d, (0, -.3, .1), .6, 620))
lembar(G, 4, f'../hasil/kain{sys.argv[1]}.jpg')
