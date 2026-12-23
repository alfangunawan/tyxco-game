import { BAB1, tertinggal } from '../src/story/bab1.ts'
import { validate } from '../src/story/dialogue.ts'
import { CHAPTERS } from '../src/story/chapters.ts'
import { ipk } from '../src/story/status.ts'
import { playAll, scripts } from './playthrough.ts'

test.each(CHAPTERS.map((c) => [c.title, c] as const))('naskah bab %s sah, ringkas, dan tidak menyebut nama Alfan', (_, chapter) => {
  for (const s of scripts(chapter)) {
    expect(validate(s, 'mulai')).toEqual([])
    expect(Object.keys(s).length).toBeLessThanOrEqual(12)
    expect(JSON.stringify(s)).not.toContain('Alfan')
  }
})
test('pilihan setelah tertinggal sah', () => expect(validate(tertinggal, 'mulai')).toEqual([]))
test('semua kombinasi pilihan bab 1 mencapai akhir bab', () => {
  const ends = playAll([BAB1])
  expect(ends.length).toBeGreaterThanOrEqual(8)
  expect(ends.every((r) => r.step === null)).toBe(true)
  for (const { status } of ends) {
    expect(status.nilai).toHaveLength(1)
    expect(ipk(status)).toBeGreaterThanOrEqual(3.2)
    expect(status.relasi).toBeGreaterThan(20)
  }
})
test('nama Tyxco belum disebut di bab 1', () => expect(JSON.stringify(BAB1)).not.toMatch(/tyxco/i))
