"""Mengunduh aset CC0/MIT untuk TITIP ABSEN. Unduhan mentah disimpan di .tools/mentah dan dibatasi 1 GB."""
import concurrent.futures as cf, json, os, sys, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, '.tools', 'mentah')
RB = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'
LIMIT = 1_000_000_000
AVATARS = ['Children/Female_Child_02', 'Children/Male_Child_01', 'Adults/Male_Adult_15', 'Adults/Female_Adult_10', 'Adults/Female_Adult_12',
           'Professions/Wood_Male_01', 'Adults/Male_Adult_09', 'Adults/Male_Adult_18', 'Professions/Security_Male_01']
STATIC = '''m_cell_phone_talk_01 m_cell_phone_textmessage f_cell_phone_textmessage m_drink_idle m_drink_drinking f_drink_idle
m_gestic_talk_neutral_01 m_gestic_talk_neutral_02 m_gestic_talk_relaxed_01 m_gestic_talk_excited_01 f_gestic_talk_neutral_01 f_gestic_talk_relaxed_01 f_gestic_talk_excited_01
m_gestic_listen_neutral_01 m_gestic_listen_accept_01 f_gestic_listen_neutral_01 f_gestic_listen_accept_01 m_gestic_laugh_low f_gestic_laugh_low
m_idle_breathe_01 m_idle_look_around_01 m_idle_neutral_03 m_idle_waiting_01 m_idle_touch_hair_01 m_idle_nervous_01 f_idle_breathe_01 f_idle_look_around_01 f_idle_waiting_01 f_idle_touch_hair_01
m_sit_chair_idle_neutral_01 m_sit_chair_idle_relaxed_01 m_sit_chair_idle_look_around f_sit_chair_idle_neutral_01 f_sit_chair_idle_look_around
m_sit_table_idle_neutral_01 m_sit_table_breathe_01 m_sit_table_gestic_shrug_01 f_sit_table_idle_neutral_01 f_sit_table_gestic_thoughtful
m_work_table f_work_table m_work_mid f_work_mid m_take_picture m_crouch_idle f_crouch_idle m_hold_bag_idle f_hold_bag_idle_01 m_try_door_inwards m_wave_01'''.split()
XY = 'm_walk_neutral m_walk_slow_01 m_walk_stroll_01 m_run_neutral f_walk_neutral f_walk_stroll_01 f_walk_slow_01'.split()
MODELS = '''plastic_monobloc_chair_01 wooden_stool_01 metal_stool_01 painted_wooden_bench plastic_crate_01 plastic_crate_02 plastic_crate_03 wooden_crate_01 cardboard_box_01
small_lpg_tank trashbag metal_trash_can planter_pot_clay potted_plant_01 potted_plant_02 potted_plant_04 anthurium_botany_01 calathea_orbifolia_01 pachira_aquatica_01 exterior_aircon_unit
utility_box_01 power_box_01 modular_electricity_poles rollershutter_door rollershutter_window_01 security_light hanging_industrial_lamp caged_hanging_light lightbulb_01
plastic_broom plastic_bottle_gallon tea_set_01 wooden_bowl_01 pot_enamel_01 brass_pan_01 television_02 boombox wall_clock weed_plant_02 fern_02 street_rat bananas
water_manhole_cover old_tyre metal_jerrycan wooden_table_02 wooden_lantern_01 vintage_oil_lamp island_tree_01 shrub_02 modular_street_seating wicker_basket_01 covered_car wooden_ladder CashRegister_01'''.split()
TEX = {'2k': 'asphalt_04 interlocking_concrete_pavers brown_mud_leaves_01'.split(),
       '1k': '''damaged_plaster blue_plaster_weathered yellow_plaster_02 worn_mossy_plasterwall plastered_wall_04 rusty_corrugated_iron red_brick_03 concrete_moss painted_metal_shutter
weathered_planks wood_table_worn square_tiled_wall dirty_tiles rusty_metal_02 fabric_pattern_07 concrete_floor_worn_001 bark_brown_02 green_metal_rust'''.split()}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=120)
items = []  # (url, path, size)
tree = json.load(open(os.path.join(ROOT, '.tools', 'dl', 'rb.json')))['tree']
sizes = {x['path']: x.get('size', 0) for x in tree}
def rocketbox(path, out):
    items.append((RB + urllib.parse.quote(path), out, sizes[path]))
for a in AVATARS:
    base, name = f'Assets/Avatars/{a}/', a.split('/')[1]
    rocketbox(f'{base}Export/{name}.fbx', f'orang/{name}/model.fbx')
    for p in sizes:
        if p.startswith(base + 'Textures/') and p.endswith(('_color.tga', '_normal.tga', '_color_a.tga', '_normal_a.tga')):
            rocketbox(p, f'orang/{name}/{p.split("/")[-1]}')
for group, names in (('static', STATIC), ('xy', XY)):
    for n in names: rocketbox(f'Assets/Animations/all_animations_max_motextr_{group}/{n}.max.fbx', f'gerak/{n}.fbx')
def model(id):
    d = json.load(get(f'https://api.polyhaven.com/files/{id}'))['gltf']['1k']['gltf']
    return [(d['url'], f'model/{id}/{id}.gltf', d['size'])] + [(v['url'], f'model/{id}/{k}', v['size']) for k, v in d.get('include', {}).items()]
def texture(job):
    res, id = job
    d = json.load(get(f'https://api.polyhaven.com/files/{id}'))
    return [(d[k][res]['jpg']['url'], f'tekstur/{id}_{s}.jpg', d[k][res]['jpg']['size']) for k, s in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('arm', 'arm')) if k in d]
with cf.ThreadPoolExecutor(10) as ex:
    for r in ex.map(model, MODELS): items += r
    for r in ex.map(texture, [(r, t) for r, l in TEX.items() for t in l]): items += r
total = sum(i[2] for i in items)
print(f'{len(items)} berkas, {total/1e6:.0f} MB')
big = {}
for u, p, s in items: big['/'.join(p.split('/')[:2])] = big.get('/'.join(p.split('/')[:2]), 0) + s
print(sorted(((round(v/1e6), k) for k, v in big.items()), reverse=True)[:16])
if '--hitung' in sys.argv: sys.exit()
assert total <= LIMIT, 'melewati batas 1 GB'
def fetch(i):
    url, path, size = i; out = os.path.join(RAW, path)
    if os.path.exists(out) and os.path.getsize(out) == size: return
    body = get(url).read()
    if len(body) != size: raise RuntimeError(f'{path}: {len(body)} bukan {size}')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'wb') as f: f.write(body)
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(fetch, items))
print('selesai')
