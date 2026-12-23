import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { GREY, Kit, sign, WHITE } from './kit.ts'
import type { LampSpot } from './night.ts'

/*
 * Kos dua lantai khas gang di Sukabirus, karangan sendiri di atas denah aslinya.
 * Koordinat lokal: x sepanjang dinding depan (barat ke timur), z ke arah jalan, titik nol di tengah dinding depan.
 */
const HIGH = 7, FLOOR = 3.3, YARD = 3.1, GATE: [number, number] = [-5.6, -2.4]
/** Sumbu pintu masuk: pintu kamar kedua dari barat. */
const DOOR = -4.1
const PAINT = new THREE.Color(0xe3d3b0), BAND = new THREE.Color(0x4f7f78), IRON = new THREE.Color(0x17181a), WOOD = new THREE.Color(0x7d5236)

function frame({ ring }: Building) {
  // Dinding depan adalah sisi yang paling selatan.
  const sides = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]).sort((s, t) => t[0][1] + t[1][1] - s[0][1] - s[1][1])
  const [w, e] = [...sides[0]].sort((p, q) => p[0] - q[0]), width = Math.hypot(e[0] - w[0], e[1] - w[1])
  const turn = Math.atan2(-(e[1] - w[1]), e[0] - w[0]), x = (w[0] + e[0]) / 2, z = (w[1] + e[1]) / 2
  const at = (u: number, v: number): P2 => [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v]
  return { width, turn, x, z, at }
}

/** Pagar besi dengan celah pintu gerbang di depan pintu masuk. */
export function kosSolids(b: Building): P2[][] {
  const { width, at } = frame(b), half = width / 2
  const box = (x0: number, x1: number, z0: number, z1: number): P2[] => [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)]
  return [
    b.ring, box(-half, GATE[0], YARD - 0.08, YARD + 0.08), box(GATE[1], half, YARD - 0.08, YARD + 0.08),
    ...[-half + 0.3, GATE[0] - 0.2, GATE[1] + 0.2, half - 0.3].map((x) => box(x - 0.16, x + 0.16, 1.4, 1.72)),
  ]
}

/** Motor penghuni, berjajar di bawah balkon. */
export function kosBikes(b: Building): { pos: P2; heading: number; y: number }[] {
  const { at, turn } = frame(b)
  return [-7, -1.2, -0.3, 0.6, 1.9, 2.8, 3.7, 6.2].map((x, i) => ({ pos: at(x, 1.15), heading: turn + Math.PI + (i % 3 - 1) * 0.06, y: 0.06 }))
}

export function kosLamps(b: Building): LampSpot[] {
  const { at } = frame(b)
  return [{ pos: at(DOOR, 0.9), height: 2.75, power: 16, color: 0xffe2b8 }]
}

