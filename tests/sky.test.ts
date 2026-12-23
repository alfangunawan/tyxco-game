import { sunFor } from '../src/world/sky.ts'

test('siang matahari tinggi, sore rendah di barat', () => {
  const s = sunFor('siang').direction, o = sunFor('sore').direction
  expect(s.y).toBeLessThan(-0.8)
  expect(o.y).toBeGreaterThan(-0.35)
  expect(o.y).toBeLessThan(0)
  expect(o.x).toBeGreaterThan(0.8)
})
