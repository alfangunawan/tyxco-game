import sys; from rakit import *; from periksa_titik import muat
id=sys.argv[1]; bg=sys.argv[2]; c,V,wan,r,W,kp=siapkan(id); M_,T_=matriks(r,pose_sim(r,wan,.8)); R,j=muat(id); nm=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; d=R[bg]; off=float(sys.argv[3]) if len(sys.argv)>3 else None
P=d['POSITION'].astype(float); dy=-V[:NB,1].min()+c.get('sol',.012); 
ix=np.array([r.ix.get(n.replace('Bip01 ',''), 0) for n in nm]); Wf=np.zeros((len(P),r.n)); w=d['WEIGHTS_0'].astype(float); w/=w.sum(1,keepdims=True)
for k in range(4): np.add.at(Wf,(np.arange(len(P)),ix[d['JOINTS_0'][:,k]]),w[:,k])
rest=r.p[r.ix['Head']]; print('kepala rest',rest,'P y',P[:,1].min(),P[:,1].max(),'V y',V[:NB,1].min(),V[:NB,1].max())
Q=ke_pose(P,Wf,M_,T_); np.savez('../tmp/pose_cek.npz',P=P,Q=Q,F=d['F'],N=d['NORMAL'],UV=d['TEXCOORD_0'])
F=d['F']; e0=np.linalg.norm(P[F]-P[F[:,[1,2,0]]],axis=2); e=np.linalg.norm(Q[F]-Q[F[:,[1,2,0]]],axis=2); s=(e/np.maximum(e0,1e-4)).max(1)*(e.max(1)>.012)
for i in np.argsort(-s)[:14]: print(round(s[i],2),Q[F[i]].round(3).tolist(),[[(nm[b].replace('Bip01 ',''),round(float(x),2)) for b,x in zip(d['JOINTS_0'][a],d['WEIGHTS_0'][a]) if x>.05] for a in F[i]])
