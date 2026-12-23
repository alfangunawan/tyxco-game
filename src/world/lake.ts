import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Water as ReflectiveWater } from 'three/addons/objects/Water.js'
import type { P2, Water } from '../map/types.ts'
import { band, bankRing, oriented } from './shapes.ts'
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

/** Lebih jauh dari ini (m) permukaan danau nyaris tidak terlihat, jadi pantulannya tidak dihitung ulang. */
const REFLECT_DISTANCE = 220

export function reflects(ring: P2[], x: number, z: number): boolean {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  const dx = Math.max(Math.min(...xs) - x, 0, x - Math.max(...xs)), dz = Math.max(Math.min(...zs) - z, 0, z - Math.max(...zs))
  return Math.hypot(dx, dz) < REFLECT_DISTANCE
}

/** `reflection` 0 berarti air polos tanpa pantulan, untuk perairan yang jauh. */
export function createLake(w: Water, reflection: number, bankMaterial: THREE.Material = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.95 }), simplify?: (on: boolean) => void) {
  bankMaterial.side = THREE.DoubleSide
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
    const reflect = water.onBeforeRender
    water.onBeforeRender = (...args) => {
      const { x, z } = args[2].position
      // Kamera dari atas hanya mengukur tinggi atap untuk hujan.
      if (args[2] instanceof THREE.OrthographicCamera || !reflects(ring, x, z)) return
      simplify?.(true)
      reflect.apply(water, args)
      simplify?.(false)
    }
  } else {
    mesh = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({ color: WATER_COLOR, roughness: 0.15 }))
  }
  mesh.name = 'air'
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = SURFACE
  group.add(mesh)

  const rim = bankRing(ring, BANK_WIDTH), foot = bankRing(ring, BANK_WIDTH + 0.3)
  const bank = new THREE.Mesh(
    mergeGeometries([band(ring, SURFACE - 0.6, ring, 0.12), band(ring, 0.12, rim, 0.12), band(rim, 0.12, foot, -0.02)]),
    bankMaterial,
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
      // Warna air sendiri tidak ikut lampu, jadi diredupkan bersama mataharinya.
      const bright = Math.min(1, sun.intensity / 5)
      u.sunColor.value.set(sun.color).multiplyScalar(bright)
      u.waterColor.value.set(WATER_COLOR).multiplyScalar(bright)
    },
  }
}
