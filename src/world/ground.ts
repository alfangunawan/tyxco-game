import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { MapData, P2 } from '../map/types.ts'

const HALF_SIZE = 1600
/** Urutan tumpukan jalan: makin besar makin di atas. */
const LAYERS = ['footway', 'service', 'living_street', 'residential', 'tertiary', 'primary', 'motorway']
const PAVED = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway'])

/** Garis menjadi pita selebar `width`, dengan sudut yang menyambung. */
export function ribbon(line: P2[], width: number, y: number): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  let along = 0
  line.forEach(([x, z], i) => {
    const [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)]
    const unit = (dx: number, dz: number) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] }
    const a = i ? unit(x - px, z - pz) : unit(nx - x, nz - z)
    const b = i < line.length - 1 ? unit(nx - x, nz - z) : a
    const [mx, mz] = unit(a[0] + b[0], a[1] + b[1])
    // Sudut tajam dibatasi agar pita tidak menjulur jauh.
    const half = width / 2 / Math.max(0.5, mx * a[0] + mz * a[1])
    if (i) along += Math.hypot(x - px, z - pz)
    position.push(x + mz * half, y, z - mx * half, x - mz * half, y, z + mx * half)
    uv.push(0, along, width, along)
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k) }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export interface GroundMaterials { grass: THREE.Material; asphalt: THREE.Material; paving: THREE.Material }

const plain = (): GroundMaterials => ({
  grass: new THREE.MeshStandardMaterial({ color: 0x6d7a4a, roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x4a4a4c, roughness: 0.95 }),
  paving: new THREE.MeshStandardMaterial({ color: 0x9a958c, roughness: 0.95 }),
})

export function buildGround(map: MapData, materials: GroundMaterials = plain()): THREE.Group {
  const group = new THREE.Group()
  const s = HALF_SIZE
  const outline = new THREE.Shape([[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => new THREE.Vector2(x, y)))
  outline.holes = map.water.map((w) => new THREE.Path(w.ring.map(([x, z]) => new THREE.Vector2(x, -z))))
  const plane = new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2)
  const grass = new THREE.Mesh(plane, materials.grass)
  grass.name = 'tanah'
  grass.receiveShadow = true
  group.add(grass)

  for (const paved of [true, false]) {
    const parts = map.roads.filter((r) => PAVED.has(r.kind) === paved)
      .flatMap((r) => {
        const y = 0.02 * (1 + Math.max(0, LAYERS.indexOf(r.kind)))
        // Ujung membulat menutup celah di pertemuan dua jalan.
        const caps = [r.line[0], r.line.at(-1)!].map(([x, z]) => {
          const cap = new THREE.CircleGeometry(r.width / 2, 14).rotateX(-Math.PI / 2).translate(x, y, z)
          const uv = cap.getAttribute('uv')
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r.width, uv.getY(i) * r.width)
          return cap
        })
        return [ribbon(r.line, r.width, y), ...caps]
      })
    if (!parts.length) continue
    const material = paved ? materials.paving : materials.asphalt
    Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    const mesh = new THREE.Mesh(mergeGeometries(parts), material)
    mesh.name = paved ? 'trotoar' : 'aspal'
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
