export type StoryEvent = 'sore'
export interface Choice { text: string; next: string }
/** `event` terjadi saat baris itu selesai dibaca. */
export interface Line { who: string; text: string; next?: string; choices?: Choice[]; event?: StoryEvent }
export type Script = Record<string, Line>

export class Dialogue {
  current: Line | null = null
  onEvent?: (e: StoryEvent) => void
  private script: Script
  private vars: { nama: string }

  constructor(script: Script, start: string, vars: { nama: string }) {
    this.script = script
    this.vars = vars
    this.go(start)
  }

  advance() {
    if (this.current && !this.current.choices) this.leave(this.current.next)
  }

  choose(index: number) {
    const choice = this.current?.choices?.[index]
    if (choice) this.leave(choice.next)
  }

  private leave(next: string | undefined) {
    const event = this.current?.event
    this.go(next)
    if (event) this.onEvent?.(event)
  }

  private go(key: string | undefined) {
    const line = key === undefined ? undefined : this.script[key]
    const fill = (text: string) => text.replaceAll('{nama}', () => this.vars.nama)
    this.current = line
      ? { ...line, who: fill(line.who), text: fill(line.text), choices: line.choices?.map((c) => ({ ...c, text: fill(c.text) })) }
      : null
  }
}

/** Daftar kesalahan naskah: tujuan yang tidak ada dan baris yang tidak terjangkau. */
export function validate(script: Script, start: string): string[] {
  const problems: string[] = [], seen = new Set<string>(), queue = [start]
  while (queue.length) {
    const key = queue.pop()!
    if (seen.has(key)) continue
    seen.add(key)
    const line = script[key]
    if (!line) { problems.push(`tujuan "${key}" tidak ada`); continue }
    if (line.next !== undefined) queue.push(line.next)
    for (const c of line.choices ?? []) queue.push(c.next)
  }
  for (const key of Object.keys(script)) if (!seen.has(key)) problems.push(`baris "${key}" tidak terjangkau`)
  return problems
}
