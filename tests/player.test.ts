import { keepInWorld, WORLD } from '../src/map/places.ts'
import { Collider } from '../src/player/collision.ts'
import { Input, type InputState } from '../src/player/input.ts'
import { nearestRoadPoint, step, type Mover } from '../src/player/movement.ts'

const open = new Collider([])

test('jeda panjang dibatasi 0,1 detik', () => {
  const m: Mover = { pos: [0, 0], heading: 0, speed: 1.6 }
  expect(Math.hypot(...step(m, { x: 0, z: -1, run: false }, 0, 30, open).pos)).toBeLessThan(0.2)
})
test('lari lebih cepat, diagonal tidak lebih cepat dari lurus', () => {
  const go = (i: InputState) => {
    let m: Mover = { pos: [0, 0], heading: 0, speed: 0 }
    for (let k = 0; k < 120; k++) m = step(m, i, 0, 1 / 60, open)
    return m.speed
  }
  expect(go({ x: 0, z: -1, run: false })).toBeCloseTo(1.6, 1)
  expect(go({ x: 1, z: -1, run: false })).toBeCloseTo(1.6, 1)
  expect(go({ x: 0, z: -1, run: true })).toBeCloseTo(4.5, 1)
})
test('energi habis: tombol lari hanya berjalan', () => {
  let m: Mover = { pos: [0, 0], heading: 0, speed: 0 }
  for (let k = 0; k < 120; k++) m = step(m, { x: 0, z: -1, run: true }, 0, 1 / 60, open, true)
  expect(m.speed).toBeCloseTo(1.6, 1)
})
test('arah maju mengikuti arah kamera', () => {
  let m: Mover = { pos: [0, 0], heading: 0, speed: 0 }
  for (let k = 0; k < 60; k++) m = step(m, { x: 0, z: -1, run: false }, Math.PI / 2, 1 / 60, open)
  expect(m.pos[0]).toBeLessThan(-0.5)
  expect(Math.abs(m.pos[1])).toBeLessThan(0.05)
})
test('kecepatan nol saat tertahan dinding, supaya kaki tidak berjalan di tempat', () => {
  const wall = new Collider([[[-10, -5], [10, -5], [10, -1], [-10, -1]]])
  let m: Mover = { pos: [0, 0], heading: 0, speed: 0 }
  for (let k = 0; k < 120; k++) m = step(m, { x: 0, z: -1, run: false }, 0, 1 / 60, wall)
  expect(m.speed).toBeLessThan(0.2)
})
test('kehilangan fokus melepas semua tombol', () => {
  const t = new EventTarget(), i = new Input(t)
  t.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyW' }))
  expect(i.state().z).toBe(-1)
  t.dispatchEvent(new Event('blur'))
  expect(i.state().z).toBe(0)
})
test('titik jalan terdekat', () => {
  const roads = [{ id: 1, kind: 'service', width: 4, line: [[0, 0], [10, 0]] as [number, number][] }]
  expect(nearestRoadPoint([4, 7], roads)).toEqual([4, 0])
})
test('tombol Cmd melepas semua tombol jalan', () => {
  const t = new EventTarget(), i = new Input(t)
  const key = (type: string, code: string) => t.dispatchEvent(Object.assign(new Event(type), { code }))
  key('keydown', 'KeyW'); key('keydown', 'MetaLeft')
  expect(i.state().z).toBe(0)
})
test('posisi di luar peta ditarik ke batas', () => {
  expect(keepInWorld([5000, 0])).toEqual([WORLD.maxX, 0])
  expect(keepInWorld([1, 2])).toEqual([1, 2])
})
test('M membuka peta sekali per tekanan', () => {
  const t = new EventTarget(), i = new Input(t)
  let count = 0
  i.onMap = () => { count++ }
  for (const repeat of [false, true]) t.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyM', repeat }))
  expect(count).toBe(1)
})
