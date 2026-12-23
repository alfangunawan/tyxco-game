import { apply, ipk, START } from '../src/story/status.ts'

test('akibat dijepit di batasnya dan uang tidak pernah minus', () => {
  expect(apply({ ...START, energi: 95, uang: 10 }, { energi: 40, uang: -15 })).toMatchObject({ energi: 100, uang: 0 })
  expect(apply(START, { energi: -500, relasi: -500 })).toMatchObject({ energi: 0, relasi: 0 })
})
test('IPK rata-rata semester yang selesai, paling tinggi 4, kosong sebelum ada nilai', () => {
  expect(ipk(START)).toBeNull()
  expect(ipk({ ...START, nilai: [3.5, 3.0] })).toBeCloseTo(3.25)
  expect(ipk({ ...START, nilai: [3.5, 3.0] }, 1)).toBeCloseTo(3.5)
  expect(ipk({ ...START, nilai: [3.5] }, 0)).toBeNull()
  expect(apply(apply(START, { semester: 3.2 }), { nilai: 0.9 }).nilai).toEqual([4])
})
test('status awal tidak ikut berubah', () => {
  apply(START, { semester: 3, uang: -100 })
  expect(START).toEqual({ nilai: [], energi: 80, uang: 500, relasi: 20 })
})
