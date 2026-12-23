import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import type { Character } from '../src/player/character.ts'
import { createToga } from '../src/player/toga.ts'
import { createAudience } from '../src/world/audience.ts'

// Pemuat FBX membuat elemen gambar untuk tekstur; isinya tidak dipakai di sini.
Object.assign(globalThis, { document: { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) } })
const fbx = (path: string) => { const b = readFileSync(`public/assets/${path}`); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '') }
const NAMES = ['pemain', 'ario', 'danis', 'zharif', 'alifio', 'fadhlan', 'wisuda1', 'wisuda2', 'wisuda3'], POSES = ['idle', 'walk', 'run', 'sit', 'cheer', 'clap']
const clips = Object.fromEntries(POSES.map((pose) => {
  const clip = fbx(`gerak/${pose}.fbx`).animations[0]
  clip.tracks = clip.tracks.filter((t) => t.name.startsWith('Bip01') && t.name.endsWith('.quaternion'))
  return [pose, clip]
}))
function wearer(name: string) {
  const model = fbx(`karakter/${name}/model.fbx`), object = new THREE.Group(), mixer = new THREE.AnimationMixer(model)
  model.scale.setScalar(0.01)
  object.add(model)
  let skin!: THREE.SkinnedMesh
  model.traverse((o) => { if (o instanceof THREE.SkinnedMesh) skin = o })
  const pose = (clip: string, part: number) => {
    mixer.stopAllAction()
    mixer.clipAction(clips[clip]).play()
    mixer.setTime(clips[clip].duration * part)
    object.updateMatrixWorld(true)
    skin.skeleton.update()
  }
  return { object, skin, pose, toga: createToga(name, model, object)! }
}

/** Jarak titik ke kain bila berada di luarnya, atau 0 bila terbungkus. Dihitung dari sudut ruang semua segitiganya. */
function outside({ geometry }: THREE.Mesh, p: THREE.Vector3): number {
  const at = geometry.getAttribute('position').array, index = geometry.index!.array
  let turns = 0, near = Infinity
  for (let k = 0; k < at.length; k += 3) near = Math.min(near, (at[k] - p.x) ** 2 + (at[k + 1] - p.y) ** 2 + (at[k + 2] - p.z) ** 2)
  if (near < 0.01 ** 2) return 0
  for (let k = 0; k < index.length; k += 3) {
    const [i, j, l] = [index[k] * 3, index[k + 1] * 3, index[k + 2] * 3]
    const ax = at[i] - p.x, ay = at[i + 1] - p.y, az = at[i + 2] - p.z, bx = at[j] - p.x, by = at[j + 1] - p.y, bz = at[j + 2] - p.z, cx = at[l] - p.x, cy = at[l + 1] - p.y, cz = at[l + 2] - p.z
    const a = Math.hypot(ax, ay, az), b = Math.hypot(bx, by, bz), c = Math.hypot(cx, cy, cz)
    const volume = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)
    turns += 2 * Math.atan2(volume, a * b * c + (ax * bx + ay * by + az * bz) * c + (bx * cx + by * cy + bz * cz) * a + (cx * ax + cy * ay + cz * az) * b)
  }
  return Math.abs(turns) / (4 * Math.PI) > 0.5 ? 0 : Math.sqrt(near)
}

