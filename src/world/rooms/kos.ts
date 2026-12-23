import * as THREE from 'three'
import type { P2 } from '../../map/types.ts'
import { books, Builder, CREAM, curtain, DARK, hex, page, PLASTIC, STEEL, WHITE, WOOD, type Interior, type RoomPaint, type Spot } from './builder.ts'

/** Tengah lingkaran lesehan, di atas tikar. */
const CENTER: P2 = [0, 0.32]

/** Tempat duduk ke-`k` dari enam, menghadap meja lipat di tengah. Yang pertama membelakangi pintu. */
function seat(k: number): Spot {
  const a = ((k + 0.5) / 6) * Math.PI * 2, pos: P2 = [CENTER[0] + Math.sin(a) * 0.86, CENTER[1] + Math.cos(a) * 0.93]
  return { pos, heading: Math.atan2(CENTER[0] - pos[0], CENTER[1] - pos[1]) }
}

function bed(b: Builder) {
  b.soft(b.cloth, hex(0x3d5a80), -0.56, 0.09, -1.54, 1.86, 0.17, 0.88, 0.05)
  b.soft(b.cloth, hex(0xe9e4d6), -1.27, 0.22, -1.54, 0.36, 0.11, 0.56, 0.05, 0.12)
  // Selimut dilipat asal di ujung kasur.
  b.soft(b.cloth, hex(0x9a4d3c), 0.12, 0.215, -1.6, 0.42, 0.09, 0.62, 0.04, 0.2)
  b.soft(b.cloth, hex(0xa65a47), 0.08, 0.275, -1.56, 0.36, 0.06, 0.5, 0.028, -0.1)
  b.solid(-1.5, 0.42, -2, -1.1)
}

/** Lemari plastik tiga susun dengan barang di atasnya. */
function drawers(b: Builder) {
  const frame = hex(0xf0f0ec), face = hex(0x86b7c9)
  b.box(b.plain, frame, 0.86, 1.48, 0, 1.24, -1.98, -1.52)
  for (let k = 0; k < 4; k++) {
    b.soft(b.plain, face, 1.17, 0.17 + k * 0.3, -1.51, 0.56, 0.27, 0.03, 0.012)
    b.soft(b.plain, frame, 1.17, 0.24 + k * 0.3, -1.49, 0.2, 0.025, 0.02, 0.008)
  }
  b.soft(b.cloth, hex(0x4a4f57), 1.05, 1.32, -1.75, 0.3, 0.16, 0.3, 0.05, 0.2)
  b.plain.painted(new THREE.CylinderGeometry(0.035, 0.035, 0.19, 24).translate(1.35, 1.335, -1.7), hex(0x2f7a5b))
  b.plain.painted(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 16).translate(1.35, 1.45, -1.7), WHITE)
  b.solid(0.84, 1.5, -2, -1.48, true)
}

/** Baju di gantungan, berjajar di batang dekat dinding barat. */
function clothes(b: Builder) {
  b.bar(STEEL, [-1.36, 2.02, -0.86], [-1.36, 2.02, 0.42], 0.012)
  for (const z of [-0.86, 0.42]) b.bar(STEEL, [-1.5, 2.02, z], [-1.36, 2.02, z], 0.012)
  for (const [k, tint] of [0x2b3f63, 0xc9c5ba, 0x7a2f2b, 0x2e2f33, 0x6f8a5a].entries()) {
    const z = -0.72 + k * 0.25, body = new THREE.Shape()
    // Kaus dilihat dari depan: leher, bahu, lengan, lalu badan yang sedikit melebar.
    for (const [i, [u, v]] of ([[-0.05, 0], [-0.17, -0.05], [-0.27, -0.2], [-0.2, -0.25], [-0.16, -0.19], [-0.17, -0.66], [0.17, -0.66], [0.16, -0.19], [0.2, -0.25], [0.27, -0.2], [0.17, -0.05], [0.05, 0]] as P2[]).entries()) {
      if (i) body.lineTo(u, v)
      else body.moveTo(u, v)
    }
    const g = new THREE.ExtrudeGeometry(body, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 })
    // Tergantung menyerong, supaya lengannya tidak menembus dinding.
    g.rotateY(0.95 + (k % 3) * 0.06).translate(-1.31, 1.94, z)
    g.setIndex([...Array(g.getAttribute('position').count).keys()])
    b.cloth.painted(g, hex(tint))
    b.bar(STEEL, [-1.36, 2.03, z], [-1.33, 1.94, z], 0.004)
  }
}

