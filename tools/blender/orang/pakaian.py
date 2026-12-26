"""Isi lemari tiap tokoh + perakitannya."""
import pickle, time; from lemari import *
import glob as _gl
HK = {os.path.basename(x)[:-3]: hashlib.md5(open(x, 'rb').read()).hexdigest() for x in _gl.glob(K + 'py/*.py')} # dibekukan saat dimuat
def hash_kode(*m): return [HK[x] for x in m]
def cache(nama, kunci, f):
    p = K + f'tmp/c_{nama}.pkl'; h = hashlib.md5(repr(kunci).encode()).hexdigest()
    if os.path.exists(p):
        try:
            a, b = pickle.load(open(p, 'rb'))
            if a == h: return b
        except Exception: pass
    b = f(); pickle.dump((h, b), open(p, 'wb')); return b
def pin_pinggang(u, d=.045): return lambda X, k: hl(X[:, 1].max() - d, X[:, 1].max() - d * .4, X[:, 1])
def pin_leher(u, r1=.115, r0=.085, tinggi=.10): return lambda X, k: hl(r1, r0, np.hypot(X[:, 0], X[:, 2] - u.J('Neck')[2])) * (X[:, 1] > u.J('Neck')[1] - tinggi)
def lapis(nama, k, cat, H=1024, target=2200, tonjol=None, tabrak=True, **sim): return dict(nama=nama, k=k, cat=cat, H=H, target=target, tonjol=tonjol, tabrak=tabrak, sim=sim)
def l_kaus(u, c, cewek=False, lebar=.018, lengan=.21, hem=None, target=1700, longgar=None, **x): yl = u.J('Neck')[1]; return lapis('kaus', pola_kaus(u, hem, lebar, lengan, cewek), (kaus, c), 1024, target, longgar=longgar or (lambda X, N: .010 + .010 * hl(yl - .1, yl - .35, X[:, 1])), pin=pin_leher(u), massa=.2, lentur=.35, riak=.009, **x)
def l_celana(u, cat, lebar=lambda t: .012 * hl(.1, .5, t), target=2300, lentur=2.2, massa=.4, potong=None, panjang=None, longgar=.004, tonjol=None, **x): return lapis('celana', pola_celana(u, lebar, potong, panjang), cat, 1024, target, tonjol=tonjol, longgar=lambda X, N: np.full(len(X), longgar), pin=pin_pinggang(u), massa=massa, lentur=lentur, **x)
def pin_luaran(u, tepi=.35):
    yn = u.J('Neck')[1]
    def f(X, k): # kerah dipasak kuat, bis depan ditahan supaya jatuh lurus
        te = k.tepi()[0]; te = te[(np.abs(X[te, 0]) < .10) & (X[te, 2] > .0) & (X[te, 1] > X[:, 1].min() + .02)]; b = hl(.020, .004, cKDTree(X[te]).query(X)[0]) * tepi if len(te) else 0
        z, _, _ = u.lengan(X); w = hl(.35, .7, u.wl(k.W)); m = z[w > .5].max(); r = np.hypot(X[:, 0], X[:, 2] - u.J('Neck')[2]) # ujung lengan ditahan di pergelangan, kerah penuh
        return np.maximum.reduce([hl(yn - .09, yn - .035, X[:, 1]) * hl(.16, .10, np.abs(X[:, 0])) * .9, hl(yn - .085, yn - .06, X[:, 1]) * hl(.125, .11, r), b + 0 * r, .45 * w * hl(m - .045, m - .02, z)])
    return f
# ---------- tokoh ----------
def b_alfan(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]
    return [l_celana(u, (denim, dict(warna='23262c', pudar='6f7681', kontras=.75, biji=5)), lambda t: .010 * hl(.15, .5, t)), l_kaus(u, dict(warna='8f8a80', misty=.35, biji=6, pudar=.8, kotor=.8), hem=p - .075, lengan=.20),
        lapis('luaran', pola_luaran(u, hem=p - .10, buka=.032, lebar=.016, lengan=u_pj(u) - .022), (parasut, dict(warna='26392c', pita='10140f', gigi='3a3d38', kasar=.52, biji=7)), 2048, 3700, longgar=lambda X, N: .016 + .010 * hl(yn - .1, yn - .3, X[:, 1]), pin=pin_luaran(u), massa=.35, lentur=1.6, tarik=16., bingkai=50)]
def u_pj(u): u.lengan(np.zeros((1, 3))); return u.pj
BUSANA = dict(alfan=b_alfan)
def sepatu(kp, c, jenis='shoes02'):
    m = Mhclo(CS(jenis)); F, U = poli(m); uv = np.concatenate([m.UV, [[0, 0]]]); k = Kain(m.pasang(kp.V), F, uv[U], m.pindah(kp.W)); return k
def tri_kulit(c): return c.get('tri_kulit', 2600 if c.get('lengan', .8) < .3 and not c.get('kaki') else 3400)
def sepatu_ringan(id, kp, c, target=1800): k = sepatu(kp, c); return k, ringankan(id + '_sepatu', k.V, k.F, k.U, k.W, target)
def cat_sepatu(k, c, H=1024, jenis='shoes02'):
    T, U = k.tri(); T0 = T[k.V[T][:, :, 0].mean(1) > 0]; U0 = U[k.V[T][:, :, 0].mean(1) > 0]; ck = np.arange(3 * len(T0)).reshape(-1, 3); tid, ba = gbr.uv_raster(U0.reshape(-1, 2), ck, H); m = tid >= 0; P = gbr.isi(k.V[T0].reshape(-1, 3), ck, tid, ba)[m].astype(float); im = lambda j: np.asarray(Image.open(S + f'clothes/{jenis}/{jenis}_{j}.png').convert('RGB').resize((H, H), Image.LANCZOS)).astype(np.float32)[m] / 255.; a = lin(im('diffuse')); L = np.log(np.clip(a @ [.3, .5, .2], .004, 1)); L -= np.median(L); y0 = k.V[:, 1].min(); g = fbm(P, 700, 3, 3); sol = hl(y0 + .030, y0 + .0275, P[:, 1] - .004 * hl(.05, .16, P[:, 2])); b = hexa(c['warna']) * np.exp(.55 * L + .12 * g)[:, None]; b2 = hexa(c.get('sol', 'b8ae9a')) * np.exp(.28 * L + .12 * g)[:, None]; b = b * (1 - sol[:, None]) + b2 * sol[:, None]; k_ = hl(.0, .6, fbm(P, 28, 4, 4)) * .35 + hl(.03, .0, P[:, 1] - y0) * .4; b = b * (1 - k_[:, None]) + hexa('6b5a44') * k_[:, None] * .7
    def pn(a, C): o = np.zeros((H, H, C), np.float32); o[m] = a; return gbr.lebarkan(o, m, 10)
    Lp = nd.gaussian_filter(pn(np.clip(L, -1.6, 1.6), 1)[..., 0], .8) if False else nd.gaussian_filter(pn(np.clip(L, -1.6, 1.6)[:, None], 1)[..., 0], .8); gx, gy = nd.sobel(Lp, 1), nd.sobel(Lp, 0); n = np.stack([-gx * .22, gy * .22, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); n = n * .5 + .5; return u8(pn(srg(np.clip(b, 0, 1)).astype(np.float32), 3)), u8(n), u8(pn(np.stack([np.ones(len(P)), np.clip(.72 + .1 * g + .12 * k_, 0, 1), np.zeros(len(P))], 1).astype(np.float32), 3))
def sudut_unik(V, F, U, W):
    k = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, U.shape[-1])[:, :2] * 30000).astype(int)], 1); u, fi, iv = np.unique(k, axis=0, return_index=True, return_inverse=True); return dict(P=V[u[:, 0]], N=gbr.normal(V, F)[u[:, 0]], UV=U.reshape(-1, U.shape[-1])[fi][:, :2], F=iv.reshape(-1, 3), W=W[u[:, 0]])
