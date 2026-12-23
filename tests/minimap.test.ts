import { readFileSync } from 'node:fs'
import type { MapData, P2 } from '../src/map/types.ts'
import { BIG_VIEW, FIRST, labelsFor, placeLabels, toPixel } from '../src/ui/minimap.ts'

const map = JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData
const names = labelsFor(map).map((l) => l.text)

test('tempat cerita ada di peta, waralaba tidak', () => {
  for (const n of ['Tanjakan', 'Warteg Danis', 'Gedung Tokong Nanas', 'Danau Galau', 'TULT', 'Rektorat', 'Convention Hall', 'Asrama Putra']) expect(names).toContain(n)
  expect(names.join('|')).not.toMatch(/starbucks|indomaret|alfamidi|borma|yogya|transmart|mart|smk/i)
  expect(new Set(names).size).toBe(names.length)
})
test('utara di atas dan pemain di tengah', () => {
  const v = { center: [10, 20] as P2, metersPerPixel: 2, size: [200, 200] as [number, number] }
  expect(toPixel([10, 20], v)).toEqual([100, 100])
  expect(toPixel([10, 0], v)).toEqual([100, 90])
})
test('semua tempat penting muat di peta besar tanpa bertumpuk', () => {
  const placed = placeLabels(labelsFor(map), BIG_VIEW(1280, 720), (text, size) => text.length * size * 0.56)
  expect(placed.map((l) => l.text)).toEqual(expect.arrayContaining(FIRST))
  for (const a of placed) for (const b of placed) {
    if (a !== b) expect(Math.abs(a.x - b.x) < a.half + b.half && Math.abs(a.y - b.y) < (a.size + b.size) * 0.7).toBe(false)
  }
})
