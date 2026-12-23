import type { P2 } from '../map/types.ts'

const CELL = 20
const MAX_STEP = 0.2

interface Cell { rings: Set<P2[]>; segments: [P2, P2][] }

/** Tabrakan 2D melawan denah: cincin tertutup (gedung, danau) dan garis terbuka (jalan). */
export class Collider {
  private cells = new Map<string, Cell>()

  constructor(rings: P2[][], lines: P2[][] = []) {
    for (const ring of rings) {
      ring.forEach((a, i) => this.addSegment(a, ring[(i + 1) % ring.length]))
      this.eachCell(ring, 0, true, (cell) => cell.rings.add(ring))
    }
    for (const line of lines) for (let i = 1; i < line.length; i++) this.addSegment(line[i - 1], line[i])
  }

  private addSegment(a: P2, b: P2) {
    this.eachCell([a, b], 0, true, (cell) => cell.segments.push([a, b]))
  }

  private eachCell(points: P2[], margin: number, create: boolean, visit: (cell: Cell) => void) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (const [x, z] of points) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z)
    }
    for (let i = Math.floor((x0 - margin) / CELL); i <= Math.floor((x1 + margin) / CELL); i++) {
      for (let j = Math.floor((z0 - margin) / CELL); j <= Math.floor((z1 + margin) / CELL); j++) {
        const key = `${i},${j}`
        let cell = this.cells.get(key)
        if (!cell && create) this.cells.set(key, (cell = { rings: new Set(), segments: [] }))
        if (cell) visit(cell)
      }
    }
  }

  blocked(p: P2, r: number): boolean {
    let hit = false
    this.eachCell([p], r, false, (cell) => {
      hit ||= cell.segments.some(([a, b]) => { const q = closest(p, a, b); return Math.hypot(p[0] - q[0], p[1] - q[1]) < r })
      if (!hit) for (const ring of cell.rings) if (inside(p, ring)) hit = true
    })
    return hit
  }

  /** Geser dari `from` ke `to`, menyusuri dinding bila terhalang. */
  move(from: P2, to: P2, r: number): P2 {
    const dx = to[0] - from[0], dz = to[1] - from[1]
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / MAX_STEP))
    let p = from
    for (let i = 0; i < steps; i++) {
      const next = this.pushOut([p[0] + dx / steps, p[1] + dz / steps], r)
      if (this.blocked(next, r - 0.005)) break
      p = next
    }
    return p
  }

  private pushOut(start: P2, r: number): P2 {
    let p = start
    for (let i = 0; i < 3; i++) {
      this.eachCell([p], r, false, (cell) => {
        for (const [a, b] of cell.segments) {
          const q = closest(p, a, b)
          const nx = p[0] - q[0], nz = p[1] - q[1], d = Math.hypot(nx, nz)
          if (d < r && d > 1e-6) p = [q[0] + (nx / d) * r, q[1] + (nz / d) * r]
        }
      })
    }
    return p
  }

  /** Titik bebas terdekat, dicari melingkar makin jauh. */
  nearestFree(p: P2, r: number): P2 {
    if (!this.blocked(p, r)) return p
    for (let radius = 0.5; radius < 200; radius += 0.5) {
      const count = Math.max(8, Math.ceil(radius * 4))
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const q: P2 = [p[0] + Math.cos(a) * radius, p[1] + Math.sin(a) * radius]
        if (!this.blocked(q, r)) return q
      }
    }
    return p
  }
}

export function closest(p: P2, a: P2, b: P2): P2 {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return [a[0] + dx * t, a[1] + dz * t]
}

export function inside([x, z]: P2, ring: P2[]): boolean {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit
  }
  return hit
}
