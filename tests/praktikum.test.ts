import { batal, detik, hasil, mulai, periksa, pilih, SOAL, WAKTU, type Praktikum } from '../src/games/praktikum.ts'

const susun = (p: Praktikum, urutan: number[]) => urutan.reduce(pilih, p)
const benar = (p: Praktikum) => periksa(susun(p, SOAL[p.soal].urutan[0]))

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
  expect([0, 1, 3].map(hasil)).toEqual([{ nilai: 0, kata: 'nol' }, { nilai: 0.25, kata: 'sebagian' }, { nilai: 0.75, kata: 'semua' }])
})