def simulasikan(id, c, kp, wan):
    """-> daftar lapis yang sudah jatuh: tg, rn"""
    u = Ukur(kp); u.wan = wan; u.muka = getattr(kp, 'muka', None); L = BUSANA[id](u, c); tb = [tubruk_badan(kp, any(l['nama'] in ('tudung', 'bergo') for l in L), id != 'naya')]; 
    for l in L:
        if callable(l.get('tetap')): l['k'] = l['tetap'](u, L)
        k, l['sisi'] = kemas(l['k']); s = dict(l['sim']); s.setdefault('q', .8); s.setdefault('tebal', .003 if len(tb) == 1 else .005)
        if l.get('tetap'): # sudah berlipatan dari jalanya sendiri
            k.V0 = k.V; l['tg'] = k; l['rn'] = ringankan(f"{id}_{l['nama']}", k.V, k.F, k.U, k.W, l['target']); continue
        l['tg'], l['rn'] = jatuhkan(f"{id}_{l['nama']}", k, kp, tb, wan, target=l['target'], **s)
        if l['tonjol'] is not None: tekan(l['tg'], l['rn'], l['tonjol'])
        if l['tabrak']: a_, b_, c_ = tubruk_ringan(l['rn']); lg_ = c_[:, [i for n, i in kp.rg.ix.items() if any(z in n for z in ('UpperArm', 'Forearm', 'Hand'))]].sum(1) > .35 if l['tabrak'] == 'badan' else np.zeros(len(a_), bool); tb.append((a_, b_[~lg_[b_].any(1)], c_))
    return u, L
import numba as _nb
@_nb.njit(cache=True, parallel=True)
def _tembak(P, D, A, B, C, jauh):
    o = np.full(len(P), 9.)
    for i in _nb.prange(len(P)):
        px, py, pz = P[i]; dx, dy, dz = D[i]
        for j in range(len(A)):
            e1x, e1y, e1z = B[j, 0] - A[j, 0], B[j, 1] - A[j, 1], B[j, 2] - A[j, 2]; e2x, e2y, e2z = C[j, 0] - A[j, 0], C[j, 1] - A[j, 1], C[j, 2] - A[j, 2]
            hx, hy, hz = dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x; a = e1x * hx + e1y * hy + e1z * hz
            if abs(a) < 1e-14: continue
            f = 1 / a; sx, sy, sz = px - A[j, 0], py - A[j, 1], pz - A[j, 2]; u = f * (sx * hx + sy * hy + sz * hz)
            if u < 0 or u > 1: continue
            qx, qy, qz = sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x; v = f * (dx * qx + dy * qy + dz * qz)
            if v < 0 or u + v > 1: continue
            t = f * (e2x * qx + e2y * qy + e2z * qz)
            if t > 0 and t < jauh and t < o[i]: o[i] = t
    return o
