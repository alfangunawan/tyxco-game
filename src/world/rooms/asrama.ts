import * as THREE from 'three'
import { Kit } from '../kit.ts'
import { books, Builder, CREAM, curtain, DARK, DARK_WOOD, hex, page, rect, STEEL, WOOD, type Interior, type RoomPaint } from './builder.ts'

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
    group: b.group, walls: b.walls, panes: b.panes, height, items: { kartu: tag }, seats: [], moving: [],
    solids: [...b.walls, ...b.low, rect(0.88, 1.5, -1.55, -0.95)],
    spawn: { pos: [-0.2, -1.6], heading: 0, speed: 0 }, door: [-0.65, 2.45],
    spots: { ranjang: { pos: [-0.8, 0.2], heading: -Math.PI / 2 }, meja: { pos: [1, 0.1], heading: Math.PI / 2 }, tengah: { pos: [0.1, 0.75], heading: Math.PI } },
    furniture: [{ kind: 'kursi-plastik', x: 1.2, z: -1.25, turn: Math.PI / 2 }],
  }
}
