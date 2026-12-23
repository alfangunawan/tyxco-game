import { CHAPTERS } from './chapters.ts'
import { tertinggal } from './bab1.ts'
import type { Script } from './dialogue.ts'
import { MAKAN } from './makan.ts'
import { PRESENTASI, REAKSI, SIDANG } from './pertanyaan.ts'
import { FRIENDS, LECTURERS, type CastId } from './story.ts'
import { AKHIR, PANGGILAN } from './wisuda.ts'

/** `penjual` di warteg, `bapak` di Tanjakan. */
export type Pembaca = CastId | 'pemain' | 'penjual' | 'bapak' | 'acara'
/** Suara Google Gemini, dan gaya bicaranya. */
export const SUARA: Record<Pembaca, { voice: string; gaya: string }> = {
  pemain: { voice: 'Achird', gaya: 'friendly Indonesian college student, relaxed, a little soft-spoken' },
  ario: { voice: 'Puck', gaya: 'loud, playful Indonesian college student, energetic and quick' },
  danis: { voice: 'Zubenelgenubi', gaya: 'laid-back, deadpan Indonesian college student, a bit lazy' },
  zharif: { voice: 'Iapetus', gaya: 'precise, slightly nerdy Indonesian college student, clear and matter-of-fact' },
  alifio: { voice: 'Sadachbia', gaya: 'cheerful, creative Indonesian college student, lively' },
  fadhlan: { voice: 'Enceladus', gaya: 'quiet, dry-humoured Indonesian college student, calm' },
  ratna: { voice: 'Vindemiatrix', gaya: 'gentle but firm Indonesian lecturer in her forties' },
  hendra: { voice: 'Charon', gaya: 'calm Indonesian lecturer explaining something, dry humour' },
  surya: { voice: 'Algenib', gaya: 'deep-voiced, kind, older Indonesian lecturer' },
  rektor: { voice: 'Orus', gaya: 'dignified, warm Indonesian university leader giving a speech, unhurried' },
  penjual: { voice: 'Sulafat', gaya: 'warm, motherly Indonesian food stall owner' },
  bapak: { voice: 'Umbriel', gaya: 'easy-going, friendly Indonesian food stall owner in his fifties' },
  acara: { voice: 'Kore', gaya: 'formal Indonesian ceremony announcer, clear and projected' },
}
/** Satu-satunya nama yang direkam. */
export const NAMA_REKAMAN = 'Alfan'

export interface Ucapan { id: string; pembaca: Pembaca; text: string; gaya: string }
export interface Baris { who: string; text: string; tanpa?: string }

function pembaca(who: string): Pembaca {
  if (who === '{nama}') return 'pemain'
  if (who === 'Pembawa acara') return 'acara'
  if (who === 'Bapak penjual') return 'bapak'
  const last = who.toLowerCase().split(' ').at(-1)!
  return [...FRIENDS, ...LECTURERS, 'rektor' as const].find((id) => id === last) ?? 'penjual'
}

/** cyrb53: singkat, sama di browser dan Node, dan cukup jarang bertabrakan untuk ribuan baris. */
function hash(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(8, '0')
}

/** Membuang sapaan nama: ", {nama}" di tengah atau "{nama}, " di awal kalimat. */
const anonim = (text: string) => text
  .replace(/, \{nama\}(?=[,.!?])/g, '')
  .replace(/(^|[.!?)] )\{nama\}, (.)/g, (_, before: string, letter: string) => before + letter.toUpperCase())

/** Yang dibacakan untuk sebuah baris naskah mentah, atau null bila tidak ada yang diucapkan. */
export function ucapan(line: Baris, nama: string): Ucapan | null {
  const who = pembaca(line.who), { voice, gaya: dasar } = SUARA[who]
  let text = nama === NAMA_REKAMAN ? line.text.replaceAll('{nama}', nama) : line.tanpa ?? anonim(line.text), gaya = dasar
  if (text.startsWith('(berbisik) ')) { text = text.slice(11); gaya += ', whispering' }
  const batin = /^\((.*)\)$/.exec(text)
  if (batin) {
    if (/^[a-z]/.test(batin[1])) return null
    text = batin[1]
    gaya += ', quietly thinking to himself'
  }
  // Keterangan di tengah kalimat dibaca sebagai jeda.
  text = text.replace(/ \(([^)]*)\)/g, ', $1')
  return { id: hash(`${voice}|${gaya}|${text}`), pembaca: who, text, gaya }
}

/** Semua yang perlu direkam, tanpa ganda. Pesan di HP dan pilihan pemain tidak ikut. */
export function semuaUcapan(): Ucapan[] {
  const scripts: Script[] = [
    ...CHAPTERS.flatMap((c) => c.missions.flatMap((m) => m.steps.flatMap((s) => (s.kind === 'ngobrol' ? [s.script] : [])))),
    tertinggal, PANGGILAN, AKHIR, ...Object.values(MAKAN).flatMap((both) => Object.values(both).map((m) => m.script)),
  ]
  const lines: Baris[] = [
    ...scripts.flatMap((s) => Object.values(s)), ...PRESENTASI, ...SIDANG,
    ...Object.entries(REAKSI).flatMap(([who, texts]) => texts.map((text) => ({ who, text }))),
  ]
  const all = lines.flatMap((l) => [NAMA_REKAMAN, ''].map((nama) => ucapan(l, nama))).filter((u) => u !== null)
  return [...new Map(all.map((u) => [u.id, u])).values()]
}

/** Kurs perkiraan. */
const RUPIAH = 18_400
const HURUF_PER_DETIK = 14.5
/** Dolar per sejuta token audio, 25 token per detik; naik setelah harga perkenalan berakhir. */
const tarif = (tanggal: Date) => (tanggal < new Date('2027-01-01T00:00:00Z') ? 9 : 18)
/** Biaya suara sepanjang itu, dalam rupiah. */
export const biaya = (detik: number, tanggal: Date) => (detik * 25 * tarif(tanggal) * RUPIAH) / 1e6
export const durasi = (u: Ucapan) => u.text.length / HURUF_PER_DETIK + 0.4
export const perkiraan = (daftar: Ucapan[], tanggal: Date) => biaya(daftar.reduce((sum, u) => sum + durasi(u), 0), tanggal)
/** Biaya satu lagu, dalam rupiah. */
export const LAGU = 0.08 * RUPIAH
