import * as THREE from 'three'
import type { Building, P2 } from '../map/types.ts'
import { DARK_GLASS, GREY, Kit, RED, sign, surface, WHITE } from './kit.ts'

/*
 * Ciri dari foto kiriman pemilik dan citra publik (acuan bentuk saja):
 * - Enam cangkang krem berbentuk sabit. Tiap cangkang diapit dua lengkung rangka pipa abu-abu yang bertemu di kaki.
 * - Di antara kaki-kaki itu terlihat kaca gelap; ujung barat daya ditutup kubah kaca di atas dinding putih rendah.
 * - Cangkang terdepan paling besar dan condong keluar. Mukanya kaca di tengah, sirip abu kebiruan di kedua sisi,
 *   dengan kanopi putih melengkung bertiang dan kusen pintu merah.
 */
const CREAM = new THREE.Color(0xe4dac3), UNDER = new THREE.Color(0xdcc79a), SLATE = new THREE.Color(0x7f93a8), LOUVER = new THREE.Color(0x6a7681)
/** Abu-abu menurut pemilik; foto kirimannya sempat memperlihatkan merah. */
const TRUSS = new THREE.Color(0x8d9193)
/** Pangkal (barat daya) dan arah poros bangunan, dibaca dari denah. */
const ORIGIN = [-27, -341] as const
const AXIS = [0.611, -0.792] as const
/** Setengah lebar denah di sepanjang poros: [jarak, setengah lebar]. */
const WIDTHS = [[0, 12], [8, 17], [30, 26], [52, 30], [83, 32]] as const
/** Tiap cangkang: letak kaki, tinggi, lengkung ke belakang, dan lengkung ke depan. */
const SHELLS = [
  { foot: 9, height: 12, back: 6, front: 9 }, { foot: 22, height: 14, back: 8, front: 9 }, { foot: 36, height: 15.2, back: 9, front: 9 },
  { foot: 50, height: 16, back: 9, front: 9 }, { foot: 64, height: 17.4, back: 9, front: 9 }, { foot: 77, height: 21, back: 9, front: 12 },
]

function halfWidth(s: number): number {
  const i = Math.max(1, Math.min(WIDTHS.length - 1, WIDTHS.findIndex(([d]) => s < d) < 0 ? WIDTHS.length - 1 : WIDTHS.findIndex(([d]) => s < d)))
  const [s0, w0] = WIDTHS[i - 1], [s1, w1] = WIDTHS[i]
  return w0 + (w1 - w0) * THREE.MathUtils.clamp((s - s0) / (s1 - s0), 0, 1)
}
/** `s` sepanjang poros, `p` ke kanan bila menghadap depan. */
const at = (s: number, p: number, y: number) =>
  new THREE.Vector3(ORIGIN[0] + AXIS[0] * s - AXIS[1] * p, y, ORIGIN[1] + AXIS[1] * s + AXIS[0] * p)
const plan = (s: number, p: number): P2 => { const q = at(s, p, 0); return [q.x, q.z] }
const FACING = Math.atan2(AXIS[0], AXIS[1])

/** Titik cangkang: `u` dari kaki kiri ke kanan, `v` dari lengkung belakang (0) ke depan (1). */
function shell(i: number, u: number, v: number, lift = 0): THREE.Vector3 {
  const { foot, height, back, front } = SHELLS[i], a = u * Math.PI, arch = Math.sin(a)
  const s = foot + arch * (v * (back + front) - back)
  const y = arch ** 0.85 * height * (0.88 + 0.12 * v) + arch * Math.sin(v * Math.PI) * 0.5
  return at(s, -Math.cos(a) * (halfWidth(foot) - 0.5), Math.max(0, y + lift * Math.min(1, arch * 4)))
}

function grid(columns: number, rows: number, point: (c: number, r: number) => THREE.Vector3, flipped = false): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      position.push(...point(c / columns, r / rows).toArray())
      uv.push((c / columns) * 60, (r / rows) * 18)
      if (!r || !c) continue
      const q = r * (columns + 1) + c, p = q - columns - 1
      if (flipped) index.push(p - 1, q - 1, p, p, q - 1, q)
      else index.push(p - 1, p, q - 1, p, q, q - 1)
    }
  }
  return surface(position, uv, index)
}

const CENTRE = 15
const GLASS_FACE = SHELLS.at(-1)!.foot - 0.5
/** Tepi kanopi di lajur `p`, dan tiang-tiang di bawahnya. */
const canopyEdge = (p: number) => GLASS_FACE + 5 + 4 * (1 - (p / CENTRE) ** 2)
const CANOPY_COLUMNS = [-13.5, -9, -4.5, 0, 4.5, 9, 13.5]

