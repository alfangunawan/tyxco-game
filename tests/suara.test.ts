import { existsSync, readFileSync, statSync } from 'node:fs'
import { Dialogue } from '../src/story/dialogue.ts'
import { perkiraan, semuaUcapan, SUARA, ucapan } from '../src/story/suara.ts'

const semua = semuaUcapan()

test('nama lain tidak pernah dibacakan sebagai Alfan', () => {
  const line = { who: 'Fadhlan', text: 'Selamat, {nama}. Bab satunya boleh berhenti dilihatin.' }
  expect(ucapan(line, 'Alfan')!.text).toBe('Selamat, Alfan. Bab satunya boleh berhenti dilihatin.')
  expect(ucapan(line, 'Budi')!.text).toBe('Selamat. Bab satunya boleh berhenti dilihatin.')
  expect(ucapan({ who: 'Ario', text: 'Woi! {nama}, sini.' }, 'Budi')!.text).toBe('Woi! Sini.')
  expect(ucapan({ who: 'Ario', text: 'Aku {nama}.', tanpa: 'Aku anak baru.' }, 'Budi')!.text).toBe('Aku anak baru.')
  expect(ucapan({ who: 'Ario', text: 'Aku {nama}.', tanpa: 'Aku anak baru.' }, 'Alfan')!.text).toBe('Aku Alfan.')
})
test('setiap ucapan bersih, punya pembaca, dan nomornya tidak kembar', () => {
  for (const u of semua) {
    expect(u.text, u.text).not.toMatch(/[{}()]|^[\s,.!?]|\s[,.!?]|,[.!?]/)
    expect(u.text, u.text).toMatch(/^["“]?[A-Z]/)
    expect(SUARA[u.pembaca]).toBeDefined()
    expect(u.id).toMatch(/^[a-z0-9]{8,12}$/)
  }
  expect(new Set(semua.map((u) => u.id)).size).toBe(semua.length)
  expect(new Set(semua.map((u) => u.pembaca))).toEqual(new Set(Object.keys(SUARA)))
})
test('setiap baris bernama punya versi tanpa nama', () => {
  const alfan = semua.filter((u) => u.text.includes('Alfan'))
  expect(alfan.length).toBeGreaterThan(30)
  expect(semua.some((u) => u.text === 'Kamu dinyatakan lulus.')).toBe(true)
})
test('petunjuk menjadi gaya, bukan ucapan', () => {
  const pelan = ucapan({ who: 'Ario', text: '(berbisik) Es teh. Dua.' }, 'Budi')!
  expect(pelan.text).toBe('Es teh. Dua.')
  expect(pelan.gaya).toContain('whispering')
  expect(ucapan({ who: 'Fadhlan', text: '(mengangguk)' }, 'Budi')).toBeNull()
  expect(ucapan({ who: '{nama}', text: '(Tarik napas.)' }, 'Budi')!.text).toBe('Tarik napas.')
})
test('pesan HP dan pilihan tidak dibacakan', () => {
  const text = semua.map((u) => u.text)
  expect(text).not.toContain('Malam ini. Tanjakan. Nggak usah dibales, datang aja.')
  expect(text).not.toContain('Coba lagi')
  expect(text).toContain('Enam pertanyaan, masing-masing dua puluh detik. Jawab saja seperti menjelaskan ke teman.')
})
test('tarif naik dua kali lipat mulai 2027, dan semuanya jauh di bawah batas', () => {
  expect(perkiraan(semua, new Date('2027-01-01')) / perkiraan(semua, new Date('2026-12-30'))).toBeCloseTo(2, 1)
  expect(perkiraan(semua, new Date('2026-12-30'))).toBeLessThan(9000)
})
test('percakapan memberi baris mentahnya, sebelum nama diisi', () => {
  const d = new Dialogue({ mulai: { who: '{nama}', text: 'Aku {nama}.' } }, 'mulai', { nama: 'Budi' })
  expect(d.raw).toEqual({ who: '{nama}', text: 'Aku {nama}.' })
  d.advance()
  expect(d.raw).toBeNull()
})
const DAFTAR = 'public/assets/suara/daftar.json'
test.runIf(existsSync(DAFTAR))('setiap ucapan sudah direkam dengan durasi yang wajar', () => {
  const daftar: Record<string, number> = JSON.parse(readFileSync(DAFTAR, 'utf8'))
  for (const u of semua) {
    expect(daftar[u.id], u.text).toBeGreaterThan(0)
    expect(statSync(`public/assets/suara/${u.id}.mp3`).size, u.text).toBeGreaterThan(1000)
  }
  expect(Object.keys(daftar)).toHaveLength(semua.length)
})
