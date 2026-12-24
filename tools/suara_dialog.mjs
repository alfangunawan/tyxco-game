/*
 * Suara dialog Titip Absen lewat Google AI Studio (Gemini TTS). Tanpa pilihan, hanya menghitung jumlah dan perkiraan biaya.
 *   node tools/suara_dialog.mjs                  hitung saja, tidak menghubungi siapa pun
 *   node tools/suara_dialog.mjs --mulai          tanya kunci di terminal, rekam contoh, lalu tanya sebelum merekam sisanya
 *   node tools/suara_dialog.mjs --contoh         satu kalimat untuk tiap tokoh
 *   node tools/suara_dialog.mjs --buat           semua ucapan yang belum ada
 *   node tools/suara_dialog.mjs --ulang a1b2c3d4 merekam ulang ucapan itu
 *   --batas N    berhenti pada biaya N rupiah (bawaan 10000)
 *   --periksa F  mencocokkan daftar dengan catatan permainan (CATAT=1)
 *   --ke DIR     folder hasil (bawaan game/aset/dialog)
 * Kunci dibaca dari GEMINI_API_KEY atau .env.local; --mulai menanyakannya bila belum ada. Kunci yang diketik tidak ditampilkan dan tidak disimpan.
 * Nama berkas adalah FNV-1a dari "tokoh|teks", sama seperti Suara::dialog. Kalimat yang diubah otomatis dianggap belum ada.
 */
import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { promisify } from 'node:util'

const run = promisify(execFile), args = process.argv.slice(2)
const nilai = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1] }
const RAW = 'data/dialog', OUT = nilai('--ke') ?? 'game/aset/dialog', LEDGER = `${RAW}/biaya.json`
const API = 'https://generativelanguage.googleapis.com/v1beta/interactions', MODEL = 'gemini-3.8-flash-tts'
const BATAS = Number(nilai('--batas') ?? 10_000), RUPIAH = 18_400
/** Dolar per sejuta token audio, 25 token per detik. Harga perkenalan berakhir di akhir 2026. */
const tarif = () => (new Date() < new Date('2027-01-01T00:00:00Z') ? 9 : 18)
const biaya = (detik) => (detik * 25 * tarif() * RUPIAH) / 1e6
const durasi = (u) => u.teks.length / 14.5 + 0.4

