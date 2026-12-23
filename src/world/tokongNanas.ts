import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { GREY, Kit, RED, sign, WHITE } from './kit.ts'

/*
 * Ciri dari foto publik (acuan bentuk saja, perlu dicek pemilik):
 * - Empat menara sudut putih dengan jendela pita mendatar di tiap lantai.
 * - Bagian tengah menjorok ke dalam: selasar mendatar putih, jendela berderet, tiang tegak merah,
 *   dan balok merah di puncak.
 * - Tabung kaca biru di tengah sisi depan (timur) dan belakang, lebih tinggi dari atap, bermahkota putih.
 * - Kanopi putih bertiang di pintu masuk timur.
 */
const FLOOR = 3.5
const CORNER = 12.5
/** Seberapa dalam bagian tengah mundur dari menara sudut. */
const RECESS = 2.5
const TUBE_RADIUS = 6
const TUBE_TOP = 38.5
const CANOPY_DEPTH = 7
const CANOPY_HALF = 5.6
const CANOPY_HEIGHT = 4.2

const BLUE_GLASS = 0x2f74b5

/** Sisi gedung: titik tengahnya, arah luar, dan arah memanjang. */
interface Side { center: P2; out: P2; along: P2; length: number }

function canopyColumns(b: Building): P2[] {
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  const x = Math.max(...xs) + CANOPY_DEPTH - 0.8, z = (Math.min(...zs) + Math.max(...zs)) / 2
  return [[x, z - CANOPY_HALF + 0.8], [x, z + CANOPY_HALF - 0.8]]
}

/** Tiang kanopi untuk tabrakan. */
export const canopySolids = (b: Building): P2[][] =>
  canopyColumns(b).map(([x, z]) => [[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]])