function shelf(b: Builder) {
  const [x0, x1, z0, z1] = [-1.49, -1.23, 1.28, 1.96]
  for (const z of [z0, z1 - 0.02]) b.box(b.wood, WOOD, x0, x1, 0, 1.06, z, z + 0.02)
  for (const y of [0.04, 0.38, 0.71, 1.04]) b.box(b.wood, WOOD, x0, x1, y, y + 0.02, z0, z1)
  for (const [row, y] of [0.06, 0.4, 0.73].entries()) {
    for (let k = 0, z = z0 + 0.035; z < z1 - 0.08 - row * 0.1; k++) {
      const thick = 0.022 + ((k * 7 + row * 3) % 4) * 0.008, high = 0.2 + ((k * 5 + row) % 4) * 0.022
      b.box(b.plain, new THREE.Color().setHSL(((k * 31 + row * 17) % 60) / 60, 0.38, 0.4), x0 + 0.03, x1 - 0.03, y, y + high, z, z + thick)
      z += thick + 0.003
    }
  }
  b.soft(b.plain, hex(0x232529), -1.36, 1.14, 1.45, 0.14, 0.16, 0.16, 0.02)
  b.solid(-1.5, -1.21, 1.26, 2)
}

/** Galon air di dudukan plastik. */
function gallon(b: Builder) {
  const at = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 36)
  const water = new THREE.Mesh(at([[0, 0], [0.13, 0], [0.135, 0.03], [0.135, 0.13], [0.128, 0.15], [0.135, 0.17], [0.135, 0.3], [0.1, 0.36], [0.03, 0.4], [0.028, 0.44]]),
    new THREE.MeshStandardMaterial({ color: 0x5fa6d6, transparent: true, opacity: 0.55, roughness: 0.12, side: THREE.DoubleSide }))
  water.castShadow = true
  b.add(water, 0.63, 0.02, -1.8)
  b.plain.painted(new THREE.CylinderGeometry(0.15, 0.16, 0.02, 32).translate(0.63, 0.01, -1.8), DARK)
  b.solid(0.46, 0.84, -2, -1.62)
}

/** Meja lipat pendek dengan laptop, kopi, dan camilan. */
function table(b: Builder) {
  const [x, z] = CENTER, top = 0.29
  b.soft(b.wood, WOOD, x, top - 0.012, z, 0.66, 0.024, 0.44, 0.01)
  b.box(b.plain, DARK, x - 0.335, x + 0.335, top - 0.03, top - 0.022, z - 0.225, z + 0.225)
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.bar(STEEL, [x + s * 0.3, 0.01, z + t * 0.2], [x + s * 0.25, top - 0.03, z + t * 0.17], 0.009)
  b.soft(b.plain, hex(0x4c5054), x - 0.12, top + 0.009, z, 0.32, 0.016, 0.22, 0.006)
  b.plain.painted(b.plain.block(0, 0.105, 0, 0.32, 0.21, 0.01).rotateX(-0.3).translate(x - 0.12, top + 0.012, z - 0.11), hex(0x4c5054))
  for (const [u, v] of [[0.14, -0.14], [0.25, 0.1], [0.07, 0.15]]) {
    b.plain.painted(new THREE.CylinderGeometry(0.032, 0.026, 0.075, 24).translate(x + u, top + 0.038, z + v), hex(0xeceae2))
    b.plain.painted(new THREE.CylinderGeometry(0.028, 0.028, 0.002, 24).translate(x + u, top + 0.0762, z + v), hex(0x2f1a0e))
  }
  b.plain.painted(new THREE.CylinderGeometry(0.075, 0.055, 0.03, 32).translate(x + 0.24, top + 0.015, z - 0.05), hex(0xd98c3f))
  for (let k = 0; k < 9; k++) b.soft(b.plain, hex(0xc98a3a), x + 0.24 + Math.sin(k * 2.4) * 0.035, top + 0.035, z - 0.05 + Math.cos(k * 2.4) * 0.035, 0.035, 0.008, 0.026, 0.003, k)
  b.solid(x - 0.33, x + 0.33, z - 0.22, z + 0.22)
}

