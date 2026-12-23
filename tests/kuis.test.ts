import { batas, coret, detik, hasilPresentasi, hasilSidang, jawab, JEDA, juara, lanjut, mulai, putusan, type Kuis } from '../src/games/kuis.ts'
import { pilihPertanyaan, PRESENTASI, SIDANG } from '../src/story/pertanyaan.ts'
import { LECTURERS } from '../src/story/story.ts'

const k = mulai(PRESENTASI, 15, true), { benar } = PRESENTASI[0], salah = (benar + 1) % 4

test('waktu habis dihitung salah lalu maju ke pertanyaan berikutnya', () => { expect(lanjut(detik(k, 99))).toMatchObject({ nomor: 1, benar: 0, sisa: 15 }) })
test('bantuan tidak pernah mencoret jawaban benar dan hanya sekali', () => {
  PRESENTASI.forEach((p, i) => {
    const c = coret({ ...k, nomor: i })
    expect(c.dicoret).toHaveLength(2)
    expect(c.dicoret).not.toContain(p.benar)
    expect(coret(c)).toEqual(c)
  })
  expect(coret(mulai(PRESENTASI, 15, false)).dicoret).toEqual([])
})
test('jawaban yang dicoret tidak bisa dipilih, dan coretannya hilang di pertanyaan berikutnya', () => {
  const c = coret(k)
  expect(jawab(c, c.dicoret[0])).toEqual(c)
  expect(coret(lanjut(jawab(c, benar)))).toMatchObject({ nomor: 1, dicoret: [], bantuan: false })
})
test('menjawab dua kali tidak menggandakan nilai', () => {
  expect(jawab(jawab(k, benar), benar).benar).toBe(1)
  expect(jawab(jawab(k, salah), benar).benar).toBe(0)
  expect(jawab(k, 9)).toEqual(k)
})
test('reaksi penanya tampil sebentar lalu maju sendiri; sebelum dijawab tidak bisa dilewati', () => {
  expect(lanjut(k)).toEqual(k)
  const j = jawab(k, benar)
  expect(detik(j, JEDA / 2)).toMatchObject({ nomor: 0, jawab: benar })
  expect(detik(j, JEDA)).toMatchObject({ nomor: 1, jawab: null, sisa: 15 })
  expect(detik(j, 0)).toEqual(j)
})
test('pertanyaan yang sudah disiapkan mendapat lima detik lebih', () => {
  const siap = mulai(PRESENTASI, 15, true, ['desain'])
  PRESENTASI.forEach((p, i) => { if (i) expect(lanjut({ ...siap, nomor: i - 1, jawab: 0 }).sisa).toBe(p.jenis === 'desain' ? 20 : 15) })
  // Batas waktunya tetap selama hitungan mundur, supaya batangnya tidak melompat.
  const nomor = PRESENTASI.findIndex((p) => p.jenis === 'desain')
  expect(batas(detik({ ...siap, nomor, sisa: 20 }, 8))).toBe(20)
})
test('selesai setelah pertanyaan terakhir, dan tidak berubah lagi', () => {
  let a: Kuis = k
  for (const p of PRESENTASI) a = lanjut(jawab(a, p.benar))
  expect(a).toMatchObject({ selesai: true, benar: 5 })
  expect(detik(a, 9)).toEqual(a)
  expect(jawab(a, 0)).toEqual(a)
})
test('empat dari lima berarti menang', () => {
  expect([3, 4, 5].map(juara)).toEqual(['kalah', 'menang', 'menang'])
  expect(hasilPresentasi(4)).toEqual({ nilai: expect.closeTo(0.4), ingat: { lomba: 'menang' } })
})
test('pertanyaan presentasi sah dan letak jawabannya tidak bisa ditebak', () => {
  expect(PRESENTASI).toHaveLength(5)
  for (const p of PRESENTASI) {
    expect(new Set(p.jawaban).size).toBe(4)
    expect(p.jawaban[p.benar]).toBeDefined()
    expect(LECTURERS).toContain(p.who)
  }
  expect(new Set(PRESENTASI.map((p) => p.benar)).size).toBeGreaterThanOrEqual(3)
  // Jawaban benar bukan selalu yang paling panjang.
  expect(PRESENTASI.every((p) => p.jawaban[p.benar].length === Math.max(...p.jawaban.map((j) => j.length)))).toBe(false)
  for (const jenis of ['desain', 'data']) expect(PRESENTASI.filter((p) => p.jenis === jenis)).toHaveLength(2)
})

test('setiap gabungan ingatan memberi tepat enam pertanyaan', () => {
  for (const topik of ['tetap', 'sempit']) for (const berkas of ['tepat', 'telat']) expect(pilihPertanyaan(SIDANG, { topik, berkas }, 20)).toHaveLength(6)
})
test('dua pertanyaan sidang mengikuti pilihan bab 7, dan satu dari Pak Surya mengingat berkasnya', () => {
  const pilih = (topik: string, berkas: string) => pilihPertanyaan(SIDANG, { topik, berkas }, 20)
  const beda = (a: typeof SIDANG, b: typeof SIDANG) => a.filter((p) => !b.includes(p))
  expect(beda(pilih('tetap', 'tepat'), pilih('sempit', 'tepat'))).toHaveLength(2)
  expect(beda(pilih('tetap', 'tepat'), pilih('tetap', 'telat')).map((p) => p.who)).toEqual(['surya'])
  expect(new Set(pilih('tetap', 'tepat').map((p) => p.who))).toEqual(new Set(LECTURERS))
})
test('sidang selalu berakhir lulus', () => {
  expect([0, 3, 4, 6].map(putusan)).toEqual(['revisi', 'revisi', 'lulus', 'lulus'])
  expect(hasilSidang(6)).toEqual({ nilai: expect.closeTo(0.6), ingat: { sidang: 'lulus' } })
})
test('pertanyaan sidang sah dan letak jawabannya tidak bisa ditebak', () => {
  for (const p of SIDANG) {
    expect(new Set(p.jawaban).size).toBe(4)
    expect(p.jawaban[p.benar]).toBeDefined()
    expect(LECTURERS).toContain(p.who)
  }
  for (const topik of ['tetap', 'sempit']) for (const berkas of ['tepat', 'telat']) {
    const enam = pilihPertanyaan(SIDANG, { topik, berkas }, 20)
    expect(new Set(enam.map((p) => p.benar)).size).toBeGreaterThanOrEqual(3)
    expect(enam.every((p) => p.jawaban[p.benar].length === Math.max(...p.jawaban.map((j) => j.length)))).toBe(false)
  }
})