export function createKos(b: Building, paint?: THREE.Material, tiles?: THREE.Material): THREE.Group {
  const { width, turn, x, z } = frame(b), half = width / 2, kit = new Kit(paint), roof = new Kit(tiles)
  const depth = Math.max(...b.ring.map((p) => { const [u, v] = [p[0] - x, p[1] - z]; return -(Math.sin(turn) * u + Math.cos(turn) * v) }))
  const add = (color: THREE.Color, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    kit.painted(kit.block((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), color)

  add(PAINT, -half, half, 0, HIGH, -depth, 0)
  add(BAND, -half - 0.02, half + 0.02, 0, 0.9, -depth - 0.02, 0.02)
  // Kamar: jendela kaca nako dan pintu kayu, berulang di kedua lantai.
  const rooms = 5, bay = width / rooms
  for (const floor of [0, 1]) {
    const y = floor * FLOOR
    for (let k = 0; k < rooms; k++) {
      const c = -half + (k + 0.5) * bay, d = c - 0.85, w = c + 0.6
      add(WOOD, d - 0.45, d + 0.45, y + 0.06, y + 2.1, 0, 0.05)
      add(WHITE, d - 0.52, d + 0.52, y + 2.1, y + 2.18, 0, 0.08)
      for (const s of [-1, 1]) add(WHITE, d + s * 0.485 - 0.035, d + s * 0.485 + 0.035, y, y + 2.12, 0, 0.08)
      add(GREY, d + 0.33, d + 0.37, y + 1, y + 1.12, 0.05, 0.1)
      add(WHITE, w - 0.62, w + 0.62, y + 0.92, y + 2.18, 0, 0.07)
      kit.glass(kit.block(w, y + 1.55, 0.05, 1.12, 1.14, 0.06))
      for (let n = 1; n < 6; n++) add(WHITE, w - 0.56, w + 0.56, y + 0.98 + n * 0.19 - 0.008, y + 0.98 + n * 0.19 + 0.008, 0.07, 0.1)
      add(WHITE, w - 0.02, w + 0.02, y + 0.98, y + 2.12, 0.07, 0.1)
      add(WHITE, w - 0.7, w + 0.7, y + 2.26, y + 2.32, 0, 0.42)
      // Kisi udara di atas pintu.
      for (let n = 0; n < 5; n++) add(new THREE.Color(0x3a332c), d - 0.36 + n * 0.16, d - 0.28 + n * 0.16, y + 2.3, y + 2.52, -0.01, 0.012)
      add(IRON, c + 1.32, c + 1.4, y + 1.55, y + 1.7, 0, 0.05)
    }
  }
  // Balkon dengan tiang dan pagar besi, dan jemuran di ujungnya.
  add(WHITE, -half, half, FLOOR - 0.22, FLOOR, 0, 1.6)
  add(BAND, -half - 0.02, half + 0.02, FLOOR - 0.26, FLOOR - 0.04, 1.58, 1.64)
  for (const u of [-half + 0.3, GATE[0] - 0.2, GATE[1] + 0.2, half - 0.3]) {
    add(PAINT, u - 0.14, u + 0.14, 0, FLOOR - 0.22, 1.42, 1.7)
    add(BAND, u - 0.16, u + 0.16, 0, 0.9, 1.4, 1.72)
    add(PAINT, u - 0.11, u + 0.11, FLOOR, HIGH - 0.35, 1.36, 1.58)
  }
  for (const h of [0.12, 0.55, 1]) add(IRON, -half + 0.05, half - 0.05, FLOOR + h - 0.02, FLOOR + h + 0.02, 1.49, 1.53)
  for (let u = -half + 0.1; u < half; u += 0.14) add(IRON, u - 0.009, u + 0.009, FLOOR, FLOOR + 1, 1.5, 1.52)
  for (const [i, tint] of [0x3b5a8c, 0xd8d3c6, 0xa8433a, 0x2d2f33, 0x6f8f62, 0xc9a24a].entries()) {
    const u = 2.2 + i * 0.62
    add(new THREE.Color(tint), u - 0.24, u + 0.24, FLOOR + 0.42 - (i % 2) * 0.12, FLOOR + 1.04, 1.535 + (i % 3) * 0.008, 1.56 + (i % 3) * 0.008)
  }
  // Atap miring genteng menutupi balkon, dengan torong air di atasnya.
  const rise = 1.5, run = depth + 2.3, slope = Math.atan2(rise, run)
  roof.painted(roof.block(0, 0, 0, width + 0.9, 0.12, Math.hypot(run, rise)).rotateX(slope).translate(0, HIGH + rise / 2 - 0.22, (2.3 - depth) / 2 - 0.15), new THREE.Color(tiles ? 0xffffff : 0x8a4a34))
  kit.painted(kit.walls([[-half, -depth], [half, -depth], [half, -depth + 0.15], [-half, -depth + 0.15]], HIGH, HIGH + rise - 0.35), PAINT)
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape([[0, HIGH - 0.1], [depth, HIGH - 0.1], [depth, HIGH + rise - 0.35]].map(([u, v]) => new THREE.Vector2(u, v)))
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false })
    g.setIndex([...Array(g.getAttribute('position').count).keys()])
    kit.painted(g.rotateY(Math.PI / 2).translate(s * (half - 0.07) - 0.07, 0, 0), PAINT)
  }
  add(GREY, half - 3.4, half - 1.6, HIGH + 0.4, HIGH + 1.7, -depth + 0.7, -depth + 2.5)
  kit.painted(kit.tube(half - 2.5, -depth + 1.6, 0.72, HIGH + 1.7, HIGH + 3.1), new THREE.Color(0xc8672d))
  kit.painted(kit.disc(half - 2.5, -depth + 1.6, 0, 0.72, HIGH + 3.1), new THREE.Color(0xb35a26))

  // Halaman beton, pagar besi hitam, dan gerbang yang terbuka.
  add(GREY, -half, half, 0, 0.06, 0, YARD)
  const fence = (u0: number, u1: number) => {
    for (const h of [0.14, 0.75, 1.5]) add(IRON, u0, u1, h - 0.022, h + 0.022, YARD - 0.022, YARD + 0.022)
    for (let u = u0 + 0.06; u < u1; u += 0.13) {
      add(IRON, u - 0.01, u + 0.01, 0, 1.64, YARD - 0.01, YARD + 0.01)
      kit.painted(new THREE.ConeGeometry(0.02, 0.09, 6).translate(u, 1.68, YARD), IRON)
    }
    for (const u of [u0, u1]) add(BAND, u - 0.13, u + 0.13, 0, 1.8, YARD - 0.13, YARD + 0.13)
  }
  fence(-half + 0.13, GATE[0] - 0.05)
  fence(GATE[1] + 0.05, half - 0.13)
  for (const s of [-1, 1]) for (let k = 0; k <= 9; k++) add(IRON, (s < 0 ? GATE[0] + 0.1 : GATE[1] - 0.1) - 0.012, (s < 0 ? GATE[0] + 0.1 : GATE[1] - 0.1) + 0.012, 0.08, 1.6, YARD - 0.2 - k * 0.14, YARD - 0.18 - k * 0.14)
  for (const u of [GATE[0] + 0.1, GATE[1] - 0.1]) for (const h of [0.14, 0.75, 1.5]) add(IRON, u - 0.015, u + 0.015, h - 0.02, h + 0.02, YARD - 1.48, YARD - 0.15)
  // Lampu teras, rak sandal, dan pot.
  add(WHITE, DOOR - 0.12, DOOR + 0.12, FLOOR - 0.34, FLOOR - 0.22, 0.78, 1.02)
  for (const h of [0.12, 0.38]) add(WOOD, DOOR + 0.62, DOOR + 1.36, h, h + 0.03, 0.1, 0.4)
  for (let k = 0; k < 6; k++) add(new THREE.Color([0x2c4f8a, 0x1f1f22, 0x7b2d2a][k % 3]), DOOR + 0.66 + k * 0.115, DOOR + 0.75 + k * 0.115, 0.41, 0.45, 0.13, 0.37)
  for (const u of [-half + 0.7, half - 0.75]) {
    kit.painted(kit.tube(u, 2.4, 0.17, 0.06, 0.4, {}, 0.23), new THREE.Color(0x9a4f33))
    for (let k = 0; k < 14; k++) kit.painted(kit.bar(new THREE.Vector3(u, 0.36, 2.4), new THREE.Vector3(u + Math.sin(k * 2.4) * (0.2 + (k % 3) * 0.08), 0.8 + (k % 4) * 0.12, 2.4 + Math.cos(k * 2.4) * (0.2 + (k % 3) * 0.08)), 0.014, 4), new THREE.Color(k % 2 ? 0x3f6b32 : 0x557f3c))
  }

  const group = new THREE.Group()
  group.add(...kit.build().children, ...roof.build().children)
  const board = sign('Kos Putra', 2.3, 0.62, { board: '#f3efe2', ink: '#1f4f49' })
  if (board) { board.position.set(-0.6, 1.05, YARD + 0.05); group.add(board) }
  group.rotation.y = turn
  group.position.set(x, 0, z)
  return group
}
