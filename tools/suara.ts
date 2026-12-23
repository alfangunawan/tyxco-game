import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { biaya, durasi, LAGU, perkiraan, semuaUcapan, SUARA, type Pembaca, type Ucapan } from '../src/story/suara.ts'

/*
 * Membuat suara tokoh dan musik lewat Google AI Studio. Tanpa pilihan, hanya mencetak jumlah dan perkiraan biayanya.
 *   --contoh       satu kalimat untuk tiap pembaca
 *   --buat         semua ucapan yang belum ada
 *   --lagu         lagu yang belum ada
 *   --ulang a,b    merekam ulang ucapan itu
 *   --batas N      berhenti pada biaya N rupiah (bawaan 20000)
 * Kunci dibaca dari .env.local dan tidak pernah dicetak.
 */
const RAW = 'data/suara', OUT = 'public/assets/suara', SONGS = 'public/assets/musik', LEDGER = `${RAW}/biaya.json`
const API = 'https://generativelanguage.googleapis.com/v1beta'
const run = promisify(execFile), args = process.argv.slice(2)
const value = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] }
const LIMIT = Number(value('--batas') ?? 20_000)
for (const dir of [RAW, OUT, SONGS]) mkdirSync(dir, { recursive: true })

const MUSIK: Record<string, string> = {
  santai: 'Instrumental only, no vocals. Warm, laid-back acoustic fingerpicked guitar with soft ukulele, light hand percussion and a mellow bass. Sunny college-campus morning in Bandung, Indonesia. Gentle and unobtrusive background music for a slice-of-life game, 92 BPM, steady loopable structure, no big drops, about 90 seconds.',
  malam: 'Instrumental only, no vocals. Quiet late-night lo-fi: soft electric piano, muted guitar, brushed drums, warm vinyl texture. Friends talking on a rooftop at night, tender and a little nostalgic. Background music for a slice-of-life game, 74 BPM, steady loopable structure, about 90 seconds.',
  wisuda: 'Instrumental only, no vocals. Joyful, moving graduation music: felt piano begins alone, then strings, acoustic guitar and light orchestral percussion build to a bright, proud and happy peak. Not sad. Major key, 100 BPM, about 100 seconds.',
  kredit: 'Instrumental only, no vocals. Happy Indonesian indie pop: jangly guitars, handclaps, bouncy bass, live drums and a whistled melody. Friends eating together after graduation, end credits of a feel-good film. Major key, 118 BPM, about 110 seconds with a clear ending.',
}

const spent = (): number => (existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')).rupiah : 0)
const pay = (rupiah: number) => writeFileSync(LEDGER, JSON.stringify({ rupiah: spent() + rupiah }))
/** Biaya permintaan yang sedang berjalan, supaya permintaan bersamaan tidak melewati batas. */
let promised = 0
function key(): string {
  process.loadEnvFile('.env.local')
  const k = process.env.GEMINI_API_KEY
  if (!k) throw new Error('GEMINI_API_KEY belum ada di .env.local')
  return k
}
class Habis extends Error {}
/** Tier 1 mengizinkan sepuluh permintaan per menit. */
const PACE = 6300
let free = 0
const turn = () => {
  const at = Math.max(Date.now(), free)
  free = at + PACE
  return new Promise((done) => setTimeout(done, at - Date.now()))
}
async function ask(path: string, body: object, cost: number): Promise<any> {
  if (spent() + promised + cost > LIMIT) throw new Habis(`berhenti di batas Rp${LIMIT}`)
  promised += cost
  try {
    for (let attempt = 1; ; attempt++) {
      await turn()
      const res = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'x-goog-api-key': key(), 'content-type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) return await res.json()
      const text = await res.text(), again = res.status === 429 || res.status >= 500
      if (!again || attempt > 5) throw new (res.status === 429 ? Habis : Error)(`${res.status} ${text.slice(0, 400)}`)
      free = Math.max(free, Date.now() + 1000 * Math.min(65, Number(/retry in (\d+)/.exec(text)?.[1] ?? 6 * attempt ** 2) + 1))
    }
  } finally { promised -= cost }
}
async function inOrder<T>(list: T[], work: (item: T) => Promise<void>) {
  const queue = [...list]
  let stop: Error | null = null
  await Promise.all([1, 2, 3].map(async () => {
    for (let item; !stop && (item = queue.shift()); ) try { await work(item) } catch (e) { if (e instanceof Habis) stop = e; else console.log('gagal:', (e as Error).message) }
  }))
  if (stop) console.log((stop as Error).message, `| sisa ${queue.length}`)
}
const seconds = async (file: string) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).stdout)
const volume = async (file: string, filter = 'anull') => {
  const { stderr } = await run('ffmpeg', ['-i', file, '-af', `${filter},volumedetect`, '-f', 'null', '-'])
  return { mean: Number(/mean_volume: (-?[\d.]+)/.exec(stderr)?.[1]), max: Number(/max_volume: (-?[\d.]+)/.exec(stderr)?.[1]) }
}

