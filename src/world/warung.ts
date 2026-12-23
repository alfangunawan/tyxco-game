import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { Kit, sign } from './kit.ts'
import type { LampSpot } from './night.ts'

/*
 * Ciri dari tangkapan layar pemilik (acuan bentuk dan warna saja). Nama usaha asli tidak dipakai.
 * Koordinat lokal: x ke kanan bila dilihat dari dalam ke jalan, z ke arah jalan, 0 di garis depan denah.
 */
export type PropKind = 'bangku' | 'meja'
export interface Prop { kind: PropKind; x: number; y: number; z: number; turn: number }
export interface Warung {
  group: THREE.Group
  /** Semua yang menghalangi langkah: dinding, pagar, dan perabot. */
  solids: P2[][]
  /** Hanya yang setinggi dinding, untuk kamera. */
  walls: P2[][]
  /** Penutup pintu bagi motor. */
  doorway: P2[]
  /** Bidang yang bebas dari rumput dan pohon. */
  plot: P2[]
  door: P2
  inside: P2
  seats: { pos: P2; heading: number }[]
  /** Tinggi permukaan meja di depan kursi-kursi itu. */
  tableTop: number
  props: Prop[]
  /** Lampu yang dinyalakan pada malam hari. */
  lamps: LampSpot[]
  /** Tinggi lantai di titik ini; 0 di luar. */
  height(p: P2): number
  /** Tinggi plafon di titik ini; tak terhingga di luar ruangan. */
  ceiling(p: P2): number
}
export interface WarungPaint { wall?: THREE.Material; tin?: THREE.Material; tiles?: THREE.Material; floor?: THREE.Material }

const hex = (c: number) => new THREE.Color(c)
const YELLOW = hex(0xe3b32a), RED = hex(0xa8261f), BLACK = hex(0x1d1d1d), CREAM = hex(0xe6d9b8), GREEN = hex(0x2f6b45), WHITE = hex(0xeeece6)
const WOOD = hex(0x7a5233), STEEL = hex(0x9da2a5), TABLE_GREEN = hex(0x3c8a58)
const THICK = 0.16
const TUBE = 0xfff0d6

/** Kerangka lokal di atas sisi depan denah (dua titik paling selatan). */
class Frame {
  readonly width: number
  readonly depth: number
  private origin: P2
  private along: P2

  constructor(ring: P2[]) {
    const front = [...ring].sort((a, b) => b[1] - a[1]).slice(0, 2).sort((a, b) => a[0] - b[0])
    const back = ring.filter((p) => !front.includes(p)).sort((a, b) => a[0] - b[0])
    const [l, r] = front
    this.width = Math.hypot(r[0] - l[0], r[1] - l[1])
    this.depth = Math.hypot(back[0][0] - l[0], back[0][1] - l[1])
    this.origin = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]
    this.along = [(r[0] - l[0]) / this.width, (r[1] - l[1]) / this.width]
  }
  get turn() { return Math.atan2(-this.along[1], this.along[0]) }
  world(x: number, z: number): P2 {
    const [ax, az] = this.along
    return [this.origin[0] + ax * x - az * z, this.origin[1] + az * x + ax * z]
  }
  local([px, pz]: P2): P2 {
    const [ax, az] = this.along, dx = px - this.origin[0], dz = pz - this.origin[1]
    return [dx * ax + dz * az, dz * ax - dx * az]
  }
  rect(x0: number, x1: number, z0: number, z1: number): P2[] {
    return [this.world(x0, z0), this.world(x1, z0), this.world(x1, z1), this.world(x0, z1)]
  }
  place(group: THREE.Group) {
    group.rotation.y = this.turn
    group.position.set(this.origin[0], 0, this.origin[1])
  }
}

/** Alat bantu membangun satu warung sambil mencatat bidang tabrakannya. */
class Builder {
  readonly kit: Kit
  readonly roofs: Kit
  readonly walls: P2[][] = []
  readonly low: P2[][] = []
  readonly group = new THREE.Group()
  private frame: Frame

