# Isi rak warung: modul 0,7 m x 0,3 m. x ke kanan, y ke atas, z ke depan (0 = dinding), dijalankan di Blender.
import bpy, math, random, os
D=os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new('kemasan'); mat.use_nodes=True; nt=mat.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(D+'/kemasan.jpg'); nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.46
class J:
    def __init__(s): s.v=[]; s.f=[]; s.u=[]
    def muka(s,ps,us): i=len(s.v); s.v+=ps; s.f.append(tuple(range(i,i+len(ps)))); s.u+=us
def petak(n,u,v): x,y=n%8,n//8; e=.012; return ((x+e+(1-2*e)*u)/8,1-(y+1-e-(1-2*e)*v)/8)
def polos(i,u=.5,v=.5): return ((i+.2+.6*u)/16,1-(6.2+1.6*(1-v))/8)
def putar(p,c,a): x,z=p[0]-c[0],p[2]-c[2]; return (c[0]+x*math.cos(a)+z*math.sin(a),p[1],c[2]-x*math.sin(a)+z*math.cos(a))
def kardus(m,x,y,z,w,h,d,n,a=0):
    r=.0022; c=(x+w/2,0,z-d/2); P=lambda *p:putar(p,c,a); w1=random.random(); pl=random.randrange(16)
    sisi=[((x+r,z),(x+w-r,z),0),((x+w,z-r),(x+w,z-d+r),1),((x+w-r,z-d),(x+r,z-d),2),((x,z-d+r),(x,z-r),1)]
    for i,(q,s,j) in enumerate(sisi):
        if j==2: continue
        us=[petak(n,0,0),petak(n,1,0),petak(n,1,1),petak(n,0,1)] if j==0 else [petak(n,.0,0),petak(n,min(1,d/w),0),petak(n,min(1,d/w),1),petak(n,0,1)]
        m.muka([P(q[0],y+r,q[1]),P(s[0],y+r,s[1]),P(s[0],y+h-r,s[1]),P(q[0],y+h-r,q[1])],us)
        k=sisi[(i+1)%4][0]
        m.muka([P(s[0],y+r,s[1]),P(k[0],y+r,k[1]),P(k[0],y+h-r,k[1]),P(s[0],y+h-r,s[1])],[petak(n,1,0),petak(n,1,0),petak(n,1,1),petak(n,1,1)])
        m.muka([P(q[0],y+h-r,q[1]),P(s[0],y+h-r,s[1]),P(min(max(s[0],x+r),x+w-r),y+h,max(min(s[1],z-r),z-d+r)),P(min(max(q[0],x+r),x+w-r),y+h,max(min(q[1],z-r),z-d+r))],[petak(n,0,1)]*4)
    m.muka([P(x+r,y+h,z-r),P(x+w-r,y+h,z-r),P(x+w-r,y+h,z-d+r),P(x+r,y+h,z-d+r)],[petak(n,.02,.98),petak(n,.3,.98),petak(n,.3,.93),petak(n,.02,.93)])
def putaran(m,x,y,z,prof,n,ruas=14,a0=0):
    """prof: [(r,h,jenis)] jenis -1 = label, selain itu warna polos untuk ruas di atas titik itu."""
    for i in range(len(prof)-1):
        r0,h0,j=prof[i]; r1,h1,_=prof[i+1]
        for k in range(ruas):
            p,q=2*math.pi*k/ruas,2*math.pi*(k+1)/ruas; T=lambda r,h,w:(x+math.sin(w+a0)*r,y+h,z+math.cos(w+a0)*r)
            if j==-1: g=lambda w:abs(((w/math.pi+.5)%2)-0) ; s0=((k/ruas+.25)%1)*2; s1=s0+2/ruas; s0,s1=(s0,s1) if s0<1 else (2-s0,2-s1); s0=min(max(s0,0),1); s1=min(max(s1,0),1); us=[petak(n,s0,0),petak(n,s1,0),petak(n,s1,1),petak(n,s0,1)]
            else: us=[polos(j,k/ruas,.1),polos(j,(k+1)/ruas,.1),polos(j,(k+1)/ruas,.9),polos(j,k/ruas,.9)]
            m.muka([T(r0,h0,p),T(r0,h0,q),T(r1,h1,q),T(r1,h1,p)],us)
def botol(m,x,y,z,n,h,r):
    c=random.randrange(16); c2=random.randrange(16); putaran(m,x,y,z,[(r*.94,0,c),(r,h*.04,c),(r,h*.16,-1),(r,h*.62,c),(r*.97,h*.68,c),(r*.45,h*.82,c),(r*.4,h*.85,c2),(r*.5,h*.86,c2),(r*.47,h*.985,c2),(r*.38,h,c2),(0,h,c2)],n,14,random.uniform(-.4,.4))
