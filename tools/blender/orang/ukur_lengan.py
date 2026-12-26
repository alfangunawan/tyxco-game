from bangun import *
import numpy as np
for i in ['alfan','zharif','fadhlan','alifio','ario','naya','mas_jono','bu_danis']:
    c=dict(TOKOH[i]); V=badan(c); wan=c['makro']['cowok']<.5; cc={b:(lambda q:(q.min(0)+q.max(0))/2)(V[grup(f'helper-{b}-eye')]) for b in 'lr'}; r=Rangka(V,wan,cc); a=acuan(wan)
    n=r.ix; L=lambda r_,x: np.linalg.norm(r_[n[x]])
    print(i, {x:round(float(L(r.t,x)),3) for x in ('L UpperArm','L Forearm','L Hand','L Calf','L Foot','Spine2','Neck','L Clavicle')})
