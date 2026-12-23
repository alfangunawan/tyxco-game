import { nextScale } from '../src/core/quality.ts'
import { benchResult } from '../src/bench.ts'

test('resolusi turun saat berat, naik saat longgar, dan terbatas', () => {
  expect(nextScale(1, 40)).toBeLessThan(1)
  expect(nextScale(0.7, 10)).toBeGreaterThan(0.7)
  expect(nextScale(0.7, 16.7)).toBeGreaterThan(0.7)
  expect(nextScale(0.8, 18)).toBe(0.8)
  expect(nextScale(0.5, 99)).toBe(0.5)
  expect(nextScale(1, 5)).toBe(1)
})
test('hasil bench memisahkan rata-rata dan 1% frame terlambat', () => {
  const frames = [...Array(99).fill(10), 50]
  const r = benchResult(frames.map((ms) => ({ spot: 'a', ms })))
  expect(r.avgFps).toBeCloseTo(96.2, 1)
  expect(r.low1Fps).toBe(20)
})
test('hasil bench melaporkan 1% terlambat tiap titik', () => {
  const r = benchResult([...Array(100).fill({ spot: 'a', ms: 10 }), ...Array(100).fill({ spot: 'b', ms: 40 })])
  expect(r.spots).toEqual([{ name: 'a', avgFps: 100, low1Fps: 100 }, { name: 'b', avgFps: 25, low1Fps: 25 }])
})
test('jeda panjang tidak menurunkan resolusi', () => expect(nextScale(1, 900)).toBe(1))
test('pantulan danau hanya dihitung dari dekat', async () => {
  const { reflects } = await import('../src/world/lake.ts')
  const ring: [number, number][] = [[0, 0], [100, 0], [100, 50], [0, 50]]
  expect(reflects(ring, 50, 60)).toBe(true)
  expect(reflects(ring, -100, 25)).toBe(true)
  expect(reflects(ring, 50, 650)).toBe(false)
})
