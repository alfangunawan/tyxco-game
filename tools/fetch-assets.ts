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
  ['wisuda1', 'Adults/Female_Adult_06', 'f202', true], ['wisuda2', 'Adults/Female_Adult_08', 'f008', true], ['wisuda3', 'Adults/Female_Adult_05', 'f005', true],
  ['rektor', 'Professions/Business_Male_02', 'm008', true],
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

// --- Suara: dipotong, disamakan kerasnya, dan ujungnya disambung supaya bisa berputar tanpa jeda. ---

const OGA = 'https://opengameart.org/sites/default/files', BSB = 'https://bigsoundbank.com/UPLOAD/ogg', SOUND = `${RAW}/bunyi`
const sounds: [url: string, file: string, size: number][] = [
  [`${OGA}/Rain%20OGG.zip`, 'hujan.zip', 2736596], [`${OGA}/crickets_1.mp3`, 'jangkrik.mp3', 184393],
  [`${OGA}/Fantozzi-footsteps.7z`, 'langkah.7z', 476363], [`${OGA}/kenney_interfaceSounds.zip`, 'tombol.zip', 834536],
  [`${BSB}/0281.ogg`, 'motor.ogg', 273356], [`${BSB}/0603.ogg`, 'gas.ogg', 215012], [`${BSB}/0019.ogg`, 'tepuk.ogg', 883134], [`${BSB}/0236.ogg`, 'sorak.ogg', 140725],
  [`${BSB}/3376.ogg`, 'warung.ogg', 2357694], [`${BSB}/3515.ogg`, 'ramai.ogg', 1612137], [`${BSB}/3575.ogg`, 'burung.ogg', 1372192],
]
mkdirSync(SOUND, { recursive: true })
await Promise.all(sounds.map(async ([url, file, size]) => {
  const path = `${SOUND}/${file}`, dir = path.replace(/\.(zip|7z)$/, '')
  if (!existsSync(path)) {
    const res = await fetch(url, { headers: HEADERS })
    if (!res.ok) throw new Error(`${url}: ${res.status}`)
    writeFileSync(path, Buffer.from(await res.arrayBuffer()))
  }
  if (statSync(path).size !== size) throw new Error(`${file}: ukurannya bukan ${size}`)
  if (dir !== path && !existsSync(dir)) { mkdirSync(dir); await run('bsdtar', ['-xf', path, '-C', dir]) }
}))
mkdirSync(`${OUT}/bunyi`, { recursive: true })
const loudness = async (args: string[], key: 'mean' | 'max') =>
  Number(new RegExp(`${key}_volume: (-?[\\d.]+)`).exec((await run('ffmpeg', [...args, '-f', 'null', '-'])).stderr)![1])
/** [berkas, nama, mulai, lama, sambungan] dalam detik. */
const LOOPS: [string, string, number, number, number][] = [
  ['hujan/1.ogg', 'hujan', 0, 25, 1.5], ['jangkrik.mp3', 'jangkrik', 0, 10.8, 0.5], ['burung.ogg', 'burung', 6, 45, 2], ['warung.ogg', 'warung', 20, 45, 2],
  ['ramai.ogg', 'ramai', 15, 45, 2], ['tepuk.ogg', 'tepuk', 3, 15, 1.5], ['motor.ogg', 'langsam', 11.2, 0.64, 0.15], ['gas.ogg', 'gas', 1, 0.7, 0.2],
]
for (const [file, name, from, long, join] of LOOPS) {
  const input = ['-ss', `${from}`, '-t', `${long + join}`, '-i', `${SOUND}/${file}`]
  const seam = `asplit[a][b];[a]atrim=${join},asetpts=PTS-STARTPTS[a1];[b]atrim=0:${join}[b1];[a1][b1]acrossfade=d=${join}:c1=qsin:c2=qsin`
  const gain = -20 - await loudness([...input, '-af', 'volumedetect'], 'mean')
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...input, '-filter_complex', `${seam},volume=${gain}dB,alimiter=limit=0.9:level=0`, '-c:a', 'libopus', '-b:a', long < 2 ? '96k' : '64k', '-map_metadata', '-1', `${OUT}/bunyi/${name}.ogg`])
}
const steps = `${SOUND}/langkah/Fantozzi-footsteps/ogg/Fantozzi-`, ui = (await run('find', [`${SOUND}/tombol`, '-name', 'click_002.ogg'])).stdout.trim().replace('click_002.ogg', '')
for (const [file, name] of [
  [`${SOUND}/sorak.ogg`, 'sorak'], [`${ui}select_001.ogg`, 'klik'], [`${ui}confirmation_001.ogg`, 'pesan'], [`${ui}switch_005.ogg`, 'jepret'], [`${ui}confirmation_002.ogg`, 'berhasil'],
  ...['L1', 'R1', 'L2', 'R2', 'L3', 'R3'].flatMap((n, i) => [[`${steps}Stone${n}.ogg`, `keras${i + 1}`], [`${steps}Sand${n}.ogg`, `rumput${i + 1}`]]),
]) {
  const gain = -4 - await loudness(['-i', file, '-af', 'volumedetect'], 'max')
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-af', `volume=${gain}dB`, '-c:a', 'libopus', '-b:a', '64k', '-map_metadata', '-1', `${OUT}/bunyi/${name}.ogg`])
}
console.log(`${sounds.length} suara`)
