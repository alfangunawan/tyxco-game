import { readFileSync } from 'node:fs'
import { createRouter, routeLength } from '../src/map/route.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { BAK_REKTORAT, BANGKU, DOORS, SPOTS, TIANG_REKTORAT } from '../src/map/places.ts'
import { RUN_SPEED } from '../src/player/movement.ts'
import { Collider } from '../src/player/collision.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const route = createRouter(map)
const walls = new Collider(map.buildings.map((b) => b.ring), [], { rings: map.water.map((w) => w.ring), bridges: map.roads })

test.each<[string, P2, P2, number]>([
  ['asrama ke danau', [-282, -425], [38, -186], 560],
  ['nanas ke tanjakan', [-105, -226], [-62, 512], 1350],
  ['nanas ke warteg', [-105, -226], [-205, 520], 1500],
])('rute %s wajar dan tidak menembus gedung atau air', (_, from, to, most) => {
  const path = route(from, to)
  expect(routeLength(path)).toBeLessThan(most)
  expect(Math.hypot(path[0][0] - from[0], path[0][1] - from[1])).toBeLessThan(45)
  const end = path.at(-1)!
  expect(Math.hypot(end[0] - to[0], end[1] - to[1])).toBeLessThan(25)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)
    for (let k = 0; k <= n; k++) {
      const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      expect(walls.blocked(p, 0.4), `${p}`).toBe(false)
    }
  }
})
test.each(['tult', 'sc'] as const)('dari %s ke kelas cukup dikejar sambil lari', (from) => {
  const path = route(SPOTS[from], DOORS.kelas), long = routeLength([SPOTS[from], ...path, DOORS.kelas])
  expect(long / RUN_SPEED).toBeLessThan(160)
})
test('tiga berkas bisa diantar tepat waktu tanpa ngebut', () => {
  const whole = (a: P2, b: P2) => routeLength([a, ...route(a, b), b]), { btp, tult, rektorat, sc } = SPOTS
  const orders = [[tult, rektorat, sc], [tult, sc, rektorat], [rektorat, tult, sc], [rektorat, sc, tult], [sc, tult, rektorat], [sc, rektorat, tult]]
  const best = Math.min(...orders.map((stops) => stops.reduce((sum, p, i) => sum + whole(i ? stops[i - 1] : btp, p), 0)))
  expect(best / 8 + 3 * 5).toBeLessThan(250)
})
test('rute ke titik yang sama tidak kosong dan tidak galat', () => {
  expect(route([38, -190], [38, -190]).length).toBeGreaterThan(0)
})
test('setiap pasang tempat cerita terhubung, dan pulang sama jauhnya dengan pergi', () => {
  const whole = (a: P2, b: P2) => { const path = route(a, b); return routeLength([a, ...path, b]) }
  const places = Object.entries({ ...DOORS, ...SPOTS, danau: [38, -186] as P2, warteg: [-216.3, 507.9] as P2, tanjakan: [-63, 503] as P2 })
  for (const [i, [from, a]] of places.entries()) for (const [to, b] of places.slice(i + 1)) {
    const there = whole(a, b), back = whole(b, a), direct = Math.hypot(a[0] - b[0], a[1] - b[1])
    expect(Math.abs(there - back), `${from}-${to}: ${there} ${back}`).toBeLessThan(40)
    expect(there, `${from}-${to}`).toBeGreaterThanOrEqual(direct)
    expect(there, `${from}-${to}`).toBeLessThan(direct * 2.5 + 120)
  }
})
test('bangku danau berdiri di darat, bebas dari jalan setapak, dan menghadap air di dekatnya', () => {
  const { pos: [x, z], heading } = BANGKU, lake = new Collider(map.water.map((w) => w.ring)), ahead = (d: number): P2 => [x + Math.sin(heading) * d, z + Math.cos(heading) * d]
  expect(walls.blocked([x, z], 1)).toBe(false)
  expect(lake.blocked(ahead(6), 0.1)).toBe(true)
  expect(lake.blocked(ahead(30), 0.1)).toBe(true)
  for (const r of map.roads) for (const p of r.line) expect(Math.hypot(p[0] - x, p[1] - z)).toBeGreaterThan(1.7)
})
test('rute ke dan dari Rektorat tidak menyerempet tiang kanopinya', () => {
  const { rektorat, ...rest } = { ...DOORS, ...SPOTS }
  for (const [name, p] of Object.entries(rest)) for (const line of [[p, ...route(p, rektorat), rektorat], [rektorat, ...route(rektorat, p), p]]) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1) || 1
      for (let k = 0; k <= n; k++) for (const [x, z] of TIANG_REKTORAT) {
        const dx = Math.max(0, Math.abs(a[0] + ((b[0] - a[0]) * k) / n - x) - 0.4), dz = Math.max(0, Math.abs(a[1] + ((b[1] - a[1]) * k) / n - z) - 0.4)
        expect(Math.hypot(dx, dz), `${name}: tiang ${x},${z}`).toBeGreaterThanOrEqual(0.5)
      }
    }
  }
})
test('rute dari sisi Rektorat memutari bak tanamannya, tidak menembusnya', () => {
  const bak = new Collider([BAK_REKTORAT])
  for (const from of [[-38.4, -117], [-38.4, -112.6], [-38.4, -108]] as P2[]) for (const to of [BANGKU.pos, [-62, 512]] as P2[]) {
    const line = [from, ...route(from, to)]
    for (let i = 1; i < line.length; i++) for (let k = 0; k <= 200; k++) {
      const p: P2 = [line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 200, line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 200]
      expect(bak.blocked(p, 0.35), `dari ${from} lewat ${p}`).toBe(false)
    }
  }
})
