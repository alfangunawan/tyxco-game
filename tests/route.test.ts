import { readFileSync } from 'node:fs'
import { createRouter, routeLength } from '../src/map/route.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { Collider } from '../src/player/collision.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const route = createRouter(map)
const walls = new Collider(map.buildings.map((b) => b.ring), [], { rings: map.water.map((w) => w.ring), bridges: map.roads })

test.each<[string, P2, P2, number]>([
  ['asrama ke danau', [-282, -425], [38, -186], 560],
  ['nanas ke tanjakan', [-105, -226], [-62, 512], 1350],
  ['nanas ke warteg', [-105, -226], [-205, 520], 1500],
])('rute %s wajar dan tidak menembus gedung atau air', (_, from, to, most) => {
  const path = route(from, to)
  expect(routeLength(path)).toBeLessThan(most)
  expect(Math.hypot(path[0][0] - from[0], path[0][1] - from[1])).toBeLessThan(45)
  const end = path.at(-1)!
  expect(Math.hypot(end[0] - to[0], end[1] - to[1])).toBeLessThan(20)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)
    for (let k = 0; k <= n; k++) {
      const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      expect(walls.blocked(p, 0.4), `${p}`).toBe(false)
    }
  }
})
test('rute ke titik yang sama tidak kosong dan tidak galat', () => {
  expect(route([38, -190], [38, -190]).length).toBeGreaterThan(0)
})
