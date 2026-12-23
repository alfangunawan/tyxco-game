import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadCharacter, type Character } from '../player/character.ts'
import type { Interior, Spot } from './rooms/builder.ts'

/** Titik corak kain toga untuk topi (hitam) dan kuncirnya (emas), supaya topi dan jubah satu material. */
const PLAIN: [number, number] = [0.5, 0.86], GILT: [number, number] = [0.5, 0.9685]
const HALF = new THREE.Matrix4()

/** Bentuk sebuah mesh pada posenya sekarang, relatif terhadap `root`, dipisah per material. */
function bake(mesh: THREE.Mesh, root: THREE.Object3D): Map<THREE.Material, THREE.BufferGeometry> {
  const { geometry: g } = mesh, position = g.getAttribute('position'), normal = g.getAttribute('normal'), uv = g.getAttribute('uv')
  const toRoot = HALF.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld), turn = new THREE.Matrix3().getNormalMatrix(toRoot), out = new Map<THREE.Material, THREE.BufferGeometry>()
  const v = new THREE.Vector3(), n = new THREE.Vector3(), tip = new THREE.Vector3()
  const groups = Array.isArray(mesh.material) ? g.groups : [{ start: 0, count: g.index?.count ?? position.count, materialIndex: 0 }], materials = [mesh.material].flat()
  // Satu material bisa terbagi ke beberapa kelompok segitiga.
  for (const material of new Set(materials)) {
    const mine = groups.filter((g) => g.count && materials[g.materialIndex ?? 0] === material)
    if (!mine.length) continue
    const seen = new Map<number, number>(), points: number[] = [], normals: number[] = [], uvs: number[] = [], index: number[] = []
    for (const { start, count } of mine) for (let k = start; k < start + count; k++) {
      const i = g.index ? g.index.getX(k) : k
      if (!seen.has(i)) {
        seen.set(i, points.length / 3)
        v.fromBufferAttribute(position, i)
        n.fromBufferAttribute(normal, i)
        if (mesh instanceof THREE.SkinnedMesh) {
          tip.copy(v).add(n)
          mesh.applyBoneTransform(i, v)
          mesh.applyBoneTransform(i, tip)
          n.subVectors(tip, v)
        }
        points.push(...v.applyMatrix4(toRoot).toArray())
        normals.push(...n.applyMatrix3(turn).normalize().toArray())
        uvs.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0)
      }
      index.push(seen.get(i)!)
    }
    const baked = new THREE.BufferGeometry()
    baked.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    baked.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    baked.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    baked.setIndex(index)
    out.set(material, baked)
  }
  return out
}

/** Penonton yang diam: pose tiap karakter dibekukan, lalu disalin ke kursi secara bergiliran. */
export function createAudience(characters: Character[], seats: Spot[]): THREE.Group {
  const group = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), robes: { geometry: THREE.BufferGeometry; at: THREE.Matrix4[] }[] = []
  let cloth: THREE.Material | null = null
  characters.forEach(({ object, cap }, k) => {
    const mine = seats.filter((_, i) => i % characters.length === k)
    if (!mine.length) return
    object.updateMatrixWorld(true)
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>(), gown = object.getObjectByName('jubah') as THREE.Mesh | undefined
    object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      if (o instanceof THREE.SkinnedMesh) o.skeleton.update()
      const hat = cap?.children.indexOf(o) ?? -1
      for (const [material, geometry] of bake(o, object)) {
        if (hat >= 0) { const at = geometry.getAttribute('uv'); for (let i = 0; i < at.count; i++) at.setXY(i, ...(hat ? GILT : PLAIN)) }
        const to = hat >= 0 && gown ? gown.material as THREE.Material : material
        parts.set(to, [...(parts.get(to) ?? []), geometry])
      }
    })
    const places = mine.map(({ pos, heading }, i) => {
      // Tinggi dan arah duduknya sedikit berbeda, supaya tidak terlihat seperti salinan.
      const size = 0.96 + ((i * 7 + k * 3) % 9) * 0.01
      return new THREE.Matrix4().compose(new THREE.Vector3(pos[0], 0, pos[1]), new THREE.Quaternion().setFromAxisAngle(up, heading + (((i * 5 + k * 2) % 7) - 3) * 0.05), new THREE.Vector3(size, size, size))
    })
    for (const [material, list] of parts) {
      if (material === gown?.material) { cloth = material; robes.push({ geometry: mergeGeometries(list), at: places }); continue }
      const many = new THREE.InstancedMesh(list.length > 1 ? mergeGeometries(list) : list[0], material, mine.length)
      places.forEach((at, i) => many.setMatrixAt(i, at))
      many.receiveShadow = true
      group.add(many)
    }
  })
  if (!cloth) return group
  // Jubah dan topi semua orang digambar sekaligus.
  const total = (count: (g: THREE.BufferGeometry) => number) => robes.reduce((sum, r) => sum + count(r.geometry), 0)
  const all = new THREE.BatchedMesh(robes.reduce((sum, r) => sum + r.at.length, 0), total((g) => g.getAttribute('position').count), total((g) => g.index!.count), cloth)
  for (const { geometry, at } of robes) { const id = all.addGeometry(geometry); for (const m of at) all.setMatrixAt(all.addInstance(id), m) }
  all.sortObjects = false
  all.receiveShadow = true
  group.add(all)
  return group
}

/** Sembilan bentuk badan hadirin; yang tidak dikenal pemain duduk paling sering di depan. */
const BODIES = ['wisuda1', 'ario', 'wisuda2', 'zharif', 'wisuda3', 'fadhlan', 'pemain', 'alifio', 'danis']
/** Tiga dosen duduk di panggung; kursi di dekat lorong ditempati hadirin yang ikut bergerak. */
const LECTURERS = ['ratna', 'hendra', 'surya'], LIVELY = ['wisuda2', 'wisuda1', 'wisuda3', 'wisuda2', 'wisuda1']

/** Mengisi kursi aula dengan hadirin bertoga. */
export async function fillHall(hall: Interior): Promise<void> {
  const { others = [], leaders = [], rise = () => 0 } = hall, aisle = others.filter((s) => Math.abs(s.pos[0]) < 1.5).slice(0, LIVELY.length)
  const [still, lively] = await Promise.all([BODIES, [...LIVELY, ...LECTURERS]].map((names) => Promise.all(names.map(loadCharacter))))
  still.forEach((c, i) => { c.toga(true); c.tassel(i % 3 ? 'kiri' : 'kanan'); c.play('sit'); c.update(0.1); for (let k = 0; k < i * 4; k++) c.update(0.1) })
  // Beberapa kursi dibiarkan kosong.
  const audience = new THREE.Group()
  audience.add(createAudience(still, others.filter((s, i) => !aisle.includes(s) && i % 13 !== 9)))
  for (const c of still) (c.object.getObjectByName('jubah') as THREE.Mesh | undefined)?.geometry.dispose()
  const seats = [...aisle, ...[2, 3, 4].map((i) => leaders[i])]
  lively.forEach((c, i) => {
    const { pos, heading } = seats[i]
    c.object.position.set(pos[0], rise(pos), pos[1])
    c.object.rotation.y = heading
    c.toga(true)
    c.play('sit')
    for (let k = 0; k < i * 3; k++) c.update(0.1)
    audience.add(c.object)
    void c.loadRest()
  })
  hall.group.add(audience)
  hall.audience = audience
  hall.crowd = (dt, applause) => { if (audience.visible) lively.forEach((c, i) => { c.gesture(applause > (i % 4) * 0.08 + 0.05 ? 'clap' : null); c.update(dt) }) }
}
