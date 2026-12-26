import json,struct,sys
for i in sys.argv[1:]:
    b=open(f'../godot/aset/orang/{i}/model.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    t={}
    for m in j['meshes']:
        for p in m['primitives']: k=j['materials'][p['material']]['name']; t[k]=t.get(k,0)+j['accessors'][p['indices']]['count']//3
    print(i,sum(t.values()),t, len(b)//1000,'KB')
