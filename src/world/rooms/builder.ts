import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loadModel } from '../../core/assets.ts'
import type { P2 } from '../../map/types.ts'
import type { Mover } from '../../player/movement.ts'
import { Kit, sign, surface } from '../kit.ts'
import type { TimeOfDay } from '../sky.ts'

/*
 * Ruang dalam berdiri sendiri di sekitar titik (0, 0); dunia luar disembunyikan selagi pemain di dalam.
 * x ke timur, z ke selatan. Matahari siang datang dari timur laut, jadi jendelanya di dinding timur.
 */
export interface Spot { pos: P2; heading: number }
export type FurnitureKind = 'meja-kelas' | 'kursi-kelas' | 'kursi-plastik'
export interface Interior {
  group: THREE.Group
  /** Setinggi dinding: menghalangi kamera. */
  walls: P2[][]
  /** Semua yang menghalangi langkah, termasuk dinding. */
  solids: P2[][]
  spawn: Mover
  /** Tempat berdiri untuk keluar. */
  door: P2
  /** Tempat berdiri di dekat sesuatu, menghadap ke arahnya. */
  spots: Record<string, Spot>
  seats: Spot[]
  /** Benda yang bisa hilang, misalnya setelah diambil. */
  items: Record<string, THREE.Object3D>
  furniture: { kind: FurnitureKind; x: number; z: number; turn: number }[]
  height: number
  /** Kaca jendela, terangnya mengikuti langit di luar. */
  panes: THREE.Mesh[]
  /** Benda yang berputar terus, misalnya baling-baling kipas. */
  moving: THREE.Object3D[]
  /** Kipas plafon yang modelnya dimuat belakangan. */
  fan?: { pos: P2; height: number }
  /** `seats` di lantai, bukan di kursi. */
  lounge?: boolean
  /** Mengganti isi layar proyektor. */
  slide?(lines: string[]): void
  /** Kursi hadirin, dan kursi pimpinan di panggung. */
  others?: Spot[]
  leaders?: Spot[]
  /** Hadirin yang bergerak; `applause` 0 sampai 1. */
  crowd?(dt: number, applause: number): void
  /** Semua hadirin. */
  audience?: THREE.Object3D
  /** Tinggi lantai bila tidak datar, misalnya panggung. */
  rise?(p: P2): number
}
/** Material bersama; tanpa itu dipakai cat polos. Semuanya kecuali lantai memakai warna titik. */
export interface RoomPaint { wall?: THREE.Material; floor?: THREE.Material; wood?: THREE.Material; cloth?: THREE.Material }

export const hex = (c: number) => new THREE.Color(c)
export const WHITE = hex(0xe9e6de), CREAM = hex(0xe4dcc6), STEEL = hex(0x8b9196), DARK = hex(0x1c1e21), PLASTIC = hex(0xdedfdc), WOOD = hex(0xf2e2cc), DARK_WOOD = hex(0xb99f84)
const THICK = 0.2

