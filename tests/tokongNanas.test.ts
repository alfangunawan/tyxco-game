import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { applyCorrections, CANOPY, GEDUNG_DAMAR, TOKONG_NANAS } from '../src/map/corrections.ts'
import type { MapData } from '../src/map/types.ts'
import { Collider } from '../src/player/collision.ts'
import { createTokongNanas } from '../src/world/tokongNanas.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const tower = () => map.buildings.find((b) => b.id === TOKONG_NANAS)!

test('label OSM yang salah dipindah: Tokong Nanas di barat Danau Galau, titik lama menjadi Gedung Damar', () => {
  const named = map.buildings.filter((b) => b.name === 'Gedung Tokong Nanas')
  expect(named.map((b) => b.id)).toEqual([TOKONG_NANAS])
  expect(named[0].levels).toBe(10)
  // Titik gedung menurut peta publik: -6.97296, 107.62964.
  expect(new Collider([named[0].ring]).blocked([-150, -226], 0)).toBe(true)
  const damar = map.buildings.find((b) => b.id === GEDUNG_DAMAR)!
  expect(damar.name).toBe('Gedung Damar')
  expect(damar.levels).toBeLessThan(5)
})
test('koreksi tidak menggandakan gedung bila dijalankan dua kali', () => {
  const twice = applyCorrections(applyCorrections(map))
  expect(twice.buildings.filter((b) => b.id === TOKONG_NANAS)).toHaveLength(1)
  expect(twice.buildings.some((b) => b.id === CANOPY)).toBe(false)
})
test('gedung tidak menutup jalan dan tidak menimpa gedung lain', () => {
  const solid = new Collider([tower().ring])
  for (const r of map.roads) for (const p of r.line) expect(solid.blocked(p, 0), `jalan ${r.id}`).toBe(false)
  for (const b of map.buildings) {
    if (b.id !== TOKONG_NANAS) for (const p of b.ring) expect(solid.blocked(p, 0), `gedung ${b.id}`).toBe(false)
  }
})
test('model mengikuti denah dan setinggi 10 lantai', () => {
  const b = tower(), box = new THREE.Box3().setFromObject(createTokongNanas(b))
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  expect(box.max.y).toBeGreaterThanOrEqual(35)
  expect(box.max.y).toBeLessThan(45)
  expect(box.min.x).toBeCloseTo(Math.min(...xs), 0)
  expect(box.min.z).toBeCloseTo(Math.min(...zs), 0)
  expect(box.max.z).toBeCloseTo(Math.max(...zs), 0)
  // Kanopi pintu masuk menjorok ke timur.
  expect(box.max.x - Math.max(...xs)).toBeGreaterThan(5)
  expect(box.max.x - Math.max(...xs)).toBeLessThan(10)
})
