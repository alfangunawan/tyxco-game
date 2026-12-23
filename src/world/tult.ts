import * as THREE from 'three'
import { centerOf } from '../map/names.ts'
import type { Building, P2 } from '../map/types.ts'
import { DARK_GLASS, GREY, Kit, RED, sign, WHITE } from './kit.ts'

/*
 * Ciri dari foto kiriman pemilik dan citra publik (acuan bentuk saja):
 * - Dua paruh melingkar terpisah celah di timur dan barat; paruh selatan lebih tinggi dari paruh utara.
 * - Tiap paruh: dinding kaca hijau di tengah, diapit dinding putih berjendela kecil bertudung merah.
 * - Celah berisi balkon tiap lantai dan tiang merah; tabung putih di tengah menjadi puncak gedung.
 * - Kaki bundar lebih lebar: pita putih, deret jendela, kisi segitiga, dan tiang merah di lantai dasar.
 */
const FLOOR = 3.45
const BASE = 13
const SOUTH_FLOORS = 16, NORTH_FLOORS = 13
const DRUM_RADIUS = 8, DRUM_TOP = 81
/** Setengah sudut bagian kaca, dan ujung luar dinding putih pengapitnya (radian). */
const GLASS_HALF = 1, WALL_HALF = 1.33
const SPANDREL = 0x2f8f78, WINDOW = 0x1f6a60, DARK_BAND = 0x173f49

const outerRadius = (b: Building) => { const xs = b.ring.map((p) => p[0]); return (Math.max(...xs) - Math.min(...xs)) / 2 - 0.4 }
const GROUND_COLUMNS = 28

/** Lantai dasar mundur dari denah: dinding kaca, tiang merah, dan undakan pintu selatan. */
export function tultSolids(b: Building): P2[][] {
  const [x, z] = centerOf(b.ring), R = outerRadius(b)
  const at = (a: number, d: number, side = 0): P2 => [x + Math.sin(a) * d + Math.cos(a) * side, z + Math.cos(a) * d - Math.sin(a) * side]
  const glass = Array.from({ length: 64 }, (_, k) => at((k / 64) * Math.PI * 2, R - 4.15))
  const columns = Array.from({ length: GROUND_COLUMNS }, (_, k): P2[] => {
    const a = ((k + 0.5) / GROUND_COLUMNS) * Math.PI * 2
    return [at(a, R - 2.6, -0.4), at(a, R - 1.8, -0.4), at(a, R - 1.8, 0.4), at(a, R - 2.6, 0.4)]
  })
  return [glass, ...columns, [at(0, R - 4.5, -4.5), at(0, R - 0.5, -4.5), at(0, R - 0.5, 4.5), at(0, R - 4.5, 4.5)]]
}

