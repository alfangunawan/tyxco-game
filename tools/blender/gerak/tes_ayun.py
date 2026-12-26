import time; from mesin import *
for n in ('biasa','melihatmu','menyisir','mengejar','mengintip'):
    k=Klip('x',1/3,False); k.kunci(0,pose(n)); 
    if n=='mengejar': k.laju=3.6
    k.jadi(); W=k.W[-1]; t,q=glb.klip_lama(n); Wl=glb.dari_setempat(glb.rakit(t,q)); o=[]
    for x in glb.NM:
        if x.startswith(('Rambut','Juntai','Kabel')):
            i=glb.NI[x]; o.append(x[-3:]+':'+str(round(float(np.degrees(np.arccos(np.clip(W[i,:3,1]@Wl[i,:3,1],-1,1)))))))
    print(n,round(k.lama,2),' '.join(o))
