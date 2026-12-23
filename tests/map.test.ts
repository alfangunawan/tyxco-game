import { project } from '../src/map/project.ts'
import { parseOsm } from '../src/map/parse.ts'

const sq = (d = 0.0001) =>
  [[0, 0], [0, d], [d, d], [d, 0], [0, 0]].map(([a, b]) => ({ lat: -6.975 + a, lon: 107.631 + b }))
const b = (tags: object, geometry = sq()) => ({ type: 'way', id: 1, tags: { building: 'yes', ...tags }, geometry })

test('titik asal jadi nol, utara jadi z negatif', () => {
  expect(project(-6.975, 107.631)[0]).toBeCloseTo(0)
  expect(project(-6.974, 107.631)[1]).toBeCloseTo(-110.6, 0)
  expect(project(-6.975, 107.632)[0]).toBeCloseTo(110.5, 0)
})
test('tinggi dari height, lalu levels x 3.5', () => {
  expect(parseOsm([b({ height: '12 m' })]).buildings[0].height).toBe(12)
  expect(parseOsm([b({ 'building:levels': '20' })]).buildings[0].height).toBe(70)
})
test('tinggi tak terbaca diperlakukan seperti tak tercatat', () => {
  expect(parseOsm([b({ height: 'tinggi', 'building:levels': '0' })]).buildings[0].levels).toBe(2)
})
test('tinggi tak tercatat: 1 sampai 3 lantai menurut luas', () => {
  expect(parseOsm([b({}, sq(0.00005))]).buildings[0].levels).toBe(1)
  expect(parseOsm([b({}, sq(0.0001))]).buildings[0].levels).toBe(2)
  expect(parseOsm([b({}, sq(0.0002))]).buildings[0].levels).toBe(3)
})
test('geometri cacat dilewati, titik ganda dibuang', () => {
  expect(parseOsm([b({}, sq().slice(0, 2))]).buildings).toHaveLength(0)
  const g = sq()
  g.splice(1, 0, g[0])
  expect(parseOsm([b({}, g)]).buildings[0].ring).toHaveLength(4)
})
test('relation multipolygon memakai cincin outer', () => {
  const r = { type: 'relation', id: 2, tags: { building: 'yes' }, members: [{ role: 'outer', geometry: sq() }] }
  expect(parseOsm([r]).buildings).toHaveLength(1)
})
test('cincin outer yang terpotong jadi beberapa way disambung', () => {
  const g = sq()
  const r = {
    type: 'relation', id: 3, tags: { natural: 'water' },
    members: [{ role: 'outer', geometry: g.slice(0, 3) }, { role: 'outer', geometry: g.slice(2).reverse() }],
  }
  expect(parseOsm([r]).water[0].ring).toHaveLength(4)
})
test('lebar jalan', () => {
  const w = (highway: string) =>
    parseOsm([{ type: 'way', id: 1, tags: { highway }, geometry: sq().slice(0, 2) }]).roads[0].width
  expect([w('primary'), w('residential'), w('footway')]).toEqual([12, 5, 2])
})