async function record(u: Ucapan) {
  const answer = await ask('interactions', {
    model: 'gemini-3.8-flash-tts',
    input: [{ type: 'user_input', content: [{ type: 'text', text: u.text, annotations: [{ type: 'speech_metadata', style: u.gaya }] }] }],
    response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: SUARA[u.pembaca].voice }] },
  }, biaya(durasi(u) * 1.3, new Date()))
  const audio = answer.steps?.flatMap((s: any) => (s.type === 'model_output' ? s.content : [])).filter((c: any) => c.type === 'audio').at(-1)
  if (!audio) throw new Error(`tanpa audio: ${u.text}`)
  const file = `${RAW}/${u.id}.wav`, data = Buffer.from(audio.data, 'base64')
  if (data.subarray(0, 4).toString() === 'RIFF') writeFileSync(file, data)
  else {
    writeFileSync(`${file}.pcm`, data)
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', `${file}.pcm`, file])
    rmSync(`${file}.pcm`)
  }
  pay(biaya(await seconds(file), new Date()))
}
/** Membuang hening di kedua ujung dan menyamakan kerasnya. */
const TRIM = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.12,areverse'
async function publish(u: Ucapan): Promise<number> {
  const raw = `${RAW}/${u.id}.wav`, out = `${OUT}/${u.id}.mp3`
  if (!existsSync(out)) {
    const { mean } = await volume(raw, TRIM)
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', `${TRIM},volume=${(-19 - mean).toFixed(1)}dB,alimiter=limit=0.89:level=0`, '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', out])
  }
  return seconds(out)
}

const all = semuaUcapan(), missing = all.filter((u) => !existsSync(`${RAW}/${u.id}.wav`))
console.log(`${all.length} ucapan, ${missing.length} belum ada, perkiraan sisanya Rp${Math.round(perkiraan(missing, new Date()))}; terpakai Rp${Math.round(spent())} dari batas Rp${LIMIT}`)
if (args.includes('--contoh')) {
  const pick = (Object.keys(SUARA) as Pembaca[]).map((p) => missing.filter((u) => u.pembaca === p && !/whisper|thinking/.test(u.gaya)).sort((a, b) => Math.abs(a.text.length - 70) - Math.abs(b.text.length - 70))[0])
  await inOrder(pick.filter(Boolean), record)
}
const redo = value('--ulang')?.split(',')
if (redo) await inOrder(all.filter((u) => redo.includes(u.id)), async (u) => { await record(u); rmSync(`${OUT}/${u.id}.mp3`, { force: true }) })
if (args.includes('--buat')) await inOrder(missing, record)
if (args.includes('--lagu')) await inOrder(Object.entries(MUSIK).filter(([name]) => !existsSync(`${RAW}/${name}.mp3`)), async ([name, prompt]) => {
  const answer = await ask('models/lyria-3.5:generateContent', { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO', 'TEXT'] } }, LAGU)
  const part = answer.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)
  if (!part) throw new Error(`lagu ${name} ditolak: ${JSON.stringify(answer).slice(0, 300)}`)
  writeFileSync(`${RAW}/${name}.mp3`, Buffer.from(part.inlineData.data, 'base64'))
  pay(LAGU)
  console.log('lagu', name, part.inlineData.mimeType, (await seconds(`${RAW}/${name}.mp3`)).toFixed(1), 'detik')
})

/** [mulai, lama] dalam detik; yang tidak disebut dipakai utuh. Lagu yang terpotong dipudarkan. */
const CUT: Record<string, [number, number]> = {}
for (const name of Object.keys(MUSIK)) {
  const raw = `${RAW}/${name}.mp3`
  if (!existsSync(raw)) continue
  const [from, long] = CUT[name] ?? [0, await seconds(raw)], input = ['-ss', `${from}`, '-t', `${long}`, '-i', raw]
  const { stderr } = await run('ffmpeg', [...input, '-af', 'volumedetect', '-f', 'null', '-']), mean = Number(/mean_volume: (-?[\d.]+)/.exec(stderr)![1])
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...input, '-af', `volume=${(-20 - mean).toFixed(1)}dB,alimiter=limit=0.89:level=0,afade=t=in:d=0.3,afade=t=out:st=${(long - 3).toFixed(2)}:d=3`, '-c:a', 'libopus', '-b:a', '96k', '-map_metadata', '-1', `${SONGS}/${name}.ogg`])
}

// Yang sudah direkam disiapkan untuk game; rekaman yang barisnya sudah berubah dibuang dari sana.
const ready = all.filter((u) => existsSync(`${RAW}/${u.id}.wav`)), known = new Set(ready.map((u) => `${u.id}.mp3`)), list: Record<string, number> = {}
for (const file of readdirSync(OUT)) if (file.endsWith('.mp3') && !known.has(file)) rmSync(`${OUT}/${file}`)
for (let i = 0; i < ready.length; i += 6) await Promise.all(ready.slice(i, i + 6).map(async (u) => { list[u.id] = Number((await publish(u)).toFixed(2)) }))
if (ready.length) writeFileSync(`${OUT}/daftar.json`, JSON.stringify(Object.fromEntries(Object.entries(list).sort())))
const odd = ready.map((u) => ({ u, rate: u.text.length / list[u.id] })).filter(({ u, rate }) => rate > 24 || rate < (u.text.length < 25 ? 4 : 7))
for (const { u, rate } of odd) console.log(`aneh: ${u.id} ${rate.toFixed(1)} huruf/detik, ${list[u.id]} dtk, ${u.pembaca}: ${u.text}`)
console.log(`siap ${ready.length}/${all.length}, ${(Object.values(list).reduce((a, b) => a + b, 0) / 60).toFixed(1)} menit; terpakai Rp${Math.round(spent())}`)
