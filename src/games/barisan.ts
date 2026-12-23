import { closest } from '../player/collision.ts'
import type { P2 } from '../map/types.ts'

/** Pemain mulai di awal jalur, barisan 25 m di depannya dan berjalan 165 m. */
const LEAD = 25
export const LENGTH = LEAD + 165
const SPEED = 2.2
const ROWS = 4, ROW_GAP = 1.15, COLUMN_GAP = 0.95
/** Lebih jauh dari ini dihitung tertinggal bila berlangsung `PATIENCE` detik. */
const FAR = 18, PATIENCE = 12
/** Waktu untuk mengejar sebelum hitungan dimulai (detik). */
const GRACE = 20
const MAX_DT = 0.1

export interface Barisan {
  /** Letak ekor barisan di jalur (m). */
  travelled: number
  /** Jarak pemain dari ekor barisan; 0 bila sudah di sampingnya atau di depan. */
  behind: number
  state: 'jalan' | 'sampai' | 'tertinggal'
  time: number
  caught: boolean
  /** Lama tertinggal jauh (detik). */
  late: number
}

export const begin = (): Barisan => ({ travelled: LEAD, behind: LEAD, state: 'jalan', time: 0, caught: false, late: 0 })

/** Titik dan arah pada jarak `d` meter dari awal jalur. */
export function pointAt(path: P2[], d: number): { pos: P2; heading: number } {
  let left = Math.max(0, d)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (!long || (left > long && i < path.length - 1)) { left -= long; continue }
    const t = Math.min(1, left / long)
    return { pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading: Math.atan2(b[0] - a[0], b[1] - a[1]) }
  }
  return { pos: path[0], heading: 0 }
}

/** Letak pemain di sepanjang jalur, dan seberapa jauh ia menyimpang. */
function along(path: P2[], p: P2): { progress: number; aside: number } {
  let progress = 0, aside = Infinity, passed = 0
  for (let i = 1; i < path.length; i++) {
    const q = closest(p, path[i - 1], path[i]), d = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (d < aside) { aside = d; progress = passed + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) }
    passed += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
  }
  return { progress, aside }
}

export function advance(b: Barisan, path: P2[], player: P2, rawDt: number): Barisan {
  const dt = Math.min(rawDt, MAX_DT)
  if (b.state !== 'jalan' || dt <= 0) return b
  const travelled = b.travelled + SPEED * dt, time = b.time + dt
  const [x, z] = pointAt(path, travelled).pos, { progress, aside } = along(path, player)
  const behind = progress >= travelled ? aside : Math.hypot(player[0] - x, player[1] - z)
  const caught = b.caught || behind <= FAR
  const late = behind <= FAR ? 0 : caught || time > GRACE ? b.late + dt : 0
  const arrived = travelled + (ROWS - 1) * ROW_GAP >= LENGTH
  const state = late >= PATIENCE || (arrived && behind > FAR) ? 'tertinggal' : arrived ? 'sampai' : 'jalan'
  return { travelled, behind, state, time, caught, late }
}

/** Dua lajur, empat baris, dari ekor ke depan. */
export function formation(b: Barisan, path: P2[]): { pos: P2; heading: number }[] {
  return Array.from({ length: ROWS * 2 }, (_, k) => {
    const { pos: [x, z], heading } = pointAt(path, b.travelled + Math.floor(k / 2) * ROW_GAP), side = (k % 2 ? 0.5 : -0.5) * COLUMN_GAP
    return { pos: [x + Math.cos(heading) * side, z - Math.sin(heading) * side], heading }
  })
}

const ROOM = 0.6
/** Orang yang berdiri di `p` bergeser secukupnya bila pemain mendekat. */
export function aside(p: P2, player: P2): P2 {
  const dx = p[0] - player[0], dz = p[1] - player[1], d = Math.hypot(dx, dz)
  if (d >= ROOM) return p
  return d < 1e-6 ? [p[0] + ROOM, p[1]] : [player[0] + (dx / d) * ROOM, player[1] + (dz / d) * ROOM]
}
