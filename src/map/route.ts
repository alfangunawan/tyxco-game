import { Collider } from '../player/collision.ts'
import { BAK_REKTORAT, TIANG_REKTORAT } from './places.ts'
import type { MapData, P2 } from './types.ts'

/** Ujung jalan yang putus di OSM disambung bila sedekat ini dan tidak terhalang (m). */
const JOIN = 25
/** Jalan setapak dan sambungan hanya dipakai bila perlu. */
const PATH_COST = 2, JOIN_COST = 3
/** Sedikit lebih lebar dari badan pemain (0,35). */
const CLEARANCE = 0.45
/** Jarak garis rute dari titik tengah tiang: setengah diagonal tiang ditambah ruang untuk badan. */
const POST_GAP = 0.4 * Math.SQRT2 + 0.5
/** Banyaknya titik jalan yang dicoba untuk awal dan akhir rute. */
const TRIES = 40

interface Node { p: P2; near: Map<Node, number>; cut: boolean; cost: number; next: Node | null }

const gap = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Jarak titik `p` ke ruas a-b. */
const offset = (p: P2, a: P2, b: P2) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]], long = dx * dx + dz * dz
  const t = long ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / long)) : 0
  return gap(p, [a[0] + dx * t, a[1] + dz * t])
}
export const routeLength = (path: P2[]) => path.reduce((sum, p, i) => (i ? sum + gap(path[i - 1], p) : 0), 0)

/** Pencari rute lewat jalan. Rute dimulai dan berakhir di titik jalan yang dekat dengan asal dan tujuan. */
export function createRouter(map: MapData): (from: P2, to: P2) => P2[] {
  const buildings = new Collider([...map.buildings.map((b) => b.ring), BAK_REKTORAT])
  const water = new Collider([], [], { rings: map.water.map((w) => w.ring), bridges: map.roads })
  // Sebagian gang di OSM menembus denah gedung; pemain pun akan memilih jalan lain.
  const clear = (a: P2, b: P2) => {
    if (TIANG_REKTORAT.some((post) => offset(post, a, b) < POST_GAP)) return false
    const n = Math.ceil(gap(a, b)) || 1
    for (let k = 0; k <= n; k++) {
      const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      if (buildings.blocked(p, CLEARANCE) || water.blocked(p, CLEARANCE)) return false
    }
    return true
  }
  const nodes = new Map<string, Node>()
  const at = (p: P2) => {
    const key = p.join(',')
    let node = nodes.get(key)
    if (!node) nodes.set(key, (node = { p, near: new Map(), cut: false, cost: Infinity, next: null }))
    return node
  }
  const link = (a: Node, b: Node, cost: number) => { a.near.set(b, cost); b.near.set(a, cost) }
  for (const { line, width } of map.roads) {
    for (let i = 1; i < line.length; i++) {
      const a = at(line[i - 1]), b = at(line[i])
      if (a === b) continue
      if (clear(a.p, b.p)) link(a, b, gap(a.p, b.p) * (width > 2 ? 1 : PATH_COST))
      else a.cut = b.cut = true
    }
  }
  const all = [...nodes.values()]
  for (const a of all.filter((n) => n.cut || n.near.size < 2)) {
    for (const b of all) {
      const d = gap(a.p, b.p)
      if (d < JOIN && a !== b && !a.near.has(b) && clear(a.p, b.p)) link(a, b, d * JOIN_COST)
    }
  }

  /** Titik jalan di sekitar `p` yang bisa dicapai lurus, tidak di balik gedung, dengan biaya ke sana. */
  const around = (list: Node[], p: P2, score: (d: number, n: Node) => number) => {
    const close = list.map((n) => ({ n, d: gap(n.p, p) })).sort((a, b) => a.d - b.d).slice(0, TRIES)
    const seen = close.filter(({ n }) => clear(p, n.p))
    // Yang menempel di dinding tidak punya garis bebas; dipakai titik terdekat saja.
    return (seen.length ? seen : close.slice(0, 1)).map(({ n, d }) => ({ n, cost: score(d * JOIN_COST, n) }))
  }

  let goal: P2 | null = null
  /** Biaya setiap titik menuju tujuan. Dihitung sekali per tujuan. */
  const spread = (to: P2) => {
    if (goal && gap(goal, to) < 0.5) return
    goal = [...to]
    for (const n of all) { n.cost = Infinity; n.next = null }
    const open = new Set<Node>()
    for (const { n, cost } of around(all.filter((n) => n.near.size), to, (d) => d)) { n.cost = cost; open.add(n) }
    while (open.size) {
      let node: Node | null = null
      for (const n of open) if (!node || n.cost < node.cost) node = n
      open.delete(node!)
      for (const [n, step] of node!.near) {
        if (node!.cost + step >= n.cost) continue
        n.cost = node!.cost + step
        n.next = node
        open.add(n)
      }
    }
  }
  return (from, to) => {
    spread(to)
    // Titik awal ditimbang bersama sisa jalannya, supaya pemain tidak disuruh berbalik.
    let node: Node | null = around(all.filter((n) => n.cost < Infinity), from, (d, n) => d + n.cost).reduce((a, b) => (a.cost <= b.cost ? a : b)).n
    const path: P2[] = []
    for (; node; node = node.next) path.push(node.p)
    return path
  }
}