def tertutup(q, luar, sisa=.032, jauh=.09):
    """Segitiga jala q yang seluruhnya ada di bawah lapis luar dan jauh dari tepi bukaannya."""
    V, F_ = q['V'].astype(float), q['F']; N = gbr.normal(q['V'], F_).astype(float); luar = [(l, *(l['rn']['V'][l['rn']['F'][:, i]].astype(float) for i in range(3))) for l in luar]
    def uji(P, Nn):
        t = np.zeros(len(P), bool)
        for l, A, B, C in luar:
            a = _tembak(P, Nn, A, B, C, jauh) < 9; b = _tembak(P, -Nn, A, B, C, .014) < 9; Fk = l['rn']['F']; e = np.sort(np.concatenate([Fk[:, [0, 1]], Fk[:, [1, 2]], Fk[:, [2, 0]]]), 1); _, r = np.unique(np.round(l['rn']['V'], 5), axis=0, return_inverse=True); r = r.ravel(); e = np.sort(r[e], 1); ue, n = np.unique(e, axis=0, return_counts=True); te = np.unique(ue[n == 1]); X = np.array([l['rn']['V'][r == i][0] for i in te]); t |= (a | b) & (cKDTree(X).query(P)[0] > sisa)
        return t
    o = uji(V, N)[F_].all(1)
    for b in ((1/3, 1/3, 1/3), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.67, .165, .165), (.165, .67, .165), (.165, .165, .67)): # segitiga besar bisa melintasi bukaan walau ketiga sudutnya tertutup
        k = np.nonzero(o)[0]
        if not len(k): break
        n = np.einsum('i,nij->nj', b, N[F_[k]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); o[k] = uji(np.einsum('i,nij->nj', b, V[F_[k]]), n)
    return o
def dorong(L, dalam=.0035, hanya=99):
    """Titik lapis dalam yang menyembul keluar lapis luar didorong masuk."""
    for il in range(min(hanya, len(L) - 1) - 1, -1, -1): # dari lapis terluar ke dalam: lapis yang sudah turun ikut mendorong lapis di bawahnya
        l = L[il]
        V, F_ = l['rn']['V'].astype(float).copy(), l['rn']['F']; jml = 0
        for lu in L[il + 1:]:
            A, B, C = (lu['rn']['V'][lu['rn']['F'][:, i]].astype(float) for i in range(3))
            for _ in range(3):
                N = gbr.normal(V, F_).astype(float); t = _tembak(V + N * .001, -N, A, B, C, .022); t = np.where(t < 9, t, 0); ct = V[F_].mean(1); cn = N[F_].mean(1); cn /= np.maximum(np.linalg.norm(cn, axis=1, keepdims=True), 1e-9); tc = _tembak(ct + cn * .001, -cn, A, B, C, .022); tc = np.where(tc < 9, tc, 0)
                for i in range(3): np.maximum.at(t, F_[:, i], tc * .9)
                m = t > 0; jml += m.sum()
                if not m.any(): break
                _, r = np.unique(np.round(V, 5), axis=0, return_inverse=True); r = r.ravel(); q = np.zeros(r.max() + 1); np.maximum.at(q, r, np.where(m, t + dalam, 0)); V2 = V - N * q[r][:, None]; sah = _tembak(V2 + N * .0005, N, A, B, C, .05) < 9; gagal = np.zeros(r.max() + 1, bool); np.logical_or.at(gagal, r, ~sah); V = np.where((gagal[r] | (q[r] == 0))[:, None], V, V2) # hanya bila hasilnya memang di bawah lapis luar
        if jml: l['rn'] = dict(l['rn'], V=V.astype(l['rn']['V'].dtype)); print(l['nama'], 'didorong', jml)
def belah(rn, maks=.06):
    """Segitiga bersisi panjang dibelah dua berulang di sisi terpanjang (tetap rapat dengan tetangganya)."""
    V, F_, U, W = [x for x in np.asarray(rn['V'], float)], rn['F'].tolist(), np.asarray(rn['U'], float).tolist(), [x for x in rn['W']]; e = {}
    for _ in range(12):
        NF, NU, ub = [], [], False
        for f, q in zip(F_, U):
            d = [np.linalg.norm(V[f[i]] - V[f[(i + 1) % 3]]) for i in range(3)]; i = int(np.argmax(d))
            if d[i] <= maks: NF.append(f); NU.append(q); continue
            ub = True; a, b, c = f[i], f[(i + 1) % 3], f[(i + 2) % 3]; k = (min(a, b), max(a, b))
            if k not in e: e[k] = len(V); V.append((V[a] + V[b]) / 2); W.append((W[a] + W[b]) / 2)
            m = e[k]; ua, ub_, uc = (np.array(q[(i + j) % 3]) for j in range(3)); um = ((ua + ub_) / 2).tolist(); NF += [[a, m, c], [m, b, c]]; NU += [[ua.tolist(), um, uc.tolist()], [um, ub_.tolist(), uc.tolist()]]
        F_, U = NF, NU
        if not ub: break
    return dict(rn, V=np.array(V), F=np.array(F_), U=np.array(U), W=np.array(W))
def masukkan(L, rg, dalam=.004, sisa=.03):
    """Titik lapis dalam yang masih di luar lapis luar (menurut titik terdekat pada jala rapat) diletakkan tepat di bawahnya."""
    ar = [rg.ix[f'{a} {n}'] for a in 'LR' for n in ('UpperArm', 'Forearm', 'Hand')]; la = lambda W: W[:, ar].sum(1)[:, None] * .12
    for il in range(len(L) - 2, -1, -1):
        l = L[il]; V = l['rn']['V'].astype(float).copy(); jml = 0
        for lu in L[il + 1:]:
            X, Y = lu['tg'].V, lu['tg'].W; Nx = lu['tg'].normal(); te = cKDTree(X[lu['tg'].tepi()[0]])
            for _ in range(2):
                d, i = cKDTree(np.concatenate([X, la(Y)], 1)).query(np.concatenate([V, la(l['rn']['W'])], 1)); q = V - X[i]; s_ = (q * Nx[i]).sum(1); m = (np.linalg.norm(q, axis=1) < .045) & (s_ > -.0015) & (te.query(X[i])[0] > sisa); V[m] = X[i][m] - Nx[i][m] * dalam; jml += m.sum()
        if jml: l['rn'] = dict(l['rn'], V=V); print(l['nama'], 'dimasukkan', jml)
def samakan_bobot(L, rg):
    """Lapis dalam memakai bobot tulang lapis luar di tempat tertutup, supaya keduanya bergerak bersama dan tidak saling tembus di pose mana pun."""
    ar = [rg.ix[f'{a} {n}'] for a in 'LR' for n in ('UpperArm', 'Forearm', 'Hand')]; ciri = lambda V, N, W: np.concatenate([V, N * .02, W[:, ar].sum(1)[:, None] * .12], 1) # letak, arah hadap, lengan atau badan
    for il in range(len(L) - 2, -1, -1):
        l = L[il]
        if l['nama'] in ('celana', 'daster'): continue
        V, W = l['rn']['V'], l['rn']['W'].copy()
        for lu in L[il + 1:]:
            if lu['nama'] in ('sarung', 'handuk'): continue
            X, Y = lu['tg'].V, lu['tg'].W; d, i = cKDTree(ciri(X, lu['tg'].normal(), Y)).query(ciri(V, gbr.normal(V, l['rn']['F']), l['rn']['W']), 4); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); k = hl(.055, .022, d[:, 0])[:, None]; W = W * (1 - k) + np.einsum('ij,ijk->ik', w, Y[i]) * k
        l['rn'] = dict(l['rn'], W=W / W.sum(1, keepdims=True))
    for lu in L: # selempang dan handuk ikut kain di bawahnya
        if lu['nama'] in ('sarung', 'handuk'):
            b = L[L.index(lu) - 1] if lu is not L[0] else None; b = next((x for x in L if x['nama'] in ('kemeja', 'kaus')), b); X, Y = b['tg'].V, b['tg'].W; d, i = cKDTree(X).query(lu['rn']['V'], 6); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); k = hl(.09, .03, d[:, 0])[:, None]; W = lu['rn']['W'] * (1 - k) + np.einsum('ij,ijk->ik', w, Y[i]) * k; lu['rn'] = dict(lu['rn'], W=W / W.sum(1, keepdims=True))