/** `paint` adalah material dinding bersama; tanpa itu dipakai cat polos. */
export function createTokongNanas(b: Building, paint?: THREE.Material): THREE.Group {
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, width = x1 - x0, depth = z1 - z0
  const height = b.levels * FLOOR
  const kit = new Kit(paint), block = kit.block
  const painted = (g: THREE.BufferGeometry, color: THREE.Color) => kit.painted(g, color)

  /** Balok yang menempel di sisi gedung: `u` memanjang, `o` keluar dari garis denah. */
  const onSide = (s: Side, u: number, y: number, o: number, long: number, high: number, thick: number) => {
    const x = s.center[0] + s.along[0] * u + s.out[0] * o, z = s.center[1] + s.along[1] * u + s.out[1] * o
    return s.out[0] !== 0 ? block(x, y, z, thick, high, long) : block(x, y, z, long, high, thick)
  }

  const sides: Side[] = [
    { center: [x1, cz], out: [1, 0], along: [0, 1], length: depth },
    { center: [x0, cz], out: [-1, 0], along: [0, 1], length: depth },
    { center: [cx, z1], out: [0, 1], along: [1, 0], length: width },
    { center: [cx, z0], out: [0, -1], along: [1, 0], length: width },
  ]

  painted(block(cx, height / 2, cz, width - RECESS * 2, height, depth - RECESS * 2), WHITE)
  for (const x of [x0 + CORNER / 2, x1 - CORNER / 2]) {
    for (const z of [z0 + CORNER / 2, z1 - CORNER / 2]) {
      painted(block(x, height / 2 + 0.75, z, CORNER - 0.7, height + 1.5, CORNER - 0.7), WHITE)
    }
  }

  for (const s of sides) {
    const middle = s.length - CORNER * 2
    const tube = s.out[0] !== 0
    const bays = Math.round(middle / 5.2), bay = middle / bays
    for (let f = 0; f < b.levels; f++) {
      const y = f * FLOOR
      for (const end of [-1, 1]) {
        const u = end * (s.length - CORNER) / 2
        // Panel putih menonjol, menyisakan celah kaca mendatar.
        painted(onSide(s, u, y + 0.75, -0.175, CORNER, 1.5, 0.35), WHITE)
        painted(onSide(s, u, y + 3.05, -0.175, CORNER, 0.9, 0.35), WHITE)
        kit.glass(onSide(s, u, y + 2.05, -0.33, CORNER - 1.4, 1.1, 0.08))
        for (let k = 0; k < 7; k++) painted(onSide(s, u + (k - 3) * 1.8, y + 2.05, -0.27, 0.09, 1.1, 0.08), GREY)
        for (const edge of [-1, 1]) painted(onSide(s, u + edge * (CORNER / 2 - 0.35), y + 2.05, -0.175, 0.7, 1.1, 0.35), WHITE)
      }
      kit.glass(onSide(s, 0, y + 1.85, 0.03 - RECESS, middle, 1.7, 0.08))
      painted(onSide(s, 0, y + FLOOR - 0.12, 0.45 - RECESS, middle, 0.24, 0.9), WHITE)
      for (let k = 0; k < bays * 3; k++) {
        if (k % 3) painted(onSide(s, -middle / 2 + (k * bay) / 3, y + 1.85, 0.08 - RECESS, 0.1, 1.7, 0.08), WHITE)
      }
    }
    for (let k = 0; k <= bays; k++) {
      const u = -middle / 2 + k * bay
      if (tube && Math.abs(u) < 5) continue
      painted(onSide(s, u, height / 2, 0.55 - RECESS, 0.4, height, 1.1), RED)
    }
    painted(onSide(s, 0, height + 0.1, 0.6 - RECESS, middle, 1.2, 1.2), RED)

    if (!tube) continue
    const tx = s.center[0] - s.out[0] * TUBE_RADIUS
    kit.glass(new THREE.CylinderGeometry(TUBE_RADIUS - 0.12, TUBE_RADIUS - 0.12, TUBE_TOP - 4, 48, 1, true).translate(tx, (TUBE_TOP + 4) / 2, cz), BLUE_GLASS)
    const ring = (y: number, h: number, r: number, color: THREE.Color) =>
      painted(new THREE.CylinderGeometry(r, r, h, 48).translate(tx, y, cz), color)
    for (let y = 4.4; y < TUBE_TOP; y += FLOOR / 2) ring(y, 0.07, TUBE_RADIUS - 0.07, GREY)
    ring(TUBE_TOP + 0.75, 1.5, TUBE_RADIUS, WHITE)
    ring(4, 0.5, TUBE_RADIUS, WHITE)
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2, r = TUBE_RADIUS - 0.1
      painted(block(tx + Math.cos(t) * r, (TUBE_TOP + 4) / 2, cz + Math.sin(t) * r, 0.07, TUBE_TOP - 4, 0.07), GREY)
    }
    // Lobi kaca di kaki tabung.
    kit.glass(new THREE.CylinderGeometry(TUBE_RADIUS - 0.3, TUBE_RADIUS - 0.3, 3.8, 48, 1, true).translate(tx, 1.9, cz))
  }

  const roofX = x1 + CANOPY_DEPTH / 2 - 0.5
  painted(block(roofX, CANOPY_HEIGHT + 0.5, cz, CANOPY_DEPTH + 1, 1, CANOPY_HALF * 2), WHITE)
  painted(block(roofX, CANOPY_HEIGHT - 0.03, cz, CANOPY_DEPTH + 1, 0.06, CANOPY_HALF * 2 - 0.4), GREY)
  for (const [x, z] of canopyColumns(b)) painted(block(x, CANOPY_HEIGHT / 2, z, 0.5, CANOPY_HEIGHT, 0.5), WHITE)

  const group = kit.build()
  const board = sign('Gedung Tokong Nanas', 8.2, 0.9, { board: '#f1efe9', ink: '#8e2621' })
  if (board) {
    board.rotation.y = Math.PI / 2
    board.position.set(x1 + CANOPY_DEPTH + 0.02, CANOPY_HEIGHT + 0.5, cz)
    group.add(board)
  }
  return group
}
