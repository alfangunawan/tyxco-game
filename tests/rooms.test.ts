import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { DOORS, PLACES, SPOTS } from '../src/map/places.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { closest, Collider } from '../src/player/collision.ts'
import { RADIUS } from '../src/player/movement.ts'
import { LANDMARKS } from '../src/world/landmarks.ts'
import { createDormRoom } from '../src/world/rooms/asrama.ts'
import { createHall } from '../src/world/rooms/aula.ts'
import { createKosRoom } from '../src/world/rooms/kos.ts'
import { createLab } from '../src/world/rooms/lab.ts'
import { createHearingRoom } from '../src/world/rooms/sidang.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const CELL = 0.2
const wallsOf = (id: number) => { const b = map.buildings.find((x) => x.id === id)!; return LANDMARKS.get(id)?.solids?.(b) ?? [b.ring] }
const town = new Collider(map.buildings.flatMap((b) => wallsOf(b.id)))
const wallGap = (at: P2, id: number) => Math.min(...wallsOf(id).flatMap((ring) => ring.map((p, i) => {
  const q = closest(at, p, ring[(i + 1) % ring.length])
  return Math.hypot(q[0] - at[0], q[1] - at[1])
})))

/** Semua petak yang bisa dicapai pemain dari titik awal. */
function reachable(c: Collider, from: P2): P2[] {
  const start: P2 = [Math.round(from[0] / CELL), Math.round(from[1] / CELL)], seen = new Set([start.join()]), open = [start]
  for (const [i, j] of open) {
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next: P2 = [i + a, j + b]
      if (seen.has(next.join()) || Math.abs(next[0]) > 90 || Math.abs(next[1]) > 90 || c.blocked([next[0] * CELL, next[1] * CELL], RADIUS)) continue
      seen.add(next.join())
      open.push(next)
    }
  }
  return open.map(([i, j]) => [i * CELL, j * CELL])
}

test.each([['kamar', createDormRoom, 2.1, 3], ['lab', createLab, 4.5, 5.5], ['kos', createKosRoom, 1.5, 2], ['sidang', createHearingRoom, 3.5, 4.5], ['aula', createHall, 12, 16]] as const)('%s: pintu dan semua tempat terjangkau, dinding rapat, segitiga hemat', (_, create, halfX, halfZ) => {
  const room = create({}), c = new Collider(room.solids), area = reachable(c, room.spawn.pos)
  expect(c.blocked(room.spawn.pos, RADIUS)).toBe(false)
  // Kursi penguji menghalangi langkah, jadi cukup bisa didekati.
  for (const [id, p] of [['pintu', room.door] as const, ...Object.entries(room.spots).map(([id, s]) => [id, s.pos] as const)]) {
    expect(Math.min(...area.map((a) => Math.hypot(a[0] - p[0], a[1] - p[1]))), id).toBeLessThan(/penguji/.test(id) ? 0.8 : 0.3)
  }
  for (const [x, z] of area) expect(Math.abs(x) < halfX && Math.abs(z) < halfZ).toBe(true)
  let triangles = 0
  room.group.traverse((o) => { if (o instanceof THREE.Mesh) triangles += (o.geometry.index ?? o.geometry.getAttribute('position')).count / 3 })
  expect(triangles).toBeGreaterThan(500)
  expect(triangles).toBeLessThan(_ === 'aula' ? 250_000 : 60_000)
})
test('lab punya 24 kursi yang menghadap papan tulis', () => {
  const { seats } = createLab({})
  expect(seats).toHaveLength(24)
  for (const s of seats) expect(Math.cos(s.heading)).toBeCloseTo(-1)
})
test.each([['kamar', 1293369773], ['kelas', -1], ['kos', PLACES.kos], ['sidang', PLACES.tult]] as const)('pintu %s ada di luar gedung, dekat dindingnya, dan bebas', (id, building) => {
  expect(town.blocked(DOORS[id], RADIUS + 0.2)).toBe(false)
  expect(wallGap(DOORS[id], building)).toBeLessThan(6)
})
test('pintu aula di luar Convention Hall, paling jauh 8 m dari dindingnya', () => {
  expect(town.blocked(DOORS.aula, RADIUS + 0.2)).toBe(false)
  expect(wallGap(DOORS.aula, PLACES.conventionHall)).toBeLessThan(8)
})
test('aula: enam kursi depan menghadap panggung dan bisa didekati; panggung hanya dinaiki lewat tangga', () => {
  const hall = createHall({}), area = reachable(new Collider(hall.solids), hall.spawn.pos), high = (p: P2) => hall.rise!(p)
  expect(hall.seats).toHaveLength(6)
  for (const s of hall.seats) {
    expect(Math.cos(s.heading)).toBeCloseTo(-1)
    expect(Math.min(...area.map((p) => Math.hypot(p[0] - s.pos[0], p[1] - s.pos[1])))).toBeLessThan(0.8)
  }
  expect(high(hall.spots.panggung.pos)).toBeCloseTo(0.8)
  expect(high(hall.spots.tangga.pos)).toBe(0)
  const cells = new Set(area.map((p) => p.map((v) => Math.round(v / CELL)).join()))
  for (const [x, z] of area) for (const [dx, dz] of [[CELL, 0], [0, CELL]]) {
    const next: P2 = [x + dx, z + dz]
    if (cells.has(next.map((v) => Math.round(v / CELL)).join())) expect(Math.abs(high(next) - high([x, z])), `${x} ${z}`).toBeLessThan(0.2)
  }
  expect(hall.slide).toBeTypeOf('function')
})
test.each([['sc', PLACES.studentCenter], ['tult', PLACES.tult], ['rektorat', PLACES.rektorat], ['btp', PLACES.techPark]] as const)('titik kumpul %s di luar gedung dan dekat dindingnya', (id, building) => {
  expect(town.blocked(SPOTS[id], 1.2)).toBe(false)
  expect(wallGap(SPOTS[id], building)).toBeLessThan(8)
})
test('kamar kos: enam tempat lesehan, tidak berdempetan, semuanya terjangkau', () => {
  const room = createKosRoom({}), area = reachable(new Collider(room.solids), room.spawn.pos)
  expect(room.lounge).toBe(true)
  expect(room.seats).toHaveLength(6)
  for (const a of room.seats) {
    expect(Math.min(...area.map((p) => Math.hypot(p[0] - a.pos[0], p[1] - a.pos[1]))), `${a.pos}`).toBeLessThan(0.3)
    for (const b of room.seats) if (a !== b) expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeGreaterThan(0.55)
  }
})
test('ruang sidang: tiga penguji menghadap penyaji, sepuluh kursi penonton, layar bisa diganti isinya', () => {
  const { spots, seats, slide } = createHearingRoom({}), { penyaji } = spots
  for (const id of ['penguji1', 'penguji2', 'penguji3']) {
    const s = spots[id], d = Math.hypot(penyaji.pos[0] - s.pos[0], penyaji.pos[1] - s.pos[1])
    expect((Math.sin(s.heading) * (penyaji.pos[0] - s.pos[0]) + Math.cos(s.heading) * (penyaji.pos[1] - s.pos[1])) / d).toBeGreaterThan(0.5)
  }
  expect(seats).toHaveLength(10)
  expect(slide).toBeTypeOf('function')
})
