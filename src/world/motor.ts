import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MAX_DT } from '../player/movement.ts'
import type { Rider } from '../player/riding.ts'

/*
 * Motor matic generik tanpa merek, menghadap z positif, roda menyentuh y = 0.
 * Panjang sekitar 1,9 m, jarak sumbu 1,28 m.
 */
const WHEEL = 0.29
const FRONT = 0.64, REAR = -0.64
/** Sumbu kemudi: miring ke belakang seperti motor sungguhan. */
const HEAD = new THREE.Vector3(0, 0.62, 0.45)
const RAKE = 0.44

export interface Grip { hands: [THREE.Object3D, THREE.Object3D]; feet: [THREE.Object3D, THREE.Object3D] }
export interface Motor {
  object: THREE.Group
  /** Tempat pinggul pengendara. */
  seat: THREE.Object3D
  /** Tujuan tangan dan kaki, kiri lalu kanan. */
  grip: Grip
  update(r: Rider, dt: number): void
  /** Lampu depan ada di dunia hanya saat malam, dan terang hanya saat motornya dinaiki. */
  headlight(night: boolean, on: boolean): void
  /** Kardus terikat di jok belakang, bertumpuk; `sway` 0-1 menggoyangkannya. */
  cargo(boxes: number, crate?: THREE.Object3D, sway?: number): void
}

interface Section { at: number; x?: number; c: number; rx: number; r: number; pow?: number }

/** Badan melengkung dari irisan berturut-turut. Sumbu `z`: c = tinggi; sumbu `y`: c = posisi z. */
function loft(axis: 'y' | 'z', sections: Section[], around = 28): THREE.BufferGeometry {
  const curve = (key: 'at' | 'c' | 'rx' | 'r' | 'x' | 'pow', t: number) => {
    const n = sections.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i
    const v = (k: number) => sections[Math.max(0, Math.min(n, k))][key] ?? (key === 'pow' ? 2.4 : 0)
    const p0 = v(i - 1), p1 = v(i), p2 = v(i + 1), p3 = v(i + 2)
    const y = 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
    return key === 'rx' || key === 'r' ? Math.max(0.002, y) : y
  }
  const rows = (sections.length - 1) * 6, position: number[] = [], index: number[] = []
  const put = (u: number, v: number, at: number) => (axis === 'z' ? position.push(u, v, at) : position.push(u, at, v))
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, e = 2 / curve('pow', t)
    for (let k = 0; k < around; k++) {
      const q = (k / around) * Math.PI * 2, cos = Math.cos(q), sin = Math.sin(q)
      put(curve('x', t) + Math.sign(cos) * Math.abs(cos) ** e * curve('rx', t), curve('c', t) + Math.sign(sin) * Math.abs(sin) ** e * curve('r', t), curve('at', t))
    }
  }
  const flip = axis === 'z' ? sections[0].at < sections.at(-1)!.at : sections[0].at > sections.at(-1)!.at
  const tri = (p: number, q: number, r: number) => (flip ? index.push(p, q, r) : index.push(p, r, q))
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k < around; k++) {
      const p = j * around + k, q = j * around + ((k + 1) % around)
      tri(p, q, q + around); tri(p, q + around, p + around)
    }
  }
  for (const [row, front] of [[0, false], [rows, true]] as const) {
    const s = sections[front ? sections.length - 1 : 0], center = position.length / 3
    put(s.x ?? 0, s.c, s.at)
    for (let k = 0; k < around; k++) {
      const p = row * around + k, q = row * around + ((k + 1) % around)
      if (front) tri(p, q, center)
      else tri(q, p, center)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const tube = (points: THREE.Vector3[], radius: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 12)
const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number) =>
  new THREE.SphereGeometry(1, 24, 16).scale(rx, ry, rz).translate(x, y, z)
/** Silinder mendatar searah x. */
const axle = (x: number, y: number, z: number, radius: number, length: number, segments = 32) =>
  new THREE.CylinderGeometry(radius, radius, length, segments).rotateZ(Math.PI / 2).translate(x, y, z)

type Paint = 'body' | 'black' | 'rubber' | 'metal' | 'dark' | 'lamp' | 'red' | 'amber' | 'seat' | 'plate'
type Parts = Partial<Record<Paint, THREE.BufferGeometry[]>>

const material = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
function paints(color: number): Record<Paint, THREE.Material> {
  return {
    body: new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 }),
    black: material(0x15161a, 0.5), rubber: material(0x111111, 0.92), metal: material(0xb8bcc2, 0.28, 1), dark: material(0x2b2d31, 0.55, 0.5),
    lamp: new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, roughness: 0.05, metalness: 0.3, clearcoat: 1 }),
    red: material(0x9c0d10, 0.2), amber: material(0xd9780f, 0.25), seat: material(0x1b1a1a, 0.8), plate: material(0xe8e8e4, 0.6),
  }
}

