import { hasilBerkas, advance, hasilAngkut, hasilKelas, mulai, type Antar } from '../src/games/antar.ts'
import type { P2 } from '../src/map/types.ts'

const FAR: P2 = [500, 0], diam = { pos: [0, 0] as P2, speed: 0, turn: 0, hit: false }
/** Sepuluh detik di jalan dengan gaya mengemudi yang sama. */
const tempuh = (at: Partial<typeof diam>, seconds = 10) => {
  let a = mulai([FAR], 240, 3)
  for (let t = 0; t < seconds; t += 0.1) a = advance(a, { ...diam, ...at }, 0.1)
  return a
}

test('melaju pelan di tikungan menyelamatkan semua kardus', () => { expect(tempuh({ turn: 2, speed: 6 }).muatan).toBe(3) })
test('ngebut di tikungan menjatuhkan kardus satu per satu, tidak pernah minus', () => {
  const a = tempuh({ turn: 5, speed: 11 })
  expect(a.muatan).toBeLessThan(3)
  expect(a.muatan).toBeGreaterThanOrEqual(0)
  expect(tempuh({ turn: 5, speed: 11 }, 60).muatan).toBe(0)
})
test('satu tikungan kencang yang singkat belum menjatuhkan apa pun, dan goyangnya reda saat lurus', () => {
  let a = mulai([FAR], 240, 3)
  for (let i = 0; i < 8; i++) a = advance(a, { ...diam, turn: 5, speed: 11 }, 0.1)
  expect(a).toMatchObject({ muatan: 3 })
  expect(a.goyang).toBeGreaterThan(0.3)
  for (let i = 0; i < 60; i++) a = advance(a, { ...diam, speed: 11 }, 0.1)
  expect(a.goyang).toBe(0)
})
test('menabrak kencang mengguncang muatan, menyenggol pelan tidak', () => {
  const crash = (speed: number) => advance(advance(mulai([FAR], 240, 3), { ...diam, speed, hit: true }, 0.02), { ...diam, speed, hit: true }, 0.02)
  expect(crash(9).muatan).toBe(2)
  expect(crash(3)).toMatchObject({ muatan: 3, goyang: 0 })
})
test('waktu habis mengakhiri tanpa macet, dt 0 tidak mengubah apa pun', () => {
  const a = mulai([FAR], 240, 3)
  expect(advance(a, diam, 999)).toMatchObject({ state: 'habis', sisa: 0 })
  expect(advance(a, diam, 0)).toEqual(a)
  const end = advance(a, diam, 999)
  expect(advance(end, { ...diam, pos: FAR }, 1)).toEqual(end)
})
test('sampai harus pelan: lewat sambil ngebut belum dihitung', () => {
  const a = mulai([FAR], 240, 3)
  expect(advance(a, { ...diam, pos: [497, 3], speed: 9 }, 0.1).state).toBe('jalan')
  expect(advance(a, { ...diam, pos: [497, 3], speed: 1.5 }, 0.1).state).toBe('selesai')
  expect(advance(a, { ...diam, pos: [490, 0] }, 0.1).state).toBe('jalan')
})
test('tiga titik boleh didatangi dalam urutan apa pun', () => {
  const titik: P2[] = [[0, 0], [100, 0], [0, 100]]
  for (const urutan of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    let a: Antar = mulai(titik, 300)
    for (const [n, i] of urutan.entries()) {
      expect(a.state).toBe('jalan')
      a = advance(a, { ...diam, pos: titik[i] }, 0.1)
      expect(a.sampai.filter(Boolean)).toHaveLength(n + 1)
    }
    expect(a.state).toBe('selesai')
  }
})
test('nilai angkut 0,1 tiap kardus, juga saat terlambat', () => {
  expect(hasilAngkut({ ...mulai([FAR], 240, 3), state: 'selesai' })).toEqual({ nilai: expect.closeTo(0.3), ingat: { kardus: 'utuh', pindahan: 'tepat' } })
  expect(hasilAngkut({ ...mulai([FAR], 240, 1), state: 'habis' })).toEqual({ nilai: expect.closeTo(0.1), ingat: { kardus: 'jatuh', pindahan: 'telat' } })
})
test('tidak telat menambah nilai 0,2', () => {
  expect(hasilKelas({ ...mulai([FAR], 180), state: 'selesai' })).toEqual({ nilai: 0.2, ingat: { kelas: 'tepat' } })
  expect(hasilKelas({ ...mulai([FAR], 180), state: 'habis' })).toEqual({ nilai: 0, ingat: { kelas: 'telat' } })
})
test('berkas tepat waktu menambah nilai; telat tidak mengurangi', () => {
  const tiga = mulai([[0, 0], [50, 0], [100, 0]], 300)
  expect(hasilBerkas({ ...tiga, state: 'selesai' })).toEqual({ nilai: 0.2, ingat: { berkas: 'tepat' } })
  expect(hasilBerkas({ ...tiga, state: 'habis' })).toEqual({ nilai: 0, ingat: { berkas: 'telat' } })
})
