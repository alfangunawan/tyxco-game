import type { Mixer } from '../audio/mixer.ts'
import type { Voice } from '../audio/voice.ts'
import type { P2 } from '../map/types.ts'
import type { Script } from '../story/dialogue.ts'
import type { Effect } from '../story/status.ts'
import type { Places } from './places.ts'
import type { Session } from './session.ts'

/** Hasil mini-game: pengaruhnya ke status, dan yang diingat cerita. */
export interface Result { effect: Effect; remember: Record<string, string> }

/** Hasil terbaik dari beberapa percobaan. */
export const best = <T extends { nilai: number }>(before: T | null, now: T): T => (before && before.nilai >= now.nilai ? before : now)

/** Satu mini-game di dunia atau di layar. Aturannya ada di `src/games/`. */
export interface MiniGame {
  /** Menutup layar dan melepas kursor. */
  readonly modal: boolean
  /** Waktunya sedang berjalan. */
  readonly running: boolean
  start(): Promise<void>
  update(dt: number): void
  /** Membereskan sisa-sisanya dari dunia. */
  stop(): void
  /** Keterangan di bawah tujuan. */
  progress?(): string
  /** Angka (mulai 0), Backspace, atau Enter. */
  press?(key: number | 'batal' | 'periksa'): void
  /** Dipanggil selama tidak berjalan, untuk yang masih tertinggal di dunia. */
  linger?(dt: number): void
  /** Tujuan yang ditunjukkan di peta. */
  goal?(): P2 | null
  /** Yang terjadi bila E ditekan di sini, didahulukan dari yang lain. */
  action?(): { text: string; run(): void } | null
  /** Kerasnya tepuk tangan, 0 sampai 1. */
  applause?(): number
  /** Titik orang yang mendorong pemain ke samping. */
  solids?(): P2[]
}

export interface TalkOptions {
  /** Ingatan yang dibaca naskahnya; bawaannya ingatan cerita. */
  memory?: Record<string, string>
  remember?(key: string, value: string): void
  /** Ditampilkan sebagai percakapan di layar HP. */
  phone?: boolean; contact?: string
}

export interface GameContext {
  g: Session
  places: Places
  mixer: Mixer
  voice: Voice
  change(work: () => Promise<void> | void): Promise<void>
  /** Memarkir motor di jalan terdekat dari pemain, sejauh apa pun motornya sekarang. */
  parkMotor(): void
  converse(script: Script, done: () => void, options?: TalkOptions): void
  /** Memajukan percakapan satu baris. */
  advance(): void
  /** Mengakhiri mini-game dan melanjutkan cerita. */
  done(result: Result): void
}
