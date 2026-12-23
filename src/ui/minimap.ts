import { centerOf, publicName } from '../map/names.ts'
import { WORLD } from '../map/places.ts'
import type { MapData, P2 } from '../map/types.ts'

export interface MapView { center: P2; metersPerPixel: number; size: [number, number] }
export interface Label { text: string; pos: P2 }

/** Utara di atas: z mengecil ke atas layar. */
export const toPixel = (p: P2, view: MapView): [number, number] => [
  view.size[0] / 2 + (p[0] - view.center[0]) / view.metersPerPixel,
  view.size[1] / 2 + (p[1] - view.center[1]) / view.metersPerPixel,
]

/** Tempat yang selalu punya label. */
export const FIRST = ['Tanjakan', 'Warteg Danis', 'Danau Galau', 'Gedung Tokong Nanas', 'TULT', 'Rektorat', 'Convention Hall', 'Asrama Putra', 'Asrama Putri']

/** Label peta, yang terpenting lebih dulu. Bangunan bernama sama digabung di titik tengahnya. */
export function labelsFor(map: MapData): Label[] {
  const groups = new Map<string, P2[]>()
  const add = (text: string, pos: P2) => groups.set(text, [...(groups.get(text) ?? []), pos])
  for (const b of map.buildings) {
    const name = publicName(b)
    if (name) add(name.replace(/^(Asrama Put(?:ra|ri)) .*/, '$1'), centerOf(b.ring))
  }
  for (const w of map.water) if (w.name?.startsWith('Danau Galau')) add('Danau Galau', centerOf(w.ring))
  const rank = (text: string) => (FIRST.includes(text) ? FIRST.indexOf(text) : FIRST.length)
  return [...groups]
    .map(([text, all]) => ({ text, pos: [0, 1].map((i) => all.reduce((sum, p) => sum + p[i], 0) / all.length) as P2 }))
    .sort((a, b) => rank(a.text) - rank(b.text))
}

/** Piksel per meter pada gambar dunia yang disimpan. */
const DETAIL = 1.2
const MINI_SIZE = 180
const MINI_METERS = 300
const BIG_CENTER: P2 = [-60, -70]
const BIG_METERS = 1420
export const BIG_VIEW = (width: number, height: number): MapView => ({ center: BIG_CENTER, metersPerPixel: BIG_METERS / height, size: [width, height] })

interface Placed { text: string; x: number; y: number; half: number; size: number }

/** Label yang bertumpuk digeser ke atas atau bawah; bila tetap tidak muat, dilewati. */
export function placeLabels(labels: Label[], view: MapView, measure: (text: string, size: number) => number): Placed[] {
  const placed: Placed[] = []
  for (const { text, pos } of labels) {
    const main = FIRST.includes(text), size = main ? 15 : 12
    const [x, y] = toPixel(pos, view), half = measure(text, size) / 2 + 5
    for (const shift of main ? [0, -1.5, 1.5, -3, 3] : [0]) {
      const at = { text, x, y: y + shift * size, half, size }
      if (placed.some((p) => Math.abs(p.x - at.x) < p.half + half && Math.abs(p.y - at.y) < (p.size + size) * 0.7)) continue
      placed.push(at)
      break
    }
  }
  return placed
}
const COLORS = { land: '#26362f', building: '#8d958c', story: '#f2c14e', water: '#3d7c96', path: '#5d6a62', road: '#c9c6b8' }

function drawWorld(map: MapData): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = (WORLD.maxX - WORLD.minX) * DETAIL
  canvas.height = (WORLD.maxZ - WORLD.minZ) * DETAIL
  const g = canvas.getContext('2d')!
  g.fillStyle = COLORS.land
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.scale(DETAIL, DETAIL)
  g.translate(-WORLD.minX, -WORLD.minZ)
  g.lineCap = g.lineJoin = 'round'
  const trace = (points: P2[]) => { g.beginPath(); points.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))) }
  for (const w of map.water) { trace(w.ring); g.fillStyle = COLORS.water; g.fill() }
  for (const r of [...map.roads].sort((a, b) => a.width - b.width)) {
    trace(r.line)
    g.strokeStyle = r.width > 2 ? COLORS.road : COLORS.path
    g.lineWidth = Math.max(1.6, r.width)
    g.stroke()
  }
  for (const b of map.buildings) { trace(b.ring); g.fillStyle = publicName(b) ? '#d8d4c4' : COLORS.building; g.fill() }
  return canvas
}

