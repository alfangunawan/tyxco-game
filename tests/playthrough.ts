import { hasil } from '../src/games/praktikum.ts'
import { Dialogue, type Script } from '../src/story/dialogue.ts'
import { fresh } from '../src/story/save.ts'
import { Story, type Chapter } from '../src/story/story.ts'

export const scripts = (chapter: Chapter): Script[] =>
  chapter.missions.flatMap((m) => m.steps.flatMap((s) => (s.kind === 'ngobrol' ? [s.script] : [])))

/** Memainkan bab-bab itu dengan setiap kombinasi pilihan dan hasil mini-game. */
export function playAll(chapters: Chapter[]): Story[] {
  const ends: Story[] = [], queue: number[][] = [[]]
  while (queue.length) {
    const picks = queue.pop()!, story = new Story(chapters, fresh('Budi'))
    let used = 0
    // Pilihan yang belum ditentukan mengambil yang pertama; sisanya dimainkan di giliran lain.
    const pick = (count: number) => {
      if (used === picks.length) { for (let i = 1; i < count; i++) queue.push([...picks, i]); picks.push(0) }
      return picks[used++]
    }
    for (let guard = 0; story.step; guard++) {
      if (guard > 200) throw new Error('cerita tidak pernah selesai')
      const step = story.step
      if (step.kind === 'ngobrol') {
        const d = new Dialogue(step.script, 'mulai', { nama: 'Budi' }, { relasi: story.status.relasi, memory: story.memory })
        d.onEffect = (e) => story.apply(e)
        d.onRemember = (k, v) => story.remember(k, v)
        for (let i = 0; d.current; i++) {
          if (i > 50) throw new Error('percakapan berputar')
          if (d.current.choices) d.choose(pick(d.current.choices.length))
          else d.advance()
        }
      }
      if (step.kind === 'main' && step.game === 'barisan') story.remember('telat', pick(2) ? 'ya' : 'tidak')
      if (step.kind === 'main' && step.game === 'praktikum') {
        const { nilai, kata } = hasil(pick(4))
        story.remember('praktikum', kata)
        story.finish({ nilai })
      } else story.finish()
    }
    ends.push(story)
  }
  return ends
}
