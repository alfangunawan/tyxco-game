/*
 * Suara tokoh Titip Absen lewat ElevenLabs (Eleven v4). Tanpa pilihan, hanya menghitung jumlah kalimat dan hurufnya.
 *   node tools/suara_dialog.mjs                  hitung saja, tidak menghubungi siapa pun
 *   node tools/suara_dialog.mjs --calon          mengambil daftar dan cuplikan suara Indonesia ke data/dialog/calon, tanpa memakai kredit
 *   node tools/suara_dialog.mjs --contoh         merekam kalimat di data/dialog/contoh/daftar.json ke data/dialog/contoh/eleven, game tidak disentuh
 *   node tools/suara_dialog.mjs --mulai          merekam semua yang belum ada
 *   node tools/suara_dialog.mjs --ulang a1b2c3d4 merekam ulang kalimat itu
 *   node tools/suara_dialog.mjs --olah           mengolah lagi dari rekaman mentah di data/dialog, tidak menghubungi siapa pun
 *   --batas N    berhenti setelah N huruf terkirim (bawaan 1,6 kali yang diperlukan)
 *   --periksa F  mencocokkan daftar dengan catatan permainan (CATAT=1)
 *   --hanya X    hanya tokoh atau berkas naskah yang cocok, misalnya --hanya "Naya|bab1"
 *   --ke DIR     folder hasil (bawaan game/aset/dialog), --mentah DIR folder rekaman mentah (bawaan data/dialog)
 * Tiap kalimat satu permintaan, lalu tools/potong_suara.py memeriksanya memakai faster-whisper di komputer ini; yang salah baca direkam ulang.
 * Perlu PY_WHISPER (python yang punya faster-whisper) dan MODEL_WHISPER (folder modelnya) di .env.local; tanpa itu bacaan tidak diperiksa.
 * Kunci dibaca dari ELEVENLABS_API_KEY atau .env.local; bila tidak ada, ditanyakan di terminal, tidak ditampilkan, dan tidak disimpan.
 * Suara tiap tokoh ada di tools/suara_tokoh.json, arahan emosi tiap kalimat di tools/suara_rasa.json.
 * Nama berkas adalah FNV-1a dari "tokoh|teks", sama seperti Suara::dialog. Kalimat yang diubah otomatis dianggap belum ada.
 */
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { freemem } from 'node:os'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { promisify } from 'node:util'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
let kunci = process.env.ELEVENLABS_API_KEY ?? ''; delete process.env.ELEVENLABS_API_KEY // supaya tidak terbawa ke program lain
const run = promisify(execFile), args = process.argv.slice(2), CONTOH = args.includes('--contoh')
const nilai = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1] }
const CALON = args.includes('--calon') ? nilai('--ke') ?? 'data/dialog/calon' : ''
const baca = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d)
const RAW = nilai('--mentah') ?? (CONTOH ? 'data/dialog/contoh/eleven/mentah' : 'data/dialog'), OUT = nilai('--ke') ?? (CONTOH ? 'data/dialog/contoh/eleven' : 'game/aset/dialog'), LEDGER = `${RAW}/huruf.json`, BORONG = `${RAW}/borong`
const API = process.env.ELEVEN_API ?? 'https://api.elevenlabs.io', MODEL = 'eleven_v4', LAJU = 24000
const SUARA = baca('tools/suara_tokoh.json', {}), RASA = baca('tools/suara_rasa.json', {})
let batas = Number(nilai('--batas') ?? 0)

