import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { GREY, Kit, RED, sign, surface, WHITE } from './kit.ts'

/*
 * Ciri dari foto dan citra publik (acuan bentuk saja, perlu dicek pemilik):
 * - Dua sayap empat lantai beratap pelana genteng cokelat, dihubungkan ruang tangga di tengah.
 * - Dinding putih dengan lantai dasar abu-abu, bingkai tegak merah, dan jendela kecil berderet.
 * - Teras masuk merah di tengah, tangga darurat baja di ujung, nomor gedung di dinding ujung.
 * Model dibuat sekali, menghadap z positif, lalu dipakai semua gedung.
 */
const LONG = 50.4, DEEP = 18.4, FLOOR = 3.4, FLOORS = 4
const TOP = FLOOR * FLOORS
const WING = 21.4, CORE = LONG - WING * 2
const BASE = new THREE.Color(0x8f9396)

const shared = new Map<THREE.Material | undefined, THREE.Mesh[]>()

function gable(x: number, w: number): { roof: THREE.BufferGeometry; ends: THREE.BufferGeometry } {
  const over = 0.9, rise = 3.6, half = DEEP / 2, x0 = x - w / 2 - 0.5, x1 = x + w / 2 + 0.5
  const eave = TOP - (rise / half) * over, slope = Math.hypot(half + over, rise + TOP - eave)
  const side = (s: number) => {
    const z = s * (half + over)
    return [x0, eave, z, x1, eave, z, x1, TOP + rise, 0, x0, TOP + rise, 0]
  }
  const uv = [x0, 0, x1, 0, x1, slope, x0, slope]
  const roof = surface([...side(1), ...side(-1)], [...uv, ...uv], [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6])
  const wall = (at: number) => [at, TOP, -half, at, TOP, half, at, TOP + rise - 0.1, 0]
  const flat = [-half, TOP, half, TOP, 0, TOP + rise]
  const ends = surface([...wall(x - w / 2), ...wall(x + w / 2)], [...flat, ...flat], [0, 1, 2, 3, 5, 4])
  return { roof, ends }
}

