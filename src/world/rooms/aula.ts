import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { P2 } from '../../map/types.ts'
import { Kit, surface } from '../kit.ts'
import { Builder, DARK, DARK_WOOD, hex, page, STEEL, WHITE, WOOD, type Interior, type RoomPaint, type Spot } from './builder.ts'

const HALF_X = 12, HALF_Z = 16, HEIGHT = 9
/** Panggung setinggi ini, dari dinding utara sampai `EDGE`. */
const STAGE = 0.8, EDGE = -9.5
/** Dua tangga di depan panggung: barat untuk naik, timur untuk turun. */
const STEPS = 4, TREAD = 0.32, FOOT = EDGE + STEPS * TREAD, STAIRS: [number, number][] = [[-8.4, -6.6], [6.6, 8.4]]
const RED = hex(0x7d1620), CARPET = hex(0x8e1b22), PALE = hex(0xe9e4da)
/** Kursi: enam di kiri lorong depan untuk pemain dan teman-temannya, sisanya untuk hadirin. */
const ROWS = 8, FRONT = -5.2, ROW = 1.35, SIDE = 8, AISLE = 1.3, GAP = 0.64
const SCREEN = { x: 5.6, y: 4.5, w: 5, h: 2.8 }

/** Tinggi lantai: datar, miring di tangga, lalu panggung. */
const rise = ([x, z]: P2) => (z < EDGE ? STAGE : z < FOOT && STAIRS.some(([a, b]) => x > a && x < b) ? STAGE * ((FOOT - z) / (FOOT - EDGE)) : 0)

/** Tirai berlipat dalam pada bidang z tetap. */
function drapes(x0: number, x1: number, y0: number, y1: number, z: number, depth: number, folds: number): THREE.BufferGeometry {
  const n = folds * 10, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, wave = Math.sin(t * Math.PI * 2 * folds) + 0.35 * Math.sin(t * Math.PI * 2 * folds * 0.37 + 1)
    for (const [y, k] of [[y1, 0.7], [y0, 1]]) { position.push(x, y, z + wave * depth * k); uv.push(x * 1.5, y) }
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k, k - 2, k, k - 1, k - 1, k, k + 1) }
  }
  return surface(position, uv, index)
}

/** Kursi pesta berbalut kain putih dengan pita merah tua di sandarannya. */
function chairs(spots: Spot[]): THREE.InstancedMesh {
  const kit = new Kit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), soft = (w: number, h: number, d: number, r: number) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); return g }
  kit.painted(soft(0.45, 0.07, 0.45, 0.03).translate(0, 0.44, 0), WHITE)
  // Kain yang jatuh sampai lantai, bergelombang di keempat sisinya.
  const n = 88, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, box = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), wave = Math.sin(a * 16)
    for (const [y, r, k] of [[0.45, 0.215, 0], [0.01, 0.25, 0.011]]) { const d = Math.min(box, 1.3) * r + wave * k; position.push(Math.sin(a) * d, y, Math.cos(a) * d); uv.push(i / 8, y) }
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k) }
  }
  kit.painted(surface(position, uv, index), WHITE)
  kit.painted(soft(0.43, 0.56, 0.05, 0.024).rotateX(-0.12).translate(0, 0.7, -0.285), WHITE)
  kit.painted(soft(0.445, 0.085, 0.064, 0.02).rotateX(-0.12).translate(0, 0.66, -0.282), RED)
  kit.painted(new THREE.SphereGeometry(0.05, 16, 10).scale(1.2, 0.8, 0.5).translate(0, 0.665, -0.325), RED)
  for (const s of [-1, 1]) kit.painted(new THREE.SphereGeometry(0.06, 16, 10).scale(1.3, 0.7, 0.3).rotateZ(s * 0.35).translate(s * 0.075, 0.665, -0.32), RED)
  const [mesh] = kit.build().children as THREE.Mesh[], many = new THREE.InstancedMesh(mesh.geometry, mesh.material, spots.length), up = new THREE.Vector3(0, 1, 0)
  spots.forEach(({ pos, heading }, i) => many.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(pos[0], 0, pos[1]), new THREE.Quaternion().setFromAxisAngle(up, heading), new THREE.Vector3(1, 1, 1))))
  many.receiveShadow = true
  return many
}

