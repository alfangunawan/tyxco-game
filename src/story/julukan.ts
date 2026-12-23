import { ipk, type Status } from './status.ts'

export type Julukan = 'Cumlaude' | 'Founder' | 'Aktivis' | 'Pejuang'
/** Relasi yang membedakan panitia yang sering kumpul dari yang jarang. */
export const RELASI_AKTIVIS = 60

/** Diperiksa berurutan; IPK dibandingkan seperti yang tertulis di layar, dua angka. */
export function julukan(status: Status, memory: Record<string, string>): Julukan {
  if (Number((ipk(status) ?? 0).toFixed(2)) >= 3.51) return 'Cumlaude'
  if (memory.lomba === 'menang') return 'Founder'
  return memory.jalan === 'panitia' && status.relasi >= RELASI_AKTIVIS ? 'Aktivis' : 'Pejuang'
}
