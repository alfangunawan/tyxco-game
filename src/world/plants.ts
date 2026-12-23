import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tryLoad } from '../core/assets.ts'
import type { P2 } from '../map/types.ts'
import { inside } from '../player/collision.ts'

/** Pembangkit acak berbenih, supaya letak tanaman selalu sama. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Sebar hingga `count` titik di dalam `area`; titik yang terlarang dibuang. */
export function scatter(area: P2[], count: number, blocked: (p: P2) => boolean, seed: number): P2[] {
  const random = seeded(seed)
  const xs = area.map((p) => p[0]), zs = area.map((p) => p[1])
  const x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0
  const points: P2[] = []
  for (let i = 0; i < count; i++) {
    const p: P2 = [x0 + random() * w, z0 + random() * d]
    if (inside(p, area) && !blocked(p)) points.push(p)
  }
  return points
}

interface Species { preset: string; seed: number; height: number; tint: number }
const SPECIES: Species[] = [
  { preset: 'Ash Medium', seed: 11, height: 10, tint: 0x9fb46a },
  { preset: 'Oak Medium', seed: 23, height: 8.5, tint: 0x86a054 },
  { preset: 'Ash Small', seed: 37, height: 6, tint: 0xa8bd72 },
]
const CHUNK = 60
const FAR = 480
/** Pohon yang lebih jauh dari ini terlalu kecil untuk terlihat di pantulan air. */
const REFLECTED = 200

interface Model { bark: THREE.BufferGeometry; leaves: THREE.BufferGeometry; barkMaterial: THREE.Material; leafMaterial: THREE.Material }
interface TreeChunk { center: P2; near: THREE.Object3D[]; far: THREE.Object3D[] }

function grow(Tree: typeof import('@dgreenheck/ez-tree').Tree, s: Species, light: boolean, shared?: Model): Model {
  const tree = new Tree()
  tree.loadPreset(s.preset)
  tree.options.seed = s.seed
  const o = tree.options as unknown as {
    branch: { sections: Record<string, number>; segments: Record<string, number> }
    leaves: { count: number; size: number; tint: number }
  }
  o.leaves.tint = s.tint
  o.leaves.size *= 1.7
  if (light) {
    for (const level of Object.keys(o.branch.sections)) {
      o.branch.sections[level] = Math.max(2, Math.ceil(o.branch.sections[level] / 3))
      o.branch.segments[level] = 3
    }
    const count = Math.ceil(o.leaves.count / 4)
    o.leaves.size *= Math.sqrt(o.leaves.count / count)
    o.leaves.count = count
  }
  tree.generate()
  tree.leavesMesh.geometry.computeBoundingBox()
  const k = s.height / tree.leavesMesh.geometry.boundingBox!.max.y
  const bark = tree.branchesMesh.geometry.scale(k, k, k), leaves = tree.leavesMesh.geometry.scale(k, k, k)
  roundNormals(leaves, s.height)
  if (shared) return { ...shared, bark, leaves }
  const from = (m: THREE.Mesh) => m.material as THREE.MeshPhongMaterial
  const b = from(tree.branchesMesh), l = from(tree.leavesMesh)
  return {
    bark, leaves,
    barkMaterial: new THREE.MeshStandardMaterial({ map: b.map, normalMap: b.normalMap, color: 0xb5a693, roughness: 0.95 }),
    leafMaterial: lightBothSides(new THREE.MeshStandardMaterial({
      map: l.map, color: new THREE.Color(s.tint).multiply(new THREE.Color(1.9, 1.7, 1)), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9,
    })),
  }
}

/** Sisi belakang daun dan rumput diterangi seperti sisi depannya, bukan menjadi hitam. */
function lightBothSides(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
  }
  return material
}

/** Normal daun mengarah keluar dari pusat tajuk, supaya tajuk terlihat utuh dan lembut. */
function roundNormals(leaves: THREE.BufferGeometry, height: number) {
  const p = leaves.getAttribute('position'), n = leaves.getAttribute('normal'), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i) - height * 0.45, p.getZ(i)).normalize()
    v.y = v.y * 0.7 + 0.45
    v.normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
}

export interface Plants {
  group: THREE.Group
  update(eye: THREE.Vector3): void
  /** Selama pantulan air digambar: semua pohon memakai model ringan, yang jauh dilewati. */
  simplify(on: boolean): void
}

