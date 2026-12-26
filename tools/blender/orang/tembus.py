import os; os.environ['TANPA_SIM'] = '1'
import sys; from bangun import *
from pakaian import _tembak
i=sys.argv[1]; c=dict(TOKOH[i]); V=badan(c); wan=c['makro']['cowok']<.5; cc={b:(lambda q:(q.min(0)+q.max(0))/2)(V[grup(f'helper-{b}-eye')]) for b in 'lr'}; r=Rangka(V,wan,cc); W=r.bobot(V); kp=Kepala(V,r,W,tutup_mata=diam(c)['eye-left-closure']); kp.muka=kulit.Muka(V,kp); u,L=simulasikan(i,c,kp,wan); selaras(L,r,wan)
a,b=L[1]['pose'],L[2]['pose']; X=a['V'].astype(float); F1=a['F']; ct=X[F1].mean(1); A,B,C=(b['V'][b['F'][:,k]].astype(float) for k in range(3))
g=np.array([(a_/6,b_/6,1-(a_+b_)/6) for a_ in range(7) for b_ in range(7-a_)]); Q=np.einsum('gi,nij->ngj',g,X[F1]).reshape(-1,3); tid=np.repeat(np.arange(len(F1)),len(g)); o=np.tile([0,0,1.],(len(Q),1)); m=(Q[:,2]>0)&(np.abs(Q[:,0])>.06)&(Q[:,1]<.66); d1=_tembak(Q+o*.0005,o,A,B,C,.3); d2=_tembak(Q-o*.0005,-o,A,B,C,.06); k=np.nonzero(m&(d1>=9)&(d2<9))[0]
print('titik kaus di depan jaket', len(k)); T_=np.unique(tid[k])
for j in T_[:10]: print(j, 'tengah', ct[j].round(3), 'sudut', X[F1[j]].round(3).tolist(), 'dalam', d2[k][tid[k]==j].max().round(3), 'n', gbr.normal(X,F1)[F1[j]].round(2).tolist())
