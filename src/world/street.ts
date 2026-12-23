import * as THREE from 'three'
import { centerOf, publicName } from '../map/names.ts'
import { PLACES } from '../map/places.ts'
import type { MapData, P2 } from '../map/types.ts'
import { closest, Collider } from '../player/collision.ts'
import { Kit, sign } from './kit.ts'
import { LANDMARKS } from './landmarks.ts'
import { NOT_REFLECTED } from './plants.ts'
import { bankRing } from './shapes.ts'

const CAMPUS_CENTER: P2 = [-100, -170]
const LAMP_REACH = 350
const LAMP_GAP = 30
/** Jarak antar lampu di tepi Danau Galau. */
const SHORE_GAP = 17
/** Tinggi bola lampu taman (m). */
export const LAMP_HEIGHT = 3.33
const NEAR_LAMP = 38, FAR_LAMP = 260

export interface SignSpot { text: string; pos: P2; facing: number }

export interface Ground { solid: Collider; onRoad(p: P2, margin: number): boolean }

/** Kumpulan pemeriksa letak: bangunan dan air, serta jalan menurut lebarnya. */
export function groundOf(map: MapData): Ground {
  const widths = [...new Set(map.roads.map((r) => r.width))]
  const byWidth = widths.map((w) => [w, new Collider([], map.roads.filter((r) => r.width === w).map((r) => r.line))] as const)
  return {
    solid: new Collider([...map.buildings.map((b) => b.ring), ...map.water.map((w) => w.ring)]),
    onRoad: (p, margin) => byWidth.some(([w, c]) => c.blocked(p, w / 2 + margin)),
  }
}

/** Papan nama di antara gedung dan jalan terdekat. Gedung ikonik sudah punya tulisan sendiri. */
export function buildingSigns(map: MapData): SignSpot[] {
  const { solid, onRoad } = groundOf(map), spots: SignSpot[] = []
  for (const b of map.buildings) {
    const text = publicName(b)
    if (!text || LANDMARKS.has(b.id) || centerOf(b.ring)[1] > 340) continue
    let best = { gap: Infinity, wall: b.ring[0], road: b.ring[0] }
    // Tiap 3 m di tepi gedung, cari jalan terdekat.
    b.ring.forEach((p, i) => {
      const q = b.ring[(i + 1) % b.ring.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)
      for (let k = 0; k < n; k++) {
        const wall: P2 = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
        for (const r of map.roads) {
          for (let j = 1; j < r.line.length; j++) {
            const road = closest(wall, r.line[j - 1], r.line[j]) as P2, gap = Math.hypot(road[0] - wall[0], road[1] - wall[1])
            if (gap < best.gap && gap > r.width / 2 + 1.6) best = { gap, wall, road }
          }
        }
      }
    })
    const { wall, road, gap } = best
    if (gap > 60) continue
    const dir: P2 = [(road[0] - wall[0]) / gap, (road[1] - wall[1]) / gap]
    for (let d = Math.min(gap - 1, 8); d > 0.6; d -= 0.4) {
      const pos: P2 = [wall[0] + dir[0] * d, wall[1] + dir[1] * d]
      if (solid.blocked(pos, 0.5) || onRoad(pos, 0.4)) continue
      spots.push({ text, pos, facing: Math.atan2(dir[0], dir[1]) })
      break
    }
  }
  return spots
}

export function createSigns(spots: SignSpot[], paint?: THREE.Material): THREE.Group {
  const kit = new Kit(paint), group = new THREE.Group()
  const board = new THREE.Color(0x8e2621), post = new THREE.Color(0x8b8d8f)
  for (const { text, pos: [x, z], facing } of spots) {
    kit.painted(kit.block(x, 1.45, z, 2.7, 0.9, 0.14, facing), board)
    for (const s of [-1, 1]) kit.painted(kit.block(x + Math.cos(facing) * s * 1.05, 0.55, z - Math.sin(facing) * s * 1.05, 0.12, 1.1, 0.12, facing), post)
    const face = sign(text, 2.5, 0.7, { board: '#8e2621', ink: '#f4f1e8' })
    if (!face) continue
    face.position.set(x + Math.sin(facing) * 0.08, 1.45, z + Math.cos(facing) * 0.08)
    face.rotation.y = facing
    group.add(face)
  }
  group.add(kit.build())
  return group
}

