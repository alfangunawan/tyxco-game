import earcut from 'earcut'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Building, P2 } from '../map/types.ts'

const CHUNK = 100

function signedArea(ring: P2[]): number {
  return ring.reduce((sum, [x, z], i) => {
    const [nx, nz] = ring[(i + 1) % ring.length]
    return sum + x * nz - nx * z
  }, 0) / 2
}

/** Cincin dengan arah putar seragam, sehingga sisi luar selalu (dz, -dx). */
export const oriented = (ring: P2[]): P2[] => (signedArea(ring) > 0 ? ring : [...ring].reverse())

/** Denah menjadi balok. Atribut uv dalam meter: dinding (panjang, tinggi), atap (x, z). */
export function extrude(b: Building): THREE.BufferGeometry {
  const ring = oriented(b.ring), h = b.height
  const position: number[] = [], normal: number[] = [], uv: number[] = []
  const push = (x: number, y: number, z: number, n: number[], u: number, v: number) => {
    position.push(x, y, z); normal.push(n[0], n[1], n[2]); uv.push(u, v)
  }
  let along = 0
  ring.forEach(([x1, z1], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length]
    const len = Math.hypot(x2 - x1, z2 - z1)
    const n = [(z2 - z1) / len, 0, -(x2 - x1) / len]
    const end = along + len
    push(x1, 0, z1, n, along, 0); push(x2, h, z2, n, end, h); push(x2, 0, z2, n, end, 0)
    push(x1, 0, z1, n, along, 0); push(x1, h, z1, n, along, h); push(x2, h, z2, n, end, h)
    along = end
  })
  const up = [0, 1, 0]
  const tris = earcut(ring.flat())
  for (let i = 0; i < tris.length; i += 3) {
    let [a, c, d] = [ring[tris[i]], ring[tris[i + 1]], ring[tris[i + 2]]]
    if ((c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) < 0) [c, d] = [d, c]
    for (const [x, z] of [a, c, d]) push(x, h, z, up, x, z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
}

const WALLS = [0xd9d2c3, 0xcfc4ae, 0xe2ddd2, 0xc8b79c, 0xb9bdb8, 0xd8c7a8].map((c) => new THREE.Color(c))

function tint(g: THREE.BufferGeometry, id: number): THREE.BufferGeometry {
  const wall = WALLS[id % WALLS.length], roof = new THREE.Color(0x8d5a44)
  const n = g.getAttribute('normal')
  const color = new Float32Array(n.count * 3)
  for (let i = 0; i < n.count; i++) (n.getY(i) > 0.5 ? roof : wall).toArray(color, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  return g
}

/** Satu mesh per petak 100 m, supaya petak di luar layar tidak ikut digambar. */
export function buildBuildings(
  list: Building[], skip: Set<number>,
  material: THREE.Material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
): THREE.Group {
  const chunks = new Map<string, THREE.BufferGeometry[]>()
  for (const b of list) {
    if (skip.has(b.id)) continue
    const key = `${Math.floor(b.ring[0][0] / CHUNK)},${Math.floor(b.ring[0][1] / CHUNK)}`
    const chunk = chunks.get(key) ?? []
    chunk.push(tint(extrude(b), b.id))
    chunks.set(key, chunk)
  }
  const group = new THREE.Group()
  for (const parts of chunks.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    parts.forEach((p) => p.dispose())
  }
  return group
}
