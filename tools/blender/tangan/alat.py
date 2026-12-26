"""Alat numpy: kuaternion, kulit linear (LBS) dan dual kuaternion, rangka tangan."""
import numpy as np, json
JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking']; TULANG = ['siku', 'tangan'] + [f'{j}{i}' for j in JARI for i in (1, 2, 3)]
def satuan(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def rot(s, a):  # sumbu, radian -> matriks
    s = satuan(s); K = np.array([[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def m2q(M):  # x,y,z,w
    M = np.asarray(M, float); t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(0, 1 + M[i, i] - M[j, j] - M[k, k])) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s; q[3] = (M[k, j] - M[j, k]) / s
    q = np.array(q); q /= np.linalg.norm(q); return q if q[3] >= 0 else -q
def q2m(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def kerangka(y, z):  # basis kolom (x,y,z), Y searah tulang
    y = satuan(y); z = np.asarray(z, float); z = satuan(z - z @ y * y); return np.stack([np.cross(y, z), y, z], 1)
def T(R, p): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p; return M
def lbs(P, W, M):  # W (n,b), M (b,4,4)
    B = np.einsum('nb,bij->nij', W, M); return np.einsum('nij,nj->ni', B[:, :3, :3], P) + B[:, :3, 3]
def dqs(P, W, M):
    Q = np.stack([m2q(m[:3, :3])[[3, 0, 1, 2]] for m in M]); r = Q[1]; Q = np.where((Q @ r)[:, None] < 0, -Q, Q); t = M[:, :3, 3]
    w, x, y, z = Q.T; tx, ty, tz = t.T; D = .5 * np.stack([-tx * x - ty * y - tz * z, tx * w + ty * z - tz * y, -tx * z + ty * w + tz * x, tx * y - ty * x + tz * w], 1)
    q = W @ Q; d = W @ D; n = np.linalg.norm(q, axis=1, keepdims=True); q /= n; d /= n; a, v = q[:, :1], q[:, 1:]; b, u = d[:, :1], d[:, 1:]
    return P + 2 * np.cross(v, np.cross(v, P) + a * P) + 2 * (a * u - b * v + np.cross(v, u))
def normal(P, F):
    n = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, -1]] - P[F[:, 1]]) if F.shape[1] == 4 else np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, i], n) for i in range(F.shape[1])]; return satuan(N)
def laplace(P, F):
    """Laplace kotangen + luas titik (segiempat dibelah dua)."""
    import scipy.sparse as sp
    A = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F; n = len(P); I, J, V = [], [], []; ar = np.zeros(n); a, b, c = (P[A[:, i]] for i in range(3)); luas = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    for i in range(3):
        o, p, q = A[:, i], A[:, (i + 1) % 3], A[:, (i + 2) % 3]; u, v = P[p] - P[o], P[q] - P[o]; ct = np.clip((u * v).sum(1) / np.maximum(np.linalg.norm(np.cross(u, v), axis=1), 1e-9), 0.02, 20) / 2; I += [p, q]; J += [q, p]; V += [ct, ct]; np.add.at(ar, o, luas / 3)
    L = sp.coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J))), shape=(n, n)).tocsr(); return sp.diags(np.asarray(L.sum(1)).ravel()) - L, ar