  constructor(frame: Frame, paint: WarungPaint) {
    this.frame = frame
    this.kit = new Kit(paint.wall)
    this.roofs = new Kit(paint.tin)
  }
  box(color: THREE.Color, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    this.kit.painted(this.kit.block((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), color)
  }
  /** Dinding dua warna: `lower` sampai setinggi `split` dari lantai. */
  wall(x0: number, x1: number, z0: number, z1: number, base: number, top: number, upper: THREE.Color, lower = upper, split = 1.1) {
    this.box(lower, x0, x1, 0, base + split, z0, z1)
    this.box(upper, x0, x1, base + split, top, z0, z1)
    this.walls.push(this.frame.rect(x0, x1, z0, z1))
  }
  solid(x0: number, x1: number, z0: number, z1: number) { this.low.push(this.frame.rect(x0, x1, z0, z1)) }

  /** Lembaran atap miring antara dua garis mendatar (z, y), tebal 6 cm. */
  sheet(kit: Kit, x0: number, x1: number, a: [number, number], b: [number, number], color: THREE.Color) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), g = kit.block(0, 0, 0, x1 - x0, 0.06, long)
    g.rotateX(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((x0 + x1) / 2, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)
    kit.painted(g, color)
  }
  board(text: string, w: number, h: number, colors: { board: string; ink: string }, x: number, y: number, z: number) {
    const mesh = sign(text, w, h, colors)
    if (!mesh) return
    mesh.position.set(x, y, z)
    this.group.add(mesh)
  }
  floor(paint: WarungPaint, x0: number, x1: number, z0: number, z1: number, y: number) {
    const g = this.kit.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y)
    const mesh = new THREE.Mesh(g, paint.floor ?? new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.5 }))
    mesh.receiveShadow = true
    this.group.add(mesh)
  }
  finish() {
    for (const kit of [this.kit, this.roofs]) for (const mesh of [...kit.build().children]) this.group.add(mesh)
    this.frame.place(this.group)
  }
}

/** Etalase kaca berisi baki lauk, sejajar sumbu x. */
function showcase(b: Builder, x0: number, x1: number, z: number, base: number) {
  b.box(WHITE, x0, x1, base, base + 0.85, z - 0.32, z + 0.32)
  b.box(STEEL, x0 - 0.03, x1 + 0.03, base + 0.85, base + 0.89, z - 0.35, z + 0.35)
  for (const h of [1.18, 1.62]) b.box(STEEL, x0, x1, base + h, base + h + 0.03, z - 0.3, z + 0.3)
  for (const x of [x0 + 0.02, (x0 + x1) / 2, x1 - 0.02]) for (const s of [-0.3, 0.3]) b.box(STEEL, x - 0.015, x + 0.015, base + 0.89, base + 1.62, z + s - 0.015, z + s + 0.015)
  const glass = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.73, 0.6), new THREE.MeshStandardMaterial({ color: 0xdfeceb, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }))
  glass.position.set((x0 + x1) / 2, base + 1.255, z)
  b.group.add(glass)
  // Lauk: gorengan, telur balado, sayur, tempe orek, ayam, sambal.
  const foods = [0xb8772e, 0xc0391f, 0x4f7a2e, 0x7a4320, 0xa35a24, 0x8f1d14, 0xd9b24c]
  const n = Math.floor((x1 - x0) / 0.42)
  for (let shelf = 0; shelf < 2; shelf++) {
    const y = base + 0.9 + shelf * 0.31
    for (let k = 0; k < n; k++) {
      const cx = x0 + 0.24 + k * ((x1 - x0 - 0.1) / n), color = hex(foods[(k * 3 + shelf * 2) % foods.length])
      b.kit.painted(new THREE.CylinderGeometry(0.17, 0.13, 0.05, 24).translate(cx, y + 0.025, z), STEEL)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4, r = 0.035 * Math.sqrt(j) + 0.01, size = 0.035 + ((j * 7 + k) % 4) * 0.006
        b.kit.painted(new THREE.SphereGeometry(size, 10, 7).scale(1, 0.7, 1.2).rotateY(a).translate(cx + Math.cos(a) * r, y + 0.065, z + Math.sin(a) * r), color)
      }
    }
  }
  b.solid(x0, x1, z - 0.35, z + 0.35)
}

