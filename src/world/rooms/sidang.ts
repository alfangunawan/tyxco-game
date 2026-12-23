import * as THREE from 'three'
import { books, Builder, CREAM, curtain, DARK, DARK_WOOD, hex, page, PLASTIC, STEEL, WHITE, WOOD, type Interior, type RoomPaint, type Spot } from './builder.ts'

const JURY = [-1.15, 0, 1.15], JURY_Z = 0.02
const CLOTH = hex(0x8f2a27), SCREEN = { x: 0.35, y: 1.95, w: 2.9, h: 1.63 }

/** Taplak meja: sisi depannya bergelombang seperti kain yang menjuntai. */
function drape(b: Builder, x0: number, x1: number, z: number, top: number, low: number) {
  const n = 160, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, wave = Math.sin(t * Math.PI * 46) + 0.5 * Math.sin(t * Math.PI * 19 + 1)
    for (const [y, k] of [[top, 0.002], [low, 0.013]]) { position.push(x, y, z - 0.012 + wave * k); uv.push(x, y) }
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  b.cloth.painted(g, CLOTH)
}

function juryTable(b: Builder) {
  const top = 0.76, [z0, z1] = [-0.95, -0.42]
  b.soft(b.cloth, CLOTH, 0, top - 0.012, (z0 + z1) / 2, 3.66, 0.026, z1 - z0 + 0.03, 0.01)
  drape(b, -1.83, 1.83, z0 - 0.01, top - 0.012, 0.06)
  for (const s of [-1, 1]) b.box(b.cloth, CLOTH, s * 1.83 - 0.008, s * 1.83 + 0.008, 0.06, top - 0.012, z0, z1)
  for (const x of [-1.7, 1.7]) b.box(b.wood, DARK_WOOD, x - 0.03, x + 0.03, 0, top - 0.03, z0 + 0.06, z1 - 0.04)
  for (const [i, x] of JURY.entries()) {
    // Berkas, bolpoin, papan nama, dan air minum tiap penguji.
    b.plain.painted(b.plain.block(0, 0, 0, 0.21, 0.012, 0.297, 0.06 * (i - 1)).translate(x, top + 0.008, -0.62), WHITE)
    for (let k = 0; k < 9; k++) b.plain.painted(b.plain.block(0, 0, 0, 0.13 - (k % 3) * 0.018, 0.0008, 0.004).translate(x - 0.01, top + 0.0146, -0.73 + k * 0.024), hex(0x6a6d72))
    b.bar(hex(0x1d3a6e), [x + 0.14, top + 0.006, -0.68], [x + 0.17, top + 0.006, -0.55], 0.0045)
    b.plain.painted(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 24).translate(x - 0.28, top + 0.086, -0.76), hex(0xcfe3ee))
    b.plain.painted(new THREE.CylinderGeometry(0.015, 0.015, 0.03, 16).translate(x - 0.28, top + 0.185, -0.76), hex(0x2c62a8))
    b.plain.painted(b.plain.block(0, 0, 0, 0.27, 0.09, 0.004).rotateX(0.3).translate(x + 0.02, top + 0.045, -0.885), WHITE)
    const plate = page([`Penguji ${i + 1}`], 0.26, 0.08, { paper: '#f7f6f1', ink: '#23282e', font: '"Helvetica Neue", Arial, sans-serif', size: 170 })
    if (plate) plate.rotation.x = 0.3
    b.add(plate, x + 0.02, top + 0.0459, -0.888, Math.PI)
  }
  b.solid(-1.86, 1.86, z0 - 0.02, z1)
  b.solid(-1.4, 1.4, z1, 0.25)
}

