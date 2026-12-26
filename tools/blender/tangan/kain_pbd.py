"""Simulasi lengan hoodie tebal (PBD, numpy). kain_pbd.py <benih> <keluaran.npz>"""
import sys, time; from bobot_lengan import *
benih = int(sys.argv[1]); rng = np.random.default_rng(benih); NU, NV = 96, 176; TEKUK = 60.; YA, YB = -.052, -.60; t0 = time.time(); M = matriks(TEKUK)
# panjang kain berlebih: banyak di dekat manset, sedang di siku, sedikit di atas
v = np.linspace(0, 1, NV); LEBIH = float(sys.argv[3]) if len(sys.argv) > 3 else .085; TARIK = float(sys.argv[4]) if len(sys.argv) > 4 else .06; KL = float(sys.argv[5]) if len(sys.argv) > 5 else 1.
def jari(y): q = [-.62, -.54, -.42, -.30, -.26, -.20, -.13, -.09, -.07, -.052]; return np.interp(y, q, [.074, .068, .060, .056, .0555, .053, .050, .0475, .043, .0355]), np.interp(y, q, [.078, .070, .061, .056, .0555, .052, .0475, .044, .038, .0285])
def lengan(y): q = [-.66, -.54, -.42, -.30, -.26, -.18, -.10, -.05, .05]; return np.interp(y, q, [.060, .053, .047, .044, .043, .042, .036, .032, .031]), np.interp(y, q, [.062, .055, .048, .044, .043, .040, .033, .0255, .024])
th = -np.pi / 2 + 2 * np.pi * np.arange(NU) / NU; c, s = np.cos(th)[None], np.sin(th)[None]
def tabung(y, f=jari): rx, rz = f(y); return np.stack([c * rx[:, None], np.repeat(y[:, None], NU, 1), s * rz[:, None]], -1)
yb = YA + (YB - YA) * v; rest = tabung(yb); ds = np.full(NV - 1, (YA - YB + LEBIH) / (NV - 1))
du = lambda k: np.linalg.norm(np.roll(rest, -k, 1) - rest, axis=-1) * 1.015
W = bobot(yb)[:, None].repeat(NU, 1); X = maju(rest, W, M); norm0 = np.stack([c * np.ones((NV, 1)), np.zeros((NV, NU)), s * np.ones((NV, 1))], -1)
Rm = np.einsum('vub,bij->vuij', W, M)[..., :3, :3]; N0 = np.einsum('vuij,vuj->vui', Rm, norm0)
from scipy.ndimage import gaussian_filter, map_coordinates
nz = gaussian_filter(rng.normal(size=(NV, NU)), (3.2, 7), mode=('nearest', 'wrap')); nz2 = gaussian_filter(rng.normal(size=(NV, NU)), (9, 9), mode=('nearest', 'wrap')); nz = nz / nz.std() * .0030 + nz2 / nz2.std() * .0022; ramp = np.minimum(1, np.minimum(v, 1 - v) * 18)[:, None]; X = X + N0 * (nz * ramp)[..., None]; V_ = np.zeros_like(X); pinA, pinB = X[:2].copy(), X[-2:].copy()
def jepitjarak(A, B, L, k, tekan=1.):
    d = B - A; l = np.linalg.norm(d, axis=-1, keepdims=True); e = l - L; e = np.where(e < 0, e * tekan, e); q = d * (.5 * k * e / np.maximum(l, 1e-9)); return q
def sisir_v(st, k, tekan=1.):
    for of in range(st * 2 if st > 1 else 2):
        i = np.arange(of, NV - st, 2 * st) if st > 1 else np.arange(of, NV - 1, 2)
        if len(i): L = (ds[0] * st) * skala[i][:, None, None]; q = jepitjarak(X[i], X[i + st], L, k, tekan); X[i] += q; X[i + st] -= q
def sisir_u(st, k, tekan=1.):
    L = DU[st]
    q = jepitjarak(X, np.roll(X, -st, 1), L[..., None], k * .5, tekan); X[:] += q; X[:] -= np.roll(q, st, 1)
def geser(k):
    for a in (1, -1):
        A, B = X[:-1], np.roll(X[1:], -a, 1); L = np.sqrt((ds[0] * skala[:-1, None]) ** 2 + (DU[1][:-1]) ** 2)[..., None]; q = jepitjarak(A, B, L, k * .5); X[:-1] += q; X[1:] -= np.roll(q, a, 1)
DU = {k: du(k) for k in (1, 3, 6)}
# lebih banyak kain di dekat manset dan siku: skala panjang setempat
sk = .55 + 1.5 * np.exp(-((yb + .105) / .055) ** 2) + .9 * np.exp(-((yb + .25) / .08) ** 2); sk = sk / sk.mean(); dasar = (YA - YB) / (NV - 1); lebih = LEBIH / (NV - 1); 
nIT = 900
for it in range(nIT):
    a = min(1, it / 420); skala = (dasar + lebih * sk * a) / ds[0]
    P_ = X.copy(); V_ *= .92; X = X + V_; X[..., 2] -= 1.1e-5 * (1 if it < 700 else .5); X += N0 * 1.2e-5
    for _ in range(2):
        sisir_v(1, .9); sisir_u(1, .9); geser(.35); sisir_v(3, .28 * KL); sisir_v(6, .10 * KL); sisir_u(3, .16 * KL); sisir_u(6, .05 * KL)
    # tabrakan dengan lengan: luruskan, dorong keluar elips, tekuk kembali
    if it % 2 == 0:
        Q, w = mundur(X, M, yb[:, None].repeat(NU, 1) if it == 0 else YY, 6); YY = Q[..., 1]; Q[..., 1] += TARIK * (yb[:, None] - YY); rx, rz = lengan(YY); rx = rx + .003; rz = rz + .003; r = np.hypot(Q[..., 0] / rx, Q[..., 2] / rz); m = r < 1; f = np.where(m, 1 / np.maximum(r, .05), 1); Q2 = Q.copy(); Q2[..., 0] *= f; Q2[..., 2] *= f; X2 = maju(Q2, w, M); gesek = m[..., None]; X = maju(np.where(gesek, Q2, Q), w, M); V_[m] *= .3
        # batas luar supaya tidak menggelembung
        ro = np.hypot(Q[..., 0] / (rx + .026), Q[..., 2] / (rz + .026)); mo = ro > 1; Q3 = Q.copy(); Q3[..., 0] /= np.maximum(ro, 1); Q3[..., 2] /= np.maximum(ro, 1); X = np.where(mo[..., None], maju(Q3, w, M), X)
    X[:2] = pinA; X[-2:] = pinB; V_ = np.clip(X - P_, -.0012, .0012)
print('detik', round(time.time() - t0, 1), 'gerak akhir', np.abs(V_).max()); X = gaussian_filter(X, (.7, .7, 0), mode=('nearest', 'wrap', 'nearest'))
P, W = mundur(X, M, YY, 60); print('y diam', P[..., 1].min(), P[..., 1].max(), 'galat', np.abs(maju(P, W, M) - X).max()); I = np.arange(NU * NV).reshape(NV, NU); J = np.roll(I, -1, 1); F = np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4); o = sys.argv[2]; np.savez(o, P=P, NU=NU); np.savez(o.replace('.npz', '_l.npz'), P=P.reshape(-1, 3), F=F); np.savez(o.replace('.npz', '_t.npz'), P=X.reshape(-1, 3), F=F)
