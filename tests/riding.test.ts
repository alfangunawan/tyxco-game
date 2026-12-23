import type { InputState } from '../src/player/input.ts'
import { Collider } from '../src/player/collision.ts'
import { dismount, ride, type Rider } from '../src/player/riding.ts'

const open = new Collider([]), gas = { x: 0, z: -1, run: false }, idle = { x: 0, z: 0, run: false }
const run = (m: Rider, i: InputState, s: number, c = open) => { for (let k = 0; k < s * 60; k++) m = ride(m, i, 1 / 60, c); return m }
const rest: Rider = { pos: [0, 0], heading: 0, speed: 0, lean: 0, steer: 0 }

test('gas sampai 40 km/jam, lepas gas melambat sampai berhenti', () => {
  const fast = run(rest, gas, 10)
  expect(fast.speed).toBeGreaterThan(10)
  expect(fast.speed).toBeLessThanOrEqual(11.1)
  expect(run(fast, idle, 8).speed).toBe(0)
})
test('mundur pelan dan tidak bisa berbelok saat diam', () => {
  expect(run(rest, { x: 0, z: 1, run: false }, 5).speed).toBeCloseTo(-1.5, 1)
  expect(run(rest, { x: 1, z: 0, run: false }, 2).heading).toBeCloseTo(0)
})
test('belok kanan memutar searah jarum jam dan badan miring ke dalam', () => {
  const m = run(run(rest, gas, 3), { x: 1, z: -1, run: false }, 1)
  expect(m.heading).toBeLessThan(0)
  expect(m.lean).toBeGreaterThan(0)
})
test('menabrak dinding melaporkan laju yang hilang; mengerem, menepi, dan berhenti tidak', () => {
  const wall = new Collider([[[-20, 10], [20, 10], [20, 10.3], [-20, 10.3]]])
  let m = rest, worst = 0
  for (let k = 0; k < 240; k++) { m = ride(m, gas, 1 / 60, wall); worst = Math.max(worst, m.crash ?? 0) }
  expect(worst).toBeGreaterThan(4)
  expect(m.crash ?? 0).toBeLessThan(1)
  const fast = run(rest, gas, 5)
  expect(ride(fast, { x: 1, z: 1, run: false }, 1 / 60, open).crash ?? 0).toBeLessThan(0.1)
})
test('tidak menembus dinding setebal 0,3 m walau jeda 5 detik', () => {
  const wall = new Collider([[[-20, 10], [20, 10], [20, 10.3], [-20, 10.3]]])
  let m = run(rest, gas, 0.5, wall)
  for (let k = 0; k < 100; k++) m = ride(m, gas, 5, wall)
  expect(m.pos[1]).toBeLessThan(10)
  expect(m.speed).toBeLessThan(0.5)
})
test('turun di samping tembok selalu di tempat bebas', () => {
  const c = new Collider([[[0.6, -5], [5, -5], [5, 5], [0.6, 5]], [[-5, -5], [-0.6, -5], [-0.6, 5], [-5, 5]]])
  expect(c.blocked(dismount(rest, c), 0.34)).toBe(false)
})
test('turun tidak melompat ke balik tembok tipis', () => {
  const c = new Collider([[[0.3, -50], [0.35, -50], [0.35, 50], [0.3, 50]]])
  expect(dismount(rest, c)[0]).toBeLessThan(0.3)
})
