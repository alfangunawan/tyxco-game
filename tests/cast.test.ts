import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { PLACES } from '../src/map/places.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { Cast, circle } from '../src/player/cast.ts'
import type { Action, Character } from '../src/player/character.ts'
import { Collider } from '../src/player/collision.ts'
import { createTanjakan, createWartegDanis } from '../src/world/warung.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const gap = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Karakter tanpa model, seperti kapsul pengganti saat berkasnya gagal dimuat. */
function stub() {
  const seen = { action: 'idle' as Action, gesture: null as string | null }
  const c: Character = { object: new THREE.Group(), play(a) { seen.action = a }, gesture(a) { seen.gesture = a }, update() {}, ride() {}, async loadRest() {} }
  return { c, seen }
}
async function cast() {
  const all = new Map<string, ReturnType<typeof stub>>(), added: THREE.Object3D[] = []
  const it = new Cast((o) => added.push(o), async (name) => { const s = stub(); all.set(name, s); return s.c })
  await it.load(['ario', 'danis'])
  return { it, all, added }
}

test.each([1, 2, 5])('lingkaran %i teman: tidak berdempetan, menghadap ke tengah, menyisakan tempat untuk pemain', (n) => {
  const center: P2 = [10, -5], facing = 0.7, spots = circle(center, facing, n)
  expect(spots).toHaveLength(n)
  const player: P2 = [center[0] + Math.sin(facing) * 1.1, center[1] + Math.cos(facing) * 1.1]
  for (const s of spots) {
    expect(gap(s.pos, player)).toBeGreaterThan(0.7)
    for (const t of spots) if (s !== t) expect(gap(s.pos, t.pos)).toBeGreaterThan(0.7)
    const d = gap(s.pos, center)
    expect(s.pos[0] + Math.sin(s.heading) * d).toBeCloseTo(center[0])
    expect(s.pos[1] + Math.cos(s.heading) * d).toBeCloseTo(center[1])
  }
})
test('tempat yang terhalang digeser ke titik bebas dan tetap menghadap ke tengah', () => {
  const wall = new Collider([[[0.5, -3], [3, -3], [3, 3], [0.5, 3]]])
  const spots = circle([0, 0], Math.PI, 5, (p) => wall.nearestFree(p, 0.35))
  for (const s of spots) {
    expect(wall.blocked(s.pos, 0.34)).toBe(false)
    expect(Math.abs(Math.sin(s.heading - Math.atan2(-s.pos[0], -s.pos[1])))).toBeLessThan(1e-6)
  }
})
test.each([['tanjakan', createTanjakan], ['wartegDanis', createWartegDanis]] as const)('%s: enam kursi cukup renggang', (key, create) => {
  const { seats } = create(map.buildings.find((b) => b.id === PLACES[key])!)
  for (const a of seats) for (const b of seats) if (a !== b) expect(gap(a.pos, b.pos)).toBeGreaterThan(0.5)
})
test('teman yang ditempatkan bisa didekati, yang disembunyikan tidak', async () => {
  const { it } = await cast()
  expect(it.near([0, 0], 2)).toBeNull()
  it.place('ario', [1, 0], 0, 'berdiri')
  it.place('danis', [0.5, 0], 0, 'berdiri')
  expect(it.near([0, 0], 2)).toBe('danis')
  it.hide('danis')
  expect(it.near([0, 0], 2)).toBe('ario')
  expect(it.near([5, 0], 2)).toBeNull()
})
test('memuat dua kali tidak menggandakan orang', async () => {
  const { it, added } = await cast()
  await it.load(['ario'])
  expect(added).toHaveLength(2)
})
test('yang bicara memberi isyarat, yang duduk tetap duduk', async () => {
  const { it, all } = await cast()
  it.place('ario', [0, 0], 0, 'duduk', 0.5)
  it.speaker = 'ario'
  it.update(0.1, [0, 3])
  expect(all.get('ario')!.seen).toEqual({ action: 'sit', gesture: 'talk' })
  expect(all.get('ario')!.c.object.position.y).toBe(0.5)
  it.speaker = null
  it.update(0.1, [0, 3])
  expect(all.get('ario')!.seen.gesture).toBeNull()
})
test('berjalan mengikuti jalur sampai ujung lalu berdiri', async () => {
  const { it, all } = await cast()
  it.place('ario', [0, 0], 0, 'berdiri')
  it.walk('ario', [[0, 0], [2, 0], [2, 2]], 1)
  it.update(1, [50, 50])
  expect(all.get('ario')!.seen.action).toBe('walk')
  expect(all.get('ario')!.c.object.position.x).toBeCloseTo(1)
  for (let i = 0; i < 40; i++) it.update(0.1, [50, 50])
  expect(all.get('ario')!.c.object.position.toArray()).toEqual([2, 0, 2])
  expect(all.get('ario')!.seen.action).toBe('idle')
})