KLIP_UJI = (('idle_breathe_01', 0), ('gestic_talk_neutral_01', 2), ('run_neutral', 1), ('run_neutral', 3), ('walk_neutral', 1), ('sit_chair_idle_neutral_01', 0))
def sembul(q, luar, rg, wan, bg, sisa=.022, jauh=.03, badan=False):
    """Segitiga lapis dalam yang menyembul keluar lapis luar pada pose klip nyata (diam, duduk, lari, bicara): dibuang bila bukan di tepi bukaan."""
    j = 'f_' if wan else 'm_'; g = np.array([(a / 4, b / 4, 1 - (a + b) / 4) for a in range(5) for b in range(5 - a)]); buang = np.zeros(len(q['F']), bool)
    if badan: # celana: hanya bagian pinggang yang diuji, dan lengan baju luar tidak dihitung sebagai penutup
        jl = lambda W, *n: W[:, [rg.ix[x] for x in n]].sum(1); bg = bg & (jl(q['W'], 'Pelvis', 'Spine', 'Spine1')[q['F']].min(1) > .30); ln = [f'{b} {x}' for b in 'LR' for x in ('UpperArm', 'Forearm', 'Hand')]
        luar = [dict(rn=dict(l['rn'], F=l['rn']['F'][jl(l['rn']['W'], *ln)[l['rn']['F']].max(1) < .15])) for l in luar]
    for kl, t in KLIP_UJI:
        if not rg.ada_klip(j + kl): continue
        M, T = matriks(rg, rg.klip(j + kl, t)[0]); V = ke_pose(q['V'], q['W'], M, T).astype(float); k = np.nonzero(bg & ~buang)[0]
        if not len(k): break
        F_ = q['F'][k]; N = gbr.normal(V, q['F']).astype(float); P = np.einsum('gi,nij->ngj', g, V[F_]).reshape(-1, 3); Nn = np.einsum('gi,nij->ngj', g, N[F_]).reshape(-1, 3); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)
        for l in luar:
            X = ke_pose(l['rn']['V'], l['rn']['W'], M, T).astype(float); Fk = l['rn']['F']; m = _tembak(P + Nn * .0005, -Nn, X[Fk[:, 0]], X[Fk[:, 1]], X[Fk[:, 2]], jauh) < 9; tt_ = (m | (_tembak(P, Nn, X[Fk[:, 0]], X[Fk[:, 1]], X[Fk[:, 2]], .06) < 9)).reshape(len(k), -1).all(1); e = np.sort(np.concatenate([Fk[:, [0, 1]], Fk[:, [1, 2]], Fk[:, [2, 0]]]), 1); _, r = np.unique(np.round(l['rn']['V'], 5), axis=0, return_inverse=True); r = r.ravel(); e = np.sort(r[e], 1); ue, n = np.unique(e, axis=0, return_counts=True); te = np.isin(r, np.unique(ue[n == 1])); m &= cKDTree(X[te]).query(P)[0] > sisa; buang[k[m.reshape(len(k), -1).any(1) & tt_]] = True
    return buang
def aman(q, luar, rg, wan, tepi=.010, jauh=.07):
    """Segitiga yang boleh dibuang: di setiap pose klip seluruh permukaannya ada di bawah (atau tepat menembus) lapis luar, tidak pernah terlihat di bukaan."""
    j = 'f_' if wan else 'm_'; g = np.array([(a / 3, b / 3, 1 - (a + b) / 3) for a in range(4) for b in range(4 - a)]); o = np.ones(len(q['F']), bool)
    for kl, t in KLIP_UJI:
        if not rg.ada_klip(j + kl): continue
        k = np.nonzero(o)[0]
        if not len(k): break
        M, T = matriks(rg, rg.klip(j + kl, t)[0]); V = ke_pose(q['V'], q['W'], M, T).astype(float); F_ = q['F'][k]; N = gbr.normal(V, q['F']).astype(float); P = np.einsum('gi,nij->ngj', g, V[F_]).reshape(-1, 3); Nn = np.einsum('gi,nij->ngj', g, N[F_]).reshape(-1, 3); Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9); h = np.zeros(len(P), bool)
        for l in luar:
            X = ke_pose(l['rn']['V'], l['rn']['W'], M, T).astype(float); Fk = l['rn']['F']; A, B, C = (X[Fk[:, i]] for i in range(3)); _, r = np.unique(np.round(l['rn']['V'], 5), axis=0, return_inverse=True); r = r.ravel(); e = np.sort(r[np.concatenate([Fk[:, [0, 1]], Fk[:, [1, 2]], Fk[:, [2, 0]]])], 1); ue, n = np.unique(e, axis=0, return_counts=True); te = np.isin(r, np.unique(ue[n == 1])); h |= ((_tembak(P - Nn * .001, Nn, A, B, C, jauh) < 9) | (_tembak(P + Nn * .001, -Nn, A, B, C, .03) < 9)) & (cKDTree(X[te]).query(P)[0] > tepi)
        o[k[~h.reshape(len(k), -1).all(1)]] = False
    ln = [rg.ix[f'{b} {x}'] for b in 'LR' for x in ('UpperArm', 'Forearm')]; return o | (q['W'][:, ln].sum(1)[q['F']].max(1) > .12) # ketiak dan lengan jauh dari bukaan depan: selalu boleh dibuang
def selaras(L, rg, wan):
    """Dorong dan samakan bobot pada pose simulasi (lengan turun), bukan pose ikat; l['pose'] = jala ringan pada pose itu."""
    M, T = matriks(rg, pose_sim(rg, wan, .8))
    for l in L: l['rn'] = dict(l['rn'], V=ke_pose(l['rn']['V'], l['rn']['W'], M, T)); t = l['tg']; l['_tg'] = t; Vs = getattr(t, 'Vs', None); l['tg'] = Kain(ke_pose(t.V, t.W, M, T) if Vs is None else Vs, t.F, t.U, t.W)
    for l in L[:-1]:
        if l['nama'] == 'kaus': l['rn'] = belah(l['rn'])
    L2 = [l for l in L if not l.get('lepas')]; dorong(L2); masukkan(L2, rg); dorong(L2); samakan_bobot(L2, rg)
    for l in L: l['tg'] = l.pop('_tg'); l['pose'] = l['rn']; l['rn'] = dict(l['rn'], V=ke_asli(l['rn']['V'], l['rn']['W'], M, T).astype(np.float32))
