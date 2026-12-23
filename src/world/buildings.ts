import earcut from 'earcut'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Building, P2 } from '../map/types.ts'
import { band, bankRing, oriented } from './shapes.ts'

const CHUNK = 100

/** Denah menjadi balok. Atribut uv dalam meter: dinding (panjang, tinggi), atap (x, z). */
export function extrude(b: Building): THREE.BufferGeometry {
  const ring = oriented(b.ring), h = b.height
  const position: number[] = [], normal: number[] = [], uv: number[] = [], wall: number[] = []
  const push = (x: number, y: number, z: number, n: number[], u: number, v: number, w = [0, 0, 0]) => {
    position.push(x, y, z); normal.push(n[0], n[1], n[2]); uv.push(u, v); wall.push(w[0], w[1], w[2])
  }
  let along = 0
  ring.forEach(([x1, z1], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length]
    const len = Math.hypot(x2 - x1, z2 - z1)
    const n = [(z2 - z1) / len, 0, -(x2 - x1) / len]
    const end = along + len
    const left = [0, len, h], right = [len, len, h]
    push(x1, 0, z1, n, along, 0, left); push(x2, h, z2, n, end, h, right); push(x2, 0, z2, n, end, 0, right)
    push(x1, 0, z1, n, along, 0, left); push(x1, h, z1, n, along, h, left); push(x2, h, z2, n, end, h, right)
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
  g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 3))
  return g
}

const HOUSE_WALLS = [0xe8e0cf, 0xd8cbb0, 0xf0ece2, 0xc9b896, 0xb9c4bd, 0xe0c9a0, 0xc7cdd0, 0xd9b8a0].map((c) => new THREE.Color(c))
const CAMPUS_WALLS = [0xe6e3dc, 0xdcd8cf, 0xefeeea].map((c) => new THREE.Color(c))
const FLAT_ROOF = new THREE.Color(0x8b8a86)
const CAMPUS = new Set(['university', 'dormitory', 'school', 'college', 'apartments', 'commercial', 'retail', 'hospital'])

const isCampus = (b: Building) => CAMPUS.has(b.kind) || b.levels > 3 || /gedung|fakultas|grha|baak/i.test(b.name ?? '')
/** Angka acak tetap 0 sampai 1 untuk tiap gedung. */
const random = (id: number) => { const s = Math.sin(id * 12.9898) * 43758.5453; return s - Math.floor(s) }

function dress(g: THREE.BufferGeometry, b: Building): THREE.BufferGeometry {
  const palette = isCampus(b) ? CAMPUS_WALLS : HOUSE_WALLS
  const r = random(b.id), wall = palette[Math.floor(r * palette.length)]
  const n = g.getAttribute('normal')
  const color = new Float32Array(n.count * 3)
  for (let i = 0; i < n.count; i++) (n.getY(i) > 0.5 ? FLAT_ROOF : wall).toArray(color, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(color, 3))
  g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(n.count).fill(isCampus(b) ? 0.01 + r : -0.01 - r), 1))
  return g
}

/** Atap limas untuk rumah berdenah empat sudut. UV dalam meter mengikuti kemiringan. */
export function hipRoof(b: Building): THREE.BufferGeometry | null {
  if (b.ring.length !== 4) return null
  let ring = bankRing(b.ring, 0.55)
  const side = (i: number) => Math.hypot(ring[(i + 1) % 4][0] - ring[i][0], ring[(i + 1) % 4][1] - ring[i][1])
  if (side(0) < side(1)) ring = [ring[1], ring[2], ring[3], ring[0]]
  const long = Math.min(side(0), side(2)), short = Math.min(side(1), side(3))
  if (short < 2.5 || short > 16) return null
  const base = b.height - 0.1, top = base + Math.min(3.2, short * 0.32)
  const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const e1 = mid(ring[1], ring[2]), e0 = mid(ring[3], ring[0])
  const k = Math.min(0.48, short / 2 / long)
  const ridge0: P2 = [e0[0] + (e1[0] - e0[0]) * k, e0[1] + (e1[1] - e0[1]) * k]
  const ridge1: P2 = [e1[0] + (e0[0] - e1[0]) * k, e1[1] + (e0[1] - e1[1]) * k]

  const position: number[] = [], uv: number[] = []
  const face = (a: P2, c: P2, tops: P2[]) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    const ux = (c[0] - a[0]) / len, uz = (c[1] - a[1]) / len
    const points = [[a[0], base, a[1]], [c[0], base, c[1]], ...tops.map((t) => [t[0], top, t[1]])]
    const tex = points.map(([x, y, z]) => {
      const u = (x - a[0]) * ux + (z - a[1]) * uz
      return [u, Math.hypot(x - a[0] - u * ux, z - a[1] - u * uz, y - base)]
    })
    for (let i = 1; i < points.length - 1; i++) {
      for (const j of [0, i + 1, i]) { position.push(...points[j]); uv.push(...tex[j]) }
    }
  }
  face(ring[0], ring[1], [ridge1, ridge0])
  face(ring[1], ring[2], [ridge1])
  face(ring[2], ring[3], [ridge0, ridge1])
  face(ring[3], ring[0], [ridge0])
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** Bibir atap datar supaya siluet gedung kampus tidak berupa balok polos. */
function cornice(b: Building): THREE.BufferGeometry {
  const out = bankRing(b.ring, 0.35), y0 = b.height - 0.35, y1 = b.height + 0.55
  const ring = oriented(b.ring), inner = bankRing(b.ring, -0.25)
  return mergeGeometries([band(ring, y0, out, y0), band(out, y0, out, y1), band(out, y1, inner, y1), band(inner, y1, inner, b.height)])
}

export interface BuildingMaterials { wall: THREE.Material; roof: THREE.Material; trim: THREE.Material }

const plain = (): BuildingMaterials => ({
  wall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x8d5a44, roughness: 0.9 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xb9b6af, roughness: 0.9, side: THREE.DoubleSide }),
})

/** Satu kelompok mesh per petak 100 m, supaya petak di luar layar tidak ikut digambar. */
export function buildBuildings(list: Building[], skip: Set<number>, materials: BuildingMaterials = plain()): THREE.Group {
  const chunks = new Map<string, Record<keyof BuildingMaterials, THREE.BufferGeometry[]>>()
  for (const b of list) {
    if (skip.has(b.id)) continue
    const key = `${Math.floor(b.ring[0][0] / CHUNK)},${Math.floor(b.ring[0][1] / CHUNK)}`
    const chunk = chunks.get(key) ?? { wall: [], roof: [], trim: [] }
    chunk.wall.push(dress(extrude(b), b))
    const roof = isCampus(b) ? null : hipRoof(b)
    if (roof) chunk.roof.push(roof)
    else if (isCampus(b)) chunk.trim.push(cornice(b))
    chunks.set(key, chunk)
  }
  const group = new THREE.Group()
  for (const chunk of chunks.values()) {
    for (const part of ['wall', 'roof', 'trim'] as const) {
      if (!chunk[part].length) continue
      const mesh = new THREE.Mesh(mergeGeometries(chunk[part]), materials[part])
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
      chunk[part].forEach((g) => g.dispose())
    }
  }
  return group
}
