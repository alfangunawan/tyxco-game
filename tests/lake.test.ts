import * as THREE from 'three'
import { waveNormals } from '../src/world/lake.ts'
import { bankRing } from '../src/world/shapes.ts'
import { buildGround } from '../src/world/ground.ts'
import type { P2 } from '../src/map/types.ts'

test('normal ombak menyambung di tepi', () => {
  const d = waveNormals(64).image.data as Uint8Array
  for (let y = 0; y < 64; y++) expect(Math.abs(d[y * 256] - d[y * 256 + 252])).toBeLessThan(24)
})
test('tepi danau melebar keluar untuk kedua arah cincin', () => {
  const r: P2[] = [[0, 0], [10, 0], [10, 10], [0, 10]]
  for (const x of [r, [...r].reverse()]) expect(Math.max(...bankRing(x, 2).map((p) => p[0]))).toBeCloseTo(12)
})
test('tanah berlubang di danau dan utuh di luarnya', () => {
  const ring: P2[] = [[0, 0], [10, 0], [10, 10], [0, 10]]
  const ground = buildGround({ buildings: [], roads: [], water: [{ id: 1, ring }] })
  const hits = (x: number, z: number) =>
    new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0)).intersectObject(ground).length
  expect(hits(5, 5)).toBe(0)
  expect(hits(15, 5)).toBe(1)
})
