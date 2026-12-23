import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loadModel } from '../core/assets.ts'
import type { P2 } from '../map/types.ts'
import type { Mover } from '../player/movement.ts'
import { Kit, sign, surface } from './kit.ts'
import type { TimeOfDay } from './sky.ts'

/*
 * Ruang dalam berdiri sendiri di sekitar titik (0, 0); dunia luar disembunyikan selagi pemain di dalam.
 * x ke timur, z ke selatan. Matahari siang datang dari timur laut, jadi jendelanya di dinding timur.
 */
export interface Spot { pos: P2; heading: number }
type FurnitureKind = 'meja-kelas' | 'kursi-kelas' | 'kursi-plastik'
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
}
/** Material bersama; tanpa itu dipakai cat polos. Semuanya kecuali lantai memakai warna titik. */
export interface RoomPaint { wall?: THREE.Material; floor?: THREE.Material; wood?: THREE.Material; cloth?: THREE.Material }

const hex = (c: number) => new THREE.Color(c)
const WHITE = hex(0xe9e6de), CREAM = hex(0xe4dcc6), STEEL = hex(0x8b9196), DARK = hex(0x1c1e21), PLASTIC = hex(0xdedfdc), WOOD = hex(0xf2e2cc), DARK_WOOD = hex(0xb99f84)
const THICK = 0.2

/** Membangun satu ruang kotak sambil mencatat bidang tabrakannya. */
class Builder {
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

const rect = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

function glow(w: number, h: number, color: number, strength: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: hex(color).multiplyScalar(strength), side: THREE.DoubleSide }))
}

/** Tulisan beberapa baris pada bidang datar menghadap selatan. Null di luar browser. */
function page(lines: string[], w: number, h: number, look: { paper: string; ink: string; font: string; size: number }, emit = 0): THREE.Mesh | null {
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
  g.font = `${look.size}px ${look.font}`
  lines.forEach((line, i) => g.fillText(line, canvas.width * 0.06, canvas.height * 0.08 + i * look.size * 1.45))
  if (emit) Object.assign(material, { emissive: hex(0xffffff), emissiveMap: material.map, emissiveIntensity: emit, color: hex(0x222222) })
  return blank
}

/** Tirai berlipat pada bidang x tetap, dari z0 ke z1. */
function curtain(x: number, z0: number, z1: number, y0: number, y1: number): THREE.BufferGeometry {
  const n = 64, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, z = z0 + (z1 - z0) * t
    for (const [k, y] of [y0, y1].entries()) { position.push(x + Math.sin(t * Math.PI * 14) * (k ? 0.022 : 0.04), y, z); uv.push(z * 2, y) }
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1, k - 2, k - 1, k, k - 1, k + 1, k) }
  }
  return surface(position, uv, index)
}

function bunk(b: Builder, z0: number, sheet: THREE.Color, blanket: THREE.Color) {
  const x0 = -2.06, x1 = -1.18, z1 = z0 + 2, frame = hex(0x3e5a6e)
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.bar(frame, [x, 0, z], [x, 1.85, z], 0.024)
  for (const y of [0.32, 1.32]) {
    for (const x of [x0, x1]) b.bar(frame, [x, y, z0], [x, y, z1], 0.022)
    for (const z of [z0, z1]) { b.bar(frame, [x0, y, z], [x1, y, z]); b.bar(frame, [x0, y + 0.42, z], [x1, y + 0.42, z]) }
    b.soft(b.cloth, sheet, (x0 + x1) / 2, y + 0.1, (z0 + z1) / 2, 0.84, 0.16, 1.94, 0.05)
    b.soft(b.cloth, hex(0xf0ede6), (x0 + x1) / 2, y + 0.23, z0 + 0.27, 0.58, 0.13, 0.36, 0.06, 0.06)
    b.soft(b.cloth, blanket, (x0 + x1) / 2, y + 0.2, z1 - 0.42, 0.8, 0.09, 0.62, 0.04, -0.03)
  }
  for (const y of [1.6, 1.72]) b.bar(frame, [x1, y, z0], [x1, y, z1 - 0.55], 0.014)
  // Tangga di ujung sisi depan.
  for (const z of [z1 - 0.45, z1 - 0.1]) b.bar(frame, [x1 + 0.03, 0, z], [x1 + 0.03, 1.72, z], 0.016)
  for (let y = 0.3; y < 1.6; y += 0.3) b.bar(frame, [x1 + 0.03, y, z1 - 0.45], [x1 + 0.03, y, z1 - 0.1], 0.014)
  b.solid(-2.1, x1 + 0.05, z0 - 0.03, z1 + 0.03, true)
}

