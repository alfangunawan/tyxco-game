import os; os.environ['TANPA_SIM']='1'
import numpy as np, sys
K='D:/CLAUDE-CODE/tyxco-game/.tools/kerja/orang/tmp/'
import glob
for f in sorted(glob.glob(K+'s_*_o.npz')):
    try: o=np.load(f)
    except Exception as e: continue
    V,F=o['LV'],o['LF']; _,r=np.unique(np.round(V,5),axis=0,return_inverse=True); r=r.ravel(); F=r[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); b=u[c==1]
    # komponen tepi
    p={}
    def cari(x):
        while p.setdefault(x,x)!=x: x=p[x]
        return x
    for a,d in b: p[cari(a)]=cari(d)
    g={}
    for a,d in b: g.setdefault(cari(a),[]).append((a,d))
    print(os.path.basename(f)[2:-6], 'tepi', sorted([len(x) for x in g.values()])[::-1], 'lebih2', (c>2).sum())
