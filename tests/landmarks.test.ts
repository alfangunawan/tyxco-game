import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { centerOf } from '../src/map/names.ts'
import { PLACES } from '../src/map/places.ts'
import type { MapData } from '../src/map/types.ts'
import { Collider } from '../src/player/collision.ts'
import { LANDMARKS } from '../src/world/landmarks.ts'

const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
const find = (id: number) => map.buildings.find((b) => b.id === id)!
const triangles = (o: THREE.Object3D) => {
  let n = 0
  o.traverse((m) => { if (m instanceof THREE.Mesh) n += (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3 })
  return n
}

test.each([['tult', 70, 85], ['rektorat', 26, 33], ['conventionHall', 16, 24]] as const)('%s: tinggi wajar dan berdiri di denahnya', (key, lo, hi) => {
  const b = find(PLACES[key]), box = new THREE.Box3().setFromObject(LANDMARKS.get(b.id)!.create(b))
  expect(box.max.y).toBeGreaterThanOrEqual(lo)
  expect(box.max.y).toBeLessThanOrEqual(hi)
  expect(box.min.y).toBeGreaterThan(-0.5)
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  expect((box.min.x + box.max.x) / 2).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, -1)
  expect((box.min.z + box.max.z) / 2).toBeCloseTo((Math.min(...zs) + Math.max(...zs)) / 2, -1)
})
test('kanopi Rektorat bukan gedung tersendiri di depan pintunya', () => {
  expect(new Collider(map.buildings.map((b) => b.ring)).blocked([-40, -112.6], 0.3)).toBe(false)
})
test('model ikonik tidak terlalu berat dan tidak punya titik rusak', () => {
  for (const [id, mark] of LANDMARKS) {
    const model = mark.create(find(id))
    expect(triangles(model), `gedung ${id}`).toBeLessThan(150_000)
    model.traverse((m) => {
      if (m instanceof THREE.Mesh) expect((m.geometry.getAttribute('position').array as Float32Array).every(Number.isFinite), `gedung ${id}`).toBe(true)
    })
  }
})
test('bidang tabrakan gedung ikonik tidak menutup jalan', () => {
  for (const [id, mark] of LANDMARKS) {
    const b = find(id), extra = mark.solids?.(b)
    if (!extra) continue
    const before = new Collider([b.ring]), after = new Collider(extra)
    for (const r of map.roads) for (const p of r.line) if (!before.blocked(p, 0)) expect(after.blocked(p, 0), `jalan ${r.id}`).toBe(false)
  }
})
test('Convention Hall tidak tembus pandang dari depan, samping, dan belakang', () => {
  const b = find(PLACES.conventionHall), model = LANDMARKS.get(b.id)!.create(b)
  model.updateMatrixWorld(true)
  const hit = (from: [number, number], to: [number, number], y: number) => {
    const a = new THREE.Vector3(from[0], y, from[1]), d = new THREE.Vector3(to[0], y, to[1]).sub(a)
    return new THREE.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObject(model, true)[0]?.distance ?? Infinity
  }
  const middle: [number, number] = [2, -379]
  // Geser sedikit supaya sinar tidak kebetulan mengenai tiang.
  for (const y of [1.7, 7.3]) {
    expect(hit([39.3, -425.2], [2.3, -378.2], y), `depan ${y}`).toBeLessThan(36)
    expect(hit([-35.4, -329.7], middle, y), `belakang ${y}`).toBeLessThan(30)
  }
})
test('semua asrama Tel-U memakai model asrama, asrama SMK tidak', () => {
  const dorms = map.buildings.filter((b) => /^Asrama Put(ra|ri) /.test(b.name ?? ''))
  expect(dorms.length).toBeGreaterThanOrEqual(18)
  for (const b of dorms) expect(LANDMARKS.has(b.id), b.name).toBe(true)
  for (const b of map.buildings) if (/SMK/.test(b.name ?? '')) expect(LANDMARKS.has(b.id)).toBe(false)
})
test('model asrama pas dengan denah yang miring', () => {
  const b = map.buildings.find((x) => x.name === 'Asrama Putri Gedung D')!
  const box = new THREE.Box3().setFromObject(LANDMARKS.get(b.id)!.create(b), true)
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  for (const [got, want] of [[box.min.x, Math.min(...xs)], [box.max.x, Math.max(...xs)], [box.min.z, Math.min(...zs)], [box.max.z, Math.max(...zs)]]) {
    expect(Math.abs(got - want)).toBeLessThan(2.6)
  }
  expect(box.max.y).toBeGreaterThan(15)
  expect(box.max.y).toBeLessThan(21)
})
test('tangga darurat asrama tidak bisa ditembus', () => {
  const b = map.buildings.find((x) => x.name === 'Asrama Putra Gedung 1')!
  const c = new Collider(LANDMARKS.get(b.id)!.solids?.(b) ?? [b.ring])
  // Ujung timur Gedung 1 berada di x sekitar -255,9; tangganya menjorok 1,4 m.
  expect(c.blocked([-255.2, -436.4], 0)).toBe(true)
})
test('pemain bisa berjalan ke bawah kanopi Convention Hall, tetapi tidak menembus muka kacanya', () => {
  const b = find(PLACES.conventionHall), c = new Collider(LANDMARKS.get(b.id)!.solids?.(b) ?? [b.ring])
  // `s` meter dari ujung barat daya sepanjang poros gedung; muka kaca di 76,5.
  const p = (s: number): [number, number] => [-27 + 0.611 * s + 0.792 * 2, -341 - 0.792 * s + 0.611 * 2]
  for (const s of [78.5, 81, 84, 88]) expect(c.blocked(p(s), 0.35), `${s} m`).toBe(false)
  for (const s of [40, 70, 76]) expect(c.blocked(p(s), 0), `${s} m`).toBe(true)
  const model = LANDMARKS.get(b.id)!.create(b)
  model.updateMatrixWorld(true)
  // Setiap bidang padat di depan muka harus ada wujudnya di tinggi mata.
  for (let k = -13; k <= 13; k += 0.5) {
    const from: [number, number] = [-27 + 0.611 * 92 + 0.792 * k, -341 - 0.792 * 92 + 0.611 * k]
    const seen = new THREE.Raycaster(new THREE.Vector3(from[0], 1.4, from[1]), new THREE.Vector3(-0.611, 0, 0.792).normalize()).intersectObject(model, true)[0].distance
    let wall = 0
    while (!c.blocked([from[0] - 0.611 * wall, from[1] + 0.792 * wall], 0)) wall += 0.05
    expect(Math.abs(seen - wall), `lajur ${k}`).toBeLessThan(1.2)
  }
})
test('selasar TULT bisa dilewati di antara tiang merah dan dinding kaca', () => {
  const b = find(PLACES.tult), c = new Collider(LANDMARKS.get(b.id)!.solids?.(b) ?? [b.ring])
  const xs = b.ring.map((p) => p[0]), [x, z] = centerOf(b.ring), R = (Math.max(...xs) - Math.min(...xs)) / 2 - 0.4
  const at = (k: number, d: number): [number, number] => { const a = (k / 28) * Math.PI * 2; return [x + Math.sin(a) * d, z + Math.cos(a) * d] }
  for (let k = 3; k < 25; k++) {
    for (const d of [R - 0.5, R - 2.2, R - 3.6]) expect(c.blocked(at(k, d), 0.35), `celah ${k}`).toBe(false)
    expect(c.blocked(at(k + 0.5, R - 2.2), 0), `tiang ${k}`).toBe(true)
    expect(c.blocked(at(k, R - 5), 0)).toBe(true)
  }
})