/** Membangun satu ruang kotak sambil mencatat bidang tabrakannya. */
export class Builder {
  readonly group = new THREE.Group()
  readonly walls: P2[][] = []
  readonly low: P2[][] = []
  readonly panes: THREE.Mesh[] = []
  readonly plaster: Kit
  readonly wood: Kit
  readonly cloth: Kit
  /** Logam dan plastik bercat. */
  readonly plain = new Kit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))
  private halfX: number
  private halfZ: number
  private top: number

  constructor(paint: RoomPaint, halfX: number, halfZ: number, top: number) {
    this.halfX = halfX
    this.halfZ = halfZ
    this.top = top
    this.plaster = new Kit(paint.wall)
    this.wood = new Kit(paint.wood)
    this.cloth = new Kit(paint.cloth)
    const floor = new THREE.Mesh(this.plaster.flat(rect(-halfX, halfX, -halfZ, halfZ), 0), paint.floor ?? new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.5 }))
    floor.receiveShadow = true
    this.group.add(floor)
  }

  box(kit: Kit, color: THREE.Color, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    kit.painted(kit.block((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), color)
  }
  /** Balok bersudut tumpul untuk kasur, koper, dan benda lunak. */
  soft(kit: Kit, color: THREE.Color, x: number, y: number, z: number, w: number, h: number, d: number, radius: number, turn = 0) {
    const g = new RoundedBoxGeometry(w, h, d, radius < 0.015 ? 1 : 3, radius), uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d), uv.getY(i) * Math.max(h, d))
    if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()])
    kit.painted(g.rotateY(turn).translate(x, y, z), color)
  }
  bar(color: THREE.Color, a: [number, number, number], b: [number, number, number], radius = 0.02) {
    this.plain.painted(this.plain.bar(new THREE.Vector3(...a), new THREE.Vector3(...b), radius, 10), color)
  }
  solid(x0: number, x1: number, z0: number, z1: number, tall = false) { (tall ? this.walls : this.low).push(rect(x0, x1, z0, z1)) }

  /** Empat dinding dan plafon. `windows` memotong dinding timur: [z0, z1, y0, y1]. */
  shell(color: THREE.Color, windows: [number, number, number, number][]) {
    const { halfX: hx, halfZ: hz, top } = this, kit = this.plaster, out = hx + THICK
    this.box(kit, color, -out, out, 0, top, -hz - THICK, -hz)
    this.box(kit, color, -out, out, 0, top, hz, hz + THICK)
    this.box(kit, color, -out, -hx, 0, top, -hz, hz)
    let z = -hz
    for (const [z0, z1, y0, y1] of windows) {
      this.box(kit, color, hx, out, 0, top, z, z0)
      this.box(kit, color, hx, out, 0, y0, z0, z1)
      this.box(kit, color, hx, out, y1, top, z0, z1)
      this.window(z0, z1, y0, y1)
      z = z1
    }
    this.box(kit, color, hx, out, 0, top, z, hz)
    this.box(kit, WHITE, -out, out, top, top + THICK, -hz - THICK, hz + THICK)
    // Lis lantai.
    for (const s of [-1, 1]) {
      this.box(this.plain, WHITE, -hx, hx, 0, 0.09, s > 0 ? hz - 0.015 : -hz, s > 0 ? hz : -hz + 0.015)
      this.box(this.plain, WHITE, s > 0 ? hx - 0.015 : -hx, s > 0 ? hx : -hx + 0.015, 0, 0.09, -hz, hz)
    }
    const far = 1.5
    this.solid(-hx - far, hx + far, -hz - far, -hz, true)
    this.solid(-hx - far, hx + far, hz, hz + far, true)
    this.solid(-hx - far, -hx, -hz, hz, true)
    this.solid(hx, hx + far, -hz, hz, true)
  }

  /** Bingkai aluminium dan kaca buram yang terang oleh langit; kacanya meneruskan sinar matahari. */
  private window(z0: number, z1: number, y0: number, y1: number) {
    const x = this.halfX + THICK * 0.6, f = 0.045
    for (const [a, b, c, d] of [[z0, z1, y0, y0 + f], [z0, z1, y1 - f, y1], [z0, z0 + f, y0, y1], [z1 - f, z1, y0, y1], [(z0 + z1) / 2 - f / 2, (z0 + z1) / 2 + f / 2, y0, y1]]) {
      this.box(this.plain, STEEL, x - 0.03, x + 0.03, c, d, a, b)
    }
    this.box(this.plain, WHITE, this.halfX - 0.06, this.halfX + THICK, y0 - 0.03, y0, z0 - 0.04, z1 + 0.04)
    const pane = glow(z1 - z0, y1 - y0, 0xe8f1fb, 1.7)
    pane.rotation.y = -Math.PI / 2
    pane.position.set(x + 0.02, (y0 + y1) / 2, (z0 + z1) / 2)
    this.group.add(pane)
    this.panes.push(pane)
  }

  door(x: number, color: THREE.Color) {
    const z = this.halfZ, w = 0.46
    this.box(this.wood, color, x - w, x + w, 0.01, 2.08, z - 0.035, z)
    for (const y of [0.35, 1.25]) this.box(this.wood, color.clone().multiplyScalar(0.8), x - w + 0.12, x + w - 0.12, y, y + 0.68, z - 0.045, z - 0.03)
    for (const s of [-1, 1]) this.box(this.plain, WHITE, x + s * (w + 0.035) - 0.035, x + s * (w + 0.035) + 0.035, 0, 2.15, z - 0.05, z)
    this.box(this.plain, WHITE, x - w - 0.07, x + w + 0.07, 2.08, 2.15, z - 0.05, z)
    this.bar(STEEL, [x + w - 0.07, 1.02, z - 0.03], [x + w - 0.07, 1.02, z - 0.09], 0.012)
    this.bar(STEEL, [x + w - 0.07, 1.02, z - 0.09], [x + w - 0.2, 1.02, z - 0.09], 0.012)
  }

  /** Panel lampu di plafon; cahayanya dari lampu titik terpisah. */
  lamp(x: number, z: number, w: number, d: number) {
    this.box(this.plain, WHITE, x - w / 2 - 0.03, x + w / 2 + 0.03, this.top - 0.05, this.top, z - d / 2 - 0.03, z + d / 2 + 0.03)
    const panel = glow(w, d, 0xfff6e6, 1.6)
    panel.rotation.x = Math.PI / 2
    panel.position.set(x, this.top - 0.053, z)
    this.group.add(panel)
  }
  light(x: number, z: number, candela: number, reach: number) {
    const light = new THREE.PointLight(0xfff1dd, candela, reach)
    light.position.set(x, this.top - 0.5, z)
    this.group.add(light)
  }
  /** Stopkontak di dinding barat (s = -1) atau timur. */
  socket(s: number, y: number, z: number) {
    const x = s * this.halfX
    this.box(this.plain, PLASTIC, Math.min(x, x - s * 0.012), Math.max(x, x - s * 0.012), y, y + 0.08, z - 0.04, z + 0.04)
    for (const d of [-0.012, 0.012]) this.box(this.plain, DARK, Math.min(x - s * 0.011, x - s * 0.014), Math.max(x - s * 0.011, x - s * 0.014), y + 0.035, y + 0.045, z + d - 0.004, z + d + 0.004)
  }
  add(mesh: THREE.Object3D | null, x: number, y: number, z: number, turn = 0) {
    if (!mesh) return
    mesh.position.set(x, y, z)
    mesh.rotation.y = turn
    this.group.add(mesh)
  }
  finish() {
    for (const kit of [this.plaster, this.wood, this.cloth, this.plain]) for (const mesh of [...kit.build().children] as THREE.Mesh[]) {
      // Dinding menahan sinar dari kedua sisinya, supaya cahaya tidak bocor di sudut ruang.
      (mesh.material as THREE.Material).shadowSide = THREE.DoubleSide
      this.group.add(mesh)
    }
  }
}