function podium(b: Builder) {
  const x = -1.95, z = -3.0
  b.box(b.wood, DARK_WOOD, x - 0.27, x + 0.27, 0, 0.04, z - 0.2, z + 0.24)
  b.box(b.wood, WOOD, x - 0.24, x + 0.24, 0.04, 1.02, z - 0.02, z + 0.2)
  b.box(b.wood, DARK_WOOD, x - 0.17, x + 0.17, 0.28, 0.82, z + 0.2, z + 0.212)
  b.wood.painted(b.wood.block(0, 0, 0, 0.58, 0.03, 0.44).rotateX(0.22).translate(x, 1.06, z + 0.06), WOOD)
  b.bar(DARK, [x + 0.2, 1.08, z + 0.18], [x + 0.17, 1.32, z + 0.08], 0.006)
  b.plain.painted(new THREE.CapsuleGeometry(0.014, 0.035, 6, 16).rotateX(-0.9).translate(x + 0.168, 1.335, z + 0.065), DARK)
  b.solid(x - 0.29, x + 0.29, z - 0.03, z + 0.25)
}

/** Ruang sidang di lantai atas TULT, 7 x 9 m. Penyaji di depan layar, penguji menghadapnya, penonton di belakang. */
export function createHearingRoom(paint: RoomPaint): Interior {
  const height = 3.2, b = new Builder(paint, 3.5, 4.5, height), windows: [number, number, number, number][] = [[-3.4, -1.1, 0.75, 2.7], [-0.5, 1.8, 0.75, 2.7]]
  b.shell(hex(0xe7e4dc), windows)
  b.door(2.85, hex(0x7a5a40))
  for (const [z0, z1] of windows) {
    b.cloth.painted(curtain(3.4, z0 - 0.1, z0 + 0.42, 0.12, 2.84), hex(0x8d97a0))
    b.cloth.painted(curtain(3.4, z1 - 0.42, z1 + 0.1, 0.12, 2.84), hex(0x8d97a0))
    b.bar(STEEL, [3.4, 2.87, z0 - 0.2], [3.4, 2.87, z1 + 0.2], 0.013)
  }
  // Dinding depan berlapis panel kayu, dengan layar proyektor di tengahnya.
  for (let k = 0; k < 7; k++) b.box(b.wood, k % 2 ? WOOD : hex(0xe3d0b6), -3.5 + k, -2.508 + k, 0.09, height, -4.5, -4.47)
  const { x, y, w, h } = SCREEN
  b.box(b.plain, PLASTIC, x - w / 2 - 0.12, x + w / 2 + 0.12, y + h / 2 + 0.05, y + h / 2 + 0.15, -4.46, -4.36)
  b.box(b.plain, WHITE, x - w / 2 - 0.05, x + w / 2 + 0.05, y - h / 2 - 0.06, y + h / 2 + 0.06, -4.425, -4.42)
  b.box(b.plain, DARK, x - w / 2 - 0.05, x + w / 2 + 0.05, y - h / 2 - 0.09, y - h / 2 - 0.06, -4.43, -4.415)
  const look = { paper: '#f7f8fb', ink: '#222c38', font: '"Helvetica Neue", Arial, sans-serif', size: 58 }
  const board = page([''], w, h, look, 0.8)
  b.add(board, x, y, -4.41)
  const slide = (lines: string[]) => {
    const fresh = page(lines, w, h, look, 0.8)
    if (!board || !fresh) return
    const material = board.material as THREE.MeshStandardMaterial, next = fresh.material as THREE.MeshStandardMaterial
    material.map?.dispose()
    material.map = material.emissiveMap = next.map
    next.dispose()
    fresh.geometry.dispose()
  }
  slide(['', '', 'Ruang Sidang', 'Silakan masuk, tetap tenang.'])
  b.soft(b.plain, PLASTIC, x, 2.72, -1.35, 0.36, 0.13, 0.3, 0.03)
  b.bar(PLASTIC, [x, 2.77, -1.35], [x, height, -1.35], 0.02)
  b.plain.painted(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 24).rotateX(Math.PI / 2).translate(x, 2.72, -1.51), DARK)

  podium(b)
  juryTable(b)
  const furniture: Interior['furniture'] = JURY.map((at) => ({ kind: 'kursi-kelas' as const, x: at, z: JURY_Z, turn: Math.PI })), seats: Spot[] = []
  for (const z of [1.75, 2.85]) {
    for (let k = 0; k < 5; k++) {
      const at = -2.75 + k * 0.92
      furniture.push({ kind: 'kursi-kelas', x: at, z, turn: Math.PI })
      seats.push({ pos: [at, z], heading: Math.PI })
    }
    b.solid(-3.02, 1.2, z - 0.24, z + 0.27)
  }
  // Meja kecil di belakang untuk konsumsi: kotak kue dan air mineral.
  b.box(b.wood, WOOD, -3.3, -1.7, 0.7, 0.74, 3.95, 4.45)
  for (const at of [-3.24, -1.8]) b.box(b.wood, DARK_WOOD, at, at + 0.04, 0, 0.7, 4, 4.42)
  for (let k = 0; k < 6; k++) b.box(b.plain, k % 2 ? CREAM : WHITE, -3.2 + (k % 3) * 0.24, -3 + (k % 3) * 0.24, 0.74 + (k > 2 ? 0.07 : 0), 0.805 + (k > 2 ? 0.07 : 0), 4.1, 4.3)
  for (let k = 0; k < 8; k++) b.plain.painted(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 20).translate(-2.35 + (k % 4) * 0.09, 0.826, 4.12 + Math.floor(k / 4) * 0.1), hex(0xcfe3ee))
  b.solid(-3.35, -1.65, 3.9, 4.5)
  b.solid(-3.5, -3.2, -2.4, -2.05, true)
  b.box(b.wood, WOOD, -3.48, -3.2, 0, 0.9, -2.4, -2.05)
  books(b, -3.33, 0.9, -2.22, 5)

  for (const z of [-2.6, 2.4]) {
    b.soft(b.plain, WHITE, -3.39, 2.7, z, 0.22, 0.3, 0.95, 0.04)
    b.box(b.plain, hex(0x3a3d40), -3.29, -3.275, 2.57, 2.595, z - 0.4, z + 0.4)
  }
  // Jam dinding di atas pintu masuk; penyaji bisa melihatnya.
  b.plain.painted(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 48).rotateX(Math.PI / 2).translate(0.2, 2.45, 4.485), DARK)
  b.plain.painted(new THREE.CylinderGeometry(0.152, 0.152, 0.004, 48).rotateX(Math.PI / 2).translate(0.2, 2.45, 4.468), WHITE)
  b.bar(DARK, [0.2, 2.45, 4.464], [0.2, 2.56, 4.464], 0.004)
  b.bar(DARK, [0.2, 2.45, 4.463], [0.27, 2.49, 4.463], 0.005)
  for (const z of [-3, 0, 3]) b.socket(-1, 0.3, z)
  for (const at of [-1.8, 1.8]) for (const z of [-2.9, 0, 2.9]) b.lamp(at, z, 0.6, 1.2)
  for (const z of [-2.2, 2]) b.light(0, z, 19, 14)
  for (let at = -3.3; at < 3.5; at += 1.2) b.box(b.plain, PLASTIC, at - 0.012, at + 0.012, height - 0.008, height, -4.5, 4.5)
  for (let z = -4.3; z < 4.5; z += 1.2) b.box(b.plain, PLASTIC, -3.5, 3.5, height - 0.008, height, z - 0.012, z + 0.012)

  b.finish()
  const penyaji: Spot = { pos: [-1.95, -3.45], heading: 0.35 }
  const facing = (at: number): number => Math.atan2(penyaji.pos[0] - at, penyaji.pos[1] - JURY_Z)
  return {
    group: b.group, walls: b.walls, panes: b.panes, solids: [...b.walls, ...b.low], height, items: {}, furniture, moving: [], seats, slide,
    spawn: { pos: [2.85, 3.7], heading: Math.PI, speed: 0 }, door: [2.85, 3.95],
    spots: {
      penyaji, tim1: { pos: [2.25, -3.7], heading: -0.35 }, tim2: { pos: [2.95, -3.45], heading: -0.45 }, samping: { pos: [2.3, -1.9], heading: -1.2 },
      ...Object.fromEntries(JURY.map((at, i) => [`penguji${i + 1}`, { pos: [at, JURY_Z], heading: facing(at) } as Spot])),
    },
  }
}
