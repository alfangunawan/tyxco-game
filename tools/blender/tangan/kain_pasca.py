"""Kain hasil simulasi -> jaring ringan + tekstur 2K (warna, normal, ORM). kain_pasca.py [skala=1]"""
import sys, time, numpy as np; from scipy.ndimage import gaussian_filter, map_coordinates, gaussian_filter1d; from PIL import Image; from bobot_lengan import bobot
t0 = time.time(); H, Wd = 2048, 1024; f4 = np.float32
at = np.load('../data/atlas.npz'); PK = at['P'][:int(at['n'])].astype(float)     # kulit kanan
from scipy.spatial import cKDTree; KDS = cKDTree(PK); WT = 1 - at['W'][:, 0]      # bobot tangan kulit: manset ikut kulit persis
NK = 32                                                                          # kolom jaring ringan
# susunan v tekstur: (nama, piksel)
PX_DALAM, PX_BIBIR, PX_MANSET = 84, 26, 250; PX_BADAN = H - PX_DALAM - PX_BIBIR - PX_MANSET
th = lambda u: -np.pi / 2 + 2 * np.pi * u
def sampel(G, a, b):  # G (NV,NU,3) kisi membungkus; a baris, b kolom pecahan
    return np.stack([map_coordinates(G[..., k], [a, b], order=3, mode='grid-wrap' if False else 'nearest') for k in range(G.shape[2])], -1)
def bungkus(G, n=8): return np.concatenate([G[:, -n:], G, G[:, :n]], 1)
def keliling_kulit(y):  # jari-jari kulit terhadap sudut pada ketinggian y (pusat 0)
    A = 2 * np.pi * np.arange(96) / 96 - np.pi / 2; q = PK[np.abs(PK[:, 1] - y) < .004]; q = q[np.hypot(q[:, 0], q[:, 2]) < .05]; a = np.arctan2(q[:, 2], q[:, 0]); r = np.hypot(q[:, 0], q[:, 2]); o = []
    for x in A: d = np.angle(np.exp(1j * (a - x))); w = np.exp(-(d / .13) ** 2) + 1e-9; o.append((r * w).sum() / w.sum())
    return gaussian_filter1d(np.array(o), 2, mode='wrap')