const LORONG = 'aecho=0.8:0.7:60|113|190:0.35|0.25|0.16', TELEPON = 'highpass=f=320,lowpass=f=3300,acompressor=threshold=-22dB:ratio=4:makeup=2'
/** Arahan umum dan olahan tiap tokoh. `sama` berarti memakai suara tokoh lain. */
const TOKOH = {
  Aku: { rasa: '[quiet, tired]' },
  Alfan: { sama: 'Aku', rasa: '[weak, slow, sincere]' },
  '???': { sama: 'Aku', rasa: '[strained whisper]', olah: `asetrate=${LAJU}*0.8,aresample=48000,${LORONG}` },
  Ario: { rasa: '[casual]' },
  Zharif: { rasa: '[casual, warm]' },
  Fadhlan: { rasa: '[weak, feverish]' },
  Alifio: { rasa: '[nervous, low voice]' },
  Naya: { rasa: '[hushed, scared]' },
  'Bu Danis': { rasa: '[warm, motherly]' },
  Ibu: { rasa: '[gentle, worried]', olah: TELEPON },
  'Bapak Ario': { rasa: '[slow, gentle]', olah: TELEPON },
  'Pak Udin': { rasa: '[low, wary]' },
  'Mas Jono': { rasa: '[casual, busy]' },
  'Mang Asep': { rasa: '[friendly, uneasy]' },
  'Kang Asgar': { rasa: '[flat, unhurried]' },
  'Bu Euis': { rasa: '[polite, nervous]' },
  Dika: { rasa: '[innocent, childlike]', olah: `asetrate=${LAJU}*1.12,aresample=48000,atempo=0.93` },
}
/** Pedagang yang hanya punya satu kalimat, dan baris yang dinyanyikan. */
const LAIN = { L: ['L1', 'L2', 'L3'], P: ['P1', 'P2'] }, NYANYI = '[softly singing a slow lullaby]'
const pembaca = (u) => {
  const t = TOKOH[u.siapa]; if (t) return { suara: t.sama ?? u.siapa, olah: t.olah, rasa: RASA[u.id] ?? (u.teks.startsWith('~') ? NYANYI : t.rasa) }
  const v = /^(Bu|Teh|Mbak|Ceu|Apoteker)\b/.test(u.siapa) ? LAIN.P : LAIN.L; return { suara: v[u.siapa.length % v.length], rasa: RASA[u.id] ?? '[casual, friendly]' }
}
const ANGKA = 'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas'.split(' ')
const eja = (n) => (n < 12 ? ANGKA[n] : n < 20 ? `${ANGKA[n - 10]} belas` : n < 100 ? `${ANGKA[Math.floor(n / 10)]} puluh${n % 10 ? ` ${ANGKA[n % 10]}` : ''}` : n < 200 ? `seratus${n > 100 ? ` ${eja(n - 100)}` : ''}` : n < 1000 ? `${ANGKA[Math.floor(n / 100)]} ratus${n % 100 ? ` ${eja(n % 100)}` : ''}` : n < 2000 ? `seribu${n > 1000 ? ` ${eja(n - 1000)}` : ''}` : `${eja(Math.floor(n / 1000))} ribu${n % 1000 ? ` ${eja(n % 1000)}` : ''}`)
/** Teks seperti yang dibaca orang: angka, jam, dan singkatan ditulis lengkap. */
const lisan = (t) => t.replaceAll('~', '').replace(/\b(\d\d)\.(\d\d)\b(?!\d)/g, (_, a, b) => `${a > 19 ? [...a].map((c) => ANGKA[c]).join(' ') : eja(+a)} ${b < 10 ? `nol ${ANGKA[+b]}` : eja(+b)}`).replace(/\b(\d{1,3})\.(\d{3})\b/g, (_, a, b) => eja(+(a + b))).replace(/(\d),(\d)/g, '$1 koma $2').replace(/\d+/g, (n) => eja(+n))
  .replace(/\blt\./g, 'lantai').replace(/\bHP\b-?/g, 'hape').replace(/\bKTM\b/g, 'ka te em').replace(/\bIGD\b/g, 'i ge de').replace(/\b[A-Z]{3,}\b/g, (k) => k[0] + k.slice(1).toLowerCase()).replace(/\s+/g, ' ').trim()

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