def bagian_busana(id, u, L, g, med, cepat=False):
    B = []; selaras(L, u.kp.rg, u.wan)
    for il, l in enumerate(L):
        H = l['H'] // (2 if cepat else 1); f, p = l['cat']; pk = PetaKain(l['tg'], l['rn'], H)
        def buat():
            x = f(pk, u, p); a = np.zeros((H, H), np.float32); st = 3; m = np.zeros_like(pk.m); m[::st, ::st] = pk.m[::st, ::st]; a[m] = med(pk.Pm[m].astype(float) , pk.Nm[m] / np.maximum(np.linalg.norm(pk.Nm[m], axis=1, keepdims=True), 1e-6), .010); b, w = a[::st, ::st], m[::st, ::st].astype(np.float32); b = nd.gaussian_filter(b, 1.6) / np.maximum(nd.gaussian_filter(w, 1.6), 1e-3); j, i = np.nonzero(pk.m); ao = nd.map_coordinates(b, [j / st, i / st], order=1, mode='nearest'); x['warna'] = x['warna'] * (.45 + .55 * ao)[:, None]; return tekstur(pk, ao=.30 + .70 * np.clip(ao, 0, 1), **x)
        w, n, o = cache(f"{id}_{l['nama']}", [repr({a: b for a, b in p.items() if a[0] != '_' and a != 'sablon'}), H, hash_kode('busana', 'lemari', 'pakaian'), l['tg'].V.sum(), l['rn']['V'].sum()], buat); q = keliman(l['rn']); luar = [x for x in L[il + 1:] if not x.get('lepas')]; bg = ~tertutup(keliman(l['pose']), [dict(rn=x['pose']) for x in luar], l.get('sisa', .055 if l['nama'] == 'kaus' else .075 if l['nama'] == 'celana' else .032)) if luar else np.ones(len(q['F']), bool); ls_ = luar if l['nama'] != 'celana' else [x for x in luar if x['nama'] in ('kaus', 'hoodie', 'kemeja')]; sb_ = sembul(q, ls_, u.kp.rg, u.wan, bg, *(() if l['nama'] != 'celana' else (.028, .035, True))) if ls_ else ~bg; sb_ = sb_ | sembul(q, [x for x in luar if x['nama'] == 'luaran'], u.kp.rg, u.wan, bg, .05, .05, True) if l['nama'] == 'celana' else sb_; am_ = ((~bg) & aman(q, luar, u.kp.rg, u.wan, .078 if id == 'naya' else .045)) | (sb_ & aman(q, luar, u.kp.rg, u.wan, .060 if id == 'naya' else .030)) if luar else ~bg; print(l['nama'], 'tertutup', (~bg).sum(), 'menyembul', (sb_ & bg).sum(), 'dibuang', am_.sum()); bg = ~am_ if luar else bg; d = sudut_unik(q['V'], q['F'][bg], q['U'][bg], q['W']); d['bahan'] = g.bahan(f"{id}_{l['nama']}", w, n, o, dua=True); B.append(d)
    return B
import aksesori as ak, sablon as sb
def kotak_saku(P, x, y, w, h, bulat=.012): # 0 di luar .. 1 di dalam, tepi lembut ~6 mm
    d = np.maximum(np.abs(x) - w / 2, np.abs(y) - h / 2); return np.clip(.5 - d / .006, 0, 1)
def b_ario(u, c):
    p = u.J('Pelvis')[1]; lt = u.J('L Calf')[1]
    def q(P): # saku kargo di sisi luar paha
        t, a = u.kaki(P); r = P - a; th = np.arctan2(r[:, 2], (np.abs(P[:, 0]) - np.abs(a[:, 0]))); s_ = (th - .1) * .105; yc = (p + lt) / 2 - .055; return kotak_saku(P, s_, P[:, 1] - yc, .135, .155)
    def tj(tg): P = tg.V0; t, a = u.kaki(P); r = P - a; th = np.arctan2(r[:, 2], (np.abs(P[:, 0]) - np.abs(a[:, 0]))); s_ = (th - .1) * .105; yc = (p + lt) / 2 - .055; return .010 * kotak_saku(P, s_, P[:, 1] - yc, .135, .155) * (.65 + .35 * hl(-.08, .05, P[:, 1] - yc)) + .006 * kotak_saku(P, s_, P[:, 1] - yc - .062, .142, .045)
    return [l_celana(u, (drill, dict(warna='5d5743', biji=8, kargo=1, _kargo=q, pudar=1.2, kotor=1.3)), lambda t: .012 + .022 * hl(.0, .4, t), potong=lt - .045, target=2000, lentur=2.5, tonjol=tj), l_kaus(u, dict(warna='232224', biji=9, pudar=1.6, kotor=1.2, sablon=sb.tengkorak(), sab=.155, sab_y=-.045, sab_kuat=.62, keringat=.5), hem=p - .10, lebar=.026, lengan=.235, target=2800, longgar=lambda X, N: .012 + .016 * hl(u.J('Neck')[1] - .1, u.J('Neck')[1] - .35, X[:, 1]))]
def b_zharif(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]
    return [l_celana(u, (denim, dict(warna='2a313c', pudar='8e969d', kontras=.95, biji=15)), lambda t: .004 * hl(.15, .5, t)), l_kaus(u, dict(warna='77787a', misty=.6, biji=16, pudar=.8), hem=p - .085, lengan=.20),
        lapis('luaran', pola_luaran(u, hem=p - .03, buka=.036, lebar=.026, lengan=u_pj(u) - .010), (parasut, dict(warna='17181a', rib='141416', pita='0c0c0d', gigi='a09c92', kasar=.36, biji=17)), 2048, 3700, longgar=lambda X, N: .020 + .014 * hl(yn - .1, yn - .3, X[:, 1]), pin=pin_luaran(u), susut=lambda X, k: susut_manset(u, X, k), susut_maks=.30, massa=.3, lentur=2.4, tarik=18., bingkai=55)]
def susut_manset(u, X, k, a=.065): z, _, _ = u.lengan(X); w = hl(.35, .7, u.wl(k.W)); zm = z[w > .5].max(); ym = X[w < .3, 1].min(); return np.maximum(w * hl(zm - a, zm - a + .01, z) * .75, (1 - w) * hl(ym + a, ym + a - .01, X[:, 1]))
def b_fadhlan(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]; kt = [(.030, '5c1a1c'), (.004, 'c9b48c'), (.018, '1c2230'), (.004, '5c1a1c'), (.018, '1c2230'), (.004, 'c9b48c')]
    return [l_celana(u, (drill, dict(warna='1d2433', lis='b9bdc4', biji=25, pudar=.6, kotor=.7)), lambda t: .010 + .012 * hl(.1, .5, t) - .012 * hl(.8, 1., t), lentur=.8, massa=.25), l_kaus(u, dict(warna='c4c0b6', biji=26, pudar=.5, kotor=1.4, keringat=.35), hem=p - .075, lengan=.20),
        lapis('luaran', pola_luaran(u, hem=p - .13, buka=.036, lebar=.016, lengan=u_pj(u) - .018), (flanel, dict(kotak=kt, skala=1.15, biji=27, kancing='cfc6b2')), 2048, 3450, longgar=lambda X, N: .015 + .012 * hl(yn - .1, yn - .3, X[:, 1]), pin=pin_luaran(u), massa=.22, lentur=.6, tarik=12., bingkai=50)]
def saku_kangguru(u):
    p = u.J('Pelvis')[1]
    def q(P): y = P[:, 1] - (p + .085); w = .30 - .10 * hl(-.02, .085, y); return kotak_saku(P, P[:, 0], y, w, .17) * (P[:, 2] > .0)
    return q
