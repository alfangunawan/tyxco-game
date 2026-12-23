import { scatter } from '../src/world/plants.ts'
import type { P2 } from '../src/map/types.ts'

test('sebaran tanaman tetap sama dan menghindari area terlarang', () => {
  const area: P2[] = [[0, 0], [100, 0], [100, 100], [0, 100]]
  const no = (p: P2) => p[0] < 50
  const a = scatter(area, 50, no, 7)
  expect(a).toEqual(scatter(area, 50, no, 7))
  expect(a.length).toBeGreaterThan(0)
  expect(a.every((p) => p[0] >= 50 && p[0] <= 100 && p[1] >= 0 && p[1] <= 100)).toBe(true)
})