const DEKAT = 'aecho=0.8:0.5:22|37:0.18|0.10', LORONG = 'aecho=0.8:0.7:60|113|190:0.35|0.25|0.16'
/** Suara, gaya, dan olahan tiap tokoh. */
const TOKOH = {
  Raka: { voice: 'Enceladus', gaya: 'Indonesian college student in his early twenties, low and close to the microphone, tired, quiet, almost talking to himself, casual Bandung Indonesian, unhurried' },
  Naya: { voice: 'Leda', gaya: 'young Indonesian woman, frightened but trying to stay calm, hushed, quick breaths, casual Indonesian', olah: DEKAT },
  Seruni: { voice: 'Achernar', gaya: 'soft young Indonesian woman, slow, empty and sorrowful, half whispered, unsettling', olah: `asetrate=24000*0.94,aresample=48000,${LORONG}` },
  '???': { voice: 'Algenib', gaya: 'very low, calm, patient whisper in Indonesian, no emotion, unsettling', olah: `asetrate=24000*0.84,aresample=48000,${LORONG}` },
  'Suara di pintu': { voice: 'Enceladus', gaya: 'someone speaking softly through a closed door in Indonesian, friendly in a way that feels wrong, slow', olah: `asetrate=24000*0.95,aresample=48000,lowpass=f=1500,${DEKAT}` },
  'Di belakangmu': { voice: 'Algenib', gaya: 'whispering right behind the listener in Indonesian, slow, breathy, cold', olah: `asetrate=24000*0.88,aresample=48000,${DEKAT}` },
  'Mang Asep': { voice: 'Umbriel', gaya: 'easy-going Sundanese food stall owner in his fifties, warm, a little uneasy, Indonesian with a Sundanese accent' },
  'Bu Danis': { voice: 'Sulafat', gaya: 'warm motherly Indonesian food stall owner who is hiding a worry' },
  Dika: { voice: 'Zephyr', gaya: 'seven-year-old Indonesian boy, innocent and matter-of-fact, light high voice', olah: 'asetrate=24000*1.12,aresample=48000,atempo=0.93' },
  'Pak Udin': { voice: 'Gacrux', gaya: 'old Indonesian night guard, hoarse, slow, wary' },
  'Bu Euis': { voice: 'Vindemiatrix', gaya: 'polite elderly Sundanese boarding house owner, nervous, low voice' },
  'Cak Rohman': { voice: 'Charon', gaya: 'Madurese satay seller, brisk and friendly, Indonesian with an East Java accent' },
  'Pak Kumis': { voice: 'Alnilam', gaya: 'gruff but friendly Indonesian meatball seller' },
  'Mang Oji': { voice: 'Achird', gaya: 'cheerful Sundanese martabak seller, Indonesian with a Sundanese accent' },
  'Mang Ujang': { voice: 'Zubenelgenubi', gaya: 'casual Sundanese fried snack seller, Indonesian with a Sundanese accent' },
}
const LAIN = { L: { voice: 'Rasalgethi', gaya: 'ordinary Indonesian man at a street stall at night, casual' }, P: { voice: 'Callirrhoe', gaya: 'ordinary Indonesian woman at a street stall at night, casual' } }
const pembaca = (s) => TOKOH[s] ?? (/^(Bu|Teh|Mbak|Ceu)\b/.test(s) ? LAIN.P : LAIN.L)

const id = (siapa, teks) => { let h = 2166136261; for (const c of Buffer.from(`${siapa}|${teks}`)) h = Math.imul(h ^ c, 16777619) >>> 0; return h.toString(16).padStart(8, '0') }

/** Memecah sumber C++ menjadi string dan tanda, tanpa komentar. */
function pecah(src) {
  const out = []
  for (let i = 0; i < src.length; ) {
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue }
    if (src.startsWith('/*', i)) { i = src.indexOf('*/', i) + 2; continue }
    if (src[i] === "'") { i += src[i + 1] === '\\' ? 4 : 3; continue }
    if (src[i] === '"') {
      let j = i + 1; while (src[j] !== '"') j += src[j] === '\\' ? 2 : 1
      const s = src.slice(i + 1, j).replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c)), lalu = out.at(-1)
      if (lalu?.s !== undefined) lalu.s += s; else out.push({ s })
      i = j + 1; continue
    }
    const kata = /^\w+/.exec(src.slice(i, i + 80))?.[0]
    if (kata) { out.push({ k: kata }); i += kata.length; continue }
    if (!/\s/.test(src[i])) { const dua = src.slice(i, i + 2), t = ['==', '!=', '->', '::'].includes(dua) ? dua : src[i]; out.push({ k: t }); i += t.length; continue }
    i++
  }
  return out
}
const BUKA = '([{', TUTUP = ')]}'
/** Akhir kelompok yang dibuka di i. */
const akhir = (t, i) => { for (let d = 0; i < t.length; i++) { if (t[i].k && BUKA.includes(t[i].k)) d++; else if (t[i].k && TUTUP.includes(t[i].k) && --d === 0) return i } return t.length }
/** Memisahkan isi kelompok pada koma terluar. */
function bagian(t, i) {
  const e = akhir(t, i), out = [[]]
  for (let j = i + 1; j < e; j++) {
    if (t[j].k === ',') { out.push([]); continue }
    if (t[j].k && BUKA.includes(t[j].k)) { const q = akhir(t, j); out.at(-1).push(...t.slice(j, q + 1)); j = q } else out.at(-1).push(t[j])
  }
  return out
}
/** String yang benar-benar bisa terucap dari satu ungkapan, termasuk kedua cabang pilihan. */
const kalimat = (u) => u.flatMap((x, i) => (x.s !== undefined && !['==', '!=', '('].includes(u[i - 1]?.k) && !['==', '!='].includes(u[i + 1]?.k) ? [x.s] : []))

