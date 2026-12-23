import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { GREY, Kit, RED, sign, WHITE } from './kit.ts'
import { bankRing, oriented } from './shapes.ts'

/*
 * Ciri dari foto kiriman pemilik dan citra publik (acuan bentuk saja):
 * - Muka timur: kaca cembung empat tingkat berbingkai biru, undakan putih, dan menara kecil di puncak.
 * - Sayap kiri dan kanan berpanel perak dengan tiga lajur jendela; ujung utara dan selatan membulat polos.
 * - Lantai dasar batu hitam; kanopi logam besar berbentuk lengkung dengan tiang krom dan batang penarik putih.
 * - Balok atap mundur berlis merah di kedua sayap; bak tanaman hitam bertuliskan "Gedung Bangkit".
 */
const GROUND = 4.4, ROW = 3.9, ROWS = 4
const TOP = GROUND + ROW * ROWS
const SILVER = new THREE.Color(0xc9ccce), BLUE = new THREE.Color(0x1d3f94), STONE = new THREE.Color(0x26282b), CHROME = new THREE.Color(0xa7abae)
const PANE = 0x7f9aa3
const FACE = -49.2, WEST = -73.3
const MID = -112.6
const CHORD = 10.5, DEPTH = 5.2
const FRONT_BAYS = [-131.5, -128.3, -125.1, -100.1, -96.9, -93.7]
const COLUMNS: P2[] = [[-39.2, MID - 6.5], [-39.2, MID + 6.5], [-42.4, MID - 3.6], [-42.4, MID + 3.6]]
const PLANTER: P2[] = [[-37.4, MID - 6.5], [-35.8, MID - 6.5], [-35.8, MID + 6.5], [-37.4, MID + 6.5]]

const body = (b: Building): P2[] => b.ring.filter(([x, z]) => x < FACE || z < -128 || z > -96)
/** Busur pada denah, dari utara ke selatan: setengah lebar `half`, menonjol `out` ke timur dari x0. */
const bow = (x0: number, half: number, out: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1; return [x0 + out * (1 - t * t), MID + t * half] })
const drum = bow(FACE, CHORD, DEPTH, 24)

export const rektoratSolids = (b: Building): P2[][] => [
  body(b), [[FACE - 1, MID - CHORD], ...drum, [FACE - 1, MID + CHORD]], PLANTER,
  ...COLUMNS.map(([x, z]): P2[] => [[x - 0.4, z - 0.4], [x + 0.4, z - 0.4], [x + 0.4, z + 0.4], [x - 0.4, z + 0.4]]),
]