def tudung(u, k, nu=57, nv=17):
    """Tudung hoodie yang terlipat di punggung: -> Kain, baris v=0 menempel di garis leher hoodie."""
    J = u.J; te = k.tepi()[0]; yn = J('Neck')[1]; q = te[(k.V[te, 1] > yn - .14) & (np.abs(k.V[te, 0]) < .13)]; P = k.V[q]; ct = np.array([0, 0, P[:, 2].mean()]); th = np.arctan2(P[:, 0], P[:, 2] - ct[2]); o = np.argsort(th); th, P = th[o], P[o]; a = np.linspace(-np.pi * .985, np.pi * .985, nu) # 0 = depan
    a2 = np.linspace(.10, 2 * np.pi - .10, nu); a2w = (a2 + np.pi) % (2 * np.pi) - np.pi; L = np.stack([np.interp(a2w, np.r_[th - 2 * np.pi, th, th + 2 * np.pi], np.tile(P[:, i], 3)) for i in range(3)], 1); bl = np.abs(np.cos((a2 - np.pi) / 2)) ** 1.1; X = []; arah = np.stack([np.sin(a2), np.zeros(nu), np.cos(a2)], 1)
    for v in np.linspace(0, 1, nv): # naik di dekat leher lalu terlipat ke luar-bawah
        s = v; naik = (.030 + .050 * bl) * np.sin(np.clip(s / .45, 0, 1) * np.pi / 2) - (.02 + .20 * bl ** 1.6) * hl(.38, 1.05, s) ; ker = .004 - .012 * np.sin(np.clip(s / .3, 0, 1) * np.pi) * bl + (.020 + .062 * bl) * hl(.25, .75, s) - .012 * hl(.8, 1, s) * bl; X.append(L + arah * ker[:, None] + np.array([0, 1, 0]) * naik[:, None])
    X = np.concatenate(X); f = np.array([[i * nu + j, i * nu + j + 1, (i + 1) * nu + j + 1, (i + 1) * nu + j] for i in range(nv - 1) for j in range(nu - 1)]); uv = np.stack(np.meshgrid(np.linspace(0, .62, nu), np.linspace(0, .34, nv)), 2).reshape(-1, 2); w = k.W[cKDTree(k.V).query(X[:nu])[1]]; rg = u.kp.rg; wk = np.zeros((len(X), rg.n)); vv = np.repeat(np.linspace(0, 1, nv), nu)[:, None]; s2 = np.zeros(rg.n); s2[rg.ix['Spine2']] = .8; s2[rg.ix['Neck']] = .2; W = np.tile(w, (nv, 1)) * (1 - .7 * hl(0, .5, vv)) + s2 * .7 * hl(0, .5, vv); return Kain(X, f[:, ::-1], uv[f][:, ::-1], W)
def tudung_jatuh(u, L, nu=73, nv=23):
    """Tudung yang rebah di atas hoodie yang SUDAH disimulasikan: bentuk dihitung, dijaga di luar hoodie, diratakan, lalu diberi lipatan."""
    k = next(l for l in L if l['nama'] == 'hoodie')['tg']; T = k.tri()[0]; Nk = gbr.normal(k.V, T).astype(float); J = u.J; yn = J('Neck')[1]; te = k.tepi()[0]; q = te[(k.V[te, 1] > yn - .14) & (np.abs(k.V[te, 0]) < .13)]; P = k.V[q]; ct = np.array([0, 0, P[:, 2].mean()]); th = np.arctan2(P[:, 0], P[:, 2] - ct[2]); o = np.argsort(th); th, P = th[o], P[o]
    a2 = np.linspace(.10, 2 * np.pi - .10, nu); a2w = (a2 + np.pi) % (2 * np.pi) - np.pi; Lh = np.stack([nd.gaussian_filter1d(np.interp(a2w, np.r_[th - 2 * np.pi, th, th + 2 * np.pi], np.tile(P[:, i], 3)), 1.5, mode='nearest') for i in range(3)], 1); bl = np.abs(np.cos((a2 - np.pi) / 2)) ** 1.1; arah = np.stack([np.sin(a2), np.zeros(nu), np.cos(a2)], 1); vs = np.linspace(0, 1, nv); X = np.zeros((nv, nu, 3))
    for i, s in enumerate(vs):
        naik = (.026 + .040 * bl) * np.sin(np.clip(s / .42, 0, 1) * np.pi / 2) - (.030 + .165 * bl ** 1.7) * hl(.36, 1.05, s) - .010 * hl(.12, 0, s); ker = -.004 + .010 * (1 - bl) * hl(.05, .3, s) - .010 * np.sin(np.clip(s / .3, 0, 1) * np.pi) * bl + (.026 + .066 * bl) * hl(.22, .72, s) - .010 * hl(.8, 1, s) * bl; X[i] = Lh + arah * ker[:, None] + np.array([0, 1, 0]) * naik[:, None]
    t = cKDTree(k.V); aa, vv = np.meshgrid(a2, vs); dasar = .0045 + .016 * hl(.30, .60, vv) * (1 - .75 * hl(.86, 1., vv)) * (.45 + .55 * bl)[None]; pin = hl(.10, .02, vv)[..., None]; X0 = X.copy()
    def luar(X, m): # jarak bertanda ke permukaan hoodie minimal m
        d, i = t.query(X.reshape(-1, 3), 6); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); p_ = (k.V[i] * w[..., None]).sum(1); n_ = (Nk[i] * w[..., None]).sum(1); n_ /= np.linalg.norm(n_, axis=1, keepdims=True); sd = ((X.reshape(-1, 3) - p_) * n_).sum(1); return X + (n_ * np.maximum(m.ravel() - sd, 0)[:, None]).reshape(X.shape)
    for _ in range(14):
        X = luar(X, dasar); G = nd.gaussian_filter(X, (.9, 1.6, 0), mode='nearest'); X = X0 * pin + G * (1 - pin)
    r = np.random.default_rng(37); du = np.gradient(X, axis=1); dv = np.gradient(X, axis=0); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); N *= np.sign((N * arah[None]).sum(2).mean()) if (N * arah[None]).sum() != 0 else 1; f = 0
    for m_, amp in ((3, .0045), (7, .0035), (13, .0018)): f = f + amp * np.sin(m_ * aa + r.uniform(0, 6) + 2.2 * vv * r.uniform(-1, 1) + 1.1 * np.sin(2 * aa + r.uniform(0, 6)))
    X = X + N * (f * hl(.08, .40, vv) * hl(0, .25, np.minimum(aa - .10, 2 * np.pi - .10 - aa)))[..., None]; X = np.where((vv < .10)[..., None], X, luar(X, .004 + 0 * vv)); tp = N[-3:].copy(); X[-1] -= .008 * tp[-1]; X = X.reshape(-1, 3)
    F_ = np.array([[i * nu + j, i * nu + j + 1, (i + 1) * nu + j + 1, (i + 1) * nu + j] for i in range(nv - 1) for j in range(nu - 1)]); uv = np.stack(np.meshgrid(np.linspace(0, .62, nu), np.linspace(0, .34, nv)), 2).reshape(-1, 2); W = k.W[t.query(X, 8)[1]].mean(1).reshape(nv, nu, -1); W = nd.gaussian_filter(W, (1.5, 2., 0), mode='nearest').reshape(nv * nu, -1); W /= W.sum(1, keepdims=True); return Kain(X, F_[:, ::-1], uv[F_][:, ::-1], W)
