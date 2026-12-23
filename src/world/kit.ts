import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { P2 } from '../map/types.ts'
import { addRoomLights } from './facade.ts'
import { band, oriented } from './shapes.ts'
import earcut from 'earcut'

export const WHITE = new THREE.Color(0xeeece6), RED = new THREE.Color(0xb3322b), GREY = new THREE.Color(0x9b9a96)
export const DARK_GLASS = 0x16222b

const glasses = new Map<number, THREE.Material>()
/** Satu material kaca per warna, dipakai bersama semua gedung. */
function glassMaterial(color: number): THREE.Material {
  const metalness = color === DARK_GLASS ? 0.35 : 0.75
  if (!glasses.has(color)) {
    const glass = new THREE.MeshStandardMaterial({ color, roughness: 0.09, metalness })
    addRoomLights(glass)
    glasses.set(color, glass)
  }
  return glasses.get(color)!
}

export interface Arc { from?: number; length?: number }

/** Kumpulan bagian gedung yang digabung per material. UV dalam meter supaya tekstur tidak meregang. */
export class Kit {
  private solid: THREE.BufferGeometry[] = []
  private panes = new Map<number, THREE.BufferGeometry[]>()
  private paint: THREE.Material

  /** `paint` adalah material dinding bersama; tanpa itu dipakai cat polos. */
  constructor(paint?: THREE.Material) {
    this.paint = paint ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
  }

  /** Balok berpusat di (x, y, z). `turn` memutar terhadap sumbu tegak. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, turn = 0): THREE.BufferGeometry {
    const g = new THREE.BoxGeometry(w, h, d)
    // Urutan sisi: +x -x +y -y +z -z.
    const uv = g.getAttribute('uv'), sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = sizes[Math.floor(i / 4)]
      uv.setXY(i, uv.getX(i) * u + x + z, uv.getY(i) * v + y)
    }
    return (turn ? g.rotateY(turn) : g).translate(x, y, z)
  }

  /** Dinding tabung dari y0 ke y1. Sudut 0 menghadap selatan, bertambah ke timur. */
  tube(x: number, z: number, radius: number, y0: number, y1: number, { from = 0, length = Math.PI * 2 }: Arc = {}, topRadius = radius): THREE.BufferGeometry {
    const g = new THREE.CylinderGeometry(topRadius, radius, y1 - y0, Math.max(6, Math.round((length / Math.PI) * 48)), 1, true, from, length)
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length * radius, uv.getY(i) * (y1 - y0) + y0)
    return g.translate(x, (y0 + y1) / 2, z)
  }

  /** Cincin mendatar; `down` untuk sisi bawah. */
  disc(x: number, z: number, inner: number, outer: number, y: number, { from = 0, length = Math.PI * 2 }: Arc = {}, down = false): THREE.BufferGeometry {
    const n = Math.max(6, Math.round((length / Math.PI) * 48)), position: number[] = [], uv: number[] = [], index: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = from + (i / n) * length
      for (const r of [inner, outer]) { position.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r); uv.push(Math.sin(a) * r, Math.cos(a) * r) }
      if (!i) continue
      const k = i * 2
      if (down) index.push(k - 2, k, k - 1, k - 1, k, k + 1)
      else index.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
    return surface(position, uv, index)
  }

  /** Pelat melingkar tebal: sisi luar, atas, dan bawah. */
  slab(x: number, z: number, inner: number, outer: number, y0: number, y1: number, arc: Arc = {}): THREE.BufferGeometry {
    return mergeGeometries([this.tube(x, z, outer, y0, y1, arc), this.disc(x, z, inner, outer, y1, arc), this.disc(x, z, inner, outer, y0, arc, true)])
  }

  /** Dinding tegak mengikuti denah. */
  walls(ring: P2[], y0: number, y1: number): THREE.BufferGeometry {
    const r = oriented(ring), position: number[] = [], uv: number[] = [], index: number[] = []
    let along = 0
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], end = along + Math.hypot(b[0] - a[0], b[1] - a[1]), k = position.length / 3
      position.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1])
      uv.push(along, y0, end, y0, end, y1, along, y1)
      index.push(k, k + 2, k + 1, k, k + 3, k + 2)
      along = end
    })
    return surface(position, uv, index)
  }

  /** Bidang datar seluas denah; `down` untuk plafon. */
  flat(ring: P2[], y: number, down = false): THREE.BufferGeometry {
    const index = earcut(ring.flat())
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [ring[index[i]], ring[index[i + 1]], ring[index[i + 2]]]
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0
      if (up === down) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    }
    return surface(ring.flatMap(([x, z]) => [x, y, z]), ring.flat(), index)
  }

  /** Lis menonjol di antara denah `inner` dan `outer`, setinggi y0 sampai y1. */
  ledge(inner: P2[], outer: P2[], y0: number, y1: number): THREE.BufferGeometry {
    const a = oriented(inner), b = oriented(outer)
    return mergeGeometries([band(a, y0, b, y0), this.walls(b, y0, y1), band(b, y1, a, y1)])
  }

  /** Batang bulat dari titik ke titik. */
  bar(from: THREE.Vector3, to: THREE.Vector3, radius: number, sides = 6): THREE.BufferGeometry {
    const length = from.distanceTo(to), g = new THREE.CylinderGeometry(radius, radius, length, sides, 1)
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())
    return g.applyQuaternion(turn).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
  }

  /** Melengkapi atribut yang dibaca material dinding: warna cat, dan tanda tanpa jendela otomatis. */
  painted(g: THREE.BufferGeometry, color: THREE.Color) {
    const n = g.getAttribute('position').count, colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.setAttribute('wall', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1))
    this.solid.push(g)
  }

  glass(g: THREE.BufferGeometry, color = DARK_GLASS) {
    this.panes.set(color, [...(this.panes.get(color) ?? []), g])
  }

  build(): THREE.Group {
    const group = new THREE.Group()
    const add = (parts: THREE.BufferGeometry[], material: THREE.Material) => {
      if (!parts.length) return
      const mesh = new THREE.Mesh(mergeGeometries(parts), material)
      parts.forEach((g) => g.dispose())
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    add(this.solid, this.paint)
    for (const [color, parts] of this.panes) add(parts, glassMaterial(color))
    return group
  }
}

export function surface(position: number[], uv: number[], index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Papan tulisan menghadap selatan (z positif). Null di luar browser. */
export function sign(text: string, width: number, height: number, colors: { board: string; ink: string }): THREE.Mesh | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.height = 128
  canvas.width = Math.min(2048, Math.round((128 * width) / height))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = colors.board
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = colors.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = 86
  do ctx.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`
  while (ctx.measureText(text).width > canvas.width * 0.92 && (size -= 4) > 20)
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }))
}
