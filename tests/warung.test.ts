import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { PLACES } from '../src/map/places.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { FollowCamera } from '../src/player/camera.ts'
import { closest, Collider, inside } from '../src/player/collision.ts'
import { nearestRoadPoint, RADIUS } from '../src/player/movement.ts'
import { powerLines } from '../src/world/sukabirus.ts'
import { createTanjakan, createWartegDanis } from '../src/world/warung.ts'

const map = JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData
const find = (key: 'tanjakan' | 'wartegDanis') => map.buildings.find((x) => x.id === PLACES[key])!
const both = [['tanjakan', createTanjakan], ['wartegDanis', createWartegDanis]] as const
const worldAround = (key: 'tanjakan' | 'wartegDanis', extra: P2[][]) =>
  new Collider([...map.buildings.filter((x) => x.id !== PLACES[key]).map((x) => x.ring), ...extra])

test.each(both)('%s bisa dimasuki dan punya enam kursi', (key, create) => {
  const b = find(key), w = create(b), c = worldAround(key, w.solids), road = nearestRoadPoint(w.door, map.roads)
  let p = road
  for (const goal of [w.door, w.inside]) p = c.move(p, goal, RADIUS)
  expect(Math.hypot(p[0] - w.inside[0], p[1] - w.inside[1])).toBeLessThan(0.3)
  expect(inside(p, b.ring)).toBe(true)
  for (const goal of [w.door, road]) p = c.move(p, goal, RADIUS)
  expect(Math.hypot(p[0] - road[0], p[1] - road[1])).toBeLessThan(0.3)
  expect(w.seats).toHaveLength(6)
  for (const s of w.seats) expect(inside(s.pos, b.ring)).toBe(true)
})
test.each(both)('%s tidak bisa dimasuki motor', (key, create) => {
  const w = create(find(key)), c = worldAround(key, [...w.solids, w.doorway])
  const end = c.move(nearestRoadPoint(w.door, map.roads), w.inside, 0.5)
  expect(Math.hypot(end[0] - w.inside[0], end[1] - w.inside[1])).toBeGreaterThan(1)
})
test.each(both)('%s: lantai naik landai dari jalan sampai ke dalam', (key, create) => {
  const w = create(find(key)), road = nearestRoadPoint(w.door, map.roads)
  let last = 0
  for (const [a, b] of [[road, w.door], [w.door, w.inside]]) {
    for (let k = 0; k <= 100; k++) {
      const h = w.height([a[0] + ((b[0] - a[0]) * k) / 100, a[1] + ((b[1] - a[1]) * k) / 100])
      expect(Math.abs(h - last)).toBeLessThan(0.05)
      last = h
    }
  }
  expect(last).toBeCloseTo(key === 'tanjakan' ? 0.5 : 0.04, 2)
  expect(w.height([0, 0])).toBe(0)
})
test('Tanjakan satu lantai dan kedua model tidak rusak', () => {
  expect(find('tanjakan').levels).toBe(1)
  for (const [key, create] of both) {
    const box = new THREE.Box3().setFromObject(create(find(key)).group)
    expect(box.max.y).toBeGreaterThan(3)
    expect(box.max.y).toBeLessThan(6.5)
  }
})
test('tiang listrik tidak berdiri di jalan, gedung, atau air', () => {
  const solid = new Collider([...map.buildings.map((b) => b.ring), ...map.water.map((w) => w.ring)]), { poles, spans } = powerLines(map)
  expect(poles.length).toBeGreaterThan(8)
  expect(spans.length).toBeGreaterThan(6)
  for (const p of poles) {
    expect(solid.blocked(p, 0.2)).toBe(false)
    for (const r of map.roads) for (let i = 1; i < r.line.length; i++) {
      const [x, z] = closest(p, r.line[i - 1], r.line[i])
      expect(Math.hypot(p[0] - x, p[1] - z), `jalan ${r.id}`).toBeGreaterThan(r.width / 2)
    }
  }
  for (const [a, b] of spans) expect(Math.hypot(poles[a][0] - poles[b][0], poles[a][1] - poles[b][1])).toBeLessThan(75)
})
test('kamera di dalam warung tetap di bawah plafon dan di atas lantai', () => {
  const w = createTanjakan(find('tanjakan'))
  vi.stubGlobal('document', { addEventListener() {} })
  const camera = new THREE.PerspectiveCamera(), follow = new FollowCamera(camera, {} as HTMLCanvasElement)
  const c = new Collider(w.walls), eye = new THREE.Vector3(w.inside[0], 0.5, w.inside[1])
  for (const pitch of [1.1, 0.3, -0.55]) for (let yaw = 0; yaw < 6.2; yaw += 0.4) {
    follow.yaw = yaw; follow.pitch = pitch
    follow.update(eye, 0.016, c, w)
    const p: P2 = [camera.position.x, camera.position.z]
    expect(camera.position.y).toBeLessThan(w.ceiling(p))
    expect(camera.position.y).toBeGreaterThan(w.height(p) + 0.1)
  }
  vi.unstubAllGlobals()
})
