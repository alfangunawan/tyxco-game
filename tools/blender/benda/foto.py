"""foto.py keluar.jpg kolom lebar  '<nama>:kunci=nilai,...' ... : potret di Godot lalu susun jadi satu lembar."""
import sys, json, subprocess, os
from PIL import Image
D = 'D:/CLAUDE-CODE/tyxco-game/.tools/kerja/benda/'; B = 'D:/CLAUDE-CODE/tyxco-game/game/aset/benda/'; o, kol, lb = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = []
for i, t in enumerate(sys.argv[4:]):
    n, _, a = t.partition(':'); s = dict(f=B + n + '.glb', out=D + 'tmp/f_%s_%d.jpg' % (os.path.basename(o)[:-4], i))
    for q in filter(None, a.split(',')):
        k, w = q.split('='); w = [float(x) for x in w.split('/')] if '/' in w else (float(w) if w.replace('.', '').replace('-', '').isdigit() else w)
        if k.startswith('@'): s.setdefault('simpul', {})[k[1:]] = w
        else: s[k] = w
    L.append(s)
json.dump(L, open(D + 'tmp/daftar_%s.json' % os.path.basename(o)[:-4], 'w')); os.makedirs(D + 'tmp/appdata', exist_ok=True); w = (D + 'tmp/appdata').replace('/', '\\'); e = dict(os.environ, APPDATA=w, LOCALAPPDATA=w, TEMP=w, TMP=w)
def g(*a, t=120): return subprocess.run([r'D:\Data Kuliah\Semester 3\Prak OOP\GIT\Git\usr\bin\bash.exe', '../kunci.sh', 'godot', 'timeout', str(t), '../../godot/Godot_v4.8-stable_win64_console.exe', '--path', 'godot', *a], cwd=D, env=e, capture_output=True, text=True, errors='replace')
if not os.path.exists(D + 'godot/.godot/imported'): print(g('--headless', '--import', t=180).stdout[-300:])
r = g('--windowed', '--resolution', '1280x960', '--position', '-4000,100', '--', D + 'tmp/daftar_%s.json' % os.path.basename(o)[:-4]); [print(b) for b in (r.stdout + r.stderr).splitlines() if 'ERROR' in b or 'SCRIPT' in b or ' at: ' in b or '[foto]' in b]
I = [Image.open(s['out']) for s in L]; h = lb * I[0].height // I[0].width; S = Image.new('RGB', (kol * lb, h * -(-len(I) // kol)))
for i, q in enumerate(I): S.paste(q.resize((lb, h), Image.LANCZOS), (i % kol * lb, i // kol * h))
S.save(o, quality=90)
