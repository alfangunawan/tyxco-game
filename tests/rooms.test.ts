import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { DOORS } from '../src/map/places.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { closest, Collider } from '../src/player/collision.ts'
import { RADIUS } from '../src/player/movement.ts'
import { LANDMARKS } from '../src/world/landmarks.ts'
import { createDormRoom, createLab } from '../src/world/rooms.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const CELL = 0.2

/** Semua petak yang bisa dicapai pemain dari titik awal. */
function reachable(c: Collider, from: P2): P2[] {
  const start: P2 = [Math.round(from[0] / CELL), Math.round(from[1] / CELL)], seen = new Set([start.join()]), open = [start]
  for (const [i, j] of open) {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next: P2 = [i + a, j + b]
      if (seen.has(next.join()) || Math.abs(next[0]) > 60 || Math.abs(next[1]) > 60 || c.blocked([next[0] * CELL, next[1] * CELL], RADIUS)) continue
      seen.add(next.join())
      open.push(next)
    }
  }
  return open.map(([i, j]) => [i * CELL, j * CELL])
}

test.each([['kamar', createDormRoom, 2.1, 3], ['lab', createLab, 4.5, 5.5]] as const)('%s: pintu dan semua tempat terjangkau, dinding rapat, segitiga hemat', (_, create, halfX, halfZ) => {
  const room = create({}), c = new Collider(room.solids), area = reachable(c, room.spawn.pos)
  expect(c.blocked(room.spawn.pos, RADIUS)).toBe(false)
  for (const p of [room.door, ...Object.values(room.spots).map((s) => s.pos)]) {
    expect(Math.min(...area.map((a) => Math.hypot(a[0] - p[0], a[1] - p[1]))), `${p}`).toBeLessThan(0.3)
  }
  for (const [x, z] of area) expect(Math.abs(x) < halfX && Math.abs(z) < halfZ).toBe(true)
  let triangles = 0
  room.group.traverse((o) => { if (o instanceof THREE.Mesh) triangles += (o.geometry.index ?? o.geometry.getAttribute('position')).count / 3 })
  expect(triangles).toBeGreaterThan(500)
  expect(triangles).toBeLessThan(60_000)
})
test('lab punya 24 kursi yang menghadap papan tulis', () => {
  const { seats } = createLab({})
  expect(seats).toHaveLength(24)
  for (const s of seats) expect(Math.cos(s.heading)).toBeCloseTo(-1)
})
test.each([['kamar', 1293369773], ['kelas', -1]] as const)('pintu %s ada di luar gedung, dekat dindingnya, dan bebas', (id, building) => {
  const b = map.buildings.find((x) => x.id === building)!, walls = LANDMARKS.get(building)?.solids?.(b) ?? [b.ring]
  const door = DOORS[id]
  expect(new Collider(map.buildings.flatMap((x) => LANDMARKS.get(x.id)?.solids?.(x) ?? [x.ring])).blocked(door, RADIUS + 0.2)).toBe(false)
  const away = Math.min(...walls.flatMap((ring) => ring.map((p, i) => { const q = closest(door, p, ring[(i + 1) % ring.length]); return Math.hypot(q[0] - door[0], q[1] - door[1]) })))
  expect(away).toBeLessThan(6)
})