function studyDesk(b: Builder, z: number) {
  const x0 = 1.5, x1 = 2.08
  b.box(b.wood, WOOD, x0, x1, 0.73, 0.765, z - 0.6, z + 0.6)
  for (const s of [-1, 1]) b.box(b.wood, WOOD, x0 + 0.03, x1, 0, 0.73, z + s * 0.585 - 0.015, z + s * 0.585 + 0.015)
  b.box(b.wood, WOOD, x1 - 0.03, x1, 0.3, 0.73, z - 0.57, z + 0.57)
  b.box(b.wood, DARK_WOOD, x0 + 0.04, x0 + 0.06, 0.55, 0.72, z + 0.12, z + 0.56)
  b.box(b.plain, STEEL, x0 + 0.02, x0 + 0.04, 0.63, 0.645, z + 0.28, z + 0.4)
  b.solid(x0, 2.1, z - 0.6, z + 0.6)
}

function books(b: Builder, x: number, y: number, z: number, count: number) {
  for (let k = 0, top = y; k < count; k++) {
    const h = 0.02 + (k % 3) * 0.009, tint = new THREE.Color().setHSL(((k * 29 + 7) % 50) / 50, 0.35, 0.38)
    b.plain.painted(b.plain.block(0, 0, 0, 0.17, h, 0.24, 0.12 * ((k % 3) - 1)).translate(x, top + h / 2, z), tint)
    top += h
  }
}

