import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Water as ReflectiveWater } from 'three/addons/objects/Water.js'
import type { P2, Water } from '../map/types.ts'
import { oriented } from './buildings.ts'
import { sunFor, type TimeOfDay } from './sky.ts'

const SURFACE = -0.4
const BANK_WIDTH = 1.5
const WATER_COLOR = 0x1d2b22

/** Peta normal riak air yang menyambung di keempat tepinya. */
export function waveNormals(size: number): THREE.DataTexture {
  // [gelombang x, gelombang y, tinggi, fase]; gelombang bulat membuat tepinya menyambung.
  const waves = [[1, 2, 1, 0], [-2, 3, 0.7, 1.3], [4, 1, 0.45, 2.1], [3, -5, 0.35, 4], [7, 4, 0.2, 0.7], [-6, 9, 0.14, 5.2], [11, -3, 0.1, 3.3]]
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = 0, dy = 0
      for (const [kx, ky, height, phase] of waves) {
        const slope = height * Math.cos(2 * Math.PI * (kx * x + ky * y) / size + phase)
        dx -= kx * slope * 0.05
        dy -= ky * slope * 0.05
      }
      const len = Math.hypot(dx, dy, 1)
      data.set([dx / len, dy / len, 1 / len].map((v) => Math.round((v * 0.5 + 0.5) * 255)).concat(255), (y * size + x) * 4)
    }
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/** Cincin yang digeser keluar sejauh `offset` meter. */
export function bankRing(input: P2[], offset: number): P2[] {
  const ring = oriented(input)
  return ring.map(([x, z], i) => {
    const [px, pz] = ring[(i - 1 + ring.length) % ring.length], [nx, nz] = ring[(i + 1) % ring.length]
    const l1 = Math.hypot(x - px, z - pz), l2 = Math.hypot(nx - x, nz - z)
    const a = [(z - pz) / l1, -(x - px) / l1], b = [(nz - z) / l2, -(nx - x) / l2]
    const k = offset / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1])
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k]
  })
}

/** Pita tertutup di antara dua cincin pada ketinggian masing-masing. */
function band(inner: P2[], y1: number, outer: P2[], y2: number): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const width = Math.hypot(outer[0][0] - inner[0][0], outer[0][1] - inner[0][1], y2 - y1)
  let along = 0
  for (let i = 0; i <= inner.length; i++) {
    const a = inner[i % inner.length], b = outer[i % inner.length]
    if (i) along += Math.hypot(a[0] - inner[i - 1][0], a[1] - inner[i - 1][1])
    position.push(a[0], y1, a[1], b[0], y2, b[1])
    uv.push(along, 0, along, width)
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** `reflection` 0 berarti air polos tanpa pantulan, untuk perairan yang jauh. */
export function createLake(w: Water, reflection: number) {
  const ring = oriented(w.ring)
  const group = new THREE.Group()
  const surface = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))))

  let water: ReflectiveWater | null = null
  let mesh: THREE.Mesh
  if (reflection) {
    mesh = water = new ReflectiveWater(surface, {
      textureWidth: reflection, textureHeight: reflection, waterNormals: waveNormals(256),
      waterColor: WATER_COLOR, distortionScale: 1.5, fog: true,
    })
    water.material.uniforms.size.value = 6
  } else {
    mesh = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({ color: WATER_COLOR, roughness: 0.15 }))
  }
  mesh.name = 'air'
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = SURFACE
  group.add(mesh)

  const rim = bankRing(ring, BANK_WIDTH), foot = bankRing(ring, BANK_WIDTH + 0.05)
  const bank = new THREE.Mesh(
    mergeGeometries([band(ring, SURFACE - 0.6, ring, 0.12), band(ring, 0.12, rim, 0.12), band(rim, 0.12, foot, -0.1)]),
    new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.95, side: THREE.DoubleSide }),
  )
  bank.name = 'tepi'
  bank.receiveShadow = true
  group.add(bank)

  return {
    group,
    update(dt: number) {
      if (water) water.material.uniforms.time.value += Math.min(dt, 0.1) * 0.35
    },
    setSun(t: TimeOfDay) {
      if (!water) return
      const sun = sunFor(t), u = water.material.uniforms
      u.sunDirection.value.copy(sun.direction).negate()
      u.sunColor.value.set(sun.color)
    },
  }
}
