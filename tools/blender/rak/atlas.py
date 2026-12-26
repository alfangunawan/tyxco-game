# Atlas kemasan merek rekaan: 8x8 petak 256 px. Baris terbawah: warna polos untuk tutup, dasar, dan leher botol.
import random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import numpy as np
random.seed(17); F='C:/Windows/Fonts/'
H=[F+x for x in ('impact.ttf','ariblk.ttf','bahnschrift.ttf','georgiab.ttf','comicbd.ttf','trebucbi.ttf','framd.ttf')]
M='''KOPI|REMBULAN|bubuk murni 165 g;MI KUAH|JURAGAN|rasa soto pedas;SABUN|MELUR|wangi seharian;TEH|KEMUNING|melati celup isi 25;SUSU|LEMBU PUTIH|kental manis;DETERJEN|KILAT|putih tanpa pudar;KECAP|TIGA DAYUNG|manis asli;SAMBAL|BU TUMI|pedas nampol;WAFER|BINTANG KECIL|cokelat lapis lima;BISKUIT|KELUARGA|kelapa gurih 300 g;MINYAK|DAPURKU|sawit 1 liter;TEPUNG|PADI MAS|serbaguna 1 kg;PERMEN|ASEM JAYA|isi 50;KAPUR BARUS|ANGSA|tahan lama;PASTA GIGI|SENYUM|cengkih segar;BATERAI|PETIR|AA isi 4;TISU|AWAN|250 lembar;LILIN|TERANG|isi 8 batang;SAMPO|KENARI|hitam berkilau;OBAT NYAMUK|GARUDA MALAM|bakar isi 10;KERIPIK|SINGKONG NENG|balado;SARDEN|LAUT KIDUL|saus tomat;JAMU|PEGEL WARAS|tolak capek;MINUMAN|SEGAR WARAS|jeruk nipis;GULA|MANISAN|pasir 1 kg;BUMBU|DAPUR UNI|rendang instan;KRIM|AYU SARI|malam;PEWANGI|TARUNA|lavender;MARGARIN|SAWAH|serbaguna;SOSIS|SI KUMIS|siap makan;COKELAT|MANTRI|kacang mede;SIRUP|KOKOPANDAN|cap teko;BEDAK|SI KECIL|gatal biang;PLESTER|SIGAP|isi 100;MINYAK KAYU|TELON IBU|60 ml;SABUN COLEK|EKONOMI|serbaguna;VITAMIN|BUGAR C|30 tablet;KORNET|SAPI JANTAN|340 g;KACANG|DUA TUPAI|kulit garing;AIR|TIRTA GUNUNG|600 ml;SPIRITUS|BIRU|jauhkan api;BOLU|KUKUS IJAH|pandan;SELAI|STROBERI|toples;POPOK|TIDUR LELAP|ukuran M;PEMBALUT|NYAMAN|isi 10;KARBOL|WANGI PINUS|1 liter;SIKAT|GIGI SENYUM|lembut;RENGGINANG|TERASI|gurih'''.split(';')
W=[(178,28,24),(222,164,20),(26,92,158),(32,120,62),(214,206,186),(206,78,22),(96,34,116),(14,112,106),(222,170,182),(82,50,30),(30,42,110),(12,14,18),(238,232,216),(150,16,60)]
def h(f,s): return ImageFont.truetype(f,s)
def muat(d,t,f,w,mak):
    s=mak
    while s>12 and d.textlength(t,font=h(f,s))>w: s-=2
    return h(f,s)
A=Image.new('RGB',(2048,2048),(40,38,36))
for n,m in enumerate(M):
    a,b,c=m.split('|'); x,y=n%8,n//8; w1=random.choice(W); w2=random.choice([q for q in W if sum(abs(i-j) for i,j in zip(q,w1))>190]); w3=random.choice([(245,240,225),(250,214,60),(20,18,16)]); 
    p=Image.new('RGB',(512,512),w1); d=ImageDraw.Draw(p); g=n%6
    if g==0: d.ellipse([-60,120,572,470],fill=w2)
    elif g==1: d.polygon([(0,170),(512,90),(512,360),(0,430)],fill=w2)
    elif g==2:
        for i in range(24): q=i*math.pi/12; d.polygon([(256,300),(256+600*math.cos(q),300+600*math.sin(q)),(256+600*math.cos(q+.13),300+600*math.sin(q+.13))],fill=tuple(int(v*.8+k*.2) for v,k in zip(w1,w2)))
        d.rounded_rectangle([40,150,472,330],30,fill=w2)
    elif g==3: d.rectangle([0,130,512,340],fill=w2); d.rectangle([0,120,512,128],fill=w3); d.rectangle([0,344,512,352],fill=w3)
    elif g==4: d.ellipse([86,70,426,410],fill=w2); d.ellipse([86,70,426,410],outline=w3,width=8)
    else:
        for i in range(-512,512,72): d.polygon([(i,512),(i+34,512),(i+546,0),(i+512,0)],fill=tuple(int(v*.86) for v in w1))
        d.rounded_rectangle([24,160,488,350],8,fill=w2)
    f=random.choice(H); k=lambda w:(250,246,234) if sum(w)<380 else (24,20,18)
    d.text((256,205),a,font=muat(d,a,f,360,54),fill=k(w2),anchor='mm'); t=muat(d,b,f,400,104); d.text((259,281),b,font=t,fill=(15,12,10),anchor='mm'); d.text((256,277),b,font=t,fill=w3 if sum(abs(i-j) for i,j in zip(w3,w2))>220 else k(w2),anchor='mm')
    d.text((256,452),c,font=muat(d,c,F+'bahnschrift.ttf',420,34),fill=k(w1),anchor='mm'); d.rectangle([370,24,484,74],fill=(236,230,214)); 
    for i in range(18): d.rectangle([378+i*5.6,30,378+i*5.6+random.choice((1,2,3)),64],fill=(20,20,20))
    d.text((28,30),random.choice(('BARU','HEMAT','HALAL?'[:-1],'EKSTRA','ASLI')),font=h(F+'ariblk.ttf',30),fill=k(w1))
    A.paste(p.resize((256,256),Image.LANCZOS),(x*256,y*256))
d=ImageDraw.Draw(A); P=[(200,198,190),(150,152,155),(24,24,26),(176,30,26),(226,176,30),(30,92,160),(34,120,64),(240,236,224),(96,60,36),(214,120,30),(120,40,120),(230,180,190),(60,62,66),(16,110,104),(190,150,96),(86,18,16)]
for i,c in enumerate(P): d.rectangle([i*128,6*256,i*128+127,8*256],fill=c)
a=np.asarray(A).astype(float); r=np.random.default_rng(4)
# Pudar, lecet, dan debu: tidak ada yang tampak baru.
hal=np.asarray(Image.fromarray((r.random((64,64))*255).astype('uint8')).resize((2048,2048),Image.BICUBIC)).astype(float)/255; bt=r.random((2048,2048))
ab=a.mean(-1,keepdims=True); a=a*.8+ab*.2; a=a*(.78+.2*hal[...,None])+np.array([150,132,104])*.07; gores=(np.asarray(Image.fromarray(((bt>.9994)*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))>0)[...,None]; a=np.where(gores,a*.5+100,a); a+= (bt[...,None]-.5)*9
Image.fromarray(np.clip(a,0,255).astype('uint8')).save('kemasan.jpg',quality=92)
