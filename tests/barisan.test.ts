import { advance, aside, begin, formation, LENGTH, type Barisan } from '../src/games/barisan.ts'
import type { P2 } from '../src/map/types.ts'
import { RUN_SPEED } from '../src/player/movement.ts'

const path: P2[] = [[0, 0], [100, 0], [100, LENGTH - 100]]
const at = (d: number): P2 => (d < 100 ? [d, 0] : [100, Math.min(d, LENGTH) - 100])

function simulate({ speed, stopAt = Infinity }: { speed: number; stopAt?: number }) {
  let b: Barisan = begin(), d = 0, time = 0
  for (; b.state === 'jalan' && time < 300; time += 0.05) {
    d = Math.min(d + speed * 0.05, stopAt, LENGTH)
    b = advance(b, path, at(d), 0.05)
  }
  return { ...b, time }
}

test('berlari mengejar lalu ikut sampai danau, sekitar 75 detik', () => {
  const end = simulate({ speed: RUN_SPEED })
  expect(end.state).toBe('sampai')
  expect(end.time).toBeGreaterThan(65)
  expect(end.time).toBeLessThan(80)
})
test('diam di tempat berarti tertinggal, bukan macet', () => {
  const end = simulate({ speed: 0 })
  expect(end.state).toBe('tertinggal')
  expect(end.time).toBeGreaterThan(30)
})
test('sempat mengejar lalu berhenti tetap tertinggal', () => expect(simulate({ speed: RUN_SPEED, stopAt: 60 }).state).toBe('tertinggal'))
test('waktu berhenti saat dijeda, dan jeda panjang tidak meloncat', () => {
  const b = advance(begin(), path, [0, 0], 0.05)
  expect(advance(b, path, [500, 500], 0)).toEqual(b)
  expect(advance(b, path, [0, 0], 30).travelled - b.travelled).toBeLessThan(0.5)
})
test('delapan orang berbaris tanpa berdempetan dan menghadap arah jalan', () => {
  const people = formation(begin(), path)
  expect(people).toHaveLength(8)
  for (const a of people) {
    expect(a.heading).toBeCloseTo(Math.PI / 2)
    for (const c of people) if (a !== c) expect(Math.hypot(a.pos[0] - c.pos[0], a.pos[1] - c.pos[1])).toBeGreaterThan(0.7)
  }
})
test('orang yang sudah berhenti memberi jalan, dan pemain bisa menembus barisan', () => {
  let people = formation(begin(), path).map((p) => p.pos), me: P2 = [people[0][0] - 3, 0]
  for (let i = 0; i < 400; i++) {
    me = [me[0] + 0.02, 0]
    people = people.map((p) => aside(p, me))
    for (const p of people) expect(Math.hypot(p[0] - me[0], p[1] - me[1])).toBeGreaterThan(0.59)
  }
  expect(me[0]).toBeGreaterThan(people[7][0])
  expect(aside([5, 5], [0, 0])).toEqual([5, 5])
})
