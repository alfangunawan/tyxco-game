import type { Dialogue } from '../story/dialogue.ts'
import { ucapan, type Baris } from '../story/suara.ts'
import type { Mixer } from './mixer.ts'

export type Voice = ReturnType<typeof createVoice>

/** Suara tokoh. Baris yang tidak direkam dibiarkan sebagai teks saja. */
export function createVoice(mixer: Mixer) {
  let known: Record<string, number> = {}, last: Baris | null = null
  const id = (line: Baris, nama: string) => { const u = ucapan(line, nama); return u && u.id in known ? u.id : null }
  return {
    async load() {
      try {
        const res = await fetch('/assets/suara/daftar.json')
        if (res.ok) known = await res.json()
      } catch { /* Belum ada rekaman. */ }
    },
    /** Membacakan baris naskah mentah. Baris yang sama tidak diulang dari awal. */
    say(line: Baris, nama: string) {
      if (line === last) return
      last = line
      mixer.speak(id(line, nama))
    },
    /** Lama rekaman baris itu (detik), atau 0 bila tidak ada. */
    length(line: Baris, nama: string): number { const key = id(line, nama); return key ? known[key] : 0 },
    ahead(talk: Dialogue, nama: string) { mixer.ready(talk.ahead().flatMap((l) => id(l, nama) ?? [])) },
    stop() { last = null; mixer.speak(null) },
    /** Contoh untuk pengaturan suara. */
    sample: () => id({ who: 'Ario', text: 'Sah! Janji pertama kelompok tujuh.' }, '') ?? Object.keys(known).find((k) => known[k] > 1.5 && known[k] < 3) ?? null,
  }
}