function assemble(parts: Parts, look: Record<Paint, THREE.Material>): THREE.Group {
  const group = new THREE.Group()
  for (const [name, list] of Object.entries(parts) as [Paint, THREE.BufferGeometry[]][]) {
    const flat = list.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g })
    const mesh = new THREE.Mesh(mergeGeometries(flat), look[name])
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

function wheel(look: Record<Paint, THREE.Material>, disc: boolean): THREE.Group {
  const ring = (radius: number, thick: number, flat: number) => new THREE.TorusGeometry(radius, thick, 14, 56).scale(1, 1, flat).rotateY(Math.PI / 2)
  const spokes: THREE.BufferGeometry[] = []
  for (let k = 0; k < 5; k++) {
    for (const lean of [-0.16, 0.16]) {
      const g = tube([v(0, 0.03, 0), v(0, 0.1, lean * 0.12), v(0, 0.2, lean * 0.36)], 0.011)
      spokes.push(g.rotateX((k / 5) * Math.PI * 2))
    }
  }
  return assemble({
    rubber: [ring(WHEEL - 0.045, 0.045, 1.05)],
    dark: [ring(WHEEL - 0.088, 0.016, 2.2), axle(0, 0, 0, 0.045, 0.11), ...spokes],
    metal: [axle(0, 0, 0, 0.012, 0.2), ...(disc ? [axle(0.07, 0, 0, 0.1, 0.005)] : [])],
  }, look)
}

