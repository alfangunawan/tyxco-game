import random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
random.seed(9); F='C:/Windows/Fonts/'; h=lambda f,s: ImageFont.truetype(F+f,s)
P=[('SINYALKU','KUOTA MALAM','30 GB  25 RB','00.00 - 05.00',(150,20,30),(250,214,60)),('NUSASEL','INTERNET','12 GB  38 RB','aktif 28 hari',(24,70,150),(245,240,225)),('PULSA','ELEKTRIK','ALL OPERATOR','admin 2 rb',(230,170,30),(20,18,16)),('SERVIS HP','LCD PECAH','DITUNGGU','garansi 7 hari',(24,26,30),(240,190,40)),('TOKEN','LISTRIK','20  50  100','struk jangan hilang',(240,232,210),(170,30,24)),('AKSARA','KUOTA BELAJAR','10 GB  15 RB','khusus mahasiswa',(20,120,80),(245,240,225)),('VOUCHER','GAME','DIAMOND','langsung masuk',(80,30,120),(250,214,60)),('CASING','SOFTCASE','15 RB','semua tipe',(222,150,160),(40,20,30)),('KARTU PERDANA','NOMOR CANTIK','MULAI 10 RB','bawa KTP',(214,84,24),(250,244,230)),('HP BEKAS','TERIMA','JUAL  TUKAR','lengkap dus',(36,44,60),(220,224,230)),('HILANG','ISI ULANG','NOMOR LAMA','bisa diaktifkan lagi',(225,220,205),(30,28,26)),('SINYALKU','NELPON','SEPUASNYA','ke siapa saja',(150,20,30),(245,240,225))]
A=Image.new('RGB',(2048,1536))
def pas(d,t,f,w,m):
    while m>14 and d.textlength(t,font=h(f,m))>w: m-=2
    return h(f,m)
for i,(a,b,c,e,w,k) in enumerate(P):
    p=Image.new('RGB',(512,512),w); d=ImageDraw.Draw(p); g=i%3; w2=tuple(int(v*.7+k_*.18) for v,k_ in zip(w,k))
    if g==0: d.polygon([(0,512),(512,250),(512,512)],fill=w2)
    elif g==1: d.ellipse([200,140,640,620],fill=w2)
    else: d.rectangle([0,330,512,430],fill=w2)
    d.text((30,34),a,font=pas(d,a,'ariblk.ttf',440,52),fill=k); d.text((30,130),b,font=pas(d,b,'impact.ttf',450,104),fill=k); d.text((30,300),c,font=pas(d,c,'impact.ttf',450,118),fill=(250,246,236) if sum(w)<520 else (150,20,20)); d.text((32,452),e,font=h('bahnschrift.ttf',34),fill=k)
    A.paste(p,((i%4)*512,(i//4)*512))
a=np.asarray(A).astype(float); r=np.random.default_rng(2); q=np.asarray(Image.fromarray((r.random((40,54))*255).astype('uint8')).resize(A.size,Image.BICUBIC)).astype(float)/255
a=a*.78+a.mean(-1,keepdims=True)*.16; a=a*(.74+.26*q[...,None])+np.array([170,150,118])*.09; Image.fromarray(np.clip(a,0,255).astype('uint8')).save('konter.jpg',quality=92)