/** Denah OSM mencakup kanopi, jadi dipotong di muka kaca; tiang kanopi menjadi bidang sendiri. */
export function conventionHallSolids(b: Building): P2[][] {
  const front = GLASS_FACE + 0.8
  const along = ([x, z]: P2) => ((x - ORIGIN[0]) * AXIS[0] + (z - ORIGIN[1]) * AXIS[1]) / (AXIS[0] ** 2 + AXIS[1] ** 2)
  const body = b.ring.flatMap((p, i): P2[] => {
    const q = b.ring[(i + 1) % b.ring.length], sp = along(p), sq = along(q), t = (front - sp) / (sq - sp)
    const cut: P2[] = (sp < front) !== (sq < front) ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : []
    return sp < front ? [p, ...cut] : cut
  })
  const columns = CANOPY_COLUMNS.map((p): P2[] => {
    const s = canopyEdge(p) - 0.8, r = 0.22
    return [plan(s - r, p - r), plan(s + r, p - r), plan(s + r, p + r), plan(s - r, p + r)]
  })
  return [body, ...columns]
}

export function createConventionHall(_: Building, paint?: THREE.Material): THREE.Group {
  const kit = new Kit(paint), steps = 40
  SHELLS.forEach((_shell, i) => {
    kit.painted(grid(steps, 8, (u, v) => shell(i, u, v)), CREAM)
    kit.painted(grid(steps, 8, (u, v) => shell(i, u, v, -0.35), true), UNDER)
    for (const v of [0, 1]) {
      const chord = (k: number, lift: number, side: number) => {
        const p = shell(i, k / steps, v, lift), arch = Math.sin((k / steps) * Math.PI)
        return p.add(new THREE.Vector3(AXIS[0] * side * arch, 0, AXIS[1] * side * arch))
      }
      for (let k = 0; k < steps; k++) {
        kit.painted(kit.bar(chord(k, 0.15, 0), chord(k + 1, 0.15, 0), 0.15, 6), TRUSS)
        kit.painted(kit.bar(chord(k, 1.3, v ? 0.5 : -0.5), chord(k + 1, 1.3, v ? 0.5 : -0.5), 0.15, 6), TRUSS)
        const up = k % 2 === 0, side = v ? 0.5 : -0.5
        kit.painted(kit.bar(chord(k, up ? 0.15 : 1.3, up ? 0 : side), chord(k + 1, up ? 1.3 : 0.15, up ? side : 0), 0.07, 5), TRUSS)
      }
    }
  })

  // Selubung kaca gelap di bawah cangkang, terlihat di sela-sela kaki.
  const first = SHELLS[0].foot, last = SHELLS.at(-1)!.foot
  const ridge = (s: number) => {
    const i = Math.max(1, SHELLS.findIndex(({ foot }) => s <= foot)), a = SHELLS[i - 1], b = SHELLS[i]
    return a.height + ((b.height - a.height) * (s - a.foot)) / (b.foot - a.foot)
  }
  const vault = (u: number, s: number, drop: number) => at(s, -Math.cos(u * Math.PI) * (halfWidth(s) - 0.9), Math.sin(u * Math.PI) ** 0.85 * (ridge(s) * 0.86 - drop))
  kit.glass(grid(steps, 30, (u, t) => vault(u, first + (last - first) * t, 0)), 0x3c4a50)
  for (let s = first; s < last; s += 3.4) {
    for (let k = 0; k < 24; k++) kit.painted(kit.bar(vault(k / 24, s, -0.08), vault((k + 1) / 24, s, -0.08), 0.05, 4), WHITE)
  }

  // Ujung barat daya: kubah kaca di atas dinding putih rendah.
  const w0 = halfWidth(first) - 0.8, h0 = SHELLS[0].height * 0.9, low = 3.4
  const dome = (u: number, t: number) => {
    const a = u * Math.PI, e = (t * Math.PI) / 2
    return at(first - Math.sin(a) * Math.cos(e) * 10.5, -Math.cos(a) * Math.cos(e) * w0, low + Math.sin(e) * (h0 - low))
  }
  kit.glass(grid(32, 12, dome), 0x3c4a50)
  for (const t of [0.15, 0.3, 0.45, 0.6, 0.75]) {
    for (let k = 0; k < 32; k++) kit.painted(kit.bar(dome(k / 32, t), dome((k + 1) / 32, t), 0.05, 4), WHITE)
  }
  const rear = (grow: number): P2[] => Array.from({ length: 25 }, (_, k) => {
    const a = (k / 24) * Math.PI
    return plan(first - Math.sin(a) * (10.5 + grow), -Math.cos(a) * (w0 + grow))
  })
  kit.painted(kit.walls(rear(0), 0, low), WHITE)
  kit.painted(kit.walls(rear(1), low - 0.15, low + 0.2), SLATE)
  kit.painted(kit.flat(rear(1), low + 0.2), SLATE)
  kit.painted(kit.flat(rear(1), low - 0.15, true), WHITE)

  // Muka timur laut: kaca di tengah, sirip di kedua sisi, dinding rendah abu kebiruan.
  const face = GLASS_FACE, half = halfWidth(face) - 1.4, centre = CENTRE
  const rise = (p: number) => Math.max(0.05, (1 - (p / half) ** 2) ** 0.425 * SHELLS.at(-1)!.height * 0.93)
  const pane = (from: number, to: number, y0: (p: number) => number, s = face) =>
    grid(20, 1, (c, r) => { const p = from + (to - from) * c; return at(s, p, r ? Math.max(y0(p), rise(p)) : y0(p)) }, true)
  kit.glass(pane(-centre, centre, () => 0), DARK_GLASS)
  for (const side of [-1, 1]) {
    const from = side < 0 ? -half : centre, to = side < 0 ? -centre : half
    kit.painted(pane(from, to, () => 0), LOUVER)
    const c = at(face + 0.4, side * (centre + half) / 2, 1.1)
    kit.painted(kit.block(c.x, 1.1, c.z, half - centre, 2.2, 0.8, FACING), SLATE)
    for (let p = centre; p < half - 0.6; p += 1.9) kit.painted(kit.bar(at(face + 0.12, side * p, 2.2), at(face + 0.12, side * p, rise(p)), 0.05, 5), WHITE)
    for (let y = 2.6; y < rise(centre) - 0.3; y += 0.45) {
      const reach = half * Math.sqrt(Math.max(0, 1 - (y / rise(0)) ** (1 / 0.425)))
      if (reach > centre) kit.painted(kit.bar(at(face + 0.06, side * centre, y), at(face + 0.06, side * reach, y), 0.05, 4), SLATE)
    }
  }
  for (let k = 0; k <= 12; k++) {
    const p = -centre + (k / 12) * centre * 2
    kit.painted(kit.bar(at(face + 0.15, p, 0), at(face + 0.15, p, rise(p)), k % 2 ? 0.05 : 0.14, 6), k % 2 ? WHITE : LOUVER)
  }
  for (let y = 5.6; y < rise(0) - 0.5; y += 1.6) {
    const reach = Math.min(centre, half * Math.sqrt(Math.max(0, 1 - (y / rise(0)) ** (1 / 0.425))))
    kit.painted(kit.bar(at(face + 0.15, -reach, y), at(face + 0.15, reach, y), 0.05, 5), WHITE)
  }
  // Kusen pintu merah.
  for (const p of [-7.5, 0, 7.5]) {
    const c = at(face + 0.3, p, 0)
    kit.painted(kit.block(c.x, 2.95, c.z, 5.6, 0.45, 0.4, FACING), RED)
    for (const u of [-2.6, 2.6]) { const q = at(face + 0.3, p + u, 0); kit.painted(kit.block(q.x, 1.45, q.z, 0.4, 2.9, 0.4, FACING), RED) }
  }

  // Kanopi putih melengkung.
  const edge = canopyEdge
  const roof: P2[] = [plan(face, centre), plan(face, -centre)]
  for (let k = 0; k <= 20; k++) { const p = -centre + (k / 20) * centre * 2; roof.push(plan(edge(p), p)) }
  kit.painted(kit.walls(roof, 4.5, 5.1), WHITE)
  kit.painted(kit.flat(roof, 5.1), WHITE)
  kit.painted(kit.flat(roof, 0.04), GREY)
  kit.painted(kit.flat(roof, 4.5, true), WHITE)
  for (const p of CANOPY_COLUMNS) kit.painted(kit.bar(at(edge(p) - 0.8, p, 0), at(edge(p) - 0.8, p, 4.5), 0.22, 14), WHITE)

  const group = kit.build()
  const board = sign('Convention Hall', 9, 1, { board: '#f1efe9', ink: '#2b2d30' })
  if (board) {
    board.rotation.y = FACING
    board.position.copy(at(edge(0) + 0.05, 0, 5.4))
    group.add(board)
  }
  return group
}
