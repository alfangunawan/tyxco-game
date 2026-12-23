import { buildBuildings, extrude, hipRoof } from '../src/world/buildings.ts'
import type { Building } from '../src/map/types.ts'

const box: Building = { id: 1, kind: 'yes', levels: 2, height: 7, ring: [[0, 0], [10, 0], [10, 10], [0, 10]] }

test('ekstrusi setinggi bangunan, dinding dan atap menghadap luar untuk kedua arah cincin', () => {
  for (const ring of [box.ring, [...box.ring].reverse()]) {
    const g = extrude({ ...box, ring })
    g.computeBoundingBox()
    expect(g.boundingBox!.max.y).toBeCloseTo(7)
    const p = g.getAttribute('position'), n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) < 0.1) {
        expect((p.getX(i) - 5) * n.getX(i) + (p.getZ(i) - 5) * n.getZ(i)).toBeGreaterThan(0)
      }
    }
    // Arah segitiga harus cocok dengan normalnya, kalau tidak sisi itu hilang saat digambar.
    for (let i = 0; i < p.count; i += 3) {
      const e = (a: number, b: number) => [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)]
      const [ax, ay, az] = e(i, i + 1), [bx, by, bz] = e(i, i + 2)
      const dot = (ay * bz - az * by) * n.getX(i) + (az * bx - ax * bz) * n.getY(i) + (ax * by - ay * bx) * n.getZ(i)
      expect(dot).toBeGreaterThan(0)
    }
  }
})
test('bangunan yang dilewati tidak digambar', () => {
  expect(buildBuildings([box], new Set([1])).children).toHaveLength(0)
  expect(buildBuildings([box], new Set()).children.length).toBeGreaterThan(0)
})
test('atap limas menghadap ke atas, menutup denah, dan lebih tinggi dari dinding', () => {
  for (const ring of [box.ring, [...box.ring].reverse()]) {
    const g = hipRoof({ ...box, ring })!
    g.computeBoundingBox()
    expect(g.boundingBox!.min.x).toBeLessThan(0)
    expect(g.boundingBox!.max.x).toBeGreaterThan(10)
    expect(g.boundingBox!.max.y).toBeGreaterThan(8)
    const n = g.getAttribute('normal')
    for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBeGreaterThan(0)
  }
})