def b_alifio(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]; k = pola_kaus(u, p - .045, .024, u_pj(u) + .012, panjang_lengan=True); qs = saku_kangguru(u); hc = dict(warna='3b3c3f', misty=.55, biji=37, _saku=qs); hl_ = dict(hc); del hl_['_saku']
    return [l_celana(u, (drill, dict(warna='8a7453', biji=35, pudar=.6, kotor=.55)), lambda t: .012 * hl(.15, .5, t), lentur=1.6),
        lapis('hoodie', k, (hoodie, hc), 2048, 4000, tonjol=lambda tg: .007 * qs(tg.V0), longgar=lambda X, N: .020 + .018 * hl(yn - .1, yn - .3, X[:, 1]), pin=pin_leher(u), susut=lambda X, k: susut_manset(u, X, k), susut_maks=.28, massa=.4, lentur=2.0, tarik=16., bingkai=55),
        dict(lapis('tudung', None, (tudung_cat, hl_), 1024, 700), tetap=tudung_jatuh, lepas=True)]
def pin_baris(k, d=.03): # baris uv v terkecil dipasak
    v = np.full(len(k.V), 9.); [np.minimum.at(v, k.F[:, j][k.F[:, j] >= 0], k.U[:, j, 3][k.F[:, j] >= 0]) for j in range(4)]; return hl(d, d * .4, v)
def tudung_cat(pk, u, c):
    g = benang(pk, 3); f = lengkung(pk); P = pk.P0; b = hexa(c['warna']) * np.exp(.5 * c.get('misty', .5) * fbm(P * [1, .35, 1], 1300, c['biji'] + 3, 2) + .18 * f + .12 * fbm(P, 9, c['biji'] + 2, 3))[:, None]; js = pk.garis(pk.dtm, .022); h = .00012 * g - .0005 * js - .0006 * gs(pk.dt - .0235, .002); k = dekil(pk, u, c['biji'] + 91, .8); b = b * (1 - .4 * k[:, None]) + hexa('6d5a43') * .3 * k[:, None]; return dict(warna=b, h=h, kasar=.92 + .03 * g)
def b_naya(u, c):
    p = u.J('Pelvis')[1]; yn = u.J('Neck')[1]
    return [l_celana(u, (denim, dict(warna='4d5660', pudar='b1b4b4', kontras=.6, biji=45, dasar='female_casualsuit01')), lambda t: .014 * hl(.02, .3, t) + .030 * hl(.3, .9, t), lentur=2.0) | dict(), l_kaus(u, dict(warna='6a3a3a', biji=46, pudar=.9), cewek=True, hem=p - .045, lebar=.008, lengan=.10, target=1700, tabrak=False, tonjol=lambda tg: -.020 * hl(.07, .12, np.abs(tg.V0[:, 0])) * hl(p + .24, p + .14, tg.V0[:, 1])),
        lapis('luaran', pola_luaran(u, hem=p - .13, buka=.036, lebar=.022, lengan=u_pj(u) - .012, kerah=False), (rajut, dict(warna='b8a887', biji=47)), 2048, 3000, tonjol=lambda tg: .010 * hl(p + .06, p - .08, tg.V0[:, 1]) * (np.abs(tg.V0[:, 0]) < .26), longgar=lambda X, N: .018 + .014 * hl(yn - .1, yn - .3, X[:, 1]) + .026 * hl(p + .18, p + .04, X[:, 1]) * (np.abs(X[:, 0]) < .26), pin=pin_luaran(u), angkat=True, susut=lambda X, k: susut_manset(u, X, k) * (u.wl(k.W) > .3), susut_maks=.30, massa=.45, lentur=1.0, tarik=14., bingkai=55, halus=3)]
BUSANA.update(ario=b_ario, zharif=b_zharif, fadhlan=b_fadhlan, alifio=b_alifio, naya=b_naya)
def tambahan(id, c, u, L, kp, m, g):
    """Aksesori -> list bagian"""
    B = []; rg = kp.rg; K_ = ak.Kumpul(); pal = [('16161a', .32, 0, .15), ('26231f', .85, 0, .5), ('3a4a58', .6, 0, .3), ('1a1a1c', .8, 0, .4), ('8a8a88', .35, .9, .3), ('10142a', .06, .3, 0), ('2a2a2c', .55, .2, .5), ('b8ae98', .9, 0, .4)]
    if id == 'fadhlan': K2 = ak.Kumpul(); ak.kacamata(kp, m, K_, K2); B.append(K2.bagian(g.bahan(id + '_kaca', alfa='BLEND', dua=True, kasar=.13, faktor=(.75, .8, .85, .04))))
    if c.get('sandal'): ak.sandal(kp, K_)
    if id == 'alifio': kamera(u, L, K_, kp); tali_tudung(u, L, K_, kp)
    if K_.L: w, n, o = ak.atlas(pal, c['biji']); B.append(K_.bagian(g.bahan(id + '_benda', w, n, o)))
    if id == 'naya': B.append(jala_kupluk(id, kp, m, g))
    return B