/** Kamar asrama untuk empat orang, 4,2 x 6 m. */
export function createDormRoom(paint: RoomPaint): Interior {
  const height = 2.9, b = new Builder(paint, 2.1, 3, height)
  b.shell(CREAM, [[-1.75, 0.55, 1.05, 2.3]])
  b.door(-0.65, hex(0xc9a982))
  bunk(b, -2.92, hex(0x8fa9bd), hex(0x2f4a68))
  bunk(b, -0.78, hex(0xc7b9a0), hex(0x7a2f2c))
  const cloth = hex(0x5f7f86)
  b.cloth.painted(curtain(1.98, -2.0, -1.45, 0.88, 2.42), cloth)
  b.cloth.painted(curtain(1.98, 0.25, 0.8, 0.88, 2.42), cloth)
  b.bar(STEEL, [1.98, 2.44, -2.1], [1.98, 2.44, 0.9], 0.013)

  studyDesk(b, -1.25)
  studyDesk(b, 0.12)
  books(b, 1.9, 0.765, -1.65, 5)
  books(b, 1.88, 0.765, 0.52, 3)
  // Laptop terbuka di meja pertama.
  b.soft(b.plain, hex(0x4c5054), 1.72, 0.775, -1.15, 0.23, 0.018, 0.33, 0.006)
  b.plain.painted(b.plain.block(0, 0.11, 0, 0.012, 0.22, 0.33).rotateZ(-0.25).translate(1.84, 0.78, -1.15), hex(0x4c5054))
  // Lampu belajar.
  b.bar(DARK, [1.95, 0.765, -0.32], [1.95, 1.05, -0.32], 0.009)
  b.bar(DARK, [1.95, 1.05, -0.32], [1.78, 1.18, -0.3], 0.009)
  b.plain.painted(new THREE.CylinderGeometry(0.03, 0.075, 0.09, 24).rotateZ(-0.3).translate(1.76, 1.15, -0.3), DARK)
  b.plain.painted(new THREE.CylinderGeometry(0.065, 0.07, 0.015, 24).translate(1.95, 0.772, -0.32), DARK)

  // Lemari dua pintu.
  b.box(b.wood, DARK_WOOD, 1.52, 2.08, 0.04, 2.02, 1.45, 2.65)
  for (const [z0, z1] of [[1.47, 2.045], [2.055, 2.63]]) b.box(b.wood, WOOD, 1.5, 1.522, 0.1, 1.98, z0, z1)
  for (const z of [1.98, 2.12]) b.bar(STEEL, [1.485, 0.98, z], [1.485, 1.16, z], 0.008)
  b.solid(1.48, 2.1, 1.45, 2.65, true)

  // Barang pindahan: koper, kardus, dan galon.
  const suitcase = hex(0x27415e)
  b.soft(b.plain, suitcase, 0.05, 0.38, -2.74, 0.44, 0.62, 0.26, 0.05)
  for (let k = -2; k <= 2; k++) b.soft(b.plain, suitcase, 0.05 + k * 0.08, 0.38, -2.606, 0.03, 0.54, 0.02, 0.008)
  for (const s of [-1, 1]) {
    b.bar(STEEL, [0.05 + s * 0.1, 0.68, -2.8], [0.05 + s * 0.1, 0.98, -2.8], 0.008)
    b.plain.painted(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16).rotateZ(Math.PI / 2).translate(0.05 + s * 0.17, 0.035, -2.68), DARK)
  }
  b.bar(DARK, [-0.06, 0.98, -2.8], [0.16, 0.98, -2.8], 0.014)
  const card = hex(0xb08a5b), tape = hex(0xd8c79c)
  b.box(b.cloth, card, 0.45, 1, 0, 0.4, -2.95, -2.5)
  b.box(b.plain, tape, 0.7, 0.75, 0.4, 0.402, -2.95, -2.5)
  b.box(b.plain, tape, 0.7, 0.75, 0.25, 0.4, -2.5, -2.498)
  b.cloth.painted(b.cloth.block(0.72, 0.55, -2.73, 0.42, 0.3, 0.36, 0.18), card)
  const water = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.135, 0.03], [0.135, 0.13], [0.128, 0.15], [0.135, 0.17], [0.135, 0.3], [0.1, 0.36], [0.03, 0.4], [0.028, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 32),
    new THREE.MeshStandardMaterial({ color: 0x5fa6d6, transparent: true, opacity: 0.55, roughness: 0.12, side: THREE.DoubleSide }))
  water.castShadow = true
  b.add(water, 1.4, 0, -2.7)
  b.solid(-0.2, 1.6, -3, -2.42)

  // Keset, sandal, dan stopkontak.
  b.soft(b.cloth, hex(0x5a4a3c), -0.65, 0.012, 2.6, 0.7, 0.02, 0.42, 0.009)
  for (const x of [-1.32, -1.2]) b.soft(b.plain, hex(0x2c4f8a), x, 0.018, 2.75, 0.09, 0.025, 0.25, 0.012, 0.08)
  b.socket(1, 0.3, 1)
  b.socket(-1, 1.1, 1.6)
  b.add(page(['JADWAL PKKMB', '', '06.30  Kumpul depan asrama', '07.00  Jalan bareng ke danau', '08.00  Pembukaan', '12.00  Makan siang', '15.00  Kelompok kecil', '', 'Jangan telat!'], 0.42, 0.56,
    { paper: '#f4f0e4', ink: '#23303a', font: '"Helvetica Neue", Arial, sans-serif', size: 38 }), -2.09, 1.6, 1.95, Math.PI / 2)
  b.lamp(0, 0, 0.3, 1.2)
  b.light(0, 0, 9, 9)

  // Kartu nama bertali di meja kedua.
  const tag = new THREE.Group(), card2 = new Kit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))
  card2.painted(card2.block(0, 0.003, 0, 0.13, 0.004, 0.09), hex(0xf6f3ea))
  card2.painted(card2.block(0.048, 0.0055, 0, 0.026, 0.002, 0.09), hex(0xb3322b))
  for (const z of [-0.012, 0.012]) card2.painted(card2.block(-0.015, 0.0055, z, 0.05, 0.002, 0.007), DARK)
  const cord = new THREE.CatmullRomCurve3([[0.06, 0], [0.16, -0.05], [0.22, 0.06], [0.14, 0.13], [0.06, 0.01]].map(([x, z]) => new THREE.Vector3(x, 0.006, z)))
  card2.painted(new THREE.TubeGeometry(cord, 32, 0.004, 6), hex(0xb3322b))
  tag.add(...card2.build().children)
  b.add(tag, 1.64, 0.765, 0.05)

  b.finish()
  return {
    group: b.group, walls: b.walls, panes: b.panes, height, items: { kartu: tag }, seats: [],
    solids: [...b.walls, ...b.low, rect(0.88, 1.5, -1.55, -0.95)],
    spawn: { pos: [-0.2, -1.6], heading: 0, speed: 0 }, door: [-0.65, 2.45],
    spots: { ranjang: { pos: [-0.8, 0.2], heading: -Math.PI / 2 }, meja: { pos: [1, 0.1], heading: Math.PI / 2 }, tengah: { pos: [0.2, 1.4], heading: Math.PI } },
    furniture: [{ kind: 'kursi-plastik', x: 1.2, z: -1.25, turn: Math.PI / 2 }],
  }
}

