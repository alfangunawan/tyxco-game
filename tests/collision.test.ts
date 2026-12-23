import { Collider } from '../src/player/collision.ts'

const c = new Collider([[[0, 0], [10, 0], [10, 10], [0, 10]]])

test('dinding menahan dan pemain meluncur menyusurinya', () => {
  const p = c.move([-1, 5], [1, 6], 0.35)
  expect(p[0]).toBeLessThanOrEqual(-0.34)
  expect(p[1]).toBeGreaterThan(5)
})
test('langkah besar tidak menembus gedung', () => {
  expect(c.move([-1, 5], [20, 5], 0.35)[0]).toBeLessThan(0)
})
test('posisi di dalam gedung digeser ke tempat bebas', () => {
  expect(c.blocked([5, 5], 0.35)).toBe(true)
  expect(c.blocked(c.nearestFree([5, 5], 0.35), 0.35)).toBe(false)
})
test('sudut sempit di antara dua gedung tidak bisa ditembus', () => {
  const gap = new Collider([[[0, 0], [10, 0], [10, 10], [0, 10]], [[0, 10.4], [10, 10.4], [10, 20], [0, 20]]])
  expect(gap.move([-1, 10.2], [5, 10.2], 0.35)[0]).toBeLessThan(0)
})
test('garis jalan bisa dipakai sebagai area terlarang', () => {
  const road = new Collider([], [[[0, 0], [100, 0]]])
  expect(road.blocked([50, 2], 3)).toBe(true)
  expect(road.blocked([50, 4], 3)).toBe(false)
})
