import * as THREE from 'three'
import type { P2 } from '../map/types.ts'
import type { Collider } from './collision.ts'
import { turnToward } from './movement.ts'

const HEIGHT = 1.5
const SENSITIVITY = 0.0023

/** Tinggi lantai dan plafon di suatu titik. */
export interface Room { height(p: P2): number; ceiling(p: P2): number }
const OUTDOORS: Room = { height: () => 0, ceiling: () => Infinity }

export class FollowCamera {
  yaw = 0
  pitch = 0.12
  private camera: THREE.PerspectiveCamera
  /** Jarak yang diinginkan; bisa lebih pendek bila terhalang. */
  reach = 3.2
  private distance = 3.2
  private lastLook = -Infinity

  constructor(camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement) {
    this.camera = camera
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas) return
      this.lastLook = performance.now()
      this.yaw -= e.movementX * SENSITIVITY
      this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * SENSITIVITY, -0.55, 1.1)
    })
  }

  /** Perlahan kembali ke belakang arah jalan bila mouse sedang tidak dipakai. */
  settle(heading: number, dt: number) {
    if (performance.now() - this.lastLook > 1200) this.yaw = turnToward(this.yaw, heading + Math.PI, dt * 2)
  }

  update(target: THREE.Vector3, dt: number, c: Collider, room = OUTDOORS) {
    const flat = Math.cos(this.pitch)
    const dx = Math.sin(this.yaw) * flat, dz = Math.cos(this.yaw) * flat, dy = Math.sin(this.pitch)
    const ty = target.y + HEIGHT
    let free = 0.4
    const clear = (d: number) => {
      const p: P2 = [target.x + dx * d, target.z + dz * d], y = ty + dy * d
      return !c.blocked(p, 0.2) && y > room.height(p) + 0.25 && y < room.ceiling(p) - 0.15
    }
    // Mundur sedikit demi sedikit sampai terhalang gedung, tanah, atau atap.
    while (free < this.reach && clear(free + 0.1)) free += 0.1
    // Memendek seketika agar tidak menembus tembok, memanjang perlahan.
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * Math.min(1, dt * 5)
    this.camera.position.set(target.x + dx * this.distance, ty + dy * this.distance, target.z + dz * this.distance)
    this.camera.lookAt(target.x, ty, target.z)
  }
}
