import type { Effect } from './status.ts'
import type { CastId } from './story.ts'

/** Terpenuhi bila pilihan yang diingat bernilai `is`, atau relasi paling sedikit `relasi`. */
export type Condition = { key: string; is: string } | { relasi: number }
export const check = (c: Condition, relasi: number, memory: Record<string, string>): boolean =>
  'key' in c ? memory[c.key] === c.is : relasi >= c.relasi
export interface Choice { text: string; next: string; effect?: Effect; remember?: [key: string, value: string] }
/** Baris yang syarat `when`-nya tidak terpenuhi dilewati ke `next`. `laugh`: yang lain tertawa. `cheer`: yang lain bertepuk tangan dan bersorak. `self`: diisi mesin bila pemain yang bicara. `naik`: yang dipanggil ke panggung. `tanpa`: ucapan pengganti bila namanya tidak bisa dibacakan. */
export interface Line { who: string; text: string; next?: string; choices?: Choice[]; when?: Condition; laugh?: boolean; cheer?: boolean; self?: boolean; naik?: CastId; tanpa?: string }
export type Script = Record<string, Line>
export interface Context { relasi: number; memory: Record<string, string> }

export class Dialogue {
  current: Line | null = null
  /** Baris yang sama sebelum nama diisi. */
  raw: Line | null = null
  onEffect?: (e: Effect) => void
  onRemember?: (key: string, value: string) => void
  private script: Script
  private vars: { nama: string }
  private context: Context

  constructor(script: Script, start: string, vars: { nama: string }, context: Context = { relasi: 0, memory: {} }) {
    this.script = script
    this.vars = vars
    this.context = { relasi: context.relasi, memory: { ...context.memory } }
    this.go(start)
  }

  /** Baris yang mungkin menyusul, tanpa memeriksa syaratnya. */
  ahead(): Line[] {
    const { next, choices = [] } = this.raw ?? {}
    return [next, ...choices.map((c) => c.next)].flatMap((key) => (key && this.script[key]) || [])
  }

  advance() {
    if (this.current && !this.current.choices) this.go(this.current.next)
  }

  choose(index: number) {
    const choice = this.current?.choices?.[index]
    if (!choice) return
    if (choice.remember) {
      const [key, value] = choice.remember
      this.context.memory[key] = value
      this.onRemember?.(key, value)
    }
    if (choice.effect) this.onEffect?.(choice.effect)
    this.go(choice.next)
  }

  private holds(when: Condition | undefined): boolean {
    return !when || check(when, this.context.relasi, this.context.memory)
  }

  private go(key: string | undefined) {
    let line = key === undefined ? undefined : this.script[key]
    while (line && !this.holds(line.when)) line = line.next === undefined ? undefined : this.script[line.next]
    this.raw = line ?? null
    const fill = (text: string) => text.replaceAll('{nama}', () => this.vars.nama)
    this.current = line
      ? { ...line, self: line.who === '{nama}', who: fill(line.who), text: fill(line.text), choices: line.choices?.map((c) => ({ ...c, text: fill(c.text) })) }
      : null
  }
}

/** Daftar kesalahan naskah: tujuan yang tidak ada, baris tak terjangkau, dan syarat tanpa lanjutan. */
export function validate(script: Script, start: string): string[] {
  const problems: string[] = [], seen = new Set<string>(), queue = [start]
  while (queue.length) {
    const key = queue.pop()!
    if (seen.has(key)) continue
    seen.add(key)
    const line = script[key]
    if (!line) { problems.push(`tujuan "${key}" tidak ada`); continue }
    if (line.when && line.next === undefined) problems.push(`baris bersyarat "${key}" tidak punya lanjutan`)
    if (line.next !== undefined) queue.push(line.next)
    for (const c of line.choices ?? []) queue.push(c.next)
  }
  for (const key of Object.keys(script)) if (!seen.has(key)) problems.push(`baris "${key}" tidak terjangkau`)
  return problems
}
