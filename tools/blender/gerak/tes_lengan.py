import sys; from mesin import *; import klip_a, klip_b, klip_c
for n in sys.argv[1].split(','):
    k = next(getattr(m, n) for m in (klip_a, klip_b, klip_c) if hasattr(m, n))(); k.siapkan(); ing = Ingat(); print(n)
    if k.ulang: [jalan_fk(k.pada(i / 30), ing) for i in range(k.N)]
    for s in ('L ', 'R '):
        pr = None; ing2 = Ingat(); ing2.pu = dict(ing.pu); p0 = ing.pu.get(s, 0)
        for i in range(0, k.N + 1):
            S = k.pada((i % k.N if k.ulang else i) / 30); R, P = jalan_fk(S, ing2); U = R[IND[s + 'UpperArm']].T @ R[s + 'UpperArm']; t = P[s + 'Hand'] - P[s + 'UpperArm']; a = 0 if pr is None else np.degrees(np.arccos(np.clip((np.trace(pr.T @ U) - 1) / 2, -1, 1))); pr = U
            if a > 40: print(' ', i, s, 'ub', round(a), 'bahu', P[s + 'UpperArm'].round(2), 'siku', P[s + 'Forearm'].round(2), 'tangan', P[s + 'Hand'].round(2), 'pole', round(np.degrees(np.arccos(np.dot(n1(t), n1(S[s + 'siku']))))), 'jarak', round(np.linalg.norm(t), 2), 'pu', round(ing2.pu.get(s, 0)))
        print(' ', s, 'pu awal/akhir', round(p0), round(ing2.pu.get(s, 0)))