test.each(NAMES)('jubah %s membungkus badan di setiap pose', (name) => {
  const { skin, pose, toga, object } = wearer(name), p = new THREE.Vector3()
  const full = skin.geometry
  toga.on = true
  const shown = new Set(skin.geometry.index!.array), hidden = Array.from({ length: full.getAttribute('position').count }, (_, i) => i).filter((i) => !shown.has(i)).filter((_, k) => k % 40 === 0)
  expect(hidden.length).toBeGreaterThan(50)
  for (const clip of POSES) for (const part of [0.1, 0.35, 0.6, 0.85]) {
    pose(clip, part)
    toga.update()
    const depth = hidden.map((i) => outside(toga.robe, object.worldToLocal(skin.localToWorld(skin.getVertexPosition(i, p)))))
    expect(depth.every(Number.isFinite)).toBe(true)
    const through = depth.filter((d) => d > 0.01).length / hidden.length
    expect(through, `${clip} ${part}`).toBeLessThan(0.02)
  }
})
test('jubah hanya terbuka di leher, bawah, dan kedua ujung lengan', () => {
  const { toga, pose } = wearer('pemain')
  toga.on = true
  pose('clap', 0.4)
  toga.update()
  const { geometry } = toga.robe, at = geometry.getAttribute('position').array, index = geometry.index!.array, once = new Map<string, [string, string]>()
  const key = (i: number) => [0, 1, 2].map((k) => Math.round(at[i * 3 + k] * 1e4)).join()
  for (let k = 0; k < index.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]].map((e) => e.map((n) => key(index[k + n])))) {
    if (a === b) continue
    const id = [a, b].sort().join('|')
    if (once.has(id)) once.delete(id); else once.set(id, [a, b])
  }
  const loops: string[][] = []
  for (const [a, b] of once.values()) {
    const joined = loops.filter((l) => l.includes(a) || l.includes(b))
    for (const l of joined) loops.splice(loops.indexOf(l), 1)
    loops.push([...new Set([...joined.flat(), a, b])])
  }
  const wide = loops.map((l) => new THREE.Box3().setFromPoints(l.map((s) => new THREE.Vector3(...s.split(',').map((n) => +n / 1e4) as [number, number, number]))).getSize(new THREE.Vector3()).length())
  expect(wide.filter((d) => d > 0.05)).toHaveLength(4)
})
test('penonton beku: setiap kursi terisi sekali, paling banyak 30 panggilan gambar', () => {
  const people = NAMES.map((name) => { const w = wearer(name); w.pose('sit', 0.4); w.toga.on = true; return { object: w.object, cap: w.toga.cap } as unknown as Character })
  const seats = Array.from({ length: 60 }, (_, i) => ({ pos: [i % 10, Math.floor(i / 10)] as [number, number], heading: Math.PI })), group = createAudience(people, seats)
  const drawn = group.children as THREE.Mesh[]
  // Badan dan kepala tergambar utuh, termasuk yang materialnya terbagi ke beberapa kelompok.
  const whole = people.reduce((sum, { object }) => { object.traverse((o) => { if (o instanceof THREE.SkinnedMesh) sum += o.geometry.index!.count }); return sum }, 0)
  expect(drawn.filter((m) => m instanceof THREE.InstancedMesh).reduce((sum, m) => sum + m.geometry.index!.count, 0)).toBe(whole)
  expect(drawn.length).toBeLessThanOrEqual(30)
  const tall = new THREE.Box3().setFromObject(group)
  expect(tall.min.y).toBeGreaterThan(-0.06)
  expect(tall.max.y).toBeGreaterThan(1.2)
  // Gerak di tes ini tanpa turunnya pinggul, jadi tingginya masih setinggi orang berdiri.
  expect(tall.max.y).toBeLessThan(2.05)
  for (const m of drawn.filter((m) => m instanceof THREE.InstancedMesh)) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
})
test('toga dilepas: badan kembali utuh dan tidak ada yang tertinggal', () => {
  const { object, skin, toga } = wearer('pemain'), full = skin.geometry, count = () => { let n = 0; object.traverse((o) => { if (o instanceof THREE.Mesh) n++ }); return n }, before = count()
  toga.on = true
  expect(count()).toBeGreaterThan(before)
  expect(skin.geometry.index!.count).toBeLessThan(full.getAttribute('position').count * 0.9)
  toga.on = false
  expect(count()).toBe(before)
  expect(skin.geometry).toBe(full)
})
test('topi pas di atas kepala, dan kuncir berpindah sisi', () => {
  const { object, pose, toga } = wearer('wisuda2')
  toga.on = true
  pose('idle', 0)
  const box = () => new THREE.Box3().setFromObject(toga.cap.children[0]), x = () => { const b = new THREE.Box3().setFromObject(toga.cap.children[1]); return (b.min.x + b.max.x) / 2 }
  object.updateMatrixWorld(true)
  const { min, max } = box()
  expect(max.y).toBeGreaterThan(1.6)
  expect(max.y).toBeLessThan(1.95)
  expect(max.x - min.x).toBeGreaterThan(0.25)
  expect(max.x - min.x).toBeLessThan(0.36)
  toga.tassel('kiri')
  expect(x()).toBeGreaterThan(0.03)
  toga.tassel('kanan')
  expect(x()).toBeLessThan(-0.03)
})