export const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

export function glow(w: number, h: number, color: number, strength: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: hex(color).multiplyScalar(strength), side: THREE.DoubleSide }))
}

/** Tulisan beberapa baris pada bidang datar menghadap selatan. Null di luar browser. */
export function page(lines: string[], w: number, h: number, look: { paper: string; ink: string; font: string; size: number; weight?: number; center?: boolean }, emit = 0): THREE.Mesh | null {
  const blank = typeof document === 'undefined' ? null : sign('', w, h, { board: look.paper, ink: look.ink })
  if (!blank) return null
  const material = blank.material as THREE.MeshStandardMaterial, canvas = material.map!.image as HTMLCanvasElement
  canvas.width = Math.round(720 * Math.min(1, w / h) + (w > h ? 304 : 0))
  canvas.height = Math.round((canvas.width * h) / w)
  const g = canvas.getContext('2d')!
  g.fillStyle = look.paper
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.fillStyle = look.ink
  g.textBaseline = 'top'
  g.font = `${look.weight ?? 400} ${look.size}px ${look.font}`
  if (look.center) g.textAlign = 'center'
  // Tulisan yang terlalu lebar dirapatkan oleh `fillText`.
  lines.forEach((line, i) => g.fillText(line, canvas.width * (look.center ? 0.5 : 0.06), canvas.height * 0.08 + i * look.size * 1.45, canvas.width * 0.9))
  if (emit) Object.assign(material, { emissive: hex(0xffffff), emissiveMap: material.map, emissiveIntensity: emit, color: hex(0x222222) })
  return blank
}

/** Tirai berlipat pada bidang x tetap, dari z0 ke z1. */
export function curtain(x: number, z0: number, z1: number, y0: number, y1: number): THREE.BufferGeometry {
  const n = 64, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = z0 + (z1 - z0) * t
    for (const [k, y] of [y0, y1].entries()) { position.push(x + Math.sin(t * Math.PI * 14) * (k ? 0.022 : 0.04), y, z); uv.push(z * 2, y) }
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1, k - 2, k - 1, k, k - 1, k + 1, k) }
  }
  return surface(position, uv, index)
}

