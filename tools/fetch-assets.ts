import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { promisify } from 'node:util'

// Hanya aset yang disetujui pemilik. Menambah aset baru harus lewat izinnya lagi.
const RAW = 'data/assets', OUT = 'public/assets'
const HEADERS = { 'User-Agent': 'asset-fetch/1.0' }
const ROCKETBOX = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets'
const run = promisify(execFile)

interface Item { url: string; raw: string; out: string; size?: number; width?: number }
const items: Item[] = []

for (const [name, avatar, code, hair] of [
  ['pemain', 'Adults/Male_Adult_17', 'm022', false], ['ario', 'Adults/Male_Adult_10', 'm024', true], ['danis', 'Adults/Male_Adult_01', 'm002', true],
  ['zharif', 'Adults/Male_Adult_08', 'm014', true], ['alifio', 'Adults/Male_Adult_04', 'm006', true], ['fadhlan', 'Adults/Male_Adult_20', 'm027', false],
  ['ratna', 'Professions/Business_Female_01', 'f014', true], ['hendra', 'Professions/Business_Male_06', 'm025', false], ['surya', 'Professions/Business_Male_05', 'm016', false],
] as const) {
  const base = `${ROCKETBOX}/Avatars/${avatar}`
  items.push({ url: `${base}/Export/${avatar.split('/')[1]}.fbx`, raw: `${name}/model.fbx`, out: `karakter/${name}/model.fbx` })
  const parts = ['body_color', 'body_normal', 'head_color', 'head_normal', ...(hair ? ['opacity_color'] : [])]
  for (const part of parts) {
    items.push({
      url: `${base}/Textures/${code}_${part}.tga`, raw: `${name}/${part}.tga`,
      out: `karakter/${name}/${part}.${part === 'opacity_color' ? 'png' : 'jpg'}`, width: part.endsWith('normal') || part === 'opacity_color' ? 1024 : 2048,
    })
  }
}
for (const [name, folder, file] of [
  ['idle', 'static', 'm_idle_breathe_01'], ['talk', 'static', 'm_gestic_talk_neutral_01'], ['wave', 'static', 'm_wave_01'],
  ['sit', 'static', 'm_sit_chair_breathe_01'], ['laugh', 'static', 'm_gestic_laugh_low'],
  ['clap', 'static', 'm_claphands_01'], ['cheer', 'static', 'm_cheer_03'],
  ['walk', 'xy', 'm_walk_neutral'], ['run', 'xy', 'm_run_neutral'],
]) {
  items.push({ url: `${ROCKETBOX}/Animations/all_animations_max_motextr_${folder}/${file}.max.fbx`, raw: `gerak/${name}.fbx`, out: `gerak/${name}.fbx` })
}

type Files = Record<string, Record<string, Record<string, { url: string; size: number; include?: Record<string, { url: string; size: number }> }>>>
const polyhaven = async (id: string): Promise<Files> => {
  const res = await fetch(`https://api.polyhaven.com/files/${id}`, { headers: HEADERS })
  if (!res.ok) throw new Error(`Poly Haven ${id}: ${res.status}`)
  return res.json() as Promise<Files>
}
const textures = ['asphalt_02', 'grass_ground', 'concrete_pavers_02', 'concrete_wall_006', 'clay_roof_tiles_02',
  'corrugated_iron_02', 'floor_tiles_06', 'painted_plaster_wall', 'cotton_jersey', 'ash_veneer']
await Promise.all(textures.map(async (id) => {
  const files = await polyhaven(id)
  for (const [kind, short] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['arm', 'arm']]) {
    const { url, size } = files[kind]['1k'].jpg
    items.push({ url, size, raw: `${id}_${short}.jpg`, out: `tekstur/${id}_${short}.jpg` })
  }
}))
for (const id of ['kloofendal_48d_partly_cloudy_puresky', 'belfast_sunset_puresky', 'qwantani_moonrise_puresky', 'overcast_soil_puresky']) {
  const { url, size } = (await polyhaven(id)).hdri['2k'].hdr
  items.push({ url, size, raw: `${id}.hdr`, out: `langit/${id}.hdr` })
}
for (const [id, dir, name] of [
  ['grass_medium_01', 'rumput', 'rumput'], ['street_lamp_01', 'perabot/lampu', 'model'],
  ['painted_wooden_bench', 'perabot/bangku', 'model'], ['wooden_table_02', 'perabot/meja', 'model'],
  ['SchoolDesk_01', 'perabot/meja-kelas', 'model'], ['SchoolChair_01', 'perabot/kursi-kelas', 'model'], ['plastic_monobloc_chair_01', 'perabot/kursi-plastik', 'model'],
  ['cardboard_box_01', 'perabot/kardus', 'model'], ['ceiling_fan', 'perabot/kipas', 'model'],
]) {
  const model = (await polyhaven(id)).gltf['1k'].gltf
  items.push({ url: model.url, size: model.size, raw: `${dir}/${name}.gltf`, out: `${dir}/${name}.gltf` })
  for (const [path, file] of Object.entries(model.include ?? {})) items.push({ ...file, raw: `${dir}/${path}`, out: `${dir}/${path}` })
}

let total = 0
async function handle(item: Item) {
  const raw = `${RAW}/${item.raw}`, out = `${OUT}/${item.out}`
  if (!existsSync(raw)) {
    const res = await fetch(item.url, { headers: HEADERS })
    if (!res.ok) throw new Error(`${item.url}: ${res.status}`)
    const body = Buffer.from(await res.arrayBuffer())
    const expected = item.size ?? Number(res.headers.get('content-length'))
    if (!body.length || (item.size && body.length !== expected)) throw new Error(`${item.raw}: ukuran ${body.length}, seharusnya ${expected}`)
    mkdirSync(dirname(raw), { recursive: true })
    writeFileSync(raw, body)
  }
  total += statSync(raw).size
  mkdirSync(dirname(out), { recursive: true })
  if (item.width) {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', `scale='min(${item.width},iw)':-1`, '-q:v', '3', out])
  } else {
    copyFileSync(raw, out)
  }
}
const queue = [...items]
await Promise.all(Array.from({ length: 6 }, async () => { for (let i; (i = queue.shift()); ) await handle(i) }))
console.log(`${items.length} berkas, unduhan mentah ${(total / 1e6).toFixed(0)} MB`)
