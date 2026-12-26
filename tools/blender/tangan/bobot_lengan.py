"""Bobot lengan baju sebagai fungsi y (asal = pergelangan, siku y = -.26, bahu y = -.54). Dipakai simulasi, tekstur, dan ekspor."""
import numpy as np
SIKU_Y, BAHU_Y = -.26, -.54; NB = ['bahu', 'lengan', 'lipat', 'siku', 'puntir']
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bobot(y):
    a = ss(SIKU_Y - .055, SIKU_Y + .055, y); le = np.clip(1 - 2 * a, 0, 1); li = 1 - np.abs(2 * a - 1); si = np.clip(2 * a - 1, 0, 1); r = np.clip((y - SIKU_Y) / -SIKU_Y, 0, 1); b = .55 * ss(BAHU_Y + .03, BAHU_Y - .06, y); return np.stack([le * b, le * (1 - b), li, si * (1 - r), si * r], -1)
def matriks(tekuk, puntir=0.):  # derajat tekuk siku (+X), puntir penuh pergelangan (tulang puntir menerima separuh)
    def T(R, p): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M
    def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    p = np.array([0, SIKU_Y, 0]); a = np.radians(tekuk); S = T(rx(a), p); return np.stack([np.eye(4), np.eye(4), T(rx(a / 2), p), S, S @ T(ry(np.radians(puntir / 2)), p)])
def maju(P, W, M): B = np.einsum('...b,bij->...ij', W, M); return np.einsum('...ij,...j->...i', B[..., :3, :3], P) + B[..., :3, 3]
def mundur(Q, M, y0, n=40):
    """Kebalikan LBS dengan bobot bergantung y diam: titik tetap."""
    y = y0.copy()
    for _ in range(n): B = np.einsum('...b,bij->...ij', bobot(y), M); P = np.einsum('...ij,...j->...i', np.linalg.inv(B[..., :3, :3]), Q - B[..., :3, 3]); y = .5 * y + .5 * P[..., 1]
    return P, bobot(y)