def proses(S, berkas, benih):
    rng = np.random.default_rng(benih); kr = S == 'kiri'; P = np.load(berkas)['P'].astype(float); NV, NU, _ = P.shape; yr = P[..., 1]
    # lipatan dalam siku tidak rapi: haluskan setempat
    m = np.exp(-((yr + .252) / .030) ** 2) * np.clip(P[..., 2] / .03, 0, 1); m = gaussian_filter(np.clip(m * 1.3, 0, 1), (3, 3), mode=('nearest', 'wrap')); Ph = np.stack([gaussian_filter(P[..., k], (6, 3.5), mode=('nearest', 'wrap')) for k in range(3)], -1); P = P * (1 - m[..., None]) + Ph * m[..., None]
    # pangkal badan: pastikan di luar kulit + sambung ke manset
    sud = np.arctan2(P[..., 2], P[..., 0])
    ku = {y: keliling_kulit(y) for y in (-.050, -.040, -.030, -.020, -.012)}; A = th(np.arange(NU) / NU); rj = np.stack([np.cos(A), np.sin(A)], -1)
    rb = np.hypot(P[..., 0], P[..., 2]); idx = ((sud + np.pi / 2) / (2 * np.pi) * NU) % NU; r_k = np.interp(idx.ravel(), np.arange(NU + 1), np.r_[ku[-.050], ku[-.050][0]]).reshape(idx.shape); dekat = np.clip((yr + .085) / .035, 0, 1); mn = (r_k + .0060) * dekat; f = np.where(rb < mn, mn / rb, 1); f = gaussian_filter(f, (1.5, 2), mode=('nearest', 'wrap')); P[..., 0] *= f; P[..., 2] *= f
    # profil manset (luar -> bibir -> dalam); jari-jari = kulit + celah + tebal
    r_sm = np.hypot(P[0, :, 0], P[0, :, 2]); y0 = P[0, :, 1].mean(); CEL, TEB = .0021, .0026
    def rk(y): ys = np.array(sorted(ku)); i = np.clip(np.searchsorted(ys, y) - 1, 0, 3); t = np.clip((y - ys[i]) / (ys[i + 1] - ys[i]), 0, 1); return ku[ys[i]] * (1 - t) + ku[ys[i + 1]] * t
    gel = gaussian_filter(rng.normal(size=(40, NU)), (5, 6), mode='wrap'); gel = gel / gel.std() * .0007
    def luar(y, l=0.): return rk(max(y, -.050) if y < -.012 else -.012) + CEL + TEB + gel[int(np.clip((y + .055) * 700, 0, 39))] + l
    prof = [(y0, r_sm, 0), (y0 + .0035, .35 * r_sm + .65 * luar(-.047, .0004), 0), (-.0440, luar(-.044, .0003), 0), (-.0370, luar(-.037), 0), (-.0295, luar(-.0295), 0), (-.0220, luar(-.022), 0), (-.0150, luar(-.015, -.0001), 0), (-.0105, luar(-.0105, -.0004), 0), (-.0088, luar(-.009, -.0014), 1), (-.0098, luar(-.009, -.0025), 1), (-.0160, luar(-.016, -.0028), 2), (-.0300, luar(-.030, -.0026), 2)]
    # v tekstur: atas gambar = bagian dalam manset
    bar = []; L = 0.; J = np.arange(NU)
    for i, (y, r, z) in enumerate(prof): bar.append(np.stack([r * rj[:, 0], np.full(NU, y), r * rj[:, 1]], -1))
    bar = np.stack(bar)[::-1]; pj = np.r_[0, np.cumsum(np.linalg.norm(np.diff(bar, axis=0), axis=-1).mean(1))]      # dari dalam ke sambungan
    kz = len(prof) - 1; pp = np.zeros(len(prof)); a1 = pj[kz - 9]; a2 = pj[kz - 7]; pp = np.interp(pj, [0, a1, a2, pj[-1]], [0, PX_DALAM, PX_DALAM + PX_BIBIR, PX_DALAM + PX_BIBIR + PX_MANSET])
    # baris badan: panjang busur rata-rata dengan kepadatan lebih di lengan bawah
    ds = np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1); rap = np.interp(P[:-1, :, 1].mean(1), [-.6, -.36, -.30, -.05], [.42, .5, 1, 1]); cs = np.r_[0, np.cumsum(ds * rap)]; pv = cs / cs[-1] * PX_BADAN + H - PX_BADAN   # piksel v tiap baris simulasi
    jar = np.r_[0, np.cumsum(ds)]; ym = P[..., 1].mean(1)
    # ---------- permukaan halus pada tiap teksel
    v = np.arange(H) + .5; u = (np.arange(Wd) + .5) / Wd; kol = u * NU; Pp = bungkus(P)
    def tinggi_badan(vv): return np.interp(vv, pv, np.arange(NV))
    R = np.zeros((H, Wd, 3), f4); ib = v >= H - PX_BADAN; bb = tinggi_badan(v[ib]); a, b = np.meshgrid(bb, kol + 8, indexing='ij'); R[ib] = np.stack([map_coordinates(Pp[..., k], [a, b], order=3, mode='nearest') for k in range(3)], -1)
    vm = v[~ib]; bq = np.interp(vm, pp, np.arange(len(pp))); Bp = bungkus(bar); a, b = np.meshgrid(bq, kol + 8, indexing='ij'); R[~ib] = np.stack([map_coordinates(Bp[..., k], [a, b], order=1, mode='nearest') for k in range(3)], -1)
    if kr: R[..., 0] *= -1
    dv = np.gradient(R, axis=0); du = (np.roll(R, -1, 1) - np.roll(R, 1, 1)) / 2; mu = np.linalg.norm(du, axis=-1) * 1000; mv = np.linalg.norm(dv, axis=-1) * 1000   # mm per piksel
    # ---------- tinggi mikro (mm)
    vv = v[:, None]; uu = u[None]; smm = np.interp(v, np.r_[pp, pv[1:]], np.r_[pj, pj[-1] + jar[1:]]) * 1000; smm = smm[:, None]
    ns = lambda s, sz=(H, Wd): (lambda q: (q / q.std()).astype(f4))(gaussian_filter(rng.normal(size=sz).astype(f4), s, mode=('nearest', 'wrap')))
    goy = ns((50, 24)) * .10 + ns((14, 10)) * .05; NW = 208; w = (uu * NW + goy * .5) % 1 * 2 - 1; cr = smm / 1.35 + goy * .6; pasang = np.floor(uu * NW); acak = rng.random((4096, NW + 1)).astype(f4)
    fase = cr - np.abs(w) * .55; hj = (.5 + .5 * np.cos(2 * np.pi * fase)) * np.sqrt(np.clip(1 - (np.abs(np.abs(w) - .5) * 2) ** 2, 0, 1)) + .35 * (1 - np.abs(w) ** 6); hj *= .20; toka = acak[(np.floor(fase).astype(int) % 4096), pasang.astype(int)]
    # rusuk manset 2x2
    NR = 58; q = (uu * NR + goy * .25) % 1; rs = np.clip(np.sin(np.pi * np.clip(q / .66, 0, 1)), 0, 1) ** .5; hr = rs * .85 + .10 * (.5 + .5 * np.cos(2 * np.pi * (smm / 1.2 - np.abs(((q / .33) % 1) - .5)))) * (rs > .1); man = 1 / (1 + np.exp(-((H - PX_BADAN) - 5 - vv) / 2.5)); h = hj * (1 - man) + hr * man
    # kelim sambungan manset dan jahitan rusuk + jahitan bawah lengan (u=0)
    ds_ = (vv - (H - PX_BADAN)); lem = np.exp(-((ds_ + 3) / 5.) ** 2); h -= lem * .9; jh = np.zeros((H, Wd), f4)
    for off in (9, 17): t = np.exp(-((ds_ - off) / 1.6) ** 2) * np.clip(np.sin(np.pi * ((uu * 92 + off * .13) % 1)) * 2.2 - .5, 0, 1); jh = np.maximum(jh, t)
    d0 = (uu * Wd + Wd / 2) % Wd - Wd / 2; h -= np.exp(-(d0 / 3.2) ** 2) * .55 * (1 - man)
    for off in (-11, 11): t = np.exp(-((d0 - off) / 1.5) ** 2) * np.clip(np.sin(np.pi * ((smm / 3.1 + off * .02) % 1)) * 2.2 - .5, 0, 1) * (1 - man); jh = np.maximum(jh, t)
    h += jh * .38 + (np.exp(-((np.abs(d0) - 6) / 5) ** 2) * .25) * (1 - man)
    # gerindil (pilling) dan serat
    pil = np.zeros((H, Wd), f4); n = 1500; py, px = rng.integers(0, H, n), rng.integers(0, Wd, n); np.add.at(pil, (py, px), rng.uniform(.4, 1, n)); pil = gaussian_filter(pil, 1.5, mode=('nearest', 'wrap')) * 14; pil = np.clip(pil, 0, 1) * (1 - man * .5); h += pil * .30
    ser = np.zeros((H, Wd), f4)
    for _ in range(2600):
        y, x, a_, l = rng.integers(8, H - 8), rng.integers(0, Wd), rng.uniform(0, 6.28), rng.integers(8, 26); k = np.linspace(0, 1, l * 2); an = a_ + k * rng.uniform(-1.6, 1.6); yy = np.clip(y + np.cumsum(np.sin(an)) * .5, 0, H - 1).astype(int); xx = (x + np.cumsum(np.cos(an)) * .5).astype(int) % Wd; ser[yy, xx] = np.maximum(ser[yy, xx], rng.uniform(.3, 1))
    ser = gaussian_filter(ser, .55, mode=('nearest', 'wrap')) * 1.5; h += ser * .10; h += ns((9, 7)) * .05 + ns((3, 3)) * .025
    # ---------- normal halus
    T, B = du / np.linalg.norm(du, axis=-1, keepdims=True), dv / np.linalg.norm(dv, axis=-1, keepdims=True); N = np.cross(T, B); N /= np.linalg.norm(N, axis=-1, keepdims=True); ar = np.concatenate([R[..., :1], 0 * R[..., :1], R[..., 2:]], -1); luar_ = np.ones((H, 1)); luar_[v < PX_DALAM + PX_BIBIR * .4] = -1; tanda = np.sign((N * ar).sum(-1)[H // 2].mean()); N *= tanda
    hu = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / np.maximum(mu, .12); hv = np.gradient(h, axis=0) / np.maximum(mv, .12); Nm = N - T * hu[..., None] - B * hv[..., None]; Nm /= np.linalg.norm(Nm, axis=-1, keepdims=True)
    # ---------- jaring ringan
    bl = np.concatenate([np.linspace(0, np.interp(-.285, ym[::-1], np.arange(NV)[::-1]), 29), np.linspace(np.interp(-.285, ym[::-1], np.arange(NV)[::-1]), NV - 1, 12)[1:]]); kol_l = np.arange(NK + 1) * (NU / NK); Pl0 = np.stack([gaussian_filter(P[..., k], (1.0, .9), mode=('nearest', 'wrap')) for k in range(3)], -1); a, b = np.meshgrid(bl, kol_l + 8, indexing='ij'); Lb = np.stack([map_coordinates(bungkus(Pl0)[..., k], [a, b], order=3, mode='nearest') for k in range(3)], -1); Lm = np.stack([bungkus(bar)[:, (kol_l + 8).astype(int), k] for k in range(3)], -1); Lb[0] = Lm[-1]; Lw = np.concatenate([Lm, Lb[1:]]); vl = np.r_[pp, np.interp(bl[1:], np.arange(NV), pv)]
    if kr: Lw[..., 0] *= -1
    nb, nk = Lw.shape[:2]; E1 = np.zeros_like(Lw); fu = np.zeros((nb, nk, 3)); q = Lw[:, :-1]; eu = np.roll(q, -1, 1) - q; I = np.arange(nb * nk).reshape(nb, nk); a_, b_, c_, d_ = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); Q = Lw.reshape(-1, 3); Fq = np.stack([a_, b_, c_, d_], 1); nn = np.cross(Q[Fq[:, 1]] - Q[Fq[:, 0]], Q[Fq[:, 2]] - Q[Fq[:, 0]]); mid = Q[Fq].mean(1); lr = (nn * np.stack([mid[:, 0], 0 * mid[:, 0], mid[:, 2]], 1)).sum(1)[len(Fq) // 2:].mean()
    if lr < 0: Fq = Fq[:, ::-1]
    # diagonal mengikuti lipatan: pilih yang lebih pendek
    p = Q[Fq]; k = np.linalg.norm(p[:, 0] - p[:, 2], axis=1) <= np.linalg.norm(p[:, 1] - p[:, 3], axis=1); Tr = np.concatenate([np.where(k[:, None], Fq[:, [0, 1, 2]], Fq[:, [1, 2, 3]]), np.where(k[:, None], Fq[:, [0, 2, 3]], Fq[:, [1, 3, 0]])])
    kn = I.copy(); kn[:, -1] = kn[:, 0]; kn = kn.ravel(); nt = np.cross(Q[Tr[:, 1]] - Q[Tr[:, 0]], Q[Tr[:, 2]] - Q[Tr[:, 0]]); Nl = np.zeros_like(Q)
    for i in range(3): np.add.at(Nl, kn[Tr[:, i]], nt)
    Nl = Nl[kn]; Nl /= np.linalg.norm(Nl, axis=1, keepdims=True); UVl = np.stack([(np.arange(nk) / NK)[None].repeat(nb, 0) * .5 + (.5 if kr else 0), (1 - vl / H)[:, None].repeat(nk, 1)], -1).reshape(-1, 2)
    # ---------- normal ruang singgung: interpolasi N, T jaring ringan
    ta = np.interp(v, vl, np.arange(nb)); tb = u * NK; a, b = np.meshgrid(ta, tb, indexing='ij'); Nq = Nl.reshape(nb, nk, 3); NN = np.stack([map_coordinates(Nq[..., k], [a, b], order=1, mode='nearest') for k in range(3)], -1); NN /= np.linalg.norm(NN, axis=-1, keepdims=True); g1 = np.zeros((nb, nk, 3)); g1[:, :-1] += eu; g1[:, 1:] += eu; g1[:, 0] += eu[:, -1]; g1[:, -1] = g1[:, 0]; TT = np.stack([map_coordinates(g1[..., k], [a, b], order=1, mode='nearest') for k in range(3)], -1); TT -= (TT * NN).sum(-1, keepdims=True) * NN; TT /= np.linalg.norm(TT, axis=-1, keepdims=True); BB = np.cross(NN, TT); arah = np.sign((BB * -dv).sum(-1)[H // 2].mean()); BB *= arah
    # normal halus harus sepihak dengan jaring
    Nm = np.where((N * NN).sum(-1, keepdims=True) < 0, -Nm + 2 * (Nm - (Nm * NN).sum(-1, keepdims=True) * NN) * 0, Nm); nt = np.stack([(Nm * TT).sum(-1), (Nm * BB).sum(-1), (Nm * NN).sum(-1)], -1); nt[..., 2] = np.maximum(nt[..., 2], .12); nt /= np.linalg.norm(nt, axis=-1, keepdims=True)
    # ---------- oklusi: seberapa dalam dibanding sekitar
    rr = np.hypot(R[..., 0], R[..., 2]) * 1000; rr[v < PX_DALAM] = rr[int(PX_DALAM + 8)]; ck = np.clip(gaussian_filter(rr, (26, 26), mode=('nearest', 'wrap')) - rr, 0, 9) + .8 * np.clip(gaussian_filter(rr, (60, 60), mode=('nearest', 'wrap')) - rr, 0, 9); ao = 1 / (1 + (.16 * ck) ** 1.3); hal = np.clip(gaussian_filter(h, 2.2, mode=('nearest', 'wrap')) - h, 0, .6); ao *= 1 - .55 * hal; ao *= 1 - .45 * lem; ao[v < PX_DALAM + PX_BIBIR] *= np.interp(v[v < PX_DALAM + PX_BIBIR], [0, PX_DALAM * .8, PX_DALAM + PX_BIBIR], [.12, .45, 1])[:, None]; punc = np.clip(rr - gaussian_filter(rr, (30, 30), mode=('nearest', 'wrap')), 0, 5) / 5
    # ---------- warna (linear dari sRGB)
    lin = lambda c: ((np.array(c) / 255 + .055) / 1.055) ** 2.4; w0 = lin([47, 47, 50]); c = np.ones((H, Wd, 1), f4) * w0; fl = (toka - .5) * .55 * (1 - man) + (acak[np.floor(smm / 1.2).astype(int) % 4096, (np.floor(uu * NR * 3).astype(int)) % NW] - .5) * .4 * man; fl += ns((5, .8)) * .10 + ns((40, 40)) * .05; c *= (1 + fl)[..., None]; c *= (1 + .45 * punc + .5 * pil + .5 * ser)[..., None]; c *= (.62 + .38 * np.clip(h / .25, 0, 1.4))[..., None]; c = c * (1 - jh[..., None] * .5) + lin([60, 60, 62]) * jh[..., None] * .5
    # kotor cokelat di tepi manset, siku, dan bekas usap
    kt = np.clip(np.exp(-((vv - PX_DALAM - PX_BIBIR) / 60) ** 2) * (.55 + .35 * ns((14, 30))) + np.exp(-((np.interp(v, pv, ym)[:, None] + .262) / .035) ** 2) * np.clip(-R[..., 2] / .04, 0, 1) * (.4 + .3 * ns((20, 20))) * ib[:, None] + np.clip(ns((36, 46)) - 1.25, 0, 1) * .5, 0, 1) * (1 - .4 * punc); c = c * (1 - .55 * kt[..., None]) + lin([72, 60, 46]) * .8 * .55 * kt[..., None]
    # basah: rintik gerimis di sisi atas + rembesan
    ats = np.clip(R[..., 2] / np.maximum(np.hypot(R[..., 0], R[..., 2]), 1e-4) * .8 + .45, 0, 1); bas = np.zeros((H, Wd), f4); cy, cx = np.mgrid[-14:15, -14:15]
    for _ in range(1500):
        y, x = rng.integers(PX_DALAM + PX_BIBIR + 14, H - 15), rng.integers(0, Wd)
        if rng.random() > ats[y, x]: continue
        rd = rng.gamma(4., .75) + 1.5; sx = rng.uniform(.8, 1.25); d = np.hypot(cy / sx, cx * sx) - rd; bas[y - 14:y + 15][:, np.arange(x - 14, x + 15) % Wd] = np.maximum(bas[y - 14:y + 15][:, np.arange(x - 14, x + 15) % Wd], np.clip(.5 - d / 2.6, 0, 1) * rng.uniform(.55, 1))
    remb = 1 / (1 + np.exp(-(ns((60, 46)) * .8 + ns((12, 10)) * .22 + ats * 1.6 - 2.0) * 5)); bas = np.clip(np.maximum(bas, remb * .75), 0, 1); c *= (1 - .46 * bas)[..., None]
    kas = .93 - .34 * bas + .04 * (toka - .5) - .05 * kt; ks = 0 * kas
    sR = lambda c: np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055), 0, 1)
    G = (sR(c), nt * .5 + .5, np.stack([ao, kas, ks], -1)); Pw = Q + np.array([-.17 if kr else .17, .52, -.22]); yy = Q[:, 1]; B0 = bobot(np.minimum(yy, -.004)); qk = Q * ([-1, 1, 1] if kr else [1, 1, 1]); dk, ik = KDS.query(qk, k=8); wk = 1 / (dk + .002) ** 2; ta_ = (WT[ik] * wk).sum(1) / wk.sum(1) * np.clip((yy + .060) / .012, 0, 1); W = {k: B0[:, i] * (1 - ta_) for i, k in enumerate(('bahu', 'lengan', 'lipat', 'siku', 'puntir'))}; W['tangan'] = ta_
    print(S, 'segitiga', len(Tr), 'titik', len(Q), 'mm/px', np.round([mu[H // 2].mean(), mv[H // 2].mean(), mv[1500:].mean()], 3), 'detik', round(time.time() - t0, 1)); g2 = g1.reshape(-1, 3); g2 = g2 - (g2 * Nl).sum(1, keepdims=True) * Nl; g2 /= np.linalg.norm(g2, axis=1, keepdims=True); return G, dict(P=Pw, T=Tr, U=UVl[Tr], N=Nl, G=g2, S=np.full(len(Q), arah), **{f'W_{k}': x for k, x in W.items()})
out = {}; TX = [np.zeros((H, H, 3), 'uint8') for _ in range(3)]
for S, b, s in (('kanan', '../data/kainA.npz', 5), ('kiri', '../data/kainB.npz', 9)):
    G, d = proses(S, b, s); o = Wd if S == 'kiri' else 0
    for i in range(3): TX[i][:, o:o + Wd] = np.clip(G[i] * 255 + .5, 0, 255).astype('uint8')
    for k, x in d.items(): out[f'{k}_{S}' if len(k) == 1 else f'W_{S}_{k[2:]}'] = x
np.savez('../data/kain.npz', **out)
Image.fromarray(TX[0]).save('../data/lengan_kain_warna.jpg', quality=93, subsampling=0); Image.fromarray(TX[1]).save('../data/lengan_kain_normal.png'); Image.fromarray(TX[2]).save('../data/lengan_kain_orm.jpg', quality=92, subsampling=0); print('selesai', round(time.time() - t0, 1))