/** Titik yang jauh menempel di tepi supaya arahnya tetap terlihat. */
function dot(g: CanvasRenderingContext2D, p: P2, view: MapView, radius: number, color: string) {
  const [x, y] = toPixel(p, view), [w, h] = view.size, edge = radius + 3
  g.beginPath()
  g.arc(Math.min(w - edge, Math.max(edge, x)), Math.min(h - edge, Math.max(edge, y)), radius, 0, Math.PI * 2)
  g.fillStyle = color
  g.fill()
  g.lineWidth = 1.5
  g.strokeStyle = '#fff'
  g.stroke()
}

export class Minimap {
  big = false
  private goal: P2 | null = null
  private path: P2[] = []
  private world: HTMLCanvasElement
  private labels: Label[]
  private mini = document.createElement('canvas')
  private large = document.createElement('canvas')
  private screen = document.createElement('div')

  constructor(root: HTMLElement, map: MapData) {
    this.world = drawWorld(map)
    this.labels = labelsFor(map)
    this.mini.className = 'peta'
    this.large.className = 'peta-besar'
    this.screen.className = 'layar-peta'
    this.screen.hidden = this.mini.hidden = true
    for (const [canvas, label] of [[this.mini, 'Peta sekitar'], [this.large, `Peta besar: ${this.labels.map((l) => l.text).join(', ')}`]] as const) {
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', label)
    }
    const help = document.createElement('div')
    help.className = 'petunjuk-peta'
    help.textContent = 'M atau Esc - Tutup peta'
    this.screen.append(this.large, help)
    root.append(this.mini, this.screen)
  }

  toggleBig() {
    this.big = !this.big
    this.screen.hidden = !this.big
  }

  /** Penanda tujuan dan garis rute menuju ke sana. */
  showGoal(goal: P2 | null, path: P2[] = []) {
    this.goal = goal
    this.path = path
  }

  /** `motor` null selama belum bisa dipakai. */
  update(pos: P2, heading: number, motor: P2 | null) {
    this.mini.hidden = this.big
    if (this.big) {
      const view = BIG_VIEW(window.innerWidth, window.innerHeight), [x, y] = toPixel(pos, view)
      const seen = x > 20 && y > 20 && x < view.size[0] - 20 && y < view.size[1] - 20
      this.draw(this.large, seen ? view : { ...view, center: pos }, pos, heading, motor)
    } else {
      this.draw(this.mini, { center: pos, metersPerPixel: MINI_METERS / MINI_SIZE, size: [MINI_SIZE, MINI_SIZE] }, pos, heading, motor)
    }
  }

  private draw(canvas: HTMLCanvasElement, view: MapView, pos: P2, heading: number, motor: P2 | null) {
    const ratio = Math.min(2, window.devicePixelRatio), [w, h] = view.size
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
    }
    const g = canvas.getContext('2d')!
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.fillStyle = COLORS.land
    g.fillRect(0, 0, w, h)
    const [x, y] = toPixel([WORLD.minX, WORLD.minZ], view)
    g.drawImage(this.world, x, y, (WORLD.maxX - WORLD.minX) / view.metersPerPixel, (WORLD.maxZ - WORLD.minZ) / view.metersPerPixel)
    this.drawRoute(g, view)
    if (this.big) this.drawLabels(g, view)

    if (motor) dot(g, motor, view, 5, '#d8362c')
    if (this.goal) dot(g, this.goal, view, 7, COLORS.story)

    g.save()
    g.translate(...toPixel(pos, view))
    g.rotate(Math.PI - heading)
    g.beginPath()
    g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8)
    g.closePath()
    g.fillStyle = '#fff'
    g.strokeStyle = '#0e1210'
    g.fill()
    g.stroke()
    g.restore()
  }

  private drawRoute(g: CanvasRenderingContext2D, view: MapView) {
    if (!this.goal || !this.path.length) return
    g.beginPath()
    this.path.forEach((p, i) => (i ? g.lineTo(...toPixel(p, view)) : g.moveTo(...toPixel(p, view))))
    g.lineCap = g.lineJoin = 'round'
    g.lineWidth = 4
    g.strokeStyle = COLORS.story
    g.stroke()
  }

  private drawLabels(g: CanvasRenderingContext2D, view: MapView) {
    const font = (size: number) => `${size > 12 ? 700 : 500} ${size}px system-ui, sans-serif`
    const measure = (text: string, size: number) => { g.font = font(size); return g.measureText(text).width }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineWidth = 4
    g.strokeStyle = 'rgb(14 18 16 / 0.85)'
    for (const { text, x, y, size } of placeLabels(this.labels, view, measure)) {
      g.font = font(size)
      g.strokeText(text, x, y)
      g.fillStyle = size > 12 ? COLORS.story : '#f4f1e8'
      g.fillText(text, x, y)
    }
  }
}
