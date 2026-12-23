import type { TimeOfDay } from '../world/sky.ts'
import { check, type Condition, type Script } from './dialogue.ts'
import type { Save } from './save.ts'
import { apply, type Effect, type Status } from './status.ts'

export type PlaceId = 'kamar' | 'asrama' | 'danau' | 'nanas' | 'kelas' | 'warteg' | 'tanjakan' | 'kos' | 'sc' | 'tult' | 'kanopi' | 'rektorat' | 'btp' | 'sidang' | 'bangku' | 'gedung' | 'aula'
export type CastId = 'ario' | 'danis' | 'zharif' | 'alifio' | 'fadhlan' | 'ratna' | 'hendra' | 'surya' | 'rektor'
export type GameId = 'barisan' | 'praktikum' | 'angkut' | 'kelas' | 'presentasi' | 'berkas' | 'argumen' | 'sidang' | 'panggung'
export const LECTURERS: CastId[] = ['ratna', 'hendra', 'surya']
/** Circle pemain. */
export const FRIENDS: CastId[] = ['ario', 'danis', 'zharif', 'alifio', 'fadhlan']
/** Motor pemain dipakai mulai semester 3. */
export const motorOpen = (semester: number) => semester >= 3
/** Langkah yang syarat `when`-nya tidak terpenuhi saat tiba gilirannya dilewati. */
export type Step = { when?: Condition } & (
  /** `ride`: teks tombol untuk ikut rombongan lewat transisi singkat. */
  | { kind: 'pergi'; to: PlaceId; text: string; ride?: string }
  | { kind: 'ambil'; at: PlaceId; text: string }
  /** `with` ikut hadir. Di warteg dan Tanjakan semuanya duduk. `langsung`: mulai sendiri begitu gilirannya tiba. */
  | { kind: 'ngobrol'; who: CastId; at: PlaceId; with: CastId[]; text: string; script: Script; langsung?: boolean }
  /** Percakapan di HP, di mana pun pemain berada; `dari` nama kontaknya, tanpa itu grup circle. */
  | { kind: 'pesan'; dari?: string; text: string; script: Script }
  | { kind: 'main'; game: GameId; text: string }
  | { kind: 'pindah'; to: PlaceId; time: TimeOfDay }
  /** `time`: suasana di potret, bila berbeda dari misinya. `sorak`: semua temannya bersorak. `lempar`: topi toganya dilempar. */
  | { kind: 'potret'; at: PlaceId; time?: TimeOfDay; sorak?: boolean; lempar?: boolean }
  /** Putaran semua potret, lalu daftar pembuat. */
  | { kind: 'kenangan' } | { kind: 'kredit' })
/** `at` dan `time`: tempat dan waktu misi dimulai bila dibuka dari simpanan atau di awal bab; `or` menggantikan `at` bila syaratnya terpenuhi. `toga`: berenam memakai toga. */
export interface Mission { name: string; at: PlaceId; or?: { when: Condition; at: PlaceId }; time: TimeOfDay; toga?: boolean; steps: Step[]; effect?: Effect }
/** `start` diberikan sekali saat bab dibuka, misalnya uang saku. `label` menggantikan "Semester N". */
export interface Chapter { title: string; semester: number; label?: string; start?: Effect; missions: Mission[] }

export const labelOf = (c: Pick<Chapter, 'semester' | 'label'>) => c.label ?? `Semester ${c.semester}`

/** Memajukan bab, misi, dan langkah. Tidak tahu apa pun tentang dunia 3D. */
export class Story {
  status: Status
  memory: Record<string, string>
  /** Dipanggil setelah sebuah misi selesai; saat yang tepat untuk menyimpan. */
  onMission?: () => void
  private chapters: Chapter[]
  private save: Save
  private index = 0

  constructor(chapters: Chapter[], save: Save) {
    for (const m of chapters.flatMap((c) => c.missions)) if (m.steps.every((s) => s.when)) throw new Error(`misi "${m.name}" bisa tanpa langkah`)
    this.chapters = chapters
    this.save = structuredClone(save)
    this.status = this.save.status
    this.memory = { ...this.save.pilihan }
    this.open()
  }

  get chapter(): Chapter | null { return this.chapters[this.save.bab] ?? null }
  get mission(): Mission | null { return this.chapter?.missions[this.save.misi] ?? null }
  get step(): Step | null { return this.mission?.steps[this.index] ?? null }
  get objective(): string { const s = this.step; return s && 'text' in s ? s.text : '' }
  /** Tempat misi sekarang dimulai. */
  get place(): PlaceId | null { const m = this.mission; return m && (m.or && this.holds(m.or) ? m.or.at : m.at) }
  /** Semua orang di misi sekarang. */
  get people(): CastId[] { return [...new Set(this.mission?.steps.flatMap((s) => (s.kind === 'ngobrol' ? [s.who, ...s.with] : [])))] }
  /** Jumlah semester yang sudah selesai. */
  get semesters(): number { return this.save.bab }

  apply(effect: Effect) { this.status = apply(this.status, effect) }
  remember(key: string, value: string) { this.memory[key] = value }
  private holds({ when }: { when?: Condition }): boolean { return !when || check(when, this.status.relasi, this.memory) }
  private skip() { while (this.step && !this.holds(this.step)) this.index++ }

  /** Percakapan berikutnya di misi ini, supaya temannya sudah menunggu di sana. */
  get scene(): Extract<Step, { kind: 'ngobrol' }> | null {
    return this.mission?.steps.slice(this.index).find((s) => s.kind === 'ngobrol' && this.holds(s)) as Extract<Step, { kind: 'ngobrol' }> ?? null
  }

  /** Menyelesaikan langkah sekarang. */
  finish(result?: Effect) {
    const { mission, chapter } = this
    if (!mission || !chapter) return
    if (result) this.apply(result)
    this.index++
    this.skip()
    if (this.step) return
    if (mission.effect) this.apply(mission.effect)
    const last = this.save.misi + 1 >= chapter.missions.length
    this.index = 0
    this.save = { ...this.save, bab: this.save.bab + (last ? 1 : 0), misi: last ? 0 : this.save.misi + 1, status: this.status, pilihan: { ...this.memory } }
    this.open()
    this.onMission?.()
  }

  /** Keadaan di awal misi; di jelajah bebas, keadaan sekarang. */
  toSave(): Save {
    return structuredClone(this.chapter ? this.save : { ...this.save, status: this.status, pilihan: this.memory })
  }

  /** Simpanan dicatat sebelum bekal bab diberikan, jadi memuat ulang memberikannya tepat sekali. */
  private open() {
    if (this.chapter?.start && this.save.misi === 0) this.apply(this.chapter.start)
    this.skip()
  }
}
