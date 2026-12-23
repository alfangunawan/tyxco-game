import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import type { MapData, P2 } from '../src/map/types.ts'
import { Collider } from '../src/player/collision.ts'
import { litWindow } from '../src/world/facade.ts'
import { createMotor } from '../src/world/motor.ts'
import { createNight, nearestLamps, type LampSpot } from '../src/world/night.ts'
import { createRain, wetness } from '../src/world/rain.ts'
import { lampSpots } from '../src/world/street.ts'
import { poleLamps, powerLines } from '../src/world/sukabirus.ts'

const map = JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData
const lamp = (x: number, z: number): LampSpot => ({ pos: [x, z], height: 3, power: 20 })
const row = Array.from({ length: 20 }, (_, i) => lamp(i * 10, 0))
const lit = (group: THREE.Object3D) => {
  const lights: THREE.PointLight[] = []
  group.traverseVisible((o) => { if (o instanceof THREE.PointLight) lights.push(o) })
  return lights
}
const eye = (x: number) => new THREE.Vector3(x, 1.7, 0)

test('enam lampu terdekat, tanpa ganda', () => {
  const near = nearestLamps(row, [42, 0], 6)
  expect(near.map((l) => l.pos[0]).sort((a, b) => a - b)).toEqual([20, 30, 40, 50, 60, 70])
  expect(new Set(near).size).toBe(6)
  expect(nearestLamps(row.slice(0, 2), [0, 0], 6)).toHaveLength(2)
})
test('lampu hanya ada di dunia saat malam', () => {
  const night = createNight(row)
  expect(lit(night.group)).toHaveLength(0)
  night.set(true)
  night.update(eye(42), 0)
  expect(lit(night.group)).toHaveLength(6)
  night.set(false)
  expect(lit(night.group)).toHaveLength(0)
  let left = 0
  night.group.traverse((o) => { if (o instanceof THREE.Light) left++ })
  expect(left).toBe(0)
})
test('lampu titik mengikuti pemain, dan memudar sebelum pindah tiang', () => {
  const night = createNight(row)
  night.set(true)
  night.update(eye(42), 0)
  const before = lit(night.group).map((l) => l.position.x)
  expect(before.sort((a, b) => a - b)).toEqual([20, 30, 40, 50, 60, 70])
  night.update(eye(142), 0.1)
  // Belum pindah: masih di tempat lama, tetapi lebih redup.
  expect(lit(night.group).map((l) => l.position.x).sort((a, b) => a - b)).toEqual(before)
  expect(Math.max(...lit(night.group).map((l) => l.intensity))).toBeLessThan(20)
  for (let i = 0; i < 30; i++) night.update(eye(142), 0.1)
  expect(lit(night.group).map((l) => l.position.x).sort((a, b) => a - b)).toEqual([120, 130, 140, 150, 160, 170])
  expect(Math.min(...lit(night.group).map((l) => l.intensity))).toBeGreaterThan(19)
})
test('sekitar sepertiga jendela menyala, selalu yang sama', () => {
  for (const seed of [0.2, 0.55, -0.8]) {
    const all = Array.from({ length: 900 }, (_, i) => litWindow(seed, i % 30, Math.floor(i / 30)))
    const share = all.filter(Boolean).length / all.length
    expect(share).toBeGreaterThan(0.25)
    expect(share).toBeLessThan(0.4)
    expect(Array.from({ length: 900 }, (_, i) => litWindow(seed, i % 30, Math.floor(i / 30)))).toEqual(all)
  }
})
test('Danau Galau dan Jalan Sukabirus punya lampu yang tidak di air atau di dalam gedung', () => {
  const solid = new Collider([...map.buildings.map((b) => b.ring), ...map.water.map((w) => w.ring)])
  const spots = lampSpots(map), poles = poleLamps(map)
  const within = (list: P2[], [x, z]: P2, d: number) => list.filter((p) => Math.hypot(p[0] - x, p[1] - z) < d).length
  expect(within(spots, [38, -186], 30)).toBeGreaterThanOrEqual(2)
  expect(within(spots, [38, -186], 3)).toBe(0)
  for (const p of spots) expect(solid.blocked(p, 0.3)).toBe(false)
  expect(poles).toHaveLength(powerLines(map).poles.length)
  for (const l of poles) expect(l.height).toBeGreaterThan(4)
})
test('lampu motor hanya terang saat dinaiki malam hari', () => {
  const motor = createMotor(), beam = () => {
    let sum = -1
    motor.object.traverseVisible((o) => { if (o instanceof THREE.SpotLight) sum = o.intensity })
    return sum
  }
  expect(beam()).toBe(-1)
  motor.headlight(true, false)
  expect(beam()).toBe(0)
  motor.headlight(true, true)
  expect(beam()).toBeGreaterThan(10)
  motor.headlight(false, true)
  expect(beam()).toBe(-1)
})
test('hujan bisa dimatikan, dan jalan kering kembali seperti semula', () => {
  const rain = createRain()
  expect(rain.object.visible).toBe(false)
  rain.set(true)
  expect(rain.object.visible).toBe(true)
  rain.set(false)
  expect(rain.object.visible).toBe(false)
  const road = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 1 }), wet = wetness([road]), dry = road.color.r
  wet(true)
  wet(true)
  expect(road.roughness).toBeCloseTo(0.25)
  expect(road.color.r).toBeCloseTo(dry * 0.6)
  wet(false)
  expect(road.roughness).toBe(1)
  expect(road.color.r).toBeCloseTo(dry)
})
