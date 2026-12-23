import { BAB1, tertinggal } from '../src/story/bab1.ts'
import { BAB2 } from '../src/story/bab2.ts'
import { BAB3 } from '../src/story/bab3.ts'
import { MAKAN, menu } from '../src/story/makan.ts'
import { validate } from '../src/story/dialogue.ts'
import { CHAPTERS } from '../src/story/chapters.ts'
import { eat, ipk, START } from '../src/story/status.ts'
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

test('semua kombinasi pilihan dan hasil mini-game mencapai akhir bab 2', () => {
  const all = playAll([BAB1, BAB2])
  expect(all.length).toBeGreaterThanOrEqual(16)
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(2)
    expect(r.status.nilai[1]).toBeGreaterThanOrEqual(3)
    expect(r.status.uang).toBe(1000)
  }
  expect(Math.max(...all.map((r) => r.status.nilai[1]))).toBeCloseTo(3.95)
})
test('setiap kombinasi bab 1-3 mencapai akhir dengan tiga nilai', () => {
  const all = playAll([BAB1, BAB2, BAB3])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(3)
    expect(r.status.uang).toBe(1500)
  }
  const last = all.map((r) => r.status.nilai[2])
  expect(Math.min(...last)).toBeCloseTo(3.2)
  expect(Math.max(...last)).toBeCloseTo(3.5)
  expect(new Set(all.map((r) => r.memory.ukm))).toEqual(new Set(['musik', 'desain']))
})
test('Tyxco dipakai sebagai nama, dan artinya tidak dijelaskan', () => {
  const text = JSON.stringify(BAB2)
  expect(text).toContain("Artinya nggak usah dijelasin ke orang luar.")
  expect(text).not.toMatch(/pribumi|cina|china|tionghoa/i)
})
test('uang kosong tetap bisa makan', () => expect(eat({ ...START, uang: 0 }, true)).toMatchObject({ uang: 0, energi: 100, relasi: 25 }))
test('makan membayar 15 ribu, dan berkali-kali tidak menumpuk relasi', () => {
  const s = { ...START, energi: 30 }
  expect(eat(s, true)).toMatchObject({ uang: 485, energi: 70, relasi: 25 })
  expect(eat(s, false).relasi).toBe(s.relasi)
  expect(eat({ ...s, uang: 10 }, false).uang).toBe(10)
})
test('naskah makan sah di setiap bab, di kedua warung, juga saat dompet kosong', () => {
  for (const both of Object.values(MAKAN)) for (const { script } of Object.values(both)) {
    expect(validate(script, 'mulai')).toEqual([])
    expect(Object.keys(script).length).toBeLessThanOrEqual(12)
    expect(JSON.stringify(script)).not.toContain('Alfan')
  }
  // Setelah bab terakhir, naskah bab terakhir tetap dipakai.
  expect(menu(99, 'warteg')).toBe(MAKAN[Math.max(...Object.keys(MAKAN).map(Number))].warteg)
  expect(menu(1, 'tanjakan')).toBe(MAKAN[1].tanjakan)
})
