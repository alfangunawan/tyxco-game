import { readFileSync } from 'node:fs'
import type { MapData, P2 } from '../src/map/types.ts'
import { closest, Collider } from '../src/player/collision.ts'
import { buildingSigns, lampSpots } from '../src/world/street.ts'

const map = JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData
const solid = new Collider([...map.buildings.map((b) => b.ring), ...map.water.map((w) => w.ring)])
const roadGap = (p: P2) => Math.min(...map.roads.flatMap((r) => r.line.slice(1).map((b, i) => {
  const [x, z] = closest(p, r.line[i], b)
  return Math.hypot(p[0] - x, p[1] - z) - r.width / 2
})))

test('papan nama berdiri bebas di luar jalan, tanpa merek', () => {
  const signs = buildingSigns(map)
  expect(signs.length).toBeGreaterThan(15)
  for (const s of signs) {
    expect(solid.blocked(s.pos, 0.2), s.text).toBe(false)
    expect(roadGap(s.pos), s.text).toBeGreaterThan(0.2)
  }
  expect(signs.map((s) => s.text).join('|')).not.toMatch(/mart|starbucks|indomaret|alfamidi|smk/i)
})
test('lampu jalan berdiri di tepi jalan, bukan di jalan, gedung, atau air', () => {
  const lamps = lampSpots(map)
  expect(lamps.length).toBeGreaterThan(60)
  for (const p of lamps) {
    expect(solid.blocked(p, 0.3)).toBe(false)
    expect(roadGap(p)).toBeGreaterThan(0.2)
  }
})