/** Rangkaian bunga di sepanjang bibir panggung dan di kedua mimbar. */
function flowers(at: [number, number, number][]): THREE.Group {
  const kit = new Kit(), leaf = new Kit()
  const tints = [hex(0xf4eef0), hex(0xc8283a), hex(0xf0c24a), hex(0xe98fa6)]
  at.forEach(([x, y, z], k) => {
    kit.painted(new THREE.CylinderGeometry(0.17, 0.13, 0.22, 24).translate(x, y + 0.11, z), hex(0x5a4334))
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399, r = 0.24 * Math.sqrt((i + 0.5) / 26), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = y + 0.42 - r * r * 2.6 + ((i * 7) % 5) * 0.012, tint = tints[(i + k) % 4]
      for (let p = 0; p < 6; p++) kit.painted(new THREE.SphereGeometry(0.021, 8, 6).scale(1.5, 0.45, 0.8).translate(0.022, 0, 0).rotateZ(0.45).rotateY((p / 6) * Math.PI * 2 + i).translate(px, py, pz), tint)
      kit.painted(new THREE.SphereGeometry(0.012, 8, 6).translate(px, py + 0.008, pz), tints[2])
    }
    for (let i = 0; i < 22; i++) {
      const a = i * 2.1 + k, tilt = 0.5 + (i % 4) * 0.2
      leaf.painted(new THREE.SphereGeometry(0.11, 10, 6).scale(1, 0.05, 0.3).translate(0.11, 0, 0).rotateZ(tilt).rotateY(a).translate(x, y + 0.24, z), hex(i % 3 ? 0x2f5a2a : 0x497a3a))
    }
  })
  const group = new THREE.Group()
  group.add(kit.build(), leaf.build())
  return group
}

function lectern(b: Builder, x: number, z: number) {
  const y = STAGE
  b.box(b.wood, DARK_WOOD, x - 0.34, x + 0.34, y, y + 0.06, z - 0.26, z + 0.26)
  b.box(b.wood, WOOD, x - 0.29, x + 0.29, y + 0.06, y + 1.06, z - 0.02, z + 0.22)
  b.box(b.wood, DARK_WOOD, x - 0.21, x + 0.21, y + 0.28, y + 0.86, z + 0.22, z + 0.235)
  b.wood.painted(b.wood.block(0, 0, 0, 0.7, 0.035, 0.5).rotateX(0.2).translate(x, y + 1.1, z + 0.08), WOOD)
  for (const s of [-1, 1]) {
    b.bar(DARK, [x + s * 0.09, y + 1.12, z + 0.2], [x + s * 0.03, y + 1.4, z + 0.06], 0.006)
    b.plain.painted(new THREE.CapsuleGeometry(0.014, 0.04, 6, 16).rotateX(-0.9).translate(x + s * 0.028, y + 1.415, z + 0.045), DARK)
  }
  b.solid(x - 0.36, x + 0.36, z - 0.06, z + 0.28)
}