export function books(b: Builder, x: number, y: number, z: number, count: number) {
  for (let k = 0, top = y; k < count; k++) {
    const h = 0.02 + (k % 3) * 0.009, tint = new THREE.Color().setHSL(((k * 29 + 7) % 50) / 50, 0.35, 0.38)
    b.plain.painted(b.plain.block(0, 0, 0, 0.17, h, 0.24, 0.12 * ((k % 3) - 1)).translate(x, top + h / 2, z), tint)
    top += h
  }
}

/** Tinggi permukaan meja kelas setelah diturunkan (m). */
export const DESK_TOP = 0.76

const PANE: Record<TimeOfDay, [number, number]> = { siang: [0xe8f1fb, 1.7], sore: [0xffc48a, 1.3], malam: [0x1a2740, 0.25], hujan: [0xc3ccd4, 0.9] }
/** Menyesuaikan jendela ruangan dengan suasana di luar. */
export function daylight(room: Interior, t: TimeOfDay) {
  for (const pane of room.panes) (pane.material as THREE.MeshBasicMaterial).color.set(PANE[t][0]).multiplyScalar(PANE[t][1])
}

function plain(kind: FurnitureKind): THREE.Object3D {
  const kit = new Kit(), top = kind === 'meja-kelas'
  if (top) kit.painted(kit.block(0, DESK_TOP - 0.02, 0, 0.72, 0.04, 0.54), WOOD)
  else { kit.painted(kit.block(0, 0.44, 0, 0.44, 0.04, 0.44), WOOD); kit.painted(kit.block(0, 0.7, -0.21, 0.44, 0.4, 0.03), WOOD) }
  const [w, d, h] = top ? [0.33, 0.24, DESK_TOP - 0.04] : [0.19, 0.19, 0.42]
  for (const x of [-w, w]) for (const z of [-d, d]) kit.painted(kit.block(x, h / 2, z, 0.04, h, 0.04), STEEL)
  const group = kit.build()
  group.name = 'pengganti'
  return group
}

/** Kipas plafon: rangkanya diam, baling-balingnya masuk ke `moving`. */
async function hangFan(room: Interior) {
  if (!room.fan) return
  const model = await loadModel('perabot/kipas/model.gltf'), { pos: [x, z], height } = room.fan
  const fan = model ?? new THREE.Group()
  let blades = fan.getObjectByName('ceiling_fan_blades')
  if (!blades) {
    const kit = new Kit(), arms = new Kit()
    kit.painted(kit.tube(0, 0, 0.02, -0.4, 0), STEEL)
    kit.painted(kit.slab(0, 0, 0, 0.1, -0.46, -0.36), STEEL)
    for (let k = 0; k < 4; k++) arms.painted(arms.block(0.4, -0.4, 0, 0.62, 0.012, 0.13).rotateY((k * Math.PI) / 2), WOOD)
    fan.add(kit.build(), (blades = arms.build()))
  }
  fan.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
  fan.position.set(x, height, z)
  room.group.add(fan)
  room.moving.push(blades)
}

/** Memuat perabot ruang itu. Model yang gagal dimuat diganti bentuk sederhana. */
export async function furnish(room: Interior): Promise<void> {
  const up = new THREE.Vector3(0, 1, 0)
  await hangFan(room)
  await Promise.all([...new Set(room.furniture.map((f) => f.kind))].map(async (kind) => {
    const model = (await loadModel(`perabot/${kind}/model.gltf`)) ?? plain(kind), places = room.furniture.filter((f) => f.kind === kind)
    // Permukaan meja aslinya setinggi 0,88 m; diturunkan supaya pas untuk orang duduk.
    const scale = new THREE.Vector3(1, kind === 'meja-kelas' && model.name !== 'pengganti' ? DESK_TOP / 0.88 : 1, 1)
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const many = new THREE.InstancedMesh(o.geometry, o.material, places.length)
      places.forEach(({ x, z, turn }, i) => many.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(up, turn), scale).multiply(o.matrixWorld)))
      many.castShadow = many.receiveShadow = true
      room.group.add(many)
    })
  }))
}