export function createTult(b: Building, paint?: THREE.Material): THREE.Group {
  const [x, z] = centerOf(b.ring), R = outerRadius(b), r = R - 5
  const kit = new Kit(paint)
  const on = (a: number, d: number, y: number, w: number, h: number, t: number) =>
    kit.block(x + Math.sin(a) * d, y, z + Math.cos(a) * d, w, h, t, a)

  // Lantai dasar mundur di balik tiang merah, lalu dua lantai kaki yang melebar.
  kit.glass(kit.tube(x, z, R - 4.2, 0, 4), 0x274048)
  for (let k = 0; k < GROUND_COLUMNS; k++) kit.painted(on(((k + 0.5) / GROUND_COLUMNS) * Math.PI * 2, R - 2.2, 2, 0.8, 4, 0.8), RED)
  for (let k = 0; k < 84; k++) kit.painted(on((k / 84) * Math.PI * 2, R - 4.15, 2, 0.1, 4, 0.16), WHITE)
  kit.painted(kit.disc(x, z, R - 4.2, R, 0.04), GREY)
  const ring = (radius: number, y0: number, y1: number) => kit.painted(kit.slab(x, z, r - 6, radius, y0, y1), WHITE)
  ring(R, 4, 5.4)
  kit.glass(kit.tube(x, z, R - 1.4, 5.4, 8.2))
  // Kisi segitiga putih di depan jendela lantai dua.
  const teeth = 110
  for (let k = 0; k < teeth; k++) {
    const p = (i: number, y: number) => {
      const a = (i / teeth) * Math.PI * 2
      return new THREE.Vector3(x + Math.sin(a) * (R - 0.5), y, z + Math.cos(a) * (R - 0.5))
    }
    kit.painted(kit.bar(p(k, 8.2), p(k + 0.5, 6.3), 0.1, 5), WHITE)
    kit.painted(kit.bar(p(k + 0.5, 6.3), p(k + 1, 8.2), 0.1, 5), WHITE)
  }
  ring(R, 8.2, 9)
  kit.glass(kit.tube(x, z, R - 2.6, 9, 11.4))
  for (let k = 0; k < 120; k++) kit.painted(on((k / 120) * Math.PI * 2, R - 2.55, 10.2, k % 12 ? 0.1 : 0.7, 2.4, 0.14), k % 12 ? WHITE : RED)
  ring(R - 1, 11.4, BASE)

  for (const [middle, floors] of [[0, SOUTH_FLOORS], [Math.PI, NORTH_FLOORS]] as const) {
    const top = BASE + floors * FLOOR
    const pane = { from: middle - GLASS_HALF, length: GLASS_HALF * 2 }
    for (let f = 0; f < floors; f++) {
      const y = BASE + f * FLOOR, dark = f === 1 || f === 7
      kit.glass(kit.tube(x, z, r, y, y + 1.75, pane), dark ? DARK_BAND : SPANDREL)
      kit.glass(kit.tube(x, z, r, y + 1.75, y + FLOOR, pane), dark ? DARK_BAND : WINDOW)
      for (const h of [0, 1.75]) kit.painted(kit.slab(x, z, r - 0.05, r + 0.05, y + h, y + h + 0.05, pane), GREY)
    }
    for (let k = 0; k <= 60; k++) {
      kit.painted(on(middle - GLASS_HALF + (k / 60) * GLASS_HALF * 2, r, (BASE + top) / 2, 0.05, top - BASE, 0.12), GREY)
    }
    for (const side of [-1, 1]) {
      const inner = middle + side * GLASS_HALF, outer = middle + side * WALL_HALF
      const arc = { from: Math.min(inner, outer), length: WALL_HALF - GLASS_HALF }
      kit.painted(kit.slab(x, z, r - 1, r + 0.35, BASE, top + 1.4, arc), WHITE)
      // Tepi dinding putih yang menonjol dari kaca.
      kit.painted(on(inner, r - 0.3, (BASE + top + 1.4) / 2, 0.3, top + 1.4 - BASE, 1.4), WHITE)
      for (let f = 0; f < floors; f++) {
        const a = (inner + outer) / 2, y = BASE + f * FLOOR + 2
        kit.glass(on(a, r + 0.33, y, 3.6, 0.75, 0.12))
        kit.painted(on(a, r + 0.55, y + 0.5, 4, 0.22, 0.7), RED)
        for (const u of [-1.2, 0, 1.2]) kit.painted(on(a + u / r, r + 0.4, y, 0.08, 0.75, 0.08), WHITE)
      }
      // Dinding putih polos yang menghadap celah.
      const long = r + 0.35 - DRUM_RADIUS - 1
      kit.painted(on(outer, DRUM_RADIUS + 1 + long / 2, (BASE + top + 1.4) / 2, 0.8, top + 1.4 - BASE, long), WHITE)
    }
    const whole = { from: middle - WALL_HALF, length: WALL_HALF * 2 }
    kit.painted(kit.disc(x, z, DRUM_RADIUS, r, top, whole), GREY)
    kit.painted(kit.slab(x, z, r - 0.5, r + 0.35, top, top + 1.4, pane), WHITE)
  }

  // Celah timur dan barat: balkon, pagar, dan tiang merah.
  const shared = NORTH_FLOORS
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const half = Math.PI / 2 - WALL_HALF, arc = { from: a - half, length: half * 2 }
    for (let f = 0; f < shared; f++) {
      const y = BASE + f * FLOOR
      kit.painted(kit.slab(x, z, DRUM_RADIUS, r - 7, y - 0.15, y + 0.15, arc), WHITE)
      for (const h of [0.5, 0.85, 1.2]) kit.painted(kit.slab(x, z, r - 7.1, r - 7.03, y + h, y + h + 0.06, arc), WHITE)
      kit.glass(kit.tube(x, z, DRUM_RADIUS + 0.06, y + 0.3, y + 2.8, arc), DARK_GLASS)
    }
    kit.painted(on(a, r - 7.6, BASE + (shared * FLOOR) / 2, 0.9, shared * FLOOR, 0.9), RED)
  }

  // Tabung putih dengan bibir dan puncak agak cembung.
  kit.painted(kit.tube(x, z, DRUM_RADIUS, BASE, DRUM_TOP - 2.5), WHITE)
  kit.painted(kit.slab(x, z, DRUM_RADIUS - 0.2, DRUM_RADIUS + 0.45, DRUM_TOP - 10, DRUM_TOP - 9.6), GREY)
  const dome = new THREE.SphereGeometry(DRUM_RADIUS, 48, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2.5 / DRUM_RADIUS, 1)
  kit.painted(dome.translate(x, DRUM_TOP - 2.5, z), WHITE)
  for (const y of [BASE + NORTH_FLOORS * FLOOR + 2.2, BASE + NORTH_FLOORS * FLOOR + 5.6, BASE + NORTH_FLOORS * FLOOR + 9]) {
    for (const u of [-0.17, 0.17]) kit.glass(on(Math.PI + u, DRUM_RADIUS, y, 1.9, 1.7, 0.12), SPANDREL)
  }

  // Pintu selatan: undakan di dalam garis denah dan kanopi bundar.
  for (let k = 0; k < 4; k++) kit.painted(kit.block(x, 0.08 + k * 0.16, z + R - 2.3 - k * 0.45, 9, 0.16, 3.6 - k * 0.9), k % 2 ? GREY : WHITE)
  kit.painted(kit.slab(x, z + R - 1, 0, 6.5, 4.6, 5), WHITE)

  const group = kit.build()
  const board = sign('TULT', 6, 1.3, { board: '#f1efe9', ink: '#b3322b' })
  if (board) {
    board.position.set(x, 5.75, z + R + 0.42)
    group.add(board)
    group.add(new THREE.Mesh(kit.block(x, 5.75, z + R + 0.3, 6.3, 1.5, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.7 })))
  }
  return group
}
