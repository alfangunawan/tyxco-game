import { sunFor } from '../src/world/sky.ts'

test('siang matahari tinggi, sore rendah di barat', () => {
  const s = sunFor('siang').direction, o = sunFor('sore').direction
  expect(s.y).toBeLessThan(-0.8)
  expect(o.y).toBeGreaterThan(-0.35)
  expect(o.y).toBeLessThan(0)
  expect(o.x).toBeGreaterThan(0.8)
})
test('malam redup kebiruan, hujan lebih redup dari siang', () => {
  const malam = sunFor('malam'), hujan = sunFor('hujan'), siang = sunFor('siang')
  expect(malam.intensity).toBeLessThanOrEqual(0.6)
  expect(malam.color & 0xff).toBeGreaterThan(malam.color >> 16)
  expect(malam.direction.y).toBeLessThan(-0.3)
  expect(hujan.intensity).toBeLessThan(siang.intensity / 2)
})
