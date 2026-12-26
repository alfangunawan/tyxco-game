import sys; sys.argv=['x','alifio','.56','.34']; exec(open('lihatglb.py').read().split("P = np.concatenate(P)")[0])
nm=[j['materials'][p['material']]['name'] for me in j['meshes'] for p in me['primitives'] if not any(z in j['materials'][p['material']]['name'] for z in ('rambut','bulu'))]
H=P[nm.index('alifio_hoodie')]; fh=Fs[nm.index('alifio_hoodie')]; fh=fh-fh.min(); T=P[nm.index('alifio_benda')]; import aksesori as ak
m=(np.abs(np.abs(T[:,0])-.07)<.03)&(T[:,1]>.2); Q=T[m]; z=ak.tinggi_depan(H,fh,Q[:,0],Q[:,1]); o_=np.argsort(Q[:,1])
for k in o_[::10]: print(np.round(Q[k],3), round(float(z[k]),3), round(float(Q[k,2]-z[k]),4))
print('---'); from pakaian import _tembak
A,B_,C_=(H[fh[:,i]] for i in range(3)); Q1=Q.copy(); Q1[:,2]=1.; t=_tembak(Q1, np.tile([0,0,-1.],(len(Q1),1)), A,B_,C_, 3.); zz=1-t
for k in o_[::14]: print(np.round(Q[k],3), 'raster',round(float(z[k]),3), 'sinar',round(float(zz[k]),3))
i=nm.index('alifio_tudung'); print('tudung', P[i].min(0), P[i].max(0)); print('hoodie depan', H[(np.abs(H[:,0])<.1)&(H[:,1]>.55)&(H[:,2]>0)][::12].round(3))