/** Titik berjarak tetap di sepanjang garis, beserta arah garisnya. */
export function walkLine(line: P2[], gap: number): { pos: P2; dir: P2 }[] {
  const out: { pos: P2; dir: P2 }[] = []
  let rest = gap / 2
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (!long) continue
    const dir: P2 = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    for (; rest < long; rest += gap) out.push({ pos: [a[0] + dir[0] * rest, a[1] + dir[1] * rest], dir })
    rest -= long
  }
  return out
}

export function lampSpots(map: MapData): P2[] {
  const { solid, onRoad } = groundOf(map), spots: P2[] = []
  for (const r of map.roads) {
    if (r.kind !== 'service') continue
    walkLine(r.line, LAMP_GAP).forEach(({ pos, dir }, k) => {
      if (Math.hypot(pos[0] - CAMPUS_CENTER[0], pos[1] - CAMPUS_CENTER[1]) > LAMP_REACH) return
      for (const side of k % 2 ? [1, -1] : [-1, 1]) {
        const d = side * (r.width / 2 + 0.7), p: P2 = [pos[0] - dir[1] * d, pos[1] + dir[0] * d]
        if (solid.blocked(p, 0.5) || onRoad(p, 0.4) || spots.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 15)) continue
        spots.push(p)
        return
      }
    })
  }
  const lake = map.water.find((w) => w.id === PLACES.danauGalau)
  const shore = lake ? bankRing(lake.ring, 3) : []
  for (const { pos } of walkLine([...shore, ...shore.slice(0, 1)], SHORE_GAP)) {
    if (!solid.blocked(pos, 0.5) && !onRoad(pos, 0.4) && !spots.some((q) => Math.hypot(pos[0] - q[0], pos[1] - q[1]) < 12)) spots.push(pos)
  }
  return spots
}

export interface Lamps {
  group: THREE.Group
  update(eye: THREE.Vector3): void
  /** Memasang model rinci yang dimuat belakangan. */
  detail(model: THREE.Object3D): void
}

/** Model rinci hanya untuk lampu yang dekat; sisanya bentuk sederhana. */
export function createLamps(spots: P2[]): Lamps {
  let detailed = false
  const group = new THREE.Group(), parts: { mesh: THREE.InstancedMesh; near: boolean }[] = []
  /** Bentuk sederhana yang hanya membuat bayangan bagi lampu rinci. */
  const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], near: boolean) => {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
    mesh.castShadow = !near || material === hidden
    mesh.receiveShadow = material !== hidden
    if (near) mesh.layers.set(NOT_REFLECTED)
    mesh.frustumCulled = false
    mesh.count = 0
    parts.push({ mesh, near })
    group.add(mesh)
  }
  const iron = new THREE.MeshStandardMaterial({ color: 0x23272a, roughness: 0.6, metalness: 0.5 })
  add(new THREE.CylinderGeometry(0.05, 0.09, 3.2, 8).translate(0, 1.6, 0), iron, false)
  add(new THREE.CylinderGeometry(0.17, 0.11, 0.4, 8).translate(0, 3.33, 0), new THREE.MeshStandardMaterial({ color: 0xd9d6c8, roughness: 0.3 }), false)
  add(new THREE.ConeGeometry(0.24, 0.32, 8).translate(0, 3.69, 0), iron, false)

  const matrix = new THREE.Matrix4(), last = new THREE.Vector3(Infinity, 0, 0)
  return {
    group,
    detail(model) {
      model.updateMatrixWorld(true)
      model.traverse((o) => { if (o instanceof THREE.Mesh) add(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, true) })
      for (const { mesh, near } of [...parts]) if (!near) add(mesh.geometry, hidden, true)
      detailed = true
      last.setX(Infinity)
    },
    update(eye) {
      if (last.distanceToSquared(eye) < 4) return
      last.copy(eye)
      const range = (from: number, to: number) => spots.filter(([x, z]) => { const d = Math.hypot(x - eye.x, z - eye.z); return d >= from && d < to })
      const near = detailed ? range(0, NEAR_LAMP) : [], far = range(detailed ? NEAR_LAMP : 0, FAR_LAMP)
      for (const { mesh, near: close } of parts) {
        const list = close ? near : far
        list.forEach(([x, z], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, 0, z)))
        mesh.count = list.length
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
