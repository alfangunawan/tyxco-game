import * as THREE from 'three'
import type { P2 } from '../map/types.ts'

export interface LampSpot {
  pos: P2
  /** Tinggi bola lampu di atas tanah (m). */
  height: number
  /** Kuat cahaya (candela). */
  power: number
  color?: number
}

/** Banyaknya lampu titik sungguhan; tiang lain hanya berpendar. */
const LIGHTS = 6
const REACH = 30
/** Lama lampu titik memudar sebelum pindah ke tiang lain (detik). */
const FADE = 0.4
const WARM = 0xffc68a

export function nearestLamps(lamps: LampSpot[], [x, z]: P2, n: number): LampSpot[] {
  const away = (l: LampSpot) => (l.pos[0] - x) ** 2 + (l.pos[1] - z) ** 2
  return [...lamps].sort((a, b) => away(a) - away(b)).slice(0, n)
}

/** Bulatan yang memudar ke tepi; `sharp` membuat pusatnya lebih terang. */
function halo(size: number, sharp: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot((i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2) / (size / 2)
    const v = Math.max(0, 1 - r) ** sharp * 255
    data.set([v, v, v, 255], i * 4)
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

export interface Night {
  group: THREE.Group
  set(on: boolean): void
  update(eye: THREE.Vector3, dt: number): void
}

export function createNight(lamps: LampSpot[]): Night {
  const group = new THREE.Group(), glow = new THREE.Group(), warm = lamps.map((l) => new THREE.Color(l.color ?? WARM))

  const bulbs = new THREE.BufferGeometry()
  bulbs.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap((l) => [l.pos[0], l.height, l.pos[1]]), 3))
  bulbs.setAttribute('color', new THREE.Float32BufferAttribute(warm.flatMap((c) => c.toArray()), 3))
  const shine = new THREE.PointsMaterial({ size: 1.9, map: halo(64, 3.5), color: new THREE.Color(5, 5, 5), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })
  // Pendar digeser sedikit ke arah mata, supaya tidak tertutup badan lampunya sendiri.
  shine.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nmvPosition.xyz *= 1.0 - min(0.5, 0.35 / length(mvPosition.xyz));\ngl_Position = projectionMatrix * mvPosition;')
  }
  const points = new THREE.Points(bulbs, shine)
  points.frustumCulled = false

  // Lingkaran cahaya di tanah untuk tiang yang jauh; yang dekat diterangi lampu titik.
  const round = new THREE.MeshBasicMaterial({ map: halo(64, 1.8), color: 0x3a3a3a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })
  round.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vFar;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float away = distance(instanceMatrix[3].xz, cameraPosition.xz);
vFar = smoothstep(${(REACH + 5).toFixed(1)}, ${(REACH + 35).toFixed(1)}, away) * (1.0 - smoothstep(250.0, 500.0, away));`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFar;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= vFar;\n#include <opaque_fragment>')
  }
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), round, lamps.length), matrix = new THREE.Matrix4()
  lamps.forEach((l, i) => {
    const d = 9 + l.height * 1.5
    pools.setMatrixAt(i, matrix.makeScale(d, 1, d).setPosition(l.pos[0], 0.18, l.pos[1]))
    pools.setColorAt(i, warm[i])
  })
  pools.frustumCulled = false
  glow.add(points, pools)

  const slots = Array.from({ length: LIGHTS }, () => {
    const light = new THREE.PointLight(WARM, 0, REACH)
    light.name = 'lampu-malam'
    return { light, lamp: null as LampSpot | null, level: 0 }
  })
  let on = false, fresh = true
  return {
    group,
    set(value) {
      if (value === on) return
      on = value
      fresh = true
      // Lampu yang mati dikeluarkan dari dunia, supaya siang hari tidak ikut menghitungnya.
      for (const o of [glow, ...slots.map((s) => s.light)]) if (on) group.add(o); else group.remove(o)
    },
    update(eye, dt) {
      if (!on) return
      const want = nearestLamps(lamps, [eye.x, eye.z], LIGHTS), waiting = want.filter((l) => !slots.some((s) => s.lamp === l))
      for (const s of slots) {
        if (s.lamp && want.includes(s.lamp)) s.level = fresh ? 1 : Math.min(1, s.level + dt / FADE)
        else {
          s.level = fresh ? 0 : s.level - dt / FADE
          if (s.level <= 0) {
            s.lamp = waiting.shift() ?? null
            s.level = fresh ? 1 : 0
            if (s.lamp) {
              s.light.position.set(s.lamp.pos[0], s.lamp.height, s.lamp.pos[1])
              s.light.color.set(s.lamp.color ?? WARM)
            }
          }
        }
        s.light.intensity = s.lamp ? s.lamp.power * s.level : 0
      }
      fresh = false
    },
  }
}
