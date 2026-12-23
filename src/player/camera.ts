import * as THREE from 'three'
import type { Collider } from './collision.ts'
import { turnToward } from './movement.ts'

const HEIGHT = 1.5
const SENSITIVITY = 0.0023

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

  update(target: THREE.Vector3, dt: number, c: Collider) {
    const flat = Math.cos(this.pitch)
    const dx = Math.sin(this.yaw) * flat, dz = Math.cos(this.yaw) * flat, dy = Math.sin(this.pitch)
    const ty = target.y + HEIGHT
    let free = 0.4
    // Mundur sedikit demi sedikit sampai terhalang gedung atau tanah.
    while (free < this.reach && !c.blocked([target.x + dx * free, target.z + dz * free], 0.2) && ty + dy * free > 0.25) free += 0.1
    // Memendek seketika agar tidak menembus tembok, memanjang perlahan.
    this.distance = free < this.distance ? free : this.distance + (free - this.distance) * Math.min(1, dt * 5)
    this.camera.position.set(target.x + dx * this.distance, ty + dy * this.distance, target.z + dz * this.distance)
    this.camera.lookAt(target.x, ty, target.z)
  }
}