def kaleng(m,x,y,z,n,h,r): putaran(m,x,y,z,[(r*.96,0,1),(r,.004,-1),(r,h-.004,1),(r*.97,h,1),(r*.93,h-.003,1),(0,h-.003,1)],n,16,random.uniform(-.5,.5))
def bungkus(m,x,y,z,w,h,g,n,a=0,cx=0,miring=0,U=6,V=8):
    c=(x+w/2,0,z)
    for s in (1,-1):
        def T(i,j):
            u,v=i/U,j/V; q=(math.sin(math.pi*u)**.6)*(math.sin(math.pi*min(max((v-.06)/.88,0),1))**.55); k=.0016*math.sin(u*37+n)*(1 if v<.1 or v>.9 else .4); p=(x+w*(.5+(u-.5)*(1-.05*q)),y+h*v,z+s*(g*q)+k+miring*h*v); return putar(p,c,a)
        for i in range(U):
            for j in range(V):
                ps=[T(i,j),T(i+1,j),T(i+1,j+1),T(i,j+1)]; us=[petak(n,i/U,j/V),petak(n,(i+1)/U,j/V),petak(n,(i+1)/U,(j+1)/V),petak(n,i/U,(j+1)/V)]
                if s<0: ps.reverse(); us.reverse()
                m.muka(ps,us)
def simpan(m,nama,halus=True):
    me=bpy.data.meshes.new(nama); me.from_pydata([(p[0],-p[2],p[1]) for p in m.v],[],m.f); l=me.uv_layers.new(name='UV')
    for i,q in enumerate(m.u): l.data[i].uv=q
    me.materials.append(mat); o=bpy.data.objects.new(nama,me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0002); bpy.ops.mesh.normals_make_consistent(inside=False) if 0 else None; bpy.ops.object.mode_set(mode='OBJECT')
    if halus: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    bpy.ops.export_scene.gltf(filepath=f'{D}/hasil/{nama}.glb',use_selection=True,export_apply=True,export_image_format='NONE'); print('CATAT',nama,sum(len(p.vertices)-2 for p in me.polygons)); o.select_set(False); return o
KARDUS=[0,2,3,5,9,12,13,14,15,16,17,19,25,29,33,36,43,44]; BOTOL=[6,7,10,18,23,27,31,32,34,39,40,45]; KALENG=[4,21,37,9,26]; BUNGKUS=[1,8,11,20,22,24,28,30,38,41,42,47,46,35]
def isi(jenis,benih):
    random.seed(benih); m=J(); x=.012
    coba=0
    while x<.66 and coba<40:
        coba+=1; x0=x; s=random.choice(jenis); banyak=random.choice((1,2,2,3)); 
        if s=='k':
            n=random.choice(KARDUS); w,h,d=random.uniform(.07,.14),random.uniform(.1,.22),random.uniform(.06,.16)
            for _ in range(banyak):
                if x+w>.695: break
                a=random.uniform(-.05,.05); q=random.uniform(.24,.29); kardus(m,x,0,q,w,h,d,n,a)
                if h<.13 and random.random()<.7: kardus(m,x+random.uniform(-.004,.004),h+.0005,q-random.uniform(0,.02),w,h,d,n,random.uniform(-.09,.09))
                x+=w+random.uniform(.004,.012)
        elif s=='b':
            n=random.choice(BOTOL); h,r=random.uniform(.17,.28),random.uniform(.026,.038)
            for _ in range(banyak):
                if x+2*r>.695: break
                botol(m,x+r,0,random.uniform(.2,.25),n,h,r); 
                if random.random()<.6: botol(m,x+r+random.uniform(-.006,.006),0,random.uniform(.09,.13),n,h,r)
                x+=2*r+random.uniform(.004,.014)
        elif s=='l':
            n=random.choice(KALENG); h,r=random.uniform(.08,.115),random.uniform(.036,.043)
            for _ in range(banyak):
                if x+2*r>.695: break
                for q in range(random.choice((1,2,2))): kaleng(m,x+r+random.uniform(-.004,.004),q*h,.22+random.uniform(-.012,.012),n,h,r)
                x+=2*r+random.uniform(.003,.01)
        else:
            n=random.choice(BUNGKUS); w,h=random.uniform(.11,.17),random.uniform(.17,.25)
            for _ in range(banyak):
                if x+w>.695: break
                for q in range(2): bungkus(m,x,0,.25-q*.07+random.uniform(-.01,.01),w,h,.026,n,random.uniform(-.12,.12),0,-.16)
                x+=w*.93
        if x>x0: x+=random.uniform(.0,.022)
    return m
for i,(j,s) in enumerate([('kkbs',3),('bbk',11),('skl',21),('kkl',34),('bsl',47),('ksb',58)]): simpan(isi(j,s),'isi_rak_'+'abcdef'[i])
for i,s in enumerate((5,8)):
    random.seed(s); m=J(); n=random.choice([0,7,18,24,25,1]); 
    for q in range(8): bungkus(m,-.042+random.uniform(-.002,.002),-.02-(q+1)*.088,math.sin(q*1.1+s)*.006,.084,.086,.008,n,random.uniform(-.14,.14),0,0,4,5)
    simpan(m,'renceng_'+'ab'[i])