export function createMotor(color = 0xa3161b): Motor {
  const look = paints(color)
  const frame = assemble({
    body: [
      // Tameng depan.
      loft('y', [
        { at: 0.27, c: 0.38, rx: 0.13, r: 0.05 }, { at: 0.42, c: 0.41, rx: 0.19, r: 0.075 }, { at: 0.6, c: 0.43, rx: 0.2, r: 0.09 },
        { at: 0.77, c: 0.4, rx: 0.17, r: 0.085 }, { at: 0.88, c: 0.35, rx: 0.1, r: 0.05 },
      ]),
      // Badan belakang meruncing ke atas sampai buntut.
      loft('z', [
        { at: 0.02, c: 0.5, rx: 0.1, r: 0.15 }, { at: -0.12, c: 0.54, rx: 0.145, r: 0.17 }, { at: -0.35, c: 0.6, rx: 0.17, r: 0.13 },
        { at: -0.6, c: 0.68, rx: 0.155, r: 0.095 }, { at: -0.82, c: 0.75, rx: 0.1, r: 0.06 }, { at: -0.96, c: 0.79, rx: 0.045, r: 0.028 },
      ]),
    ],
    black: [
      // Dek kaki, bagian dalam tameng, dan kolong.
      loft('z', [{ at: 0.36, c: 0.28, rx: 0.13, r: 0.035, pow: 5 }, { at: 0.2, c: 0.27, rx: 0.17, r: 0.035, pow: 5 }, { at: -0.12, c: 0.28, rx: 0.17, r: 0.04, pow: 5 }]),
      loft('y', [{ at: 0.29, c: 0.33, rx: 0.12, r: 0.04 }, { at: 0.5, c: 0.35, rx: 0.17, r: 0.06 }, { at: 0.72, c: 0.33, rx: 0.15, r: 0.06 }, { at: 0.85, c: 0.32, rx: 0.08, r: 0.035 }]),
      loft('z', [{ at: 0.3, c: 0.22, rx: 0.08, r: 0.05 }, { at: 0, c: 0.23, rx: 0.11, r: 0.06 }, { at: -0.2, c: 0.3, rx: 0.1, r: 0.1 }]),
      // Spatbor belakang.
      loft('z', [{ at: -0.8, c: 0.66, rx: 0.06, r: 0.03 }, { at: -0.93, c: 0.56, rx: 0.07, r: 0.03 }, { at: -1.02, c: 0.42, rx: 0.07, r: 0.022 }]),
    ],
    seat: [loft('z', [
      { at: 0.0, c: 0.71, rx: 0.07, r: 0.03 }, { at: -0.1, c: 0.735, rx: 0.115, r: 0.05 }, { at: -0.32, c: 0.755, rx: 0.145, r: 0.055 },
      { at: -0.52, c: 0.8, rx: 0.14, r: 0.055 }, { at: -0.74, c: 0.835, rx: 0.105, r: 0.04 }, { at: -0.82, c: 0.84, rx: 0.06, r: 0.02 },
    ])],
    dark: [
      // Rumah CVT di kiri, mesin, dan standar.
      loft('z', [
        { at: -0.12, x: 0.12, c: 0.33, rx: 0.045, r: 0.07 }, { at: -0.24, x: 0.125, c: 0.33, rx: 0.06, r: 0.1 },
        { at: -0.5, x: 0.125, c: 0.31, rx: 0.055, r: 0.085 }, { at: -0.66, x: 0.12, c: 0.29, rx: 0.05, r: 0.095 }, { at: -0.76, x: 0.11, c: 0.29, rx: 0.03, r: 0.05 },
      ]),
      loft('z', [{ at: 0.02, c: 0.33, rx: 0.08, r: 0.08 }, { at: -0.3, c: 0.34, rx: 0.1, r: 0.11 }, { at: -0.42, c: 0.34, rx: 0.07, r: 0.08 }]),
      tube([v(0.1, 0.24, -0.15), v(0.16, 0.1, -0.2), v(0.21, 0.015, -0.24)], 0.011),
      // Behel.
      tube([v(0.1, 0.8, -0.62), v(0.13, 0.87, -0.76), v(0.07, 0.9, -0.93), v(-0.07, 0.9, -0.93), v(-0.13, 0.87, -0.76), v(-0.1, 0.8, -0.62)], 0.013),
      // Knalpot kanan.
      loft('z', [{ at: -0.3, x: -0.15, c: 0.25, rx: 0.02, r: 0.02 }, { at: -0.42, x: -0.16, c: 0.27, rx: 0.055, r: 0.06 }, { at: -0.8, x: -0.17, c: 0.35, rx: 0.058, r: 0.066 }, { at: -0.9, x: -0.17, c: 0.37, rx: 0.04, r: 0.045 }]),
    ],
    metal: [
      tube([v(-0.06, 0.28, 0), v(-0.12, 0.2, -0.12), v(-0.15, 0.24, -0.32)], 0.014),
      loft('z', [{ at: -0.48, x: -0.222, c: 0.3, rx: 0.006, r: 0.04 }, { at: -0.76, x: -0.232, c: 0.355, rx: 0.006, r: 0.042 }]),
      tube([v(0.11, 0.32, -0.68), v(0.12, 0.5, -0.64), v(0.11, 0.62, -0.6)], 0.026), tube([v(-0.11, 0.32, -0.64), v(-0.12, 0.5, -0.62), v(-0.11, 0.62, -0.6)], 0.02),
    ],
    lamp: [ball(0.075, 0.6, 0.505, 0.075, 0.045, 0.022), ball(-0.075, 0.6, 0.505, 0.075, 0.045, 0.022)],
    amber: [ball(0.14, 0.72, 0.445, 0.035, 0.018, 0.02), ball(-0.14, 0.72, 0.445, 0.035, 0.018, 0.02), ball(0.085, 0.745, -0.9, 0.025, 0.018, 0.035), ball(-0.085, 0.745, -0.9, 0.025, 0.018, 0.035)],
    red: [ball(0, 0.765, -0.945, 0.065, 0.028, 0.03)],
    plate: [new THREE.BoxGeometry(0.2, 0.1, 0.004).rotateX(0.35).translate(0, 0.6, -0.95)],
  }, look)

  // Bagian yang ikut berbelok, dalam koordinat sumbu kemudi.
  const front = new THREE.Vector3(0, WHEEL, FRONT).sub(HEAD).applyAxisAngle(v(1, 0, 0), RAKE)
  const fender = new THREE.TorusGeometry(WHEEL + 0.03, 0.055, 12, 40, 2.3).scale(1, 1, 1.15).rotateY(-Math.PI / 2).rotateX(-0.35 + RAKE).translate(front.x, front.y, front.z)
  const bar = 0.4
  const fork = assemble({
    body: [fender, loft('z', [{ at: 0.1, c: bar, rx: 0.06, r: 0.04 }, { at: 0.04, c: bar + 0.02, rx: 0.12, r: 0.06 }, { at: -0.06, c: bar + 0.02, rx: 0.13, r: 0.055 }, { at: -0.11, c: bar + 0.015, rx: 0.08, r: 0.03 }])],
    metal: [
      tube([v(0.095, front.y, front.z), v(0.095, front.y + 0.2, front.z * 0.7), v(0.08, 0, 0)], 0.019), tube([v(-0.095, front.y, front.z), v(-0.095, front.y + 0.2, front.z * 0.7), v(-0.08, 0, 0)], 0.019),
      tube([v(0, -0.05, 0), v(0, 0.2, 0), v(0, bar, 0)], 0.022), tube([v(-0.36, bar + 0.04, -0.1), v(-0.12, bar + 0.02, 0), v(0.12, bar + 0.02, 0), v(0.36, bar + 0.04, -0.1)], 0.011),
      tube([v(0.18, bar + 0.02, 0.03), v(0.34, bar + 0.03, 0.0)], 0.006), tube([v(-0.18, bar + 0.02, 0.03), v(-0.34, bar + 0.03, 0.0)], 0.006),
    ],
    black: [
      tube([v(0.24, bar + 0.032, -0.048), v(0.37, bar + 0.04, -0.103)], 0.018), tube([v(-0.24, bar + 0.032, -0.048), v(-0.37, bar + 0.04, -0.103)], 0.018),
      tube([v(0.16, bar + 0.05, 0), v(0.2, bar + 0.16, 0.01), v(0.27, bar + 0.22, 0)], 0.006), tube([v(-0.16, bar + 0.05, 0), v(-0.2, bar + 0.16, 0.01), v(-0.27, bar + 0.22, 0)], 0.006),
      ball(0.29, bar + 0.25, 0.005, 0.065, 0.042, 0.02), ball(-0.29, bar + 0.25, 0.005, 0.065, 0.042, 0.02),
      ball(0, bar + 0.065, -0.05, 0.075, 0.018, 0.045),
    ],
    lamp: [ball(0.29, bar + 0.25, -0.004, 0.056, 0.034, 0.016), ball(-0.29, bar + 0.25, -0.004, 0.056, 0.034, 0.016)],
  }, look)

  const object = new THREE.Group(), steering = new THREE.Group(), rake = new THREE.Group()
  object.rotation.order = 'YXZ'
  const frontWheel = wheel(look, true), rearWheel = wheel(look, false)
  frontWheel.position.copy(front)
  rearWheel.position.set(0, WHEEL, REAR)
  steering.add(fork, frontWheel)
  rake.position.copy(HEAD)
  rake.rotation.x = -RAKE
  rake.add(steering)
  object.add(frame, rake, rearWheel)

  const spot = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const o = new THREE.Object3D()
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const seat = spot(object, 0, 0.93, -0.22)
  const grip: Grip = {
    hands: [spot(steering, 0.29, bar + 0.055, -0.125), spot(steering, -0.29, bar + 0.055, -0.125)],
    feet: [spot(object, 0.11, 0.4, 0.12), spot(object, -0.11, 0.4, 0.12)],
  }
  const beam = new THREE.SpotLight(0xfff0d8, 0, 60, 0.62, 0.9, 1), aim = spot(object, 0, -0.4, 16)
  beam.position.set(0, 1, 0.75)
  beam.target = aim
  const load = new THREE.Group(), strap = new THREE.MeshStandardMaterial({ color: 0xb3262b, roughness: 0.6 })
  /** Tinggi satu kardus setelah diperkecil, dan alas tumpukannya. */
  const CRATE = 0.255, CRATE_SCALE = 0.75, RACK = 0.875
  let loaded = 0, time = 0
  const lens = look.lamp as THREE.MeshPhysicalMaterial, rear = look.red as THREE.MeshStandardMaterial
  lens.emissive.set(0xfff0d8)
  rear.emissive.set(0xff1408)
  lens.emissiveIntensity = rear.emissiveIntensity = 0
  return {
    object, seat, grip,
    headlight(night, on) {
      if (night) object.add(beam)
      else beam.removeFromParent()
      const lit = night && on
      beam.intensity = lit ? 38 : 0
      lens.emissiveIntensity = lit ? 3 : 0
      rear.emissiveIntensity = lit ? 1.2 : 0
    },
    cargo(boxes, crate, sway = 0) {
      if (boxes !== loaded) {
        loaded = boxes
        load.clear()
        for (let k = 0; k < boxes && crate; k++) {
          const box = crate.clone()
          box.scale.setScalar(CRATE_SCALE)
          box.position.set((k % 2) * 0.012, k * CRATE, 0)
          box.rotation.y = Math.PI / 2 + (k - 1) * 0.03
          load.add(box)
        }
        // Tali rafia melingkari tumpukan dari samping dan dari depan.
        const h = boxes * CRATE + 0.004, bands: [number, number, number, number, number, number][] = [[0.428, 0.004, 0.014, 0, h, 0], [0.004, h, 0.014, 0.212, h / 2, 0], [0.004, h, 0.014, -0.212, h / 2, 0]]
        for (const [w, tall, d, x, y, z] of boxes ? bands : []) {
          for (const s of [-0.07, 0.07]) {
            const band = new THREE.Mesh(new THREE.BoxGeometry(w, tall, d), strap)
            band.position.set(x, y, z + s)
            load.add(band)
          }
        }
        load.position.set(0, RACK, -0.72)
        if (boxes) object.add(load)
        else load.removeFromParent()
      }
      load.rotation.z = Math.sin(time * 13) * sway * 0.13
    },
    update(r, rawDt) {
      time += Math.min(rawDt, MAX_DT)
      const roll = (r.speed * Math.min(rawDt, MAX_DT)) / WHEEL
      object.position.set(r.pos[0], object.position.y, r.pos[1])
      object.rotation.set(0, r.heading, r.lean)
      steering.rotation.y = -r.steer * THREE.MathUtils.lerp(0.55, 0.06, Math.min(1, Math.abs(r.speed) / 8))
      frontWheel.rotation.x += roll
      rearWheel.rotation.x += roll
    },
  }
}
