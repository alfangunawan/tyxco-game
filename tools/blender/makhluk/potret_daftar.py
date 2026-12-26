SUDUT = {'depan': ((0, -6.2, 1.5), (0, 0, 1.5), 60), 'samping': ((5.8, -1.0, 1.5), (0, 1.0, 1.4), 45), 'belakang': ((2.6, 5.5, 2.0), (0, .6, 1.35), 45), 'serong': ((1.6, -2.9, 1.62), (0, 0, 1.75), 40), 'muka': ((.12, -1.05, 2.25), (0, 0, 2.50), 62), 'dada': ((-.5, -1.3, 1.55), (0, 0, 1.6), 45), 'mata': ((.25, -1.6, 1.62), (0, 0, 2.2), 35)}
kunci = argumen()[1].split(',') if len(argumen()) > 1 else ['depan', 'serong', 'muka', 'belakang']; tb = argumen()[2] if len(argumen()) > 2 else ''
lantai = jala('lt', [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)], plastik('lt', (.10, .10, .10), kasar=.4), halus=False)
for n_ in kunci:
    p, ke, mm = SUDUT[n_]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type in ('LIGHT', 'CAMERA')]; k = kamera(p, ke, mm); r = (V(ke) - V(p)).length
    if 'senter' in tb: dunia((.1, .13, .22), .05); senter(k, ke, 22 * r * r, 50)
    else: dunia((.35, .4, .5), .25); c = V(ke); lampu('AREA', c + V((-2.2, -2.4, 1.6)), ke, (1, .86, .70), 130, .5); lampu('AREA', c + V((2.6, 1.4, 1.2)), ke, (.55, .7, 1), 90, .8)
    w_, h_ = (760, 1000) if n_ in ('depan', 'serong') else (1000, 1000); render(f'df_{n_}{tb}', w_, h_, 40)
