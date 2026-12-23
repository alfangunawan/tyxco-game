import * as THREE from 'three'
import type { P2 } from '../map/types.ts'

function signedArea(ring: P2[]): number {
  return ring.reduce((sum, [x, z], i) => {
    const [nx, nz] = ring[(i + 1) % ring.length]
    return sum + x * nz - nx * z
  }, 0) / 2
}

/** Cincin dengan arah putar seragam, sehingga sisi luar selalu (dz, -dx). */
export const oriented = (ring: P2[]): P2[] => (signedArea(ring) > 0 ? ring : [...ring].reverse())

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
export function band(inner: P2[], y1: number, outer: P2[], y2: number): THREE.BufferGeometry {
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
