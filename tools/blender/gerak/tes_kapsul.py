from ayun import *
import glb
# titik permukaan di pose ikat, satuan dasar, sumbu Blender
def ikat(n): q=glb.BAG[n]; return (q['P']@glb.CB)/K, np.array(glb.NM)[q['S'][np.arange(len(q['S'])),q['W'].argmax(1)]]
KAP=[('Spine2',(-.075,.012,1.50),(-.060,.020,1.585),.088,.055),('Spine2',(.075,.012,1.50),(.060,.020,1.585),.088,.055),('Spine2',(0,.0,1.50),(0,.02,1.60),.095,.060),('Spine2',(-.09,.018,1.575),(-.19,.020,1.572),.050,.050),('Spine2',(.09,.018,1.575),(.19,.020,1.572),.050,.050),('Spine1',(-.06,.01,1.36),(-.07,.01,1.48),.09,.09),('Spine1',(.06,.01,1.36),(.07,.01,1.48),.09,.09),('Neck',J['Neck']-[0,-.01,.05],J['Head']+[0,.012,0],.055,.052)]
for s in('L ','R '): KAP+=[(s+'UpperArm',J[s+'UpperArm'],J[s+'Forearm'],.048,.034),(s+'Thigh',J[s+'Thigh'],J[s+'Calf'],.078,.050),(s+'Calf',J[s+'Calf'],J[s+'Foot'],.050,.035)]
def sdf(X):
    d=[]
    for b,a,c,r0,r1 in KAP: a,c=np.array(a),np.array(c); t=np.clip(((X-a)@(c-a))/((c-a)@(c-a)),0,1); d.append(np.linalg.norm(X-a-t[:,None]*(c-a),axis=1)-(r0+(r1-r0)*t))
    return np.array(d)
for n in('badan','kain','kulit'):
    P,b=ikat(n)
    for nm,m in(('dada',(P[:,2]>1.36)&(P[:,2]<1.66)&(np.abs(P[:,0])<.2)&~np.isin(b,['Head'])),('lengan',(np.abs(P[:,0])>.22)&(np.abs(P[:,0])<.45)),('paha',(P[:,2]<.95)&(P[:,2]>.55)&(np.abs(P[:,0])<.2)),('betis',(P[:,2]<.5)&(P[:,2]>.15))):
        if m.sum()<30: continue
        d=sdf(P[m]).min(0); print(n,nm,m.sum(),'sdf p5/50/95',np.percentile(d,[5,50,95]).round(3), 'terluar',P[m][d.argmax()].round(3),'terdalam',P[m][d.argmin()].round(3))
