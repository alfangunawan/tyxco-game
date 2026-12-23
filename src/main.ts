import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { createView } from './core/renderer.ts'
import type { MapData } from './map/types.ts'
import { Hud } from './ui/hud.ts'
import { buildBuildings } from './world/buildings.ts'
import { buildGround } from './world/ground.ts'
import { createSky } from './world/sky.ts'

const params = new URLSearchParams(location.search)
const hud = new Hud(document.querySelector<HTMLElement>('#ui')!)

function webgl2Available(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null
}

async function start() {
  const response = await fetch('/map.json')
  if (!response.ok) throw new Error(`map.json: ${response.status}`)
  const map = (await response.json()) as MapData

  const settings = settingsFor(savedQuality(params.get('grafis')))
  const view = createView(document.querySelector<HTMLCanvasElement>('#game')!, settings)
  const { scene, camera } = view
  const sky = createSky(view)
  await sky.set(params.get('waktu') === 'sore' ? 'sore' : 'siang', 0)

  const world = [buildGround(map), buildBuildings(map.buildings, new Set())]
  for (const group of world) {
    scene.add(group)
    group.traverse((o) => { if (o instanceof THREE.Mesh) view.register(o.material) })
  }

  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  camera.position.set(spot[1], 1.7, spot[2])
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  let bench = params.has('bench') ? new Bench() : null
  if (bench) view.autoScale = false

  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (bench?.update(camera, dt)) bench = null
    view.render(dt)
    document.body.dataset.ready = '1'
  })
}

if (!webgl2Available()) {
  hud.fail('Browser ini belum bisa menjalankan game. Coba buka di Chrome terbaru.')
} else {
  start().catch((error) => {
    console.error(error)
    hud.fail('Dunia gagal dimuat. Coba muat ulang halaman ini.')
  })
}
