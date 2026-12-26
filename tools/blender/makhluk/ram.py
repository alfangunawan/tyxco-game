"""Tunggu sampai sisa commit cukup (berkas halaman tidak bisa membesar). python ram.py <GB>  /  ram.tunggu(GB)"""
import ctypes, time, sys
class M(ctypes.Structure): _fields_ = [('l', ctypes.c_ulong), ('p', ctypes.c_ulong)] + [(n, ctypes.c_ulonglong) for n in ('tp', 'ap', 'tc', 'ac', 'tv', 'av', 'x')]
def sisa(): m = M(); m.l = ctypes.sizeof(M); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.ac / 2 ** 30
def tunggu(gb, maks=900):
    t = time.time()
    while sisa() < gb and time.time() - t < maks: time.sleep(3)
if __name__ == '__main__': tunggu(float(sys.argv[1])); print('sisa commit', round(sisa(), 1))
