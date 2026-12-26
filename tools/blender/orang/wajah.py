import sys; from bangun import *
ids=[a for a in sys.argv[1:] if a[0]!='-'] or list(TOKOH); b=[]
for i in ids:
    c=dict(TOKOH[i]); V=badan(c); T=segitiga(F[(F<NB).all(1)]); E=segitiga(F[np.isin(F,np.r_[grup('helper-l-eye'),grup('helper-r-eye')]).all(1)]); ct=np.array([0,V[grup('helper-l-eye')][:,1].mean()-.015,.05]); wr=np.tile(kulit.hexa(c['nada']),(len(V),1)); wr[np.r_[grup('helper-l-eye'),grup('helper-r-eye')]]=.25; Tt=np.concatenate([T,E]); b.append(np.concatenate([gbr.potret(V,Tt,a,ke=ct,tinggi=.29,res=430,rasio=.8,warna=wr) for a in (0,35,90)],0))
gbr.simpan('../foto/wajah.jpg',*b)
