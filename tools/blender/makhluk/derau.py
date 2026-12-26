"""Derau berkala lewat FFT: gaus terarah, punggung, bercak."""
import numpy as np
class Derau:
    def __init__(s, h, w, biji=1): s.h, s.w = h, w; s.r = np.random.default_rng(biji); s.fy = np.fft.fftfreq(h)[:, None]; s.fx = np.fft.rfftfreq(w)[None]
    def saring(s, a, sa, sb=None, sudut=0.): # sigma piksel searah `sudut` (derajat dari sumbu x, y ke bawah) dan tegaklurusnya
        sb = sa if sb is None else sb; c, t = np.cos(np.radians(sudut)), np.sin(np.radians(sudut)); f1 = s.fx * c + s.fy * t; f2 = -s.fx * t + s.fy * c; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * (sa ** 2 * f1 ** 2 + sb ** 2 * f2 ** 2)), (s.h, s.w)).astype(np.float32)
    def n(s, sa, sb=None, sudut=0.): a = s.saring(s.r.standard_normal((s.h, s.w), np.float32), sa, sb, sudut); return (a - a.mean()) / a.std()
    def awan(s, sa, okt=4, kasar=.55): a = sum(s.n(sa / 2 ** i) * kasar ** i for i in range(okt)); return a / a.std()
    def urat(s, sa, okt=3): return 1 - np.abs(s.awan(sa, okt, .5)) # 1 di punggung nol