def kamera(u, L, K_, kp):
    rg = kp.rg; h = next(l for l in L if l['nama'] == 'hoodie'); V, F_ = h['rn']['V'], h['rn']['F']; yc = u.J('Spine1')[1] - .005; zc = float(ak.tinggi_depan(V, F_, [0.], [yc])[0]) + .030; c = np.array([.0, yc, zc]); W = h['rn']['W'][cKDTree(V).query(np.array([[x_, yc + y_, zc - .03] for x_ in (-.05, 0, .05) for y_ in (-.02, .02, .05)]), 3)[1].ravel()].mean(0); W = W / W.sum(); K_.tambah(ak.kotak(c, (.118, .074, .034)), W, 6, False); K_.tambah(ak.kotak(c + [0, .031, .0], (.119, .013, .0345)), W, 4, False); K_.tambah(ak.kotak(c + [0, .046, .001], (.046, .020, .030), tumpul=.3), W, 4, False); K_.tambah(ak.kotak(c + [-.046, .001, .009], (.024, .070, .034), tumpul=.35), W, 3, False)
    for r, a, b, s in ((.031, .012, .034, 0), (.0335, .020, .030, 3), (.029, .034, .046, 0)): K_.tambah(ak.tabung([c + [.006, -.003, a], c + [.006, -.003, a + .001], c + [.006, -.003, b - .001], c + [.006, -.003, b]], [r * .97, r, r, r * .96], 14), W, s)
    K_.tambah(ak.tabung([c + [.006, -.003, .0455], c + [.006, -.003, .0468]], [.024, .023], 14), W, 5); K_.tambah(ak.tabung([c + [-.040, .037, 0], c + [-.040, .044, 0]], .008, 12), W, 4); K_.tambah(ak.tabung([c + [.040, .037, 0], c + [.040, .043, 0]], .010, 14), W, 3)
    for s in (1, -1): # tali naik ke sisi leher lalu masuk ke bawah tudung
        a = c + [s * .060, .028, -.004]; n = 18; t = np.linspace(0, 1, n); X_ = h['tg'].V[h['tg'].tepi()[0]]; X_ = X_[(X_[:, 1] > u.J('Neck')[1] - .14) & (X_[:, 2] > 0) & (np.abs(X_[:, 0]) < .13)]; lh = np.array([s * .066, X_[np.abs(X_[:, 0] - s * .066).argsort()[:3], 1].mean() - .003, 0]); x = a[0] + (lh[0] - a[0]) * t + s * .030 * np.sin(np.pi * t) * t; y = a[1] + (lh[1] - a[1]) * t; z = ak.tinggi_depan(V, F_, x, y); z = np.where(z < -5, np.nan, z); ok = ~np.isnan(z); z = np.interp(t, t[ok], z[ok]); z = np.maximum(nd.gaussian_filter1d(z, 2.2), nd.gaussian_filter1d(z, .6) - .002) + .0085 - .0045 * hl(.55, .9, t); Tu = next(l for l in L if l['nama'] == 'tudung')['rn']; zt = np.min([(lambda h_: np.where(h_ < -5, 9., h_))(ak.tinggi_depan(Tu['V'], Tu['F'], x + dx, y + dy)) for dx in (-.014, 0, .014) for dy in (0, .012)], 0); z = np.where(zt > z - .03, np.minimum(z, zt - .005), z); z[0] = a[2]; z[1] = (z[0] + z[2]) / 2; P = np.stack([x, y, z], 1); q = np.gradient(P, axis=0); N = np.cross(q, np.tile([1., 0, 0], (n, 1))); N *= np.sign(N[:, 2:]); w = h['rn']['W'][cKDTree(V).query(P, 4)[1]].mean(1); w = nd.gaussian_filter1d(w, 3., axis=0, mode='nearest'); w = np.repeat(w / w.sum(1, keepdims=True), 4, 0); tt = np.repeat(hl(0, .35, t), 4)[:, None]; K_.tambah(ak.pita(P, N, .026, .0022), W * (1 - tt) + w * tt, 3)
def tali_tudung(u, L, K_, kp):
    h = next(l for l in L if l['nama'] == 'hoodie'); V, F_ = h['rn']['V'], h['rn']['F']; te = h['tg'].tepi()[0]; X = h['tg'].V[te]; y0 = X[(np.abs(X[:, 0]) < .05) & (X[:, 1] > u.J('Neck')[1] - .16) & (X[:, 2] > .02), 1].min()
    for s, pj in ((1, .155), (-1, .135)): t = np.linspace(0, 1, 12); x = s * (.030 + .010 * t + .003 * np.sin(5 * t)); y = y0 + .012 - pj * t; z = ak.tinggi_depan(V, F_, x, y); z = np.maximum(nd.gaussian_filter1d(z, .8), z - .001) + .0042; P = np.stack([x, y, z], 1); w = np.repeat(h['rn']['W'][cKDTree(V).query(P)[1]], 6, 0); r = np.full(12, .0024); r[-2:] = .0032; K_.tambah(ak.tabung(P, r, 6, False), w, 7)
def jala_kupluk(id, kp, m, g):
    X, th, ph = ak.kupluk(kp, m); nv, n1 = X.shape[:2]; lp = X[:5] + ak._n(X[:5] - X[5:6].mean((0, 1))) * np.array([.0055, .0075, .0075, .006, .001])[:, None, None]; A = np.concatenate([X[:1], lp[:1], lp, X[4:]]); nv = len(A); v = np.r_[0., .01, np.linspace(.02, .30, 5), np.linspace(.31, 1, nv - 7)]; uv = np.stack(np.meshgrid(th / (2 * np.pi), 1 - v), 2).reshape(-1, 2); P = A.reshape(-1, 3); F_ = []
    for i in range(nv - 1):
        for j in range(n1 - 1): a = i * n1 + j; F_ += [[a, a + 1, a + n1], [a + 1, a + n1 + 1, a + n1]]
    F_ = np.array(F_); N = gbr.normal(P, F_).reshape(nv, n1, 3); N[:, 0] = N[:, -1] = ak._n(N[:, 0] + N[:, -1]); N[-1] = [0, 1, -.2]; H = 1024; y, x = np.mgrid[0:H, 0:H]; Q = np.stack([x, y, np.zeros_like(x)], 2).reshape(-1, 3) / H; xx, vv = x / H, 1 - y / H; lipt = vv < .305; rb = np.abs(np.sin(xx * np.pi * np.where(lipt, 96, 96))); st = np.abs(((vv * 70 + .5 * np.abs(((xx * 96) % 1) - .5)) % 1) - .5) * 2; h = rb ** .7 * (.7 + .3 * st); gg = fbm(Q, 300, 3, 3).reshape(H, H); ww = fbm(Q, 9, 5, 3).reshape(H, H); w = hexa('1a1a1d') * (np.exp(.25 * gg + .25 * ww) * (.45 + .75 * h))[..., None]; w *= (1 - .55 * np.exp(-((vv - .305) / .010) ** 2))[..., None]; gx, gy = nd.sobel(h, 1), nd.sobel(h, 0); n = np.stack([-gx * .55, gy * .35, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); o = np.stack([.45 + .55 * h, .93 + 0 * h, 0 * h], 2); W = ak.satu(kp.rg, ('Head', 1)); return dict(P=P, N=N.reshape(-1, 3), UV=uv, F=F_, W=np.tile(W, (len(P), 1)), bahan=g.bahan(id + '_kupluk', u8(srg(np.clip(w, 0, 1))), u8(n * .5 + .5), u8(o), dua=True))
