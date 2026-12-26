"""Koreksi lengan saat duduk: sudut (derajat, sumbu X rangka) untuk Forearm supaya telapak tidak menembus paha."""
import os; os.environ['TANPA_SIM'] = '1'
from bangun import *
import copy
def koreksi(id):
    c=dict(TOKOH[id]); V=badan(c); wan=c['makro']['cowok']<.5; cc={b:(lambda q:(q.min(0)+q.max(0))/2)(V[grup(f'helper-{b}-eye')]) for b in 'lr'}; r=Rangka(V,wan,cc); W=r.bobot(V); kp=Kepala(V,r,W,tutup_mata=diam(c)['eye-left-closure']); kp.muka=kulit.Muka(V,kp); u,L=simulasikan(id,c,kp,wan); k=next(l for l in L if l['nama'] in ('celana','daster','setelan')); X,Wx=k['tg'].V,k['tg'].W; q,_=r.klip('f_sit_chair_idle_neutral_01' if wan else 'm_sit_chair_idle_neutral_01',0); R,p=r.global_(q); M=np.einsum('nij,nkj->nik',R,r.B); T=p-np.einsum('nij,nj->ni',M,r.p); C=ke_pose(X,Wx,M,T); o={}
    for s in 'LR':
        a0,a1=p[r.ix[f'{s} Thigh']],p[r.ix[f'{s} Calf']]; d=(a1-a0)/np.linalg.norm(a1-a0); e1=np.cross([1.,0,0],d); e1/=np.linalg.norm(e1); e1*=np.sign(e1[1]); e2=np.cross(d,e1); pol=lambda P:((P-a0)@d, np.arctan2((P-a0)@e2,(P-a0)@e1), np.hypot((P-a0)@e1,(P-a0)@e2)); w=Wx[:,[r.ix[f'{s} Thigh'],r.ix[f'{s} Calf']]].sum(1)>.5; z,t,rr=pol(C[w]); tr=cKDTree(np.stack([z,t*.09],1)); hi=[i for n,i in r.ix.items() if n.startswith(s+' ') and ('Hand' in n or 'Finger' in n)]; hv=np.nonzero(W[:NB][:,hi].sum(1)>.9)[0]; pr=(e1@np.array([0,1.,0]),)
        for der in range(0,40):
            th=np.radians(-der); Rx=np.array([[1,0,0],[0,np.cos(th),-np.sin(th)],[0,np.sin(th),np.cos(th)]]); f=p[r.ix[f'{s} Forearm']]; h=p[r.ix[f'{s} Hand']]; h2=f+Rx@(h-f); H=ke_pose(V[hv],W[hv],M,T)+(h2-h); z,t,rh=pol(H); m=np.abs(t)<1.25; rc=rr[tr.query(np.stack([z,t*.09],1),4)[1]].max(1); tem=((rc-rh)*m).max()
            if tem<.012: break
        o[s]=(der,round(float(tem),3))
    return o
for i in sys.argv[1:]: print(i,koreksi(i),flush=True)