/** Botol kecap, tempat sendok, dan gelas di atas meja. */
function condiments(b: Builder, x: number, y: number, z: number) {
  const round = (dx: number, dz: number, r: number, h: number, color: number) =>
    b.kit.painted(new THREE.CylinderGeometry(r * 0.9, r, h, 16).translate(x + dx, y + h / 2, z + dz), hex(color))
  round(0, 0, 0.032, 0.2, 0x2a120b); round(0, 0, 0.014, 0.25, 0xb3322b)
  round(0.1, 0.04, 0.034, 0.18, 0xb52318); round(-0.13, 0.02, 0.05, 0.12, 0x9da2a5)
  for (let k = 0; k < 5; k++) round(-0.13 + (k - 2) * 0.014, 0.02 + ((k * 3) % 5 - 2) * 0.01, 0.005, 0.2, 0xc7cbce)
}

export function createTanjakan(building: Building, paint: WarungPaint = {}): Warung {
  const frame = new Frame(building.ring), b = new Builder(frame, paint)
  const half = frame.width / 2 - 0.05, back = -frame.depth + 0.05
  const base = 0.5, hall = -3, top = base + 3, ramp = 2.6, rampLong = 2.2
  const gate = 0.85

  // Lantai dan landaian dari jalan ke teras.
  b.box(hex(0x8f8b83), -half, half, 0, base - 0.01, back, 0)
  b.floor(paint, -half, half, back, hall, base)
  b.kit.painted(b.kit.flat([[-half, hall], [half, hall], [half, 0], [-half, 0]], base), hex(0x9a958b))
  const slope = b.kit.block(0, 0, 0, ramp * 2, 0.02, Math.hypot(rampLong, base)).rotateX(Math.atan2(base, rampLong)).translate(0, base / 2, rampLong / 2)
  b.kit.painted(slope, hex(0x97938a))
  for (let k = 1; k < 9; k++) b.box(hex(0x7d7a73), -ramp, ramp, base * (1 - k / 9) + 0.005, base * (1 - k / 9) + 0.02, (rampLong * k) / 9 - 0.02, (rampLong * k) / 9 + 0.02)

  // Dinding kuning-merah; muka ruang makan berteralis dan terbuka di tengah.
  b.wall(-half, half, back, back + THICK, base, top, YELLOW, RED)
  for (const s of [-1, 1]) {
    const x = s < 0 ? -half : half - THICK
    b.wall(x, x + THICK, back, hall, base, top, YELLOW, RED)
    const x0 = s < 0 ? -half : gate, x1 = s < 0 ? -gate : half
    b.wall(x0, x1, hall - THICK, hall, base, base + 0.95, RED, RED, 0.9)
    b.box(YELLOW, x0, x1, base + 0.95, base + 1.02, hall - 0.2, hall + 0.04)
    b.box(YELLOW, x0, x1, top - 0.5, top, hall - THICK, hall)
    for (let k = 0; k <= 26; k++) {
      const x = x0 + ((x1 - x0) * k) / 26
      b.box(k % 2 ? YELLOW : RED, x - 0.015, x + 0.015, base + 1.02, top - 0.5, hall - 0.1, hall - 0.07)
    }
    for (const h of [1.4, 1.95]) b.box(RED, x0, x1, base + h, base + h + 0.04, hall - 0.11, hall - 0.06)
    b.box(YELLOW, s * gate - 0.08, s * gate + 0.08, base, top, hall - THICK - 0.02, hall + 0.02)
  }
  b.box(WHITE, -half, half, top, top + 0.06, back, hall)

  // Tiang dan pagar kuning-hitam di tepi teras.
  const striped = (x: number, z: number, h: number, r: number) => {
    for (let k = 0; k < h / 0.25; k++) b.box(k % 2 ? BLACK : YELLOW, x - r, x + r, base + k * 0.25, base + Math.min(h, (k + 1) * 0.25), z - r, z + r)
  }
  for (const x of [-half + 0.1, -ramp - 0.1, ramp + 0.1, half - 0.1]) { striped(x, -0.12, 2.35, 0.08); b.solid(x - 0.1, x + 0.1, -0.22, 0) }
  const fence = (x0: number, x1: number, z0: number, z1: number, drop = 0) => {
    const n = Math.round(Math.max(x1 - x0, z1 - z0) / 0.5)
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n, y = base - (drop * k) / n
      b.box(k % 2 ? BLACK : YELLOW, x - 0.025, x + 0.025, 0, y + 0.85, z - 0.025, z + 0.025)
      if (!k) continue
      const px = x0 + ((x1 - x0) * (k - 1)) / n, pz = z0 + ((z1 - z0) * (k - 1)) / n, py = base - (drop * (k - 1)) / n
      for (const h of [0.45, 0.85]) b.kit.painted(b.kit.bar(new THREE.Vector3(px, py + h, pz), new THREE.Vector3(x, y + h, z), 0.028, 8), k % 2 ? YELLOW : BLACK)
    }
    b.solid(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, z0 - 0.05, z1 + 0.05)
  }
  for (const s of [-1, 1]) {
    fence(Math.min(s * half, s * (ramp + 0.1)), Math.max(s * half, s * (ramp + 0.1)), -0.06, -0.06)
    fence(s * (half - 0.05), s * (half - 0.05), hall, -0.06)
    fence(s * (ramp + 0.08), s * (ramp + 0.08), 0, rampLong, base)
  }

  // Atap seng: teras miring ke jalan, ruang makan miring ke belakang.
  const tin = paint.tin ? hex(0xffffff) : hex(0x8f8a84)
  b.sheet(b.roofs, -half - 0.3, half + 0.3, [hall - 0.3, base + 3.3], [0.9, base + 2.3], tin)
  b.sheet(b.roofs, -half - 0.3, half + 0.3, [back - 0.4, base + 3.15], [hall + 0.1, base + 3.95], tin)
  b.box(YELLOW, -half, half, base + 3.05, base + 3.9, hall - THICK, hall)
  for (const s of [-1, 1]) {
    b.kit.painted(b.kit.block(s * (half - 0.08), base + 3.3, (back + hall) / 2, THICK, 0.6, hall - back), YELLOW)
    b.kit.painted(b.kit.bar(new THREE.Vector3(s * (half - 0.1), base + 3.2, hall), new THREE.Vector3(s * (half - 0.1), base + 2.3, 0.7), 0.05, 8), STEEL)
  }
  // Dua meja panjang hijau; bangkunya dimuat belakangan.
  const props: Prop[] = [], seats: Warung['seats'] = []
  for (const x of [-3.7, 3.4]) {
    const z = -5.75
    b.box(TABLE_GREEN, x - 1.3, x + 1.3, base + 0.72, base + 0.76, z - 0.36, z + 0.36)
    for (const u of [-1.2, 1.2]) for (const w of [-0.28, 0.28]) b.box(STEEL, x + u - 0.02, x + u + 0.02, base, base + 0.72, z + w - 0.02, z + w + 0.02)
    condiments(b, x - 0.3, base + 0.76, z)
    condiments(b, x + 0.75, base + 0.76, z)
    b.solid(x - 1.3, x + 1.3, z - 1.05, z + 1.05)
    for (const s of [-1, 1]) for (const u of [-0.6, 0.6]) props.push({ kind: 'bangku', x: x + u, y: base, z: z + s * 0.78, turn: s < 0 ? 0 : Math.PI })
    if (x < 0) for (const s of [-1, 1]) for (const u of [-0.8, 0, 0.8]) seats.push({ pos: frame.world(x + u, z + s * 0.72), heading: frame.turn + (s < 0 ? 0 : Math.PI) })
  }
  // Meja kasir merah dan etalase kecil di belakang.
  b.box(RED, 4.2, half - THICK - 0.05, base, base + 1, back + 0.9, back + 1.45)
  b.box(WHITE, 4.15, half - THICK - 0.05, base + 1, base + 1.05, back + 0.85, back + 1.5)
  b.solid(4.15, half - THICK, back + 0.85, back + 1.5)
  showcase(b, -1.6, 1.6, back + 0.95, base)

  // Spanduk menu merah melintang.
  b.box(RED, -half + 0.3, half - 0.3, base + 2.28, base + 2.98, 0.72, 0.76)
  b.board('TANJAKAN', 3.6, 0.62, { board: '#a8261f', ink: '#ffe08a' }, -3.9, base + 2.63, 0.77)
  b.board('Ayam Geprek · Nasi Goreng · Soto · Es Teh', 7.2, 0.5, { board: '#a8261f', ink: '#f4f1e8' }, 2.4, base + 2.63, 0.77)
  b.board('Pesan dulu, baru nongkrong', 2.6, 0.32, { board: '#eeece6', ink: '#a8261f' }, 0, base + 2.2, back + THICK + 0.02)
  b.finish()

  const inHall = (x: number, z: number) => Math.abs(x) <= half && z >= back && z <= hall
  return {
    group: b.group, walls: b.walls, solids: [...b.walls, ...b.low], props, seats, tableTop: base + 0.76,
    lamps: [[-3.7, -5.3, top - 0.25], [3, -5, top - 0.25], [0, -1.2, base + 2.35]].map(([x, z, height]) => ({ pos: frame.world(x, z), height, power: 7, color: TUBE })),
    doorway: frame.rect(-gate, gate, hall - THICK, hall), plot: frame.rect(-half - 0.3, half + 0.3, back - 0.3, rampLong + 0.2),
    door: frame.world(0, hall - THICK / 2), inside: frame.world(0, hall - 1.4),
    height(p) {
      const [x, z] = frame.local(p)
      if (Math.abs(x) <= half && z >= back && z <= 0) return base
      return Math.abs(x) <= ramp && z > 0 && z < rampLong ? base * (1 - z / rampLong) : 0
    },
    ceiling(p) {
      const [x, z] = frame.local(p)
      if (inHall(x, z)) return top
      return Math.abs(x) <= half && z > hall && z < 0.9 ? base + 3.05 - ((z - hall) / 3.9) * 0.95 : Infinity
    },
  }
}