/** Sumber yang memuat naskah. Uji dan alat pembangun dunia tidak bersuara. */
const NASKAH = readdirSync('native/src').filter((f) => /^(cerita|tugas|kertas|ponsel|daftar|pelaku|masuk|periksa|bab\d\w*)\.cpp$/.test(f)).sort((a, b) => Number(/\d/.exec(a) ?? 0) - Number(/\d/.exec(b) ?? 0) || (a < b ? -1 : 1)).map((f) => `native/src/${f}`)
const TEMAN = ['Ario', 'Zharif', 'Fadhlan', 'Alifio']
function semua() {
  const hasil = new Map(), rakitan = new Set()
  for (const f of NASKAH) {
    const t = pecah(readFileSync(f, 'utf8')), larik = [], beri = [], isi = new Map()
    const tambah = (siapa, teks) => { const k = id(siapa, teks); if (/\p{L}/u.test(teks) && !/^[a-z0-9_]+$|^Panggilan masuk$/.test(teks) && !TOKOH[teks] && /^[A-Z?]/.test(siapa) && !hasil.has(k)) hasil.set(k, { id: k, siapa, teks, f }) }
    /** Akhir ungkapan yang mulai di i: koma, titik koma, atau penutup terluar. */
    const ujung = (i) => { for (; i < t.length && ![',', ';'].includes(t[i].k) && !(t[i].k && TUTUP.includes(t[i].k)); i++) if (t[i].k && BUKA.includes(t[i].k)) i = akhir(t, i); return i }
    t.forEach((x, i) => {
      if (!x.k || !/^\w/.test(x.k)) return
      const kurung = t[i + 1]?.k === '[' ? akhir(t, i + 1) : 0
      if (kurung && t[kurung + 1]?.k === '=' && t[kurung + 2]?.k === '{') larik.push({ i, n: x.k, isi: bagian(t, kurung + 2).map((b) => kalimat(b)[0] ?? '') })
      if (t[i + 1]?.k === '=') beri.push({ i, n: x.k, u: t.slice(i + 2, ujung(i + 2)) })
      if (t[i - 1]?.k === 'string' && t[i + 1]?.k === '(') { let j = akhir(t, i + 1) + 1; if (t[j]?.k === 'const') j++; if (t[j]?.k === '{') isi.set(x.k, t.slice(j, akhir(t, j))) }
    })
    const lalu = (d, n, i) => d.filter((y) => y.n === n && y.i < i).at(-1)
    /** Cabang ungkapan bersyarat yang berlaku bila variabel `v` bernilai `nama`. Cabang yang tidak bisa dipastikan dipakai semua. */
    const cabang = (u, v, nama) => {
      const q = u.findIndex((y) => y.k === '?'); if (q < 0) return [u]
      let d = 0, e = q + 1; for (; e < u.length; e++) { if (u[e].k === '?') d++; else if (u[e].k === ':' && d-- === 0) break }
      const a = cabang(u.slice(q + 1, e), v, nama), b = cabang(u.slice(e + 1), v, nama)
      return v && q === 3 && u[0].k === v && u[2].s !== undefined ? ((u[1].k === '==') === (u[2].s === nama) ? a : b) : [...a, ...b]
    }
    /** Semua kalimat yang mungkin keluar dari ungkapan `u` bila diucapkan `nama` yang tersimpan di variabel `v`. */
    const ujar = (u, i, v, nama, dalam = 0) => cabang(u, v, nama).flatMap((c) => {
      if (c.length === 1 && c[0].s !== undefined) return [c[0].s]
      if (c.some((y) => y.k === '+')) { // dirakit dengan nama teman
        const teks = c.filter((y) => y.s !== undefined), nama4 = c[0].k === v && v ? [nama] : TEMAN, depan = c[0].s === undefined && c[0].k !== 'std'
        return nama4.map((n) => (depan ? n : '') + teks.map((y) => y.s).join(depan ? '' : n) + (!depan && teks.length === 1 ? n : ''))
      }
      if (c[0]?.k && c[1]?.k === '[') { const l = lalu(larik, c[0].k, i); if (l) return l.isi }
      if (c[0]?.k && c[1]?.k === '(' && isi.has(c[0].k) && dalam < 3) { const b = isi.get(c[0].k), g = b.findIndex((y, j) => y.k === '=' && b[j + 1]?.k === '{'); return g > 0 ? bagian(b, g + 1).flatMap(kalimat) : kalimat(b) }
      if (c.length === 1 && c[0].k && dalam < 3) { const b = lalu(beri, c[0].k, i); if (b) return ujar(b.u, b.i, v, nama, dalam + 1) }
      const k = kalimat(c); if (!k.length && c.some((y) => /^[a-z]/.test(y.k ?? ''))) rakitan.add(`${f}: ${nama} ${c.map((y) => y.s ?? y.k).join(' ')}`)
      return k
    })
    /** Siapa saja yang mungkin menjadi pembicara dalam ungkapan `u`. */
    const siapa = (u, i, dalam = 0) => {
      if (u.length === 1 && u[0].s !== undefined) return [u[0].s]
      const k = kalimat(u).filter((s) => TOKOH[s]); if (k.length) return k
      if (u.length === 1 && u[0].k) { // semua nilai yang pernah diberikan ke variabel itu tak jauh di atasnya
        const l = u[0].k, q = beri.filter((y) => y.n === l && y.i < i && i - y.i < 700 && dalam < 3).flatMap((b) => (b.u[1]?.k === '[' ? lalu(larik, b.u[0].k, b.i)?.isi ?? [] : siapa(b.u, b.i, dalam + 1)))
        if (q.length) return [...new Set(q)].filter((s) => TOKOH[s])
      }
      return isi.has(u[0]?.k) ? TEMAN : []
    }
    t.forEach((x, i) => {
      if (x.k === '{') {
        const b = bagian(t, i), larikB = b.length >= 2 && b[0][1]?.k === '[' && b[1][1]?.k === '['
        if (larikB && lalu(larik, b[0][0].k, i)?.isi.some((s) => TOKOH[s]) && lalu(larik, b[1][0].k, i)) lalu(larik, b[1][0].k, i).isi.forEach((s, j) => tambah(lalu(larik, b[0][0].k, i).isi[j], s)) // { NAMA[i], KATA[i] }
        else if (b.length === 7 && b.slice(0, 5).every((y) => y.length === 1 && y[0].s !== undefined)) { tambah('Aku', b[3][0].s); tambah(b[2][0].s, b[4][0].s) } // JUAL
        else if ([7, 8].includes(b.length) && b[0].length === 1 && b[0][0].s !== undefined && b[6].length === 1 && b[6][0].s !== undefined && kalimat(b[4]).length && kalimat(b[5]).length) tambah('Aku', b[6][0].s) // Janggal
        else if ([2, 3].includes(b.length) && b[0].length && b[0][0].s === undefined && !(b[0].length > 1 && b[0][1].k === ':') && !b[1].some((y) => y.k === '{')) { // { variabel, teks, lalu }
          const v = b[0].length === 1 ? b[0][0].k : null; for (const s of siapa(b[0], i)) ujar(b[1], i, v, s).forEach((k) => tambah(s, k))
        }
      }
      if (TOKOH[x.s] && t[i + 1]?.k === ',' && ['{', '(', ','].includes(t[i - 1]?.k) && !(t[i - 2]?.s !== undefined && t[i + 5]?.k === ',')) ujar(t.slice(i + 2, ujung(i + 2)), i, null, x.s).forEach((k) => tambah(x.s, k)) // { siapa, teks, lalu } dan ucap(siapa, teks)
      if (['pikir', 'T', 'P', 'periksa', 'tambah'].includes(x.k) && t[i + 1]?.k === '(') for (const a of bagian(t, i + 1)) if (a[0]?.k === '{') for (const b of bagian(a, 0)) if (b.length) ujar(b, i, null, 'Aku').forEach((k) => tambah('Aku', k))
      if (x.k === 'gagal' && t[i + 1]?.k === '(') kalimat(bagian(t, i + 1)[0]).forEach((k) => tambah('Aku', k))
    })
  }
  return { daftar: [...hasil.values()], rakitan: [...rakitan] }
}

