from glb import *; from kerangka import *
for n in ('biasa', 'melihatmu', 'menyisir', 'mengejar', 'mengintip', 'kolong'):
    S = dari(POSE[n]); R, P = jalan_fk(S); M = tulang_game(S, R, P); t, q = klip_lama(n); W = dari_setempat(rakit(t, q)); idx = [NI[x] for x in M]; M2 = dict(M)
    for x in NM:
        if x not in M2: M2[x] = (I3, np.zeros(3))
    V = dunia(M2); e = np.abs(V[idx] - W[idx]).reshape(len(idx), -1).max(1); w = np.argsort(-e)[:6]; print(n, 'beda terbesar', [(NM[idx[i]], round(float(e[i]), 4)) for i in w])
