"""Mencermin folder aset dasar MakeHuman 1.2 (CC0) dari server lama resminya, 4 sambungan."""
import urllib.request, re, os, sys
from concurrent.futures import ThreadPoolExecutor
A='http://download.tuxfamily.org/makehuman/assets/1.2/base/'; D=sys.argv[1]
def ambil(u):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read()
        except Exception as e: x=e
    print('GAGAL',u,x); return b''
berkas=[]
def jelajah(p):
    h=ambil(A+p).decode('utf8','ignore'); r=[]
    for m in re.findall(r'href="([^"?]+)"',h):
        if m.startswith(('.','/','http')): continue
        r.append(p+m)
    return r
ant=['']
lewat=('litspheres','genitals','rigs/','poses/')
with ThreadPoolExecutor(4) as ex:
    while ant:
        n=[]
        for r in ex.map(jelajah,ant):
            for q in r:
                if any(q.startswith(l) for l in lewat): continue
                (n if q.endswith('/') else berkas).append(q)
        ant=n
    print(len(berkas),'berkas',flush=True)
    def tulis(q):
        f=os.path.join(D,urllib.request.url2pathname(q)); 
        if os.path.exists(f) and os.path.getsize(f)>0: return 0
        os.makedirs(os.path.dirname(f),exist_ok=True); b=ambil(A+q); open(f,'wb').write(b); return len(b)
    print(sum(ex.map(tulis,berkas))/1e6,'MB')
