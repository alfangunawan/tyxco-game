import { CHAPTERS } from '../src/story/chapters.ts'
import { validate } from '../src/story/dialogue.ts'
import { julukan } from '../src/story/julukan.ts'
import { MAKAN, menu } from '../src/story/makan.ts'
import { fresh } from '../src/story/save.ts'
import type { Status } from '../src/story/status.ts'
import { Story } from '../src/story/story.ts'
import { AKHIR, PANGGILAN, WISUDA } from '../src/story/wisuda.ts'
import { playAll } from './playthrough.ts'

const s = (rata: number, relasi = 20): Status => ({ nilai: Array(8).fill(rata), energi: 50, uang: 0, relasi })

test.each([
  [s(3.51), { lomba: 'menang', jalan: 'panitia' }, 'Cumlaude'], [s(3.5), { lomba: 'menang', jalan: 'panitia' }, 'Founder'],
  [s(3.506), {}, 'Cumlaude'], [s(3.504), {}, 'Pejuang'],
  [s(3.2, 60), { lomba: 'kalah', jalan: 'panitia' }, 'Aktivis'], [s(3.2, 59), { lomba: 'kalah', jalan: 'panitia' }, 'Pejuang'],
  [s(3.2, 90), { lomba: 'kalah', jalan: 'aslab' }, 'Pejuang'], [s(3.2), {}, 'Pejuang'],
] as [Status, Record<string, string>, string][])('julukan %#', (status, memory, expected) => {
  expect(julukan(status, memory)).toBe(expected)
})
test('setiap kombinasi pilihan mencapai wisuda, tamat, dan mendapat julukan; keempatnya bisa diraih', () => {
  const ends = playAll(CHAPTERS)
  for (const r of ends) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(8)
    expect(r.memory.julukan).toBe(julukan(r.status, r.memory))
    expect(['tyxco', 'maba']).toContain(r.memory.kesan)
  }
  expect(new Set(ends.map((r) => r.memory.julukan))).toEqual(new Set(['Cumlaude', 'Founder', 'Aktivis', 'Pejuang']))
}, 10_000)
test('simpanan tahap 4 yang tamat membuka hari wisuda', () => {
  const story = new Story(CHAPTERS, { ...fresh('Budi'), bab: 8, status: s(3.4), pilihan: { lomba: 'kalah' } })
  expect(story).toMatchObject({ chapter: WISUDA, place: 'kos', semesters: 8 })
  expect(story.status.nilai).toHaveLength(8)
})
test('toga dipakai sejak misi kedua', () => { expect(WISUDA.missions.map((m) => !!m.toga)).toEqual([false, true, true, true]) })
test('naskah di panggung sah, dan kelima teman dipanggil', () => {
  for (const script of [PANGGILAN, AKHIR]) {
    expect(validate(script, 'mulai')).toEqual([])
    expect(Object.keys(script).length).toBeLessThanOrEqual(12)
    expect(JSON.stringify(script)).not.toContain('Alfan')
  }
  expect(Object.values(PANGGILAN).flatMap((l) => (l.naik ? [l.naik] : []))).toEqual(['ario', 'danis', 'zharif', 'alifio', 'fadhlan'])
})
test('sesudah sidang, obrolan makan tentang hidup setelah lulus', () => {
  expect(menu(9, 'warteg')).toBe(MAKAN[9].warteg)
  expect(menu(8, 'warteg')).not.toBe(MAKAN[9].warteg)
  expect(JSON.stringify(MAKAN[9])).not.toMatch(/sidang/i)
})