const naskah = (u) => `${pembaca(u).rasa} ${lisan(u.teks)}`
const terpakai = () => baca(LEDGER, { huruf: 0 }).huruf
const jeda = (d) => new Promise((ok) => setTimeout(ok, d * Number(process.env.JEDA ?? 1000)))
class Habis extends Error {}
/** Satu permintaan ke ElevenLabs. Yang sementara dicoba lagi, yang tidak ada gunanya diulang menjadi Habis. */
async function api(jalur, isi) {
  for (let coba = 1; ; coba++) {
    let res, teks
    try {
      res = await fetch(API + jalur, { method: isi ? 'POST' : 'GET', headers: { 'xi-api-key': kunci, ...(isi ? { 'content-type': 'application/json' } : {}) }, body: isi && JSON.stringify(isi), signal: AbortSignal.timeout(120_000) })
      if (res.ok) return isi && !res.headers.get('content-type')?.includes('json') ? Buffer.from(await res.arrayBuffer()) : await res.json()
      teks = (await res.text()).replaceAll(kunci, '***')
    } catch (e) { if (coba > 5) throw new Habis(`ElevenLabs tidak bisa dihubungi: ${e.message}`); await jeda(2 ** coba); continue }
    const pesan = `${res.status} ${teks.slice(0, 300)}`
    if (/quota_exceeded|insufficient_credits/.test(teks)) throw new Habis('kredit ElevenLabs habis. Jalankan lagi setelah kredit terisi, yang sudah jadi tidak direkam ulang.')
    if (res.status === 402 || /subscription_required|paid_plan|free users/i.test(teks)) throw new Habis(`akun ini belum boleh memakai suara dari Voice Library. Perlu paket Starter. (${pesan})`)
    const izin = /missing the permission (\w+)/.exec(teks)?.[1]
    if (izin) throw Object.assign(new Habis(`kuncinya sah, tetapi belum punya izin ${izin}. Edit kunci itu di elevenlabs.io/app/developers/api-keys: Text to Speech = Access, Voices = Write, User = Read. Lalu jalankan perintah ini lagi.`), { izin })
    if (res.status === 401) throw new Habis(`kunci ditolak atau izinnya kurang: ${pesan}`)
    if (/voice_not_found/.test(teks)) throw Object.assign(new Error(pesan), { asing: true })
    if (res.status === 403) throw new Habis(`ElevenLabs menolak: ${pesan}`)
    if (![409, 429].includes(res.status) && res.status < 500) throw new Error(pesan) // 409: suara yang sama sedang didaftarkan ke akun oleh kalimat lain
    if (coba > 6) throw new Habis(`ElevenLabs sedang sibuk, coba lagi nanti: ${pesan}`)
    await jeda(Math.min(45, 2 ** coba))
  }
}
/** PCM 16 bit satu saluran menjadi berkas wav. */
function wav(pcm) {
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(LAJU, 24); h.writeUInt32LE(LAJU * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm])
}
let janji = 0
const tambahan = new Map()
/** Rekaman satu kalimat. Tiap percobaan memakai benih lain supaya hasilnya tidak sama. */
async function minta(u, coba) {
  const s = SUARA[pembaca(u).suara], text = naskah(u); if (!s) throw new Habis(`suara untuk ${pembaca(u).suara} belum dipilih di tools/suara_tokoh.json`)
  if (terpakai() + janji + text.length > batas) throw new Habis(`berhenti di batas ${batas} huruf`)
  const kirim = () => api(`/v1/text-to-dialogue?output_format=pcm_${LAJU}`, { model_id: MODEL, language_code: 'id', inputs: [{ text, voice_id: s.id }], settings: { stability: s.stabil ?? 0.5, similarity: 0.75 }, seed: (Number.parseInt(u.id, 16) + coba) >>> 0 })
  janji += text.length
  try {
    let isi
    try { isi = await kirim() } catch (e) {
      if (!e.asing || !s.pemilik) throw e
      if (!tambahan.has(s.id)) { console.log(`\nmenambahkan suara ${s.nama} ke My Voices`); tambahan.set(s.id, api(`/v1/voices/add/${s.pemilik}/${s.id}`, { new_name: s.nama })) }
      await tambahan.get(s.id); isi = await kirim()
    }
    writeFileSync(LEDGER, JSON.stringify({ huruf: terpakai() + text.length })); return wav(isi)
  } finally { janji -= text.length }
}
/** Pemeriksa bacaan yang hidup selama perekaman: dua proses bila memori lega (tiap proses 4 GB; kalau dipaksakan, pagefile membesar dan C: habis), masing-masing satu tugas pada satu waktu. */
let pemotong = null
function buka_pemotong() {
  const { PY_WHISPER: py, MODEL_WHISPER: model } = process.env; if (!py || !model || !existsSync(py) || !existsSync(model)) return null
  const antre = [], pekerja = Array.from({ length: Number(process.env.PEMOTONG ?? (freemem() > 11e9 ? 2 : 1)) }, () => {
    const w = { p: spawn(py, ['tools/potong_suara.py'], { env: { ...process.env, HF_HUB_OFFLINE: '1', PYTHONDONTWRITEBYTECODE: '1' }, stdio: ['pipe', 'pipe', 'ignore'] }), siap: false, mati: false, kini: null }
    createInterface({ input: w.p.stdout }).on('line', (b) => { const h = JSON.parse(b); if (h.siap) w.siap = true; else { const f = w.kini; w.kini = null; f?.(h) } jalan() })
    w.p.on('exit', () => { w.mati = true; w.kini?.({ galat: 'pemeriksa berhenti sendiri' }); if (pekerja.every((x) => x.mati)) for (const [, f] of antre.splice(0)) f({ galat: 'pemeriksa berhenti sendiri' }) })
    return w
  })
  const jalan = () => { for (const w of pekerja) if (w.siap && !w.mati && !w.kini && antre.length) { const [t, f] = antre.shift(); w.kini = f; w.p.stdin.write(`${JSON.stringify(t)}\n`) } }
  return { kirim: (t) => new Promise((ok) => { if (pekerja.every((x) => x.mati)) return ok({ galat: 'pemeriksa tidak jalan' }); antre.push([t, ok]); jalan() }), hidup: () => !pekerja.every((x) => x.mati), tutup: () => { for (const w of pekerja) w.p.stdin.end() } }
}
const mentah = (u) => `${RAW}/${u.id}.wav`
async function haluskan(u, rapi = true) {
  const olah = [rapi ? '' : 'silenceremove=start_periods=1:start_threshold=-48dB,loudnorm=I=-18:TP=-2:LRA=9', pembaca(u).olah, 'alimiter=limit=0.9:level=0', 'aresample=44100'].filter(Boolean).join(',')
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', mentah(u), '-af', olah, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '5', `${OUT}/${u.id}.ogg`])
}
/** Memeriksa dan merapikan satu rekaman. Benar bila bacaannya diterima. */
async function periksa(berkas, u, terakhir) {
  const patah = u.siapa === '???', catat = (beres) => writeFileSync(berkas.replace('.wav', '.json'), JSON.stringify({ beres, id: u.id }))
  catat(false); const h = await pemotong.kirim({ berkas, ke: RAW, ucap: [{ id: u.id, teks: u.teks, lisan: lisan(u.teks) }], ...(terakhir || patah ? { cukup: patah ? 0 : 0.4 } : {}) }); if (h.galat) throw new Error(h.galat)
  if (h.baik.length) await haluskan(u); else if (terakhir) console.log(`\nperlu didengar: ${u.id} "${u.teks}" terdengar "${h.ragu[0]?.[2]}" (${h.ragu[0]?.[1]})`)
  catat(true); return h.baik.length > 0
}
async function rekam(u, coba, terakhir) {
  if (pemotong && !pemotong.hidup()) throw new Habis('pemeriksa bacaan mati, kredit tidak dipakai. Jalankan lagi.')
  const isi = await minta(u, coba), berkas = pemotong ? `${BORONG}/${u.id}_${coba}.wav` : mentah(u); writeFileSync(berkas, isi)
  if (pemotong) return periksa(berkas, u, terakhir)
  await haluskan(u, false); return true
}
const { daftar, rakitan } = semua(), ada = (u) => existsSync(`${OUT}/${u.id}.ogg`)
/** Rekaman yang sudah dibayar tetapi belum sempat diperiksa karena perekaman dihentikan. */
async function pulihkan() {
  const kerja = readdirSync(BORONG).filter((f) => f.endsWith('.json')).map((f) => ({ f: `${BORONG}/${f.replace('.json', '.wav')}`, ...baca(`${BORONG}/${f}`) })).map((q) => ({ ...q, u: daftar.find((u) => u.id === q.id) })).filter((q) => !q.beres && q.u && !ada(q.u) && existsSync(q.f))
  if (kerja.length) console.log(`Memeriksa ${kerja.length} rekaman yang tertinggal...`)
  await Promise.all(kerja.map((q) => periksa(q.f, q.u, false).catch((e) => console.log(e.message))))
}
const hanya = nilai('--hanya') && new RegExp(nilai('--hanya')), pilih = CONTOH && new Set(baca('data/dialog/contoh/daftar.json', []))
const belum = daftar.filter((u) => !ada(u) && (!pilih || pilih.has(u.id)) && (!hanya || hanya.test(u.siapa) || hanya.test(u.f))), huruf = (d) => d.reduce((n, u) => n + naskah(u).length, 0)
console.log(`${daftar.length} kalimat, ${belum.length} ${CONTOH ? 'contoh ' : ''}belum ada, ${huruf(belum)} huruf termasuk arahan emosi`)
if (!args.length) { const per = {}; for (const u of daftar) per[u.siapa] = (per[u.siapa] ?? 0) + 1; console.log(Object.entries(per).map(([a, b]) => `${a} ${b}`).join(', ')); if (rakitan.length) console.log('dirakit saat main, tidak direkam:', rakitan.join('; ')) }
if (nilai('--periksa')) {
  const tahu = new Set(daftar.map((u) => u.id)), kurang = new Set()
  for (const b of readFileSync(nilai('--periksa'), 'utf8').split(/\r?\n/)) { const m = /\[dialog\] (?:ada|belum) ([0-9a-f]{8}) (.+\|.+)$/.exec(b); if (m && !tahu.has(m[1])) kurang.add(`${m[1]} ${m[2]}`) }
  console.log(`tidak ada di daftar: ${kurang.size}`); for (const k of kurang) console.log(' ', k)
}
/** Menjalankan `f` untuk tiap isi `daftar`, beberapa sekaligus. */
const serentak = async (daftar, n, f) => { const a = [...daftar]; await Promise.all(Array.from({ length: n }, async () => { for (let x; (x = a.shift()); ) await f(x) })) }
async function kerjakan(kerja) {
  for (const d of [RAW, OUT, BORONG]) mkdirSync(d, { recursive: true })
  if (!batas) batas = terpakai() + Math.ceil(huruf(kerja) * 1.6)
  pemotong = buka_pemotong(); if (pemotong) await pulihkan(); else console.log('PY_WHISPER belum diatur, bacaan tidak diperiksa.')
  let henti = null, sisa = args.includes('--ulang') ? kerja : kerja.filter((u) => !ada(u)); const awal = sisa.length, mulai = Date.now() % 1e6 | 0
  for (const coba of [1, 2, 3]) {
    if (!sisa.length || henti) break
    if (coba > 1) console.log(`mengulang ${sisa.length} kalimat yang bacaannya meragukan`)
    const jadi = new Set()
    await serentak(sisa, Number(process.env.SERENTAK ?? 3), async (u) => {
      if (henti) return
      try { if (await rekam(u, args.includes('--ulang') ? mulai + coba : coba, coba === 3)) jadi.add(u) } catch (e) { if (e instanceof Habis) henti ??= e; else console.log(`\ngagal ${u.id}: ${e.message}`) }
      process.stdout.write(`\r${awal - sisa.length + jadi.size}/${awal} jadi `)
    }); console.log()
    sisa = sisa.filter((u) => !jadi.has(u))
  }
  pemotong?.tutup(); pemotong = null
  console.log(`${awal - sisa.length} dari ${awal} jadi${henti ? `\nBerhenti: ${henti.message}` : ''}`)
  return !henti && !sisa.length
}
/** Sisa kredit akun. Kunci tanpa izin User: Read tetap boleh dipakai. */
async function kredit() {
  try { const s = await api('/v1/user/subscription'); return { paket: s.tier, pakai: s.character_count, sisa: s.character_limit - s.character_count, lebih: ![0, null, undefined].includes(s.max_credit_limit_extension) } } catch (e) { if (e.izin) return null; throw e }
}
/** Daftar suara berbahasa Indonesia dan cuplikannya. Yang tarifnya khusus atau disensor langsung dilewati. */
async function calon() {
  mkdirSync(CALON, { recursive: true }); const semua = new Map()
  for (let n = 0; n < 40; n++) { const d = await api(`/v1/shared-voices?page_size=100&language=id&page=${n}`); for (const v of d.voices) if (/^\w+$/.test(v.voice_id)) semua.set(v.voice_id, v); process.stdout.write(`\r${semua.size} suara `); if (!d.has_more) break }
  const v4 = (v) => v.verified_languages?.find((b) => b.language === 'id' && b.model_id === MODEL && b.preview_url), nilai = (v) => Math.log10(1 + v.usage_character_count_1y) + (v4(v) ? 2 : 0) + (/conversational|characters|narrative/.test(v.use_case) ? 2 : 0), grup = {}
  const cocok = [...semua.values()].filter((v) => (v.rate ?? 1) === 1 && !v.live_moderation_enabled), asli = cocok.filter(v4) // tanpa ini banyak suara asing yang ikut terdaftar
  for (const v of (asli.length ? asli : cocok).sort((a, b) => nilai(b) - nilai(a))) { const a = (grup[`${v.gender} ${v.age}`] ??= []); if (a.length < 14) a.push(v) }
  const ambil = Object.values(grup).flat(); let n = 0, luput = 0
  await serentak(ambil, 4, async (v) => {
    const u = new URL(v4(v)?.preview_url ?? v.preview_url), f = `${CALON}/${v.voice_id}.mp3`
    if (!existsSync(f)) try { if (u.host !== new URL(API).host && !(u.protocol === 'https:' && /(^|\.)elevenlabs\.io$|^storage\.googleapis\.com$/.test(u.host))) throw new Error('alamat asing'); const r = await fetch(u, { signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(r.status); writeFileSync(f, Buffer.from(await r.arrayBuffer())) } catch { luput++ }
    process.stdout.write(`\r${++n}/${ambil.length} cuplikan `)
  })
  writeFileSync(`${CALON}/calon.json`, JSON.stringify([...semua.values()].map((v) => ({ id: v.voice_id, pemilik: v.public_owner_id, nama: v.name, jenis: v.gender, umur: v.age, logat: v.accent, sifat: v.descriptive, guna: v.use_case, ket: v.description, pakai: v.usage_character_count_1y, v4: !!v4(v), cuplikan: v4(v)?.preview_url ?? v.preview_url, rate: v.rate, sensor: v.live_moderation_enabled, gratis: v.free_users_allowed, tenggang: v.notice_period }))))
  console.log(`\n${semua.size} suara Indonesia, ${ambil.length - luput} cuplikan di ${CALON}${luput ? `, ${luput} gagal diambil` : ''}. Kredit tidak terpakai.`)
}
/** Menanyakan kunci bila belum ada, lalu menjalankan pekerjaan yang diminta. */
async function jalankan() {
  let diam = false
  const layar = new Writable({ write: (c, e, ok) => { if (!diam) process.stdout.write(c, e); ok() } })
  const rl = createInterface({ input: process.stdin, output: layar, terminal: process.stdin.isTTY }), baris = rl[Symbol.asyncIterator]()
  let batal = 0 // menyalin teks dengan Ctrl+C tidak boleh menghentikan rekaman
  rl.on('SIGINT', () => { if (Date.now() - batal < 3000) { console.log('\ndibatalkan'); process.exit(1) } batal = Date.now(); console.log('\nTekan Ctrl+C sekali lagi untuk berhenti.') })
  const tanya = async (q, rahasia) => { process.stdout.write(q); diam = !!rahasia; const { value, done } = await baris.next(); diam = false; if (rahasia) console.log(); return done ? null : value.trim() }
  try {
    const kerja = nilai('--ulang') ? daftar.filter((u) => nilai('--ulang').split(',').includes(u.id)) : belum
    if (!args.includes('--calon') && !kerja.length) return console.log('Tidak ada yang perlu direkam.')
    while (!/^[\w-]{20,}$/.test(kunci)) {
      if (kunci) console.log('Itu bukan bentuk kunci API. Kuncinya satu baris, biasanya diawali sk_')
      kunci = await tanya('Tempel kunci API ElevenLabs lalu Enter (tidak akan terlihat): ', true); if (kunci === null) return
    }
    if (args.includes('--calon')) {
      for (;;) try { return await calon() } catch (e) {
        if (!e.izin) throw e
        console.log(`\nKunci ini sah, tetapi belum punya izin ${e.izin}.\nDi elevenlabs.io/app/developers/api-keys: edit kunci ini, Voices = Write, Text to Speech = Access, User = Read, lalu SIMPAN.`)
        const k = await tanya('Sesudah disimpan tekan Enter untuk mencoba lagi, atau tempel kunci lain (tidak akan terlihat): ', true); if (k === null) return
        if (/^[\w-]{20,}$/.test(k)) kunci = k
      }
    }
    const k = await kredit(), perlu = huruf(kerja)
    console.log(k ? `Paket ${k.paket}, sisa ${k.sisa} kredit.${k.lebih ? ' AWAS: akun ini boleh melewati kuota dan ditagih lebih.' : ''}` : 'Sisa kredit tidak terbaca (kunci tanpa izin User: Read).')
    if (k?.paket === 'free') return console.log('Akun ini masih gratis. Suara Voice Library baru bisa dipakai lewat API setelah berlangganan Starter di elevenlabs.io/pricing. Belum ada yang direkam.')
    if (!/^y/i.test(await tanya(`Rekam ${kerja.length} kalimat, ${perlu} huruf, paling banyak ${Math.ceil(perlu * 1.6)} dengan pengulangan? (y/t): `) ?? '')) return console.log('Tidak ada yang direkam.')
    const awal = terpakai(), beres = await kerjakan(kerja), s = k && await kredit().catch(() => null)
    console.log(`${terpakai() - awal} huruf terkirim${s ? `, ${s.pakai - k.pakai} kredit terpakai, sisa ${s.sisa}` : ''}. ${beres ? 'Selesai.' : 'Belum lengkap. Jalankan perintah yang sama lagi, yang sudah jadi tidak direkam ulang.'}`); if (!beres) process.exitCode = 1
  } catch (e) { if (!(e instanceof Habis)) throw e; console.log(`\nBerhenti: ${e.message}`); process.exitCode = 1 } finally { rl.close() }
}
if (args.includes('--olah')) { const q = daftar.filter((u) => existsSync(mentah(u))); await serentak(q, 8, (u) => haluskan(u)); console.log(`${q.length} diolah lagi`) }
if (['--calon', '--contoh', '--mulai', '--ulang'].some((a) => args.includes(a))) await jalankan()
