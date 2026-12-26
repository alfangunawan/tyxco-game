import pickle,sys; from mesin import *
for n in sys.argv[1].split(','):
    W=pickle.load(open(D+f'tmp/klip_{n}.pkl','rb'))['W']; o=[]
    for x in glb.NM:
        if x.startswith(('Rambut','Juntai','Kabel')):
            i=glb.NI[x]; R=(W@glb.IB)[:,i,:3,:3]; a,b=T[x][0],TB[x][1]; d=glb.CB@n1(b-a); v=R@d; an=np.degrees(np.arccos(np.clip((v[1:]*v[:-1]).sum(1),-1,1))); rr=Ro.from_matrix(R); tot=np.degrees((rr[1:]*rr[:-1].inv()).magnitude()); o.append(f'{x[-3:]} arah {an.max():.0f}@{an.argmax()} total {tot.max():.0f} atas {v[:,1].max():.2f}')
    print(n,'|'.join(o))