export function createRektorat(b: Building, paint?: THREE.Material): THREE.Group {
  const kit = new Kit(paint), ring = oriented(body(b))
  const v = (p: P2, y: number) => new THREE.Vector3(p[0], y, p[1])
  kit.painted(kit.walls(ring, 0, GROUND), STONE)
  kit.painted(kit.walls(ring, GROUND, TOP), SILVER)
  kit.painted(kit.flat(ring, TOP), GREY)
  kit.painted(kit.ledge(ring, bankRing(ring, 0.35), TOP - 0.1, TOP + 0.9), SILVER)
  // Sambungan panel mendatar.
  for (let y = GROUND; y < TOP; y += ROW / 2) kit.painted(kit.ledge(ring, bankRing(ring, 0.03), y, y + 0.06), GREY)

  const bay = (x: number, z: number, out: number) => {
    for (let f = 0; f < ROWS; f++) {
      const y = GROUND + f * ROW + ROW / 2
      kit.glass(kit.block(x, y, z, 0.5, 3.3, 2.2), PANE)
      for (const u of [-1.1, -0.55, 0, 0.55, 1.1]) kit.painted(kit.block(x + out * 0.27, y, z + u, 0.08, 3.3, 0.07), WHITE)
      for (const h of [-1.65, -0.55, 0.55, 1.65]) kit.painted(kit.block(x + out * 0.27, y + h, z, 0.08, 0.07, 2.2), WHITE)
    }
    for (const u of [-1.6, 1.6]) kit.painted(kit.block(x + out * 0.2, (GROUND + TOP) / 2, z + u, 0.7, TOP - GROUND, 0.65), SILVER)
    for (const u of [-0.8, 0, 0.8]) kit.glass(kit.block(x, 2.1, z + u, 0.6, 2, 0.45), PANE)
  }
  for (const z of FRONT_BAYS) bay(FACE + 0.35, z, 1)
  for (let k = 0; k < 12; k++) bay(WEST - 0.1, -130 + k * 3.2, -1)

  // Balok atap mundur berlis merah dan pagar tipis di atas sayap.
  for (const z of [-127, -98.4]) {
    kit.painted(kit.block(-58, TOP + 1.2, z, 14, 2.4, 9), SILVER)
    kit.painted(kit.block(-58, TOP + 2.7, z, 15, 0.7, 10), RED)
    for (const y of [1.3, 1.7]) kit.painted(kit.block(FACE + 0.2, TOP + y, z, 0.06, 0.06, 10), WHITE)
    for (let k = 0; k <= 8; k++) kit.painted(kit.block(FACE + 0.2, TOP + 1.3, z - 5 + k * 1.25, 0.06, 0.8, 0.06), WHITE)
  }
  for (let k = 0; k < 4; k++) kit.glass(kit.block(-64, TOP + 0.9, MID - 9 + k * 6, 6, 1.4, 3.6), PANE)

  // Muka kaca cembung. Badan biru di baliknya menjadi bingkai samping dan pita atas.
  const closed = (line: P2[]): P2[] => [[FACE - 3, line[0][1]], ...line, [FACE - 3, line.at(-1)![1]]]
  const frame = closed(bow(FACE, CHORD + 0.9, DEPTH - 0.1, 24))
  kit.painted(kit.walls(frame, 0, TOP + 3), BLUE)
  kit.painted(kit.flat(frame, TOP + 3), BLUE)
  const strip = (line: P2[], y0: number, y1: number, color: number) => {
    const g = kit.walls(closed(line), y0, y1)
    kit.glass(g, color)
  }
  const glass = bow(FACE + 0.6, CHORD, DEPTH - 0.45, 24)
  strip(glass, 0.3, GROUND, 0x2c3a40)
  strip(glass, GROUND, TOP, PANE)
  for (let f = 0; f <= ROWS; f++) kit.painted(kit.ledge(closed(glass), bankRing(closed(glass), 0.12), GROUND + f * ROW - 0.15, GROUND + f * ROW + 0.1), WHITE)
  for (let y = GROUND + 0.97; y < TOP - 0.1; y += 0.975) kit.painted(kit.ledge(closed(glass), bankRing(closed(glass), 0.05), y, y + 0.05), WHITE)
  glass.forEach(([x, z], k) => kit.painted(kit.block(x, (GROUND + TOP) / 2, z, k % 4 ? 0.1 : 0.22, TOP - GROUND, k % 4 ? 0.06 : 0.16), WHITE))

  // Undakan putih dan menara kecil.
  for (const [half, y] of [[8.4, 3.8], [7, 5], [5.4, 6], [3.8, 6.8]]) {
    const step = closed(bow(FACE - 0.4, half, half * 0.42, 14))
    kit.painted(kit.walls(step, TOP + y - 1, TOP + y + 1.2), WHITE)
    kit.painted(kit.flat(step, TOP + y + 1.2), WHITE)
  }
  kit.painted(kit.block(FACE + 0.2, TOP + 8.4, MID, 2.4, 4, 2.4), WHITE)
  kit.painted(kit.block(FACE + 0.2, TOP + 10.4, MID, 3.2, 0.7, 3.2), WHITE)
  kit.painted(kit.block(FACE + 0.2, TOP + 11.4, MID, 0.08, 1.6, 0.08), GREY)

  // Kanopi logam: tepi luar melengkung, sedikit naik ke tengah.
  const outer = bow(-46.5, 19.5, 9.6, 32), canopy: P2[] = [...outer, [FACE - 0.2, MID + 19.5], [FACE - 0.2, MID - 19.5]]
  kit.painted(kit.walls(canopy, 5, 5.5), CHROME)
  kit.painted(kit.flat(canopy, 5.5), CHROME)
  kit.painted(kit.flat(canopy, 5, true), CHROME)
  const under = [...bow(-47, 13, 6.5, 20), [FACE, MID + 13], [FACE, MID - 13]] as P2[]
  kit.painted(kit.walls(under, 4.3, 5), SILVER)
  kit.painted(kit.flat(under, 4.3, true), SILVER)
  for (const t of [-0.8, -0.5, -0.22, 0.22, 0.5, 0.8]) {
    const wide = MID + t * 13, x = Math.abs(t) * 13 < CHORD ? FACE + 0.7 + (DEPTH - 0.45) * (1 - ((t * 13) / CHORD) ** 2) : FACE + 0.6
    kit.painted(kit.bar(v([x, wide], 8.6), v([-46.5 + 8 * (1 - ((t * 15.5) / 19.5) ** 2), MID + t * 15.5], 5.5), 0.09, 8), WHITE)
  }
  for (const [x, z] of COLUMNS) kit.painted(kit.bar(v([x, z], 0), v([x, z], 5), 0.42, 20), CHROME)
  kit.painted(kit.walls(PLANTER, 0, 0.75), STONE)
  kit.painted(kit.flat(PLANTER, 0.75), new THREE.Color(0x4d5a30))

  const group = kit.build()
  const put = (text: string, w: number, h: number, colors: { board: string; ink: string }, x: number, y: number) => {
    const board = sign(text, w, h, colors)
    if (!board) return
    board.rotation.y = Math.PI / 2
    board.position.set(x, y, MID)
    group.add(board)
  }
  put('REKTORAT', 6.4, 1.1, { board: '#eeece6', ink: '#b3322b' }, FACE - 0.4 + 8.4 * 0.42 + 0.06, TOP + 4.35)
  put('GEDUNG BANGKIT', 8, 0.6, { board: '#26282b', ink: '#f1efe9' }, -35.78, 0.4)
  return group
}
