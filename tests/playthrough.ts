import { hasilAngkut, hasilBerkas, hasilKelas, mulai } from '../src/games/antar.ts'
import { hasilPresentasi, hasilSidang } from '../src/games/kuis.ts'
import { hasilArgumen, hasilPraktikum } from '../src/games/susun.ts'
import { Dialogue, type Script } from '../src/story/dialogue.ts'
import { julukan, RELASI_AKTIVIS } from '../src/story/julukan.ts'
import { fresh, type Save } from '../src/story/save.ts'
import { Story, type Chapter, type GameId } from '../src/story/story.ts'
import type { Effect } from '../src/story/status.ts'

export const scripts = (chapter: Chapter): Script[] =>
  chapter.missions.flatMap((m) => m.steps.flatMap((s) => (s.kind === 'ngobrol' || s.kind === 'pesan' ? [s.script] : [])))

/** Memilih satu dari `count` kemungkinan; semuanya akan dicoba. */
type Pick = (count: number) => number
/** Setiap kemungkinan hasil sebuah mini-game. */
const GAMES: Record<GameId, (story: Story, pick: Pick) => Effect> = {
  barisan(story, pick) { story.remember('telat', pick(2) ? 'ya' : 'tidak'); return {} },
  angkut(story, pick) {
    const { nilai, ingat } = hasilAngkut({ ...mulai([[0, 0]], 240, pick(4)), state: pick(2) ? 'habis' : 'selesai' })
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  kelas(story, pick) {
    const { nilai, ingat } = hasilKelas({ ...mulai([[0, 0]], 180), state: pick(2) ? 'habis' : 'selesai' })
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  berkas(story, pick) {
    const { nilai, ingat } = hasilBerkas({ ...mulai([[0, 0]], 300), state: pick(2) ? 'habis' : 'selesai' })
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  presentasi(story, pick) {
    const { nilai, ingat } = hasilPresentasi(pick(6))
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  sidang(story, pick) {
    const { nilai, ingat } = hasilSidang(pick(7))
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  panggung(story) { story.remember('julukan', julukan(story.status, story.memory)); return {} },
  praktikum(story, pick) {
    const { nilai, ingat } = hasilPraktikum(pick(4))
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
  argumen(story, pick) {
    const { nilai, ingat } = hasilArgumen(pick(4))
    for (const [key, value] of Object.entries(ingat)) story.remember(key, value)
    return { nilai }
  },
}

/** Memainkan satu bab dari simpanan itu dengan setiap kombinasi pilihan dan hasil mini-game. */
function playChapter(chapters: Chapter[], from: Save): Story[] {
  const ends: Story[] = [], queue: number[][] = [[]]
  while (queue.length) {
    const picks = queue.pop()!, story = new Story(chapters, from), { chapter } = story
    let used = 0
    // Pilihan yang belum ditentukan mengambil yang pertama; sisanya dimainkan di giliran lain.
    const pick: Pick = (count) => {
      if (used === picks.length) { for (let i = 1; i < count; i++) queue.push([...picks, i]); picks.push(0) }
      return picks[used++]
    }
    for (let guard = 0; story.step && story.chapter === chapter; guard++) {
      if (guard > 200) throw new Error('cerita tidak pernah selesai')
      const step = story.step
      if (step.kind === 'ngobrol' || step.kind === 'pesan') {
        const d = new Dialogue(step.script, 'mulai', { nama: 'Budi' }, { relasi: story.status.relasi, memory: story.memory })
        d.onEffect = (e) => story.apply(e)
        d.onRemember = (k, v) => story.remember(k, v)
        for (let i = 0; d.current; i++) {
          if (i > 50) throw new Error('percakapan berputar')
          if (d.current.choices) d.choose(pick(d.current.choices.length))
          else d.advance()
        }
      }
      story.finish(step.kind === 'main' ? GAMES[step.game](story, pick) : undefined)
    }
    ends.push(story)
  }
  return ends
}

/** Ingatan yang dibaca aturan mini-game, bukan oleh naskah. */
const READ_BY_GAMES = ['bantuan', 'topik', 'berkas', 'argumen', 'lomba', 'jalan']
/**
 * Memainkan bab-bab itu berurutan. Di antara dua bab, keadaan yang tidak bisa dibedakan bab berikutnya digabung:
 * dari tiap gabungan hanya yang nilainya terendah dan tertinggi yang diteruskan.
 */
export function playAll(chapters: Chapter[]): Story[] {
  let ends: Story[] = [], starts = [fresh('Budi')]
  for (let i = 0; i < chapters.length; i++) {
    ends = starts.flatMap((s) => playChapter(chapters, s))
    const later = JSON.stringify(chapters.slice(i + 1))
    const keys = [...new Set([...later.matchAll(/"key":"(\w+)"/g)].map((m) => m[1]).concat(READ_BY_GAMES))].sort()
    const levels = [...new Set([...later.matchAll(/"when":\{"relasi":(\d+)/g)].map((m) => Number(m[1])).concat(RELASI_AKTIVIS))]
    const kinds = new Map<string, Story[]>()
    for (const s of ends) {
      const key = JSON.stringify([keys.map((k) => s.memory[k]), levels.map((n) => s.status.relasi >= n)])
      kinds.set(key, [...(kinds.get(key) ?? []), s])
    }
    const total = (s: Story) => s.toSave().status.nilai.reduce((a, b) => a + b, 0)
    starts = [...kinds.values()].flatMap((same) => {
      const sorted = same.sort((a, b) => total(a) - total(b))
      return [...new Set([sorted[0], sorted.at(-1)!])].map((s) => s.toSave())
    })
  }
  return ends
}