/** Aula Convention Hall, 24 x 32 m. Panggung di utara, pintu masuk di selatan, lorong karpet merah di tengah. */
export function createHall(paint: RoomPaint): Interior {
  const b = new Builder(paint, HALF_X, HALF_Z, HEIGHT)
  b.shell(hex(0xdccfb8), [])
  // Lantai kayu, dari dinding ke dinding.
  b.box(b.wood, hex(0xc99f74), -HALF_X, HALF_X, -0.02, 0.002, EDGE, HALF_Z)

  // --- Dinding: panel kayu setinggi dada, sirip akustik, dan lampu dinding ---
  for (const s of [-1, 1]) {
    const at = (d: number) => s * (HALF_X - d)
    const side = (kit: Kit, color: THREE.Color, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => b.box(kit, color, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1, z0, z1)
    for (let z = EDGE; z < HALF_Z - 0.1; z += 1.7) side(b.wood, Math.round(z * 10) % 2 ? WOOD : hex(0xe0cba9), 0, 0.03, 0.12, 1.5, z + 0.02, Math.min(HALF_Z, z + 1.68))
    side(b.wood, DARK_WOOD, 0, 0.06, 1.5, 1.57, EDGE, HALF_Z)
    for (let z = EDGE + 0.4; z < HALF_Z; z += 0.44) side(b.wood, DARK_WOOD, 0, 0.12, 2.1, 7.4, z, z + 0.09)
    for (let z = -6.5; z < HALF_Z; z += 5.4) {
      side(b.plain, STEEL, 0.12, 0.2, 2.9, 3.5, z - 0.07, z + 0.07)
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 24), new THREE.MeshBasicMaterial({ color: hex(0xffdca8).multiplyScalar(1.7) }))
      lamp.position.set(at(0.26), 3.2, z)
      b.group.add(lamp)
    }
  }
  // Pintu ganda di selatan, dengan rambu keluar.
  for (const s of [-1, 1]) {
    b.box(b.wood, DARK_WOOD, s > 0 ? 0.01 : -1.1, s > 0 ? 1.1 : -0.01, 0.01, 2.5, HALF_Z - 0.06, HALF_Z)
    b.box(b.wood, WOOD, s > 0 ? 0.16 : -0.95, s > 0 ? 0.95 : -0.16, 0.25, 2.3, HALF_Z - 0.075, HALF_Z - 0.055)
    b.bar(STEEL, [s * 0.09, 0.9, HALF_Z - 0.12], [s * 0.09, 1.35, HALF_Z - 0.12], 0.014)
    b.box(b.plain, PALE, s * 1.17 - 0.07, s * 1.17 + 0.07, 0, 2.64, HALF_Z - 0.09, HALF_Z)
  }
  b.box(b.plain, PALE, -1.24, 1.24, 2.5, 2.64, HALF_Z - 0.09, HALF_Z)
  b.add(page(['KELUAR'], 0.6, 0.2, { paper: '#12613a', ink: '#f2fff6', font: '"Helvetica Neue", Arial, sans-serif', size: 190, weight: 700, center: true }, 0.9), 0, 2.85, HALF_Z - 0.02, Math.PI)

  // --- Plafon: balok melintang dengan panel lampu di antaranya ---
  for (let z = -13; z < HALF_Z; z += 4.2) b.box(b.plaster, PALE, -HALF_X, HALF_X, HEIGHT - 0.5, HEIGHT, z - 0.2, z + 0.2)
  for (let z = -6.7; z < HALF_Z; z += 4.2) for (const x of [-7.5, -2.5, 2.5, 7.5]) b.lamp(x, z, 1.8, 0.6)

  // --- Panggung ---
  b.box(b.wood, DARK_WOOD, -HALF_X, HALF_X, 0, STAGE - 0.03, -HALF_Z, EDGE - 0.02)
  b.box(b.wood, WOOD, -HALF_X, HALF_X, STAGE - 0.03, STAGE, -HALF_Z, EDGE)
  b.box(b.cloth, CARPET, -8.6, 8.6, STAGE, STAGE + 0.008, -13.4, EDGE - 0.12)
  for (const [x0, x1] of STAIRS) for (let k = 0; k < STEPS; k++) {
    const y = STAGE - (k + 1) * (STAGE / (STEPS + 1)) , z = EDGE + k * TREAD
    b.box(b.wood, DARK_WOOD, x0, x1, 0, y, z, z + TREAD)
    b.box(b.cloth, CARPET, x0 + 0.12, x1 - 0.12, y, y + 0.01, z, z + TREAD + 0.006)
  }
  for (const [x0, x1] of STAIRS) for (const x of [x0 + 0.05, x1 - 0.05]) {
    b.bar(STEEL, [x, 0.02, FOOT - 0.1], [x, 0.95, FOOT - 0.1], 0.02)
    b.bar(STEEL, [x, STAGE, EDGE - 0.1], [x, STAGE + 0.95, EDGE - 0.1], 0.02)
    b.bar(STEEL, [x, 0.95, FOOT - 0.1], [x, STAGE + 0.95, EDGE - 0.1], 0.022)
  }
  // Bibir panggung tidak bisa diloncati; naik hanya lewat tangga.
  for (const [x0, x1] of [[-HALF_X, STAIRS[0][0]], [STAIRS[0][1], STAIRS[1][0]], [STAIRS[1][1], HALF_X]]) b.solid(x0, x1, EDGE - 0.05, EDGE + 0.02)
  for (const [x0, x1] of STAIRS) for (const x of [x0, x1]) b.solid(x - 0.03, x + 0.03, EDGE, FOOT)

  // --- Latar panggung ---
  b.box(b.wood, WOOD, -2.95, 2.95, STAGE, 6.42, -15.74, -15.71)
  for (let k = 0; k < 9; k++) b.box(b.wood, k % 2 ? WOOD : hex(0xe3d0b6), -2.9 + k * 0.645, -2.265 + k * 0.645, STAGE, 6.4, -15.72, -15.66)
  b.cloth.painted(drapes(-HALF_X, -8.5, STAGE, 7.6, -14.6, 0.09, 9), RED)
  b.cloth.painted(drapes(8.5, HALF_X, STAGE, 7.6, -14.6, 0.09, 9), RED)
  b.cloth.painted(drapes(-HALF_X, HALF_X, STAGE, 7.6, -15.85, 0.05, 44), hex(0x4d0e16))
  b.cloth.painted(drapes(-HALF_X, HALF_X, 6.7, 8.5, -13.9, 0.08, 34), RED)
  b.box(b.plain, hex(0xc79a3a), -HALF_X, HALF_X, 6.66, 6.72, -14.02, -13.78)
  const title = page(['Hari Wisuda'], 4.4, 1.1, { paper: '#e9d9bf', ink: '#6d141c', font: '"Iowan Old Style", Georgia, serif', size: 170, weight: 700, center: true })
  b.add(title, 0, 4.7, -15.64)
  const { x: sx, y: sy, w, h } = SCREEN, look = { paper: '#101a2c', ink: '#f6efe0', font: '"Iowan Old Style", Georgia, serif', size: 88, weight: 600, center: true }, boards: THREE.Mesh[] = []
  for (const s of [-1, 1]) {
    b.box(b.plain, DARK, s * sx - w / 2 - 0.08, s * sx + w / 2 + 0.08, sy - h / 2 - 0.08, sy + h / 2 + 0.08, -15.5, -15.4)
    const board = page([''], w, h, look, 0.95)
    if (board) { board.name = 'layar'; b.add(board, s * sx, sy, -15.39); boards.push(board) }
  }
  const slide = (lines: string[]) => {
    const fresh = page(lines, w, h, look, 0.95)
    if (!fresh || !boards.length) return
    const next = fresh.material as THREE.MeshStandardMaterial
    ;(boards[0].material as THREE.MeshStandardMaterial).map?.dispose()
    for (const { material, userData } of boards) { Object.assign(material, { map: next.map, emissiveMap: next.map }); userData.lines = lines }
    next.dispose()
    fresh.geometry.dispose()
  }
  slide(['', 'Selamat datang', 'para wisudawan', 'dan keluarga'])
  lectern(b, 3.4, -10.9)
  lectern(b, 9.6, -10.6)
  // Kursi pimpinan di belakang, dan meja map ijazah di samping rektor.
  b.box(b.cloth, WHITE, 1.35, 2.25, STAGE + 0.02, STAGE + 0.76, -13.2, -12.7)
  for (let k = 0; k < 9; k++) b.box(b.plain, k % 3 ? RED : hex(0x641019), 1.5 + (k % 3) * 0.24, 1.72 + (k % 3) * 0.24, STAGE + 0.76 + Math.floor(k / 3) * 0.02, STAGE + 0.778 + Math.floor(k / 3) * 0.02, -13.1, -12.8)
  b.solid(1.3, 2.3, -13.25, -12.65)
  const leaders: Spot[] = [-6, -5, -4, 4.4, 5.4, 6.4].map((x) => ({ pos: [x, -13.9], heading: 0 }))
  b.solid(-6.4, -3.6, -14.3, -13.6)
  b.solid(4, 6.8, -14.3, -13.6)

  // --- Lorong, kursi, bunga ---
  b.box(b.cloth, CARPET, -0.95, 0.95, 0.004, 0.016, FOOT + 0.3, HALF_Z - 0.3)
  b.box(b.cloth, CARPET, -8.4, 8.4, 0.004, 0.016, FOOT - 0.05, FOOT + 1.25)
  const seats: Spot[] = [], others: Spot[] = []
  for (let row = 0; row < ROWS; row++) for (const s of [-1, 1]) for (let k = 0; k < SIDE; k++) {
    const spot: Spot = { pos: [s * (AISLE + k * GAP), FRONT + row * ROW], heading: Math.PI }
    if (!row && s < 0 && k < 6) seats.push(spot)
    else others.push(spot)
  }
  for (const s of [-1, 1]) { const [a, z] = [AISLE - 0.3, AISLE + (SIDE - 1) * GAP + 0.3]; b.solid(Math.min(s * a, s * z), Math.max(s * a, s * z), FRONT - 0.24, FRONT + (ROWS - 1) * ROW + 0.32) }
  const raised = chairs(leaders)
  raised.position.y = STAGE
  b.group.add(chairs([...seats, ...others]), raised)
  b.group.add(flowers([...[-5.6, -4.1, -2.6, -1.1, 1.1, 2.6, 4.1, 5.6].map((x): [number, number, number] => [x, 0, EDGE + 0.32]), [-1.7, STAGE, -13.6], [2.9, STAGE, -13.6]]))
  b.solid(-5.9, 5.9, EDGE, EDGE + 0.6)

  // --- Lampu sorot panggung ---
  b.bar(DARK, [-9, 7.7, -7.2], [9, 7.7, -7.2], 0.05)
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) {
    b.plain.painted(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 24).rotateX(0.75).translate(x, 7.42, -7.32), DARK)
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24).rotateX(Math.PI).rotateX(Math.PI / 2 + 0.75), new THREE.MeshBasicMaterial({ color: hex(0xfff3d8).multiplyScalar(2.4), side: THREE.DoubleSide }))
    lens.position.set(x, 7.26, -7.47)
    b.group.add(lens)
  }
  for (const x of [-3.2, 3.2]) {
    const spot = new THREE.SpotLight(0xffedd0, 520, 22, 0.5, 0.55)
    spot.position.set(x, 7.4, -5.2)
    spot.target.position.set(x * 0.2, STAGE + 0.8, -11.6)
    if (x < 0) { spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.03; spot.shadow.camera.near = 2; spot.shadow.camera.far = 16 }
    b.group.add(spot, spot.target)
  }
  for (const [x, z] of [[-6, 0], [6, 0], [0, 9]]) b.light(x, z, 150, 26)

  b.finish()
  return {
    group: b.group, walls: b.walls, panes: b.panes, solids: [...b.walls, ...b.low], height: HEIGHT, items: {}, furniture: [], moving: [], seats, others, leaders, slide, rise,
    spawn: { pos: [0, 13.6], heading: Math.PI, speed: 0 }, door: [0, 15.2],
    spots: {
      panggung: { pos: [-0.5, -11.5], heading: Math.PI / 2 }, rektor: { pos: [0.45, -11.5], heading: -Math.PI / 2 }, mimbar: { pos: [3.4, -11.25], heading: -0.25 }, acara: { pos: [9.6, -10.95], heading: -0.5 },
      tangga: { pos: [-7.5, FOOT + 0.5], heading: Math.PI }, turun: { pos: [7.5, FOOT + 0.5], heading: 0 }, tengah: { pos: [0, -6.9], heading: 0 },
    },
  }
}
