import { project } from './project.ts'
import type { Building, MapData, P2 } from './types.ts'

interface LatLon { lat: number; lon: number }
interface Element {
  type: string
  id: number
  tags?: Record<string, string>
  geometry?: LatLon[]
  members?: { role?: string; geometry?: LatLon[] }[]
}

const FLOOR_HEIGHT = 3.5
const ROAD_WIDTH: Record<string, number> = {
  motorway: 14, primary: 12, secondary: 8, tertiary: 8, residential: 5, service: 4,
  living_street: 4, unclassified: 4, footway: 2, path: 2, pedestrian: 2, steps: 2,
}

export function area(ring: P2[]): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i]
    const [x2, z2] = ring[(i + 1) % ring.length]
    sum += x1 * z2 - x2 * z1
  }
  return Math.abs(sum) / 2
}

function toLine(geometry: LatLon[] | undefined): P2[] {
  const line: P2[] = []
  for (const g of geometry ?? []) {
    if (!g || !Number.isFinite(g.lat) || !Number.isFinite(g.lon)) continue
    const p = project(g.lat, g.lon)
    const last = line.at(-1)
    if (!last || !near(last, p)) line.push(p)
  }
  return line
}

const near = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01

function closeRing(line: P2[]): P2[] | null {
  const ring = line.length > 1 && near(line[0], line.at(-1)!) ? line.slice(0, -1) : line
  return ring.length >= 3 && area(ring) > 1 ? ring : null
}

/** Sambung potongan way yang ujungnya bertemu menjadi cincin utuh. */
function stitch(parts: P2[][]): P2[][] {
  const rest = parts.filter((p) => p.length > 1)
  const rings: P2[][] = []
  while (rest.length) {
    let line = rest.shift()!
    while (!near(line[0], line.at(-1)!)) {
      const end = line.at(-1)!
      const i = rest.findIndex((p) => near(p[0], end) || near(p.at(-1)!, end))
      if (i < 0) break
      const [part] = rest.splice(i, 1)
      line = line.concat((near(part[0], end) ? part : [...part].reverse()).slice(1))
    }
    rings.push(line)
  }
  return rings
}

function ringsOf(e: Element): P2[][] {
  const lines = e.type === 'relation'
    ? stitch((e.members ?? []).filter((m) => m.role !== 'inner').map((m) => toLine(m.geometry)))
    : [toLine(e.geometry)]
  return lines.map(closeRing).filter((r) => r !== null)
}

function positive(text: string | undefined): number | undefined {
  const n = Number.parseFloat(text ?? '')
  return n > 0 ? n : undefined
}

function toBuilding(id: number, tags: Record<string, string>, ring: P2[]): Building {
  const size = area(ring)
  const measured = positive(tags.height)
  const levels = Math.round(
    positive(tags['building:levels']) ?? (measured ? measured / FLOOR_HEIGHT : size < 80 ? 1 : size < 250 ? 2 : 3),
  ) || 1
  return { id, name: tags.name, kind: tags.building, levels, height: measured ?? levels * FLOOR_HEIGHT, ring }
}

export function parseOsm(elements: unknown[]): MapData {
  const map: MapData = { buildings: [], roads: [], water: [] }
  for (const e of elements as Element[]) {
    const tags = e.tags ?? {}
    if (tags.building) {
      for (const ring of ringsOf(e)) map.buildings.push(toBuilding(e.id, tags, ring))
    } else if (tags.natural === 'water') {
      for (const ring of ringsOf(e)) map.water.push({ id: e.id, name: tags.name, ring })
    } else if (tags.highway && e.type === 'way') {
      const line = toLine(e.geometry)
      const kind = tags.highway.replace(/_link$/, '')
      if (line.length > 1) map.roads.push({ id: e.id, kind, name: tags.name, width: ROAD_WIDTH[kind] ?? 2, line })
    }
  }
  return map
}
