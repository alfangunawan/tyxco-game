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
test('jembatan bisa diseberangi, tetapi pemain tidak jatuh ke air di sampingnya', () => {
  const pond: [number, number][] = [[0, 0], [20, 0], [20, 20], [0, 20]]
  const c = new Collider([], [], { rings: [pond], bridges: [{ line: [[-5, 10], [25, 10]], width: 2 }] })
  expect(c.move([-3, 10], [23, 10], 0.35)[0]).toBeCloseTo(23, 1)
  // Berjalan serong: tertahan tepi jembatan tetapi tetap maju.
  let p: [number, number] = [2, 10]
  for (let i = 0; i < 100; i++) p = c.move(p, [p[0] + 0.05, p[1] + 0.05], 0.35)
  expect(p[0]).toBeGreaterThan(6)
  expect(p[1]).toBeLessThan(11)
  expect(c.blocked([10, 14], 0.35)).toBe(true)
  expect(c.move([-3, 4], [5, 4], 0.35)[0]).toBeLessThan(0)
})
test('jalan lebar di tepi kolam tidak menjadi jembatan', () => {
  const pond: [number, number][] = [[0, 0], [20, 0], [20, 20], [0, 20]]
  const c = new Collider([], [], { rings: [pond], bridges: [{ line: [[-5, -0.5], [25, -0.5]], width: 8 }] })
  expect(c.blocked([10, 2], 0.35)).toBe(true)
})