function semua() {
  const hasil = new Map(), rakitan = []
  let asal = ''
  const tambah = (siapa, teks) => { const k = id(siapa, teks); if (/\p{L}/u.test(teks) && !hasil.has(k)) hasil.set(k, { id: k, siapa, teks, f: asal }) }
  for (const f of ['native/src/cerita.cpp', 'native/src/bab2.cpp']) {
    asal = f; const t = pecah(readFileSync(f, 'utf8'))
    t.forEach((x, i) => {
      if (x.k === '{' && t[i + 1]?.s !== undefined && t[i + 2]?.k === ',') {
        const b = bagian(t, i)
        if (b.length === 3 && /^[A-Z?][^_(]*$/.test(t[i + 1].s) && !b[1].some((y) => y.k === '{')) { // { siapa, teks, lalu }
          if (b[1].some((y) => y.k === '+')) rakitan.push(`${f}: ${t[i + 1].s}`)
          kalimat(b[1]).forEach((s) => tambah(t[i + 1].s, s))
        }
        if (b.length === 7 && b.slice(0, 5).every((y) => y.length === 1 && y[0].s !== undefined)) { tambah('Raka', b[3][0].s); tambah(b[2][0].s, b[4][0].s) } // JUAL
        if (b.length === 8 && [0, 4, 5, 6].every((n) => b[n].length === 1 && b[n][0].s !== undefined)) tambah('Raka', b[6][0].s) // bukti foto
      }
      if (x.k === 'dialog' && t[i + 1]?.k === '(' && t[i + 2]?.s !== undefined && t[i + 4]?.s !== undefined) tambah(t[i + 2].s, t[i + 4].s)
      if (['pikir', 'T', 'P'].includes(x.k) && t[i + 1]?.k === '(') {
        for (const a of bagian(t, i + 1)) if (a[0]?.k === '{') for (const b of bagian(a, 0)) kalimat(b).forEach((s) => tambah('Raka', s))
      }
    })
  }
  tambah('Raka', 'Uangku nggak cukup.'); tambah('Raka', 'Satu lagi.')
  return { daftar: [...hasil.values()], rakitan }
}

const terpakai = () => (existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')).rupiah : 0)
const bayar = (rp) => writeFileSync(LEDGER, JSON.stringify({ rupiah: terpakai() + rp }))
function kunci() {
  if (!process.env.GEMINI_API_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local')
  const k = process.env.GEMINI_API_KEY
  if (!k) { console.error('Kunci belum ada. Jalankan dengan --mulai, atau tulis GEMINI_API_KEY di .env.local'); process.exit(1) }
  return k
}
class Habis extends Error {}
/** Jatah harian yang habis: kapan boleh mencoba lagi. Undefined bila hanya batas per menit. */
function harian(teks) {
  const m = /retry in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i.exec(teks), detik = m ? (m[1] ?? 0) * 3600 + (m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
  if (detik < 300 && !/per day/i.test(teks)) return
  return detik ? `Coba lagi ${new Date(Date.now() + detik * 1000 + 60_000).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Coba lagi besok.'
}
const JEDA = Number(process.env.JEDA ?? 6300) // sepuluh permintaan per menit
let bebas = 0, janji = 0
const giliran = () => { const at = Math.max(Date.now(), bebas); bebas = at + JEDA; return new Promise((ok) => setTimeout(ok, at - Date.now())) }

async function minta(u) {
  const p = pembaca(u.siapa), cost = biaya(durasi(u) * 1.3)
  if (terpakai() + janji + cost > BATAS) throw new Habis(`berhenti di batas Rp${BATAS}`)
  janji += cost
  try {
    for (let coba = 1; ; coba++) {
      await giliran()
      const res = await fetch(API, {
        method: 'POST', headers: { 'x-goog-api-key': kunci(), 'content-type': 'application/json' },
        body: JSON.stringify({
          model: MODEL, input: [{ type: 'user_input', content: [{ type: 'text', text: u.teks, annotations: [{ type: 'speech_metadata', style: p.gaya }] }] }],
          response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: p.voice }] },
        }),
      })
      if (res.ok) {
        const a = (await res.json()).steps?.flatMap((s) => s.content ?? []).filter((c) => c.type === 'audio').at(-1)
        if (!a) throw new Error('jawaban tanpa audio')
        return Buffer.from(a.data, 'base64')
      }
      const teks = await res.text(), besok = res.status === 429 ? harian(teks) : undefined, lagi = !besok && (res.status === 429 || res.status >= 500)
      if (besok) throw new Habis(`jatah harian Google habis. ${besok} Yang sudah jadi aman dan tidak direkam ulang.`)
      if (!lagi || coba > 5) {
        const pesan = `${res.status} ${teks.replaceAll(kunci(), '***').slice(0, 300)}`, tolak = [401, 403].includes(res.status) || /API key/i.test(teks)
        throw new (res.status === 429 || tolak ? Habis : Error)(tolak ? `kunci ditolak Google: ${pesan}` : res.status === 429 ? `jatah Google habis, jalankan lagi nanti: ${pesan}` : pesan)
      }
      bebas = Math.max(bebas, Date.now() + 1000 * Math.min(65, Number(/retry in (\d+)/.exec(teks)?.[1] ?? 6 * coba ** 2) + 1))
    }
  } finally { janji -= cost }
}
async function rekam(u) {
  const wav = `${RAW}/${u.id}.wav`, isi = await minta(u)
  writeFileSync(wav, isi); bayar(biaya(isi.length / 48000))
  const olah = ['silenceremove=start_periods=1:start_threshold=-48dB', pembaca(u.siapa).olah, 'loudnorm=I=-18:TP=-2:LRA=9', 'aresample=44100'].filter(Boolean).join(',')
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', olah, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', `${OUT}/${u.id}.ogg`])
}

const { daftar, rakitan } = semua(), ada = (u) => existsSync(`${OUT}/${u.id}.ogg`)
const belum = daftar.filter((u) => !ada(u)), detik = belum.reduce((n, u) => n + durasi(u), 0)
const per = {}; for (const u of daftar) per[u.siapa] = (per[u.siapa] ?? 0) + 1
console.log(`${daftar.length} ucapan, ${belum.length} belum ada, sekitar ${Math.round(detik)} detik, paling banyak Rp${Math.ceil(biaya(detik * 1.3))} (tier gratis: Rp0), terpakai Rp${Math.ceil(terpakai())}`)
if (!args.length) { console.log(Object.entries(per).map(([a, b]) => `${a} ${b}`).join(', ')); if (rakitan.length) console.log('dirakit saat main, tidak direkam:', rakitan.join('; ')) }
if (nilai('--periksa')) {
  const tahu = new Set(daftar.map((u) => u.id)), kurang = new Set()
  for (const b of readFileSync(nilai('--periksa'), 'utf8').split(/\r?\n/)) { const m = /\[dialog\] (?:ada|belum) ([0-9a-f]{8}) (.+\|.+)$/.exec(b); if (m && !tahu.has(m[1])) kurang.add(`${m[1]} ${m[2]}`) }
  console.log(`tidak ada di daftar: ${kurang.size}`); for (const k of kurang) console.log(' ', k)
}
async function kerjakan(kerja) {
  kunci(); for (const d of [RAW, OUT]) mkdirSync(d, { recursive: true })
  const antre = [...kerja], n = kerja.length; let henti = null, jadi = 0, usai = 0
  await Promise.all([1, 2, 3].map(async () => {
    for (let u; !henti && (u = antre.shift()); ) {
      try { await rekam(u); jadi++ } catch (e) { if (e instanceof Habis) henti = e; else console.log(`\ngagal ${u.id}: ${e.message}`) }
      process.stdout.write(`\r${++usai}/${n} `)
    }
  }))
  console.log(`\n${jadi} dari ${n} jadi, terpakai Rp${Math.ceil(terpakai())}${henti ? `\nBerhenti: ${henti.message}` : ''}`)
  return !henti
}
/** Tokoh yang kemunculannya kejutan. Contohnya tidak diperdengarkan. */
const KEJUTAN = ['Naya', 'Seruni', '???', 'Suara di pintu', 'Di belakangmu'], CONTOH = `${RAW}/contoh`
const satu = (list) => Object.keys(per).map((s) => { const q = list.filter((u) => u.siapa === s); return q.find((u) => u.teks.length > 30) ?? q[0] }).filter(Boolean)
async function mulai() {
  let diam = false
  const layar = new Writable({ write: (c, e, ok) => { if (!diam) process.stdout.write(c, e); ok() } })
  const rl = createInterface({ input: process.stdin, output: layar, terminal: process.stdin.isTTY }), baris = rl[Symbol.asyncIterator]()
  let batal = 0 // menyalin teks dengan Ctrl+C tidak boleh menghentikan rekaman
  rl.on('SIGINT', () => { if (Date.now() - batal < 3000) { console.log('\ndibatalkan'); process.exit(1) } batal = Date.now(); console.log('\nTekan Ctrl+C sekali lagi untuk berhenti.') })
  const tanya = async (q, rahasia) => { process.stdout.write(q); diam = !!rahasia; const { value } = await baris.next(); diam = false; if (rahasia) console.log(); return (value ?? '').trim() }
  if (!process.env.GEMINI_API_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local')
  if (!process.env.GEMINI_API_KEY) {
    const k = await tanya('Tempel kunci API Gemini lalu Enter (tidak akan terlihat): ', true)
    if (!/^[\w.-]{20,}$/.test(k)) { console.log('Itu bukan bentuk kunci API. Jalankan lagi.'); rl.close(); return }
    process.env.GEMINI_API_KEY = k
  }
  const c = satu(daftar.filter((u) => u.f.includes('cerita'))).filter((u) => !KEJUTAN.includes(u.siapa)), kurang = c.filter((u) => !ada(u))
  if (kurang.length) console.log(`Merekam ${kurang.length} contoh suara...`)
  if (kurang.length && !(await kerjakan(kurang))) { rl.close(); return }
  mkdirSync(CONTOH, { recursive: true })
  for (const u of c) if (ada(u)) copyFileSync(`${OUT}/${u.id}.ogg`, `${CONTOH}/${u.siapa.replace(/[^\w ]/g, '')}.ogg`)
  console.log(`Contoh tiap tokoh ada di ${process.cwd()}\\${CONTOH.replaceAll('/', '\\')}. Putar dulu.`)
  const sisa = daftar.filter((u) => !ada(u))
  if (!sisa.length) console.log('Semua suara sudah lengkap.')
  else if (/^y/i.test(await tanya(`Rekam ${sisa.length} sisanya? Sekitar ${Math.ceil((sisa.length * JEDA) / 60000)} menit, paling banyak Rp${Math.ceil(biaya(sisa.reduce((n, u) => n + durasi(u), 0) * 1.3))} (y/t): `))) {
    if (await kerjakan(sisa)) console.log('Selesai. Langsung main lewat Main.bat.')
  } else console.log('Berhenti di contoh. Jalankan lagi kapan saja, yang sudah jadi tidak direkam ulang.')
  rl.close()
}
if (args.includes('--mulai')) await mulai()
let kerja = []
if (args.includes('--contoh')) kerja = satu(belum)
if (args.includes('--buat')) kerja = belum
if (nilai('--ulang')) kerja = daftar.filter((u) => nilai('--ulang').split(',').includes(u.id))
if (kerja.length) await kerjakan(kerja)