function build(paint?: THREE.Material, tiles?: THREE.Material): THREE.Mesh[] {
  const kit = new Kit(paint), roofs: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    const x = s * (LONG - WING) / 2
    kit.painted(kit.block(x, FLOOR / 2, 0, WING, FLOOR, DEEP), BASE)
    kit.painted(kit.block(x, (FLOOR + TOP) / 2, 0, WING, TOP - FLOOR, DEEP), WHITE)
    const { roof, ends } = gable(x, WING)
    roofs.push(roof)
    kit.painted(ends, WHITE)
    // Talang dan lis atap.
    for (const z of [-1, 1]) kit.painted(kit.block(x, TOP - 0.42, z * (DEEP / 2 + 0.85), WING + 1, 0.22, 0.16), GREY)
    const bays = 7, bay = WING / bays
    for (const z of [-1, 1]) {
      const face = z * (DEEP / 2)
      for (let k = 0; k <= bays; k++) {
        if (k % 2 === 0 || k === bays) kit.painted(kit.block(x - WING / 2 + k * bay, TOP / 2, face + z * 0.12, 0.35, TOP - 0.4, 0.3), RED)
      }
      for (let f = 0; f < FLOORS; f++) {
        const y = f * FLOOR + 1.9
        kit.painted(kit.block(x, (f + 1) * FLOOR - 0.1, face + z * 0.06, WING, 0.16, 0.14), GREY)
        for (let k = 0; k < bays; k++) {
          const u = x - WING / 2 + (k + 0.5) * bay
          kit.painted(kit.block(u, y, face + z * 0.03, 1.72, 1.32, 0.1), GREY)
          kit.glass(kit.block(u, y, face + z * 0.06, 1.56, 1.16, 0.08))
          kit.painted(kit.block(u, y, face + z * 0.09, 0.06, 1.16, 0.08), WHITE)
          kit.painted(kit.block(u, y + 0.78, face + z * 0.25, 1.9, 0.07, 0.5), WHITE)
        }
      }
    }
    // Tangga darurat baja di dinding ujung.
    const end = s * (LONG / 2)
    for (let f = 1; f < FLOORS; f++) {
      const y = f * FLOOR
      kit.painted(kit.block(end + s * 0.7, y, 0, 1.4, 0.1, 5), RED)
      for (const h of [0.5, 1]) kit.painted(kit.block(end + s * 1.36, y + h, 0, 0.05, 0.05, 5), RED)
      for (let k = 0; k <= 5; k++) kit.painted(kit.block(end + s * 1.36, y + 0.5, -2.5 + k, 0.05, 1, 0.05), RED)
      kit.painted(kit.block(end + s * 0.03, y + 1.05, 1.6, 0.1, 2.1, 0.95), GREY)
      const low = new THREE.Vector3(end + s * 0.7, y - FLOOR + 0.05, f % 2 ? 2.3 : -2.3), high = new THREE.Vector3(end + s * 0.7, y, f % 2 ? -2.3 : 2.3)
      for (const w of [-0.4, 0.4]) kit.painted(kit.bar(low.clone().setX(low.x + w), high.clone().setX(high.x + w), 0.05), RED)
      for (let k = 1; k < 14; k++) {
        const p = low.clone().lerp(high, k / 14)
        kit.painted(kit.block(p.x, p.y, p.z, 0.8, 0.04, 0.26), GREY)
      }
    }
    for (const z of [-2.5, 2.5]) kit.painted(kit.block(end + s * 1.36, (TOP - FLOOR + 1) / 2, z, 0.12, TOP - FLOOR + 1, 0.12), RED)
  }

  // Ruang tangga di tengah.
  kit.painted(kit.block(0, TOP / 2, 0, CORE, TOP, DEEP - 5), WHITE)
  kit.painted(kit.block(0, TOP + 0.35, 0, CORE + 0.1, 0.7, DEEP - 4.6), RED)
  for (const z of [-1, 1]) {
    const face = z * (DEEP - 5) / 2
    for (let f = 0; f < FLOORS; f++) {
      for (const u of [-2.2, 0, 2.2]) kit.glass(kit.block(u, f * FLOOR + 2, face + z * 0.03, 1.8, 1.9, 0.1))
      kit.painted(kit.block(0, (f + 1) * FLOOR - 0.15, face + z * 0.1, CORE, 0.3, 0.24), GREY)
    }
  }
  // Teras masuk merah, tidak melewati garis denah.
  const porch = DEEP / 2 - 1.4
  kit.painted(kit.block(0, 3.25, porch, 6.6, 0.55, 3.4), RED)
  for (const u of [-3, 3]) kit.painted(kit.block(u, 1.5, porch + 1.4, 0.45, 3, 0.45), RED)
  kit.painted(kit.block(0, 0.08, porch, 6.6, 0.16, 3.4), GREY)

  const meshes = kit.build().children as THREE.Mesh[]
  const roof = tiles ?? new THREE.MeshStandardMaterial({ color: 0x7a4a38, roughness: 0.9 })
  for (const g of roofs) {
    const mesh = new THREE.Mesh(g, roof)
    mesh.castShadow = mesh.receiveShadow = true
    meshes.push(mesh)
  }
  return [...meshes]
}

/** Titik tengah dan putaran model supaya sejajar sisi panjang denah. */
function placement({ ring }: Building) {
  const lengths = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) })
  const i = lengths.indexOf(Math.max(...lengths)), p = ring[i], q = ring[(i + 1) % ring.length]
  let turn = Math.atan2(-(q[1] - p[1]), q[0] - p[0])
  if (Math.cos(turn) < 0) turn += Math.PI
  return { x: ring.reduce((n, r) => n + r[0], 0) / ring.length, z: ring.reduce((n, r) => n + r[1], 0) / ring.length, turn }
}

/** Denah beserta tangga darurat di kedua ujung. */
export function asramaSolids(b: Building): P2[][] {
  const { x, z, turn } = placement(b), cos = Math.cos(turn), sin = Math.sin(turn)
  const at = (u: number, w: number): P2 => [x + u * cos + w * sin, z - u * sin + w * cos]
  const end = LONG / 2
  return [b.ring, ...[-1, 1].map((s) => [at(s * (end - 0.5), -2.6), at(s * (end + 1.45), -2.6), at(s * (end + 1.45), 2.6), at(s * (end - 0.5), 2.6)])]
}

export function createAsrama(b: Building, paint?: THREE.Material, tiles?: THREE.Material): THREE.Group {
  if (!shared.has(paint)) shared.set(paint, build(paint, tiles))
  const group = new THREE.Group()
  for (const part of shared.get(paint)!) {
    const mesh = new THREE.Mesh(part.geometry, part.material)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  const { x, z, turn } = placement(b)
  group.rotation.y = turn
  group.position.set(x, 0, z)

  const label = b.name?.split(' ').at(-1) ?? ''
  for (const s of [-1, 1]) {
    const board = sign(label, 2.2, 1.7, { board: '#eeece6', ink: '#b3322b' })
    if (!board) break
    board.rotation.y = (s * Math.PI) / 2
    board.position.set(s * (LONG / 2 + 0.04), TOP + 0.9, 0)
    group.add(board)
  }
  return group
}
