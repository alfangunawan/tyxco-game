import sys; sys.path.insert(0, "D:/CLAUDE-CODE/tyxco-game/.tools/kerja/makhluk/skrip")
from alat import *
s = mulai(); d = np.load(K + 'tmp/mulut.npz')
p = Pohon('mulut'); t = lambda j, dt: p.gambar(K + f'tek/daftar_mulut_{j}.png', uv=True, data=dt).outputs[0]; o_ = p.n('SeparateColor'); p.t.links.new(t('orm', True), o_.inputs[0]); m = p.jadi(t('warna', False), o_.outputs[1], Subsurface_Weight=.15, Subsurface_Scale=.01); nm = p.n('NormalMap'); p.t.links.new(t('normal', True), nm.inputs[1]); p.t.links.new(nm.outputs[0], p.b.inputs['Normal'])
F = d['F']; uv = d['UV'][F.ravel()] * [1, -1] + [0, 1]
for i, g in enumerate((0, .45, 1)): jala(f'm{i}', d['A0'] * (1 - g) + d['A1'] * g + [i * .085, 0, 0], F, m, uv=uv)
dunia((.5, .5, .6), .25); lampu('AREA', (.3, -.5, .3), (.08, 0, 0), (1, .9, .8), 5, .12); kamera((.085, -.6, .02), (.085, 0, -.012), 85); render('mulut1', 1500, 700, 64)