export async function buildPlants(trees: P2[], grassDensity: number, grassBlocked: (p: P2) => boolean, detail: number): Promise<Plants> {
  let close: TreeChunk[] = [], distant: TreeChunk[] = []
  const group = new THREE.Group()
  const chunks = new Map<string, TreeChunk>()

  const library = await tryLoad('pohon', () => import('@dgreenheck/ez-tree'))
  if (library) {
    const random = seeded(99)
    const perSpecies = SPECIES.map(() => new Map<string, THREE.Matrix4[]>())
    for (const [x, z] of trees) {
      const key = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`
      const lists = perSpecies[Math.floor(random() * SPECIES.length)]
      const size = 0.8 + random() * 0.45
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(x, 0, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * Math.PI * 2),
        new THREE.Vector3(size, size * (0.9 + random() * 0.25), size),
      )
      lists.set(key, [...(lists.get(key) ?? []), matrix])
    }
    SPECIES.forEach((s, i) => {
      const full = grow(library.Tree, s, false), light = grow(library.Tree, s, true, full)
      for (const [key, matrices] of perSpecies[i]) {
        const [cx, cz] = key.split(',').map((v) => (Number(v) + 0.5) * CHUNK)
        const chunk = chunks.get(key) ?? { center: [cx, cz] as P2, near: [], far: [] }
        chunks.set(key, chunk)
        for (const [model, bucket] of [[full, chunk.near], [light, chunk.far]] as const) {
          for (const [geometry, material] of [[model.bark, model.barkMaterial], [model.leaves, model.leafMaterial]] as const) {
            const mesh = new THREE.InstancedMesh(geometry, material, matrices.length)
            matrices.forEach((m, k) => mesh.setMatrixAt(k, m))
            mesh.computeBoundingSphere()
            mesh.castShadow = mesh.receiveShadow = true
            bucket.push(mesh)
            group.add(mesh)
          }
        }
      }
    })
  }

  const grass = grassDensity > 0 ? await buildGrass(grassDensity, grassBlocked) : null
  if (grass) group.add(grass.mesh)

  return {
    group,
    update(eye) {
      close = []
      distant = []
      for (const c of chunks.values()) {
        const d = Math.hypot(eye.x - c.center[0], eye.z - c.center[1])
        for (const o of c.near) o.visible = d < detail
        for (const o of c.far) o.visible = d >= detail && d < FAR
        if (d < detail) close.push(c)
        else if (d > REFLECTED && d < FAR) distant.push(c)
      }
      grass?.update(eye)
    },
    simplify(on) {
      for (const c of close) {
        for (const o of c.near) o.visible = !on
        for (const o of c.far) o.visible = on
      }
      for (const c of distant) for (const o of c.far) o.visible = !on
    },
  }
}

const GRASS_RADIUS = 40
const GRASS_CELL = 5
/** Mulai sejauh ini (m) rumput dijarangkan separuh; bedanya tidak terlihat. */
const GRASS_SPARSE = 20
/** Lapisan yang tidak ikut digambar pada pantulan danau. */
export const NOT_REFLECTED = 1

/** Rumpun rumput hanya di sekitar kamera, dipindah saat kamera berganti petak. */
async function buildGrass(density: number, blocked: (p: P2) => boolean) {
  const gltf = await tryLoad('rumput', () => new GLTFLoader().loadAsync('/assets/rumput/rumput.gltf'))
  if (!gltf) return null
  const parts: THREE.BufferGeometry[] = []
  let material: THREE.MeshStandardMaterial | null = null
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !/tall_[ac]/.test(o.name)) return
    material ??= o.material as THREE.MeshStandardMaterial
    parts.push(o.geometry.clone().translate(parts.length * 0.12 - 0.06, 0, parts.length * 0.09))
  })
  if (!material || !parts.length) return null
  const look = (material as THREE.MeshStandardMaterial).clone()
  look.transparent = false
  look.alphaTest = 0.4
  look.map = null
  look.color.set(0x5c7330)
  // Peta kilap membuat helai tampak kelabu karena memantulkan langit.
  look.normalMap = look.roughnessMap = look.metalnessMap = look.aoMap = null
  look.metalness = 0
  look.roughness = 1
  lightBothSides(look)
  const perCell = Math.round(60 * density)
  const cells = Math.ceil(GRASS_RADIUS / GRASS_CELL)
  const clump = mergeGeometries(parts)
  // Menghadap atas supaya terang rumput menyatu dengan tanah.
  const up = clump.getAttribute('normal')
  for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 1, 0)
  const mesh = new THREE.InstancedMesh(clump, look, (cells * 2 + 1) ** 2 * perCell)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.name = 'rumput'
  mesh.layers.set(NOT_REFLECTED)

  const cache = new Map<string, THREE.Matrix4[]>()
  const cell = (i: number, j: number) => {
    const key = `${i},${j}`
    let list = cache.get(key)
    if (!list) {
      const random = seeded(i * 73856093 ^ j * 19349663)
      list = []
      for (let k = 0; k < perCell; k++) {
        const p: P2 = [(i + random()) * GRASS_CELL, (j + random()) * GRASS_CELL]
        const turn = random() * Math.PI * 2, size = 0.6 + random() * 0.7
        if (blocked(p)) continue
        list.push(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(size * 1.7, size * 0.6, size * 1.7)).setPosition(p[0], 0, p[1]))
      }
      cache.set(key, list)
    }
    return list
  }
  let last = ''
  return {
    mesh,
    update(eye: THREE.Vector3) {
      const ci = Math.floor(eye.x / GRASS_CELL), cj = Math.floor(eye.z / GRASS_CELL)
      if (last === `${ci},${cj}`) return
      last = `${ci},${cj}`
      let n = 0
      for (let i = -cells; i <= cells; i++) {
        for (let j = -cells; j <= cells; j++) {
          if (Math.hypot(i, j) > cells) continue
          const list = cell(ci + i, cj + j), every = Math.hypot(i, j) * GRASS_CELL > GRASS_SPARSE ? 2 : 1
          for (let k = 0; k < list.length; k += every) mesh.setMatrixAt(n++, list[k])
        }
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