/** Kamar kos di Sukabirus, 3 x 4 m. Sempit, tapi muat berenam kalau lesehan. */
export function createKosRoom(paint: RoomPaint): Interior {
  const height = 2.8, b = new Builder(paint, 1.5, 2, height), cloth = hex(0x5f7f6c)
  b.shell(CREAM, [[-0.75, 0.55, 0.95, 2.05]])
  b.door(0.95, hex(0x8a5a3a))
  b.cloth.painted(curtain(1.42, -0.95, -0.55, 0.85, 2.14), cloth)
  b.cloth.painted(curtain(1.42, 0.34, 0.72, 0.85, 2.14), cloth)
  b.bar(STEEL, [1.42, 2.16, -1.02], [1.42, 2.16, 0.8], 0.011)
  bed(b)
  drawers(b)
  gallon(b)
  clothes(b)
  shelf(b)
  table(b)
  // Tikar anyam di bawah lingkaran duduk.
  for (let k = 0; k < 14; k++) b.box(b.cloth, hex(k % 4 === 1 ? 0x8c3f35 : k % 2 ? 0xb59a63 : 0xc7ae78), -1.18, 1.18, 0.002, 0.008, -0.96 + k * 0.183, -0.96 + (k + 1) * 0.183)
  // Keset, sandal, tempat sampah, dan buku yang belum dikembalikan.
  b.soft(b.cloth, hex(0x54483c), 0.95, 0.012, 1.8, 0.5, 0.02, 0.32, 0.009)
  for (const x of [0.36, 0.47]) b.soft(b.plain, hex(0x27517f), x, 0.018, 1.85, 0.085, 0.025, 0.24, 0.012, 0.1)
  books(b, 1.38, 0, 1.0, 4)
  b.socket(-1, 0.3, 1.1)
  b.socket(1, 0.3, 0.85)
  const print = (lines: string[], w: number, h: number, paper: string, ink: string, size: number) => page(lines, w, h, { paper, ink, font: '"Helvetica Neue", Arial, sans-serif', size })
  b.add(print(['NGOPI', 'DULU,', 'REVISI', 'NANTI.'], 0.42, 0.56, '#c4472f', '#f6ead2', 108), -0.62, 1.62, -1.99)
  b.add(print(['TYXCO', '', 'enam orang,', 'satu meja,', 'es teh semua'], 0.38, 0.5, '#1f3b4d', '#f0c35a', 76), -0.08, 1.56, -1.99)
  b.add(print(['JADWAL PIKET', '', 'Senin   sapu', 'Selasa  galon', 'Rabu    sampah', 'Kamis   sapu lagi', 'Jumat   makan-makan'], 0.3, 0.36, '#f6f2e6', '#26313b', 50), 0.32, 1.6, 1.985, Math.PI)
  b.lamp(0.75, 1.2, 0.18, 0.18)
  b.light(0.1, 0.3, 6.5, 8)
  // Kabel kipas di plafon.
  b.soft(b.plain, PLASTIC, 0, height - 0.012, 0.32, 0.2, 0.024, 0.2, 0.01)

  b.finish()
  return {
    group: b.group, walls: b.walls, panes: b.panes, solids: [...b.walls, ...b.low], height, items: {}, furniture: [], moving: [],
    fan: { pos: [CENTER[0], CENTER[1]], height: height - 0.02 },
    lounge: true, seats: Array.from({ length: 6 }, (_, k) => seat(k)),
    spawn: { pos: [0.95, 1.5], heading: Math.PI, speed: 0 }, door: [0.95, 1.62],
    spots: { ranjang: { pos: [0.3, -0.7], heading: -2.4 }, meja: { pos: [0.72, 0.32], heading: -Math.PI / 2 } },
  }
}
