import json,struct,sys,numpy as np
def muat(id):
    b=open(f'../godot/aset/orang/{id}/model.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=28+n; R={}
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']]; t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]; return np.frombuffer(b,t,a['count']*k,o+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    for m in j['meshes']:
        for p in m['primitives']: R[j['materials'][p['material']]['name'].replace(id+'_','')]={k:acc(i) for k,i in p['attributes'].items()}|dict(F=acc(p['indices']).reshape(-1,3))
    return R,j
if __name__=='__main__':
    R,j=muat('bu_euis'); nm=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
    for k,d in R.items():
        P=d['POSITION']; q=(P[:,0]>.085)&(P[:,0]<.20)&(P[:,1]>.585)&(P[:,1]<.75)&(P[:,2]<.09)
        if q.sum(): i=np.nonzero(q)[0]; i=i[np.argsort(-P[i,1])][:14]; print(k,q.sum()); [print('  ',P[a].round(3),[(nm[b],round(float(w),2)) for b,w in zip(d['JOINTS_0'][a],d['WEIGHTS_0'][a]) if w>.05]) for a in i]
