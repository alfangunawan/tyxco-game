import sys; from bangun import *
for i in sys.argv[1:]:
    c=dict(TOKOH[i]); V=badan(c); wan=c['makro']['cowok']<.5; cc={b:(lambda q:(q.min(0)+q.max(0))/2)(V[grup(f'helper-{b}-eye')]) for b in 'lr'}; r=Rangka(V,wan,cc); W=r.bobot(V); kp=Kepala(V,r,W,tutup_mata=diam(c)['eye-left-closure'])
    kp.muka=kulit.Muka(V,kp)
    for coba in range(3):
      try: u,L=simulasikan(i,c,kp,wan); T,U,Kx=tubuh.pilih(V,r,W,c.get('lengan',.8),c.get('betis',0),c.get('kaki',False)); uv,ki=tubuh.susun(V,T,U,Kx); ringankan(i+'_kulit',V,T,uv,W,tri_kulit(c)); 'sepatu' in c and sepatu_ringan(i,kp,c); print(i,'sim beres',flush=True); break
      except Exception as e: import traceback, time, gc; traceback.print_exc(); gc.collect(); time.sleep(15)
