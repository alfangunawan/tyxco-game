import { batal, detik, hasilArgumen, hasilPraktikum as hasil, mulai as mulaiSusun, periksa, pilih, type Susun } from '../src/games/susun.ts'
import { ARGUMEN, SOAL } from '../src/story/soal.ts'

const WAKTU = 150, mulai = () => mulaiSusun(SOAL, WAKTU)
const susun = (p: Susun, urutan: number[]) => urutan.reduce(pilih, p)
const benar = (p: Susun) => periksa(susun(p, SOAL[p.soal].urutan[0]))

test('setiap urutan yang dianggap benar memakai semua potongan sekali', () => {
  expect(SOAL).toHaveLength(3)
  for (const { potongan, urutan } of SOAL) {
    for (const u of urutan) expect([...u].sort((a, b) => a - b)).toEqual(potongan.map((_, i) => i))
    expect(new Set(potongan).size).toBe(potongan.length)
    expect(potongan.length).toBeLessThanOrEqual(9) // dipilih dengan tombol angka
    // Potongan yang ditampilkan berurutan tidak boleh langsung menjadi jawabannya.
    expect(urutan).not.toContainEqual(potongan.map((_, i) => i))
  }
})
test('jawaban benar menuju soal berikutnya, dan soal terakhir menyelesaikan', () => {
  let p = benar(mulai())
  expect(p).toMatchObject({ soal: 1, benar: 1, susunan: [], selesai: false })
  p = benar(benar(p))
  expect(p).toMatchObject({ benar: 3, selesai: true })
  expect(benar({ ...p, soal: 2 })).toMatchObject({ benar: 3 })
})
test('semua urutan yang sah diterima', () => {
  SOAL.forEach(({ urutan }, soal) => { for (const u of urutan) expect(periksa(susun({ ...mulai(), soal }, u)).benar).toBe(1) })
})
test('jawaban salah menunjuk baris pertama yang keliru dan boleh diperbaiki', () => {
  const [a, b, c, ...rest] = SOAL[1].urutan[0]
  const p = periksa(susun({ ...mulai(), soal: 1 }, [a, c, b, ...rest]))
  expect(p).toMatchObject({ soal: 1, benar: 0, salah: 1 })
  expect(periksa(susun(batal(p, 1), [b, c, ...rest])).benar).toBe(1)
  expect(batal(p).susunan).toHaveLength(rest.length + 2)
  expect(batal(p).salah).toBeNull()
})
test('potongan yang sudah dipakai, tidak ada, atau belum lengkap diabaikan', () => {
  const p = pilih(mulai(), 2)
  expect(pilih(p, 2)).toEqual(p)
  expect(pilih(p, 99)).toEqual(p)
  expect(periksa(p)).toEqual(p)
  expect(batal(mulai())).toEqual(mulai())
})
test('waktu habis menyelesaikan praktikum dengan jumlah benar apa adanya', () => {
  const p = benar(mulai())
  expect(detik(p, 10)).toMatchObject({ sisa: WAKTU - 10, selesai: false })
  const end = detik(p, 999)
  expect(end).toMatchObject({ selesai: true, benar: 1, sisa: 0 })
  expect(pilih(end, 0)).toEqual(end)
})
test('nilai mengikuti jumlah soal yang benar', () => {
  expect([0, 1, 3].map(hasil)).toEqual([{ nilai: 0, ingat: { praktikum: 'nol' } }, { nilai: 0.25, ingat: { praktikum: 'sebagian' } }, { nilai: 0.75, ingat: { praktikum: 'semua' } }])
})

const kartu = (soal: number) => ({ ...mulaiSusun(ARGUMEN, 180), soal })
test('argumen: susunan lengkap tanpa pengecoh benar, dan tiap rantai hanya punya satu urutan', () => {
  expect(ARGUMEN).toHaveLength(3)
  ARGUMEN.forEach(({ potongan, urutan, pengecoh }, soal) => {
    expect(potongan).toHaveLength(5)
    expect(pengecoh).toHaveLength(1)
    expect(urutan).toHaveLength(1)
    expect([...urutan[0], ...pengecoh!].sort()).toEqual([0, 1, 2, 3, 4])
    expect(periksa(susun(kartu(soal), urutan[0])).benar).toBe(1)
  })
  // Letak pengecohnya berbeda-beda, supaya tidak bisa ditebak dari nomornya.
  expect(new Set(ARGUMEN.map((s) => s.pengecoh![0])).size).toBe(3)
})
test('argumen: susunan yang memakai pengecoh tidak pernah benar, dan menunjuk kartunya', () => {
  ARGUMEN.forEach(({ urutan: [u], pengecoh }, soal) => {
    for (let at = 0; at < 4; at++) {
      const p = periksa(susun(kartu(soal), u.map((k, i) => (i === at ? pengecoh![0] : k))))
      expect(p).toMatchObject({ benar: 0, salah: at, soal })
    }
  })
})
test('kartu kelima diabaikan setelah empat baris terisi', () => {
  const p = susun(kartu(0), ARGUMEN[0].urutan[0])
  expect(pilih(p, ARGUMEN[0].pengecoh![0])).toEqual(p)
})
test('nilai argumen 0,2 tiap rantai', () => {
  expect(hasilArgumen(0)).toEqual({ nilai: 0, ingat: { argumen: 'nol' } })
  expect(hasilArgumen(2)).toEqual({ nilai: 0.4, ingat: { argumen: 'sebagian' } })
  expect(hasilArgumen(3)).toEqual({ nilai: expect.closeTo(0.6), ingat: { argumen: 'semua' } })
})