const ROWS = [-2.9, -1.65, -0.4, 0.85, 2.1, 3.35], COLUMNS = [-2.95, -1.75, 1.75, 2.95]
const DESK_TOP = 0.76

/** Lab komputer di Tokong Nanas, 9 x 11 m, 24 kursi menghadap utara. */
export function createLab(paint: RoomPaint): Interior {
  const height = 3.4, b = new Builder(paint, 4.5, 5.5, height), windows: [number, number, number, number][] = [[-4, -1.2, 1.1, 2.6], [0.4, 3.2, 1.1, 2.6]]
  b.shell(WHITE, windows)
  b.door(3.85, hex(0x6f7d86))
  // Kerai mendatar, turun separuh.
  for (const [z0, z1] of windows) {
    b.box(b.plain, PLASTIC, 4.42, 4.48, 2.58, 2.66, z0, z1)
    for (let k = 0; k < 16; k++) {
      const g = b.plain.block(0, 0, 0, 0.045, 0.003, z1 - z0 - 0.06).rotateZ(0.5).translate(4.45, 2.54 - k * 0.05, (z0 + z1) / 2)
      b.plain.painted(g, PLASTIC)
    }
  }
  // Papan tulis, layar proyektor, dan proyektornya.
  b.box(b.plain, STEEL, -4.05, -1.35, 0.95, 2.25, -5.5, -5.47)
  b.add(page(['Praktikum Algoritma', '', '1. Baca soal sampai habis', '2. Tulis langkahnya dulu', '3. Baru ngoding', '', 'Tanya boleh, nyontek jangan :)'], 2.6, 1.2,
    { paper: '#f5f6f4', ink: '#1f4a8a', font: '"Marker Felt", "Comic Sans MS", cursive', size: 52 }), -2.7, 1.6, -5.465)
  b.box(b.plain, STEEL, -2.9, -2.1, 0.92, 0.95, -5.5, -5.4)
  b.box(b.plain, PLASTIC, -0.85, 2.45, 2.95, 3.05, -5.48, -5.38)
  b.add(page(['Pertemuan 1', 'Urutan, percabangan, perulangan', '', 'Waktu: 150 detik per kelompok', 'Satu komputer, dua orang'], 3.1, 1.75,
    { paper: '#f7f8fb', ink: '#26303c', font: '"Helvetica Neue", Arial, sans-serif', size: 50 }, 0.75), 0.8, 2.05, -5.42)
  b.soft(b.plain, PLASTIC, 0.8, 2.85, -1.2, 0.36, 0.13, 0.3, 0.03)
  b.bar(PLASTIC, [0.8, 2.9, -1.2], [0.8, height, -1.2], 0.02)
  b.plain.painted(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 24).rotateX(Math.PI / 2).translate(0.8, 2.85, -1.36), DARK)

  // Meja dosen.
  b.box(b.wood, WOOD, 2.6, 4.1, 0.72, 0.76, -4.6, -3.95)
  b.box(b.wood, DARK_WOOD, 2.64, 4.06, 0.12, 0.72, -4.0, -3.97)
  for (const x of [2.62, 4.05]) b.box(b.wood, WOOD, x, x + 0.03, 0, 0.72, -4.6, -3.95)
  books(b, 3.9, 0.76, -4.3, 4)
  b.solid(2.6, 4.1, -4.6, -3.95)

  // Tiap meja: layar, papan ketik, tetikus, dan unit komputer di bawahnya.
  const code = page(['def rata(nilai):', '    total = 0', '    for n in nilai:', '        total += n', '    return total / len(nilai)', '', 'print(rata([80, 90, 100]))'], 0.46, 0.26,
    { paper: '#17202b', ink: '#9fd3a6', font: 'Menlo, monospace', size: 40 }, 0.8)
  const seats: Spot[] = [], furniture: Interior['furniture'] = []
  for (const z of ROWS) {
    for (const x of COLUMNS) {
      b.soft(b.plain, DARK, x, DESK_TOP + 0.27, z - 0.12, 0.5, 0.3, 0.03, 0.008)
      b.box(b.plain, DARK, x - 0.025, x + 0.025, DESK_TOP, DESK_TOP + 0.16, z - 0.16, z - 0.14)
      b.soft(b.plain, DARK, x, DESK_TOP + 0.008, z - 0.14, 0.22, 0.014, 0.15, 0.006)
      b.soft(b.plain, hex(0x2a2d31), x - 0.04, DESK_TOP + 0.012, z + 0.1, 0.4, 0.018, 0.13, 0.006)
      for (let k = 0; k < 4; k++) b.box(b.plain, hex(0x4a4e54), x - 0.225, x + 0.145, DESK_TOP + 0.02, DESK_TOP + 0.025, z + 0.052 + k * 0.028, z + 0.072 + k * 0.028)
      b.soft(b.plain, hex(0x2a2d31), x + 0.24, DESK_TOP + 0.016, z + 0.1, 0.055, 0.028, 0.095, 0.013)
      if (code) b.add(code.clone(), x, DESK_TOP + 0.27, z - 0.103)
      furniture.push({ kind: 'meja-kelas', x, z, turn: Math.PI }, { kind: 'kursi-kelas', x, z: z + 0.52, turn: Math.PI })
      seats.push({ pos: [x, z + 0.52], heading: Math.PI })
    }
    for (const s of [-1, 1]) b.solid(s < 0 ? -3.32 : 1.38, s < 0 ? -1.38 : 3.32, z - 0.29, z + 0.84)
  }
  // Pendingin ruangan di dinding barat.
  for (const z of [-2.4, 2.4]) {
    b.soft(b.plain, WHITE, -4.39, 2.85, z, 0.22, 0.3, 0.95, 0.04)
    b.box(b.plain, hex(0x3a3d40), -4.29, -4.275, 2.72, 2.745, z - 0.4, z + 0.4)
  }
  for (const z of [-4, 0, 4]) b.socket(-1, 0.3, z)
  for (const x of [-2.3, 2.3]) for (const z of [-3.6, 0, 3.6]) b.lamp(x, z, 0.6, 1.2)
  for (const z of [-2.8, 2.8]) b.light(0, z, 26, 16)
  // Rangka plafon.
  for (let x = -4.2; x < 4.4; x += 1.2) b.box(b.plain, PLASTIC, x - 0.012, x + 0.012, height - 0.008, height, -5.5, 5.5)
  for (let z = -5.4; z < 5.4; z += 1.2) b.box(b.plain, PLASTIC, -4.5, 4.5, height - 0.008, height, z - 0.012, z + 0.012)

  b.finish()
  return {
    group: b.group, walls: b.walls, panes: b.panes, solids: [...b.walls, ...b.low], height, items: {}, seats, furniture,
    spawn: { pos: [3.85, 4.7], heading: Math.PI, speed: 0 }, door: [3.85, 4.95],
    spots: { samping: { pos: [1.02, ROWS[2] - 0.05], heading: 0.95 }, depan: { pos: [0, -4.2], heading: 0 } },
  }
}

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

/** Memuat perabot ruang itu. Model yang gagal dimuat diganti bentuk sederhana. */
export async function furnish(room: Interior): Promise<void> {
  const up = new THREE.Vector3(0, 1, 0)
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