export function createWartegDanis(building: Building, paint: WarungPaint = {}): Warung {
  const frame = new Frame(building.ring), b = new Builder(frame, paint)
  const half = frame.width / 2 - 0.05, back = -frame.depth + 0.05
  const base = 0.04, top = base + 2.8
  const door = [-half + 0.45, -half + 1.75] as const, middle = (door[0] + door[1]) / 2

  b.floor(paint, -half, half, back, 0, base)
  b.box(hex(0x9a958b), -half - 0.1, half + 0.1, 0, base - 0.005, 0, 1.3)
  b.wall(-half, half, back, back + THICK, base, top, CREAM)
  b.wall(-half, -half + THICK, back, 0, base, top, CREAM)
  b.wall(half - THICK, half, back, 0, base, top, CREAM)
  // Muka: pintu di kiri, jendela lebar berkusen hijau di kanan.
  b.wall(-half, door[0], -THICK, 0, base, top, CREAM)
  b.wall(door[1], half, -THICK, 0, base, base + 0.95, CREAM, CREAM, 0.9)
  b.box(CREAM, -half, half, base + 2.2, top, -THICK, 0)
  for (const x of [door[0], door[1], (door[1] + half) / 2, half - 0.12]) b.box(GREEN, x - 0.05, x + 0.05, base + (x === door[0] || x === door[1] ? 0 : 0.95), base + 2.2, -THICK - 0.02, 0.03)
  b.box(GREEN, door[0], half - 0.08, base + 2.13, base + 2.22, -THICK - 0.02, 0.03)
  b.box(GREEN, door[1], half - 0.08, base + 0.93, base + 1.01, -THICK - 0.06, 0.1)
  // Daun pintu hijau terbuka menempel dinding dalam.
  b.box(GREEN, -half + THICK, -half + THICK + 0.05, base, base + 2.1, -1.2, -THICK)
  b.box(WHITE, -half, half, top, top + 0.05, back, 0)

  // Atap pelana genteng dan emperan seng.
  const roofs = new Kit(paint.tiles), clay = paint.tiles ? hex(0xffffff) : hex(0x8d5a44), rise = 1.3
  const uv = [0, 0, frame.depth, 0, frame.depth, 3, 0, 3]
  for (const s of [-1, 1]) {
    const out = s * (half + 0.45), low = top - 0.05
    for (const lift of [0, -0.07]) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([out, low + lift, back - 0.4, out, low + lift, 0.4, 0, top + rise + lift, 0.4, 0, top + rise + lift, back - 0.4], 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex((s > 0) === (lift === 0) ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      roofs.painted(g, clay)
    }
  }
  for (const [z, order] of [[0, [0, 1, 2]], [back, [0, 2, 1]]] as const) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-half, top, z, half, top, z, 0, top + rise - 0.12, z], 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, half * 2, 0, half, rise], 2))
    g.setIndex([...order])
    g.computeVertexNormals()
    b.kit.painted(g, CREAM)
  }
  for (const mesh of [...roofs.build().children]) b.group.add(mesh)
  b.sheet(b.roofs, -half - 0.2, half + 0.2, [-0.05, base + 2.75], [1.5, base + 2.3], paint.tin ? hex(0xffffff) : hex(0x8f8a84))
  for (const x of [-half + 0.05, half - 0.05]) { b.box(GREEN, x - 0.04, x + 0.04, 0, base + 2.32, 1.3, 1.38); b.solid(x - 0.06, x + 0.06, 1.28, 1.4) }

  // Meja putih dengan bangku kayu panjang di kanan; lorong dari pintu di kiri.
  const tx = half - 1.45, z0 = -1.35, props: Prop[] = [], seats: Warung['seats'] = []
  for (const k of [0, 1]) props.push({ kind: 'meja', x: tx, y: base, z: z0 - 0.6 - k * 1.15, turn: Math.PI / 2 })
  b.box(WHITE, tx - 0.38, tx + 0.38, base + 0.8, base + 0.815, z0 - 2.35, z0)
  condiments(b, tx, base + 0.815, z0 - 0.6)
  condiments(b, tx, base + 0.815, z0 - 1.7)
  for (const s of [-1, 1]) {
    const x = tx + s * 0.72
    b.box(WOOD, x - 0.15, x + 0.15, base + 0.42, base + 0.46, z0 - 2.3, z0 - 0.05)
    for (const z of [z0 - 2.1, z0 - 0.25]) for (const w of [-0.1, 0.1]) b.box(WOOD, x + w - 0.025, x + w + 0.025, base, base + 0.42, z - 0.025, z + 0.025)
    b.box(WOOD, x - 0.02, x + 0.02, base + 0.15, base + 0.2, z0 - 2.1, z0 - 0.25)
    for (const u of [0.4, 1.18, 1.95]) seats.push({ pos: frame.world(x, z0 - u), heading: frame.turn - (s * Math.PI) / 2 })
  }
  b.solid(tx - 0.88, tx + 0.88, z0 - 2.35, z0)
  showcase(b, -half + THICK + 0.7, half - THICK, -5.3, base)
  // Dapur di balik etalase: rak, kompor, dan panci.
  b.box(WOOD, -half + THICK, half - THICK, base + 0.8, base + 0.85, back + THICK, back + 0.75)
  b.box(WOOD, -half + THICK, half - THICK, base + 1.6, base + 1.63, back + THICK, back + 0.45)
  for (let k = 0; k < 5; k++) {
    const x = -half + 0.7 + k * 0.85, r = 0.13 + (k % 3) * 0.03
    b.kit.painted(new THREE.CylinderGeometry(r, r * 0.92, 0.24, 24).translate(x, base + 0.97, back + 0.45), STEEL)
    b.kit.painted(new THREE.CylinderGeometry(0.1, 0.07, 0.07, 20).translate(x, base + 1.67, back + 0.3), k % 2 ? WHITE : GREEN)
  }
  b.solid(-half + THICK, half - THICK, back + THICK, back + 0.75)
  b.box(WHITE, -half + 0.5, half - 0.5, base + 2.32, base + 2.86, 1.52, 1.56)
  b.board('Warteg Danis', half * 2 - 1.1, 0.5, { board: '#f1efe9', ink: '#b3322b' }, 0, base + 2.59, 1.57)
  b.finish()

  const contains = (x: number, z: number) => Math.abs(x) <= half && z >= back && z <= 0
  return {
    group: b.group, walls: b.walls, solids: [...b.walls, ...b.low], props, seats, tableTop: base + 0.815,
    lamps: [[tx - 0.3, -2.6, top - 0.25], [0, 0.9, base + 2.2]].map(([x, z, height]) => ({ pos: frame.world(x, z), height, power: 6, color: TUBE })),
    doorway: frame.rect(door[0], door[1], -THICK, 0), plot: frame.rect(-half - 0.4, half + 0.4, back - 0.3, 1.6),
    door: frame.world(middle, -THICK / 2), inside: frame.world(middle, -2.4),
    height(p) { const [x, z] = frame.local(p); return Math.abs(x) <= half + 0.1 && z >= back && z <= 1.3 ? base : 0 },
    ceiling(p) {
      const [x, z] = frame.local(p)
      if (contains(x, z)) return top
      return Math.abs(x) <= half && z > 0 && z < 1.5 ? base + 2.7 - z * 0.3 : Infinity
    },
  }
}
