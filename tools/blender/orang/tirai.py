"""Tirai rambut belakang Seruni: lapisan dasar hampir pejal dari ubun-ubun sampai atas pinggang, di bawah untai yang sudah ada."""
from hantu import *; import rambut as rb; from scipy.interpolate import RegularGridInterpolator as RG
def _selubung(y, z): # selubung cembung ke belakang (z paling kecil), y naik
    ok = ~np.isnan(z); Y, Z = y[ok], z[ok]; h = []
    for i in range(len(Y)):
        while len(h) > 1 and (Y[h[-1]] - Y[h[-2]]) * (Z[i] - Z[h[-2]]) - (Z[h[-1]] - Z[h[-2]]) * (Y[i] - Y[h[-2]]) <= 0: h.pop()
        h.append(i)
    return np.interp(y, Y[h], Z[h])
def permukaan(tb, xs, ys, r=.013):
    P = tb.P; t = cKDTree(P[:, :2]); g = np.stack(np.meshgrid(xs, ys, indexing='ij'), 2).reshape(-1, 2); z = np.array([P[i, 2].min() if len(i) else np.nan for i in t.query_ball_point(g, r)]).reshape(len(xs), len(ys)); return z
def tirai(b, c, tb, rg, rs):
    m = b.m; C, at = m.pusat, m.puncak; J = lambda n: rg.p[rg.ix[n], 1]; yb = J('Pelvis') + .10; ya = at - .022; ys = np.linspace(yb - .12, ya, 110); xs = np.linspace(-.115, .115, 47); Z = permukaan(tb, xs, ys)
    kpl = (ys > C[1] - .02)[None] & (np.abs(xs) > .055)[:, None]; H = np.stack([_selubung(ys, Z[i]) for i in range(len(xs))]); Zi = np.where(np.isnan(Z), H, Z); Zs = dgr(Zi, H, .60); Zs = nd.gaussian_filter(Zs, (1.2, 2.0), mode='nearest'); Zs = np.minimum(Zs, nd.minimum_filter(Zi, (1, 1)) + .0); Zs = nd.gaussian_filter(Zs, (.8, 1.2), mode='nearest'); f = RG((xs, ys), Zs, bounds_error=False, fill_value=None)
    h = []; mr = 14; vy = np.array([ya, C[1] + .035, C[1] - .02, C[1] - .10, J('Neck') - .06, J('Spine2') - .02, yb]); lb = np.array([.046, .066, .070, .070, .084, .090, .080]) # setengah lebar tirai menurut tinggi
    for n, hg, lebar, ks, ujr in ((19, .0030, .046, (1, 2), (-.03, .07)), (18, .0055, .040, (0, 2), (-.07, .05)), (14, .0085, .026, (3, 5), (-.12, .02))):
        ui = np.linspace(-1, 1, n) + rs.normal(0, .25 / n, n); tp = np.abs(ui); bawah = yb - rs.uniform(*ujr, n) + .13 * hl(.72, 1.0, tp) + .035 * np.sin(ui * 9 + 1.3); s = np.linspace(0, 1, mr) ** .92; y0 = ya - .055 * tp ** 2 * (.6 + .4 * rs.rand(n)) - rs.uniform(0, .02, n); y = y0[:, None] + (bawah - y0)[:, None] * s[None]; w = np.interp(-y, -vy, lb); gb = .010 * np.sin(y * 17 + ui[:, None] * 5) * hl(C[1] - .05, C[1] - .25, y); x = ui[:, None] * w + gb * .5 + rs.normal(0, .004, (n, 1)) * s; z = f(np.stack([np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1])], 2).reshape(-1, 2)).reshape(n, mr) - hg - rs.uniform(0, .0015, n)[:, None]; G = np.stack([x, y, z], 2)
        e = .012; q = lambda dx, dy: f(np.stack([np.clip(x + dx, xs[0], xs[-1]), np.clip(y + dy, ys[0], ys[-1])], 2).reshape(-1, 2)).reshape(n, mr); N = nr(np.stack([(q(e, 0) - q(-e, 0)) / (2 * e), (q(0, e) - q(0, -e)) / (2 * e), -np.ones((n, mr))], 2)); k = rb.kol(rs, n, *ks); d = kartu(G, N, lebar * (1 - .35 * hl(.75, 1., tp)), k, rs, uj=.62, putar=.05)
        # bagian terpadat atlas dipakai di hampir seluruh panjang; hanya ujung yang meruncing
        v = d['UV'][:, 1].reshape(n, mr, 2); sv = s[None, :, None] ** (1 / .92); pt = rs.uniform(.60, .76, n)[:, None, None]; va = rs.uniform(.045, .075, n)[:, None, None]; v2 = np.where(sv < pt, va + .17 * sv / pt, va + .17 + (.985 - va - .17) * (np.clip((sv - pt) / (1 - pt), 0, 1)) ** .9); d['UV'][:, 1] = np.broadcast_to(v2, v.shape).reshape(-1); h.append(d)
    o = satukan(h); o['W'] = bobot_rambut(o['P'], tb, rg, m); return o
