import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { createView } from './core/renderer.ts'
import type { MapData } from './map/types.ts'
import { Hud } from './ui/hud.ts'
import { buildBuildings } from './world/buildings.ts'
import { buildGround } from './world/ground.ts'
import { createLake } from './world/lake.ts'
import { createSky, type TimeOfDay } from './world/sky.ts'

const DANAU_GALAU = 196663971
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
  const lakes = map.water.map((w) => createLake(w, w.id === DANAU_GALAU ? settings.reflection : 0))
  const setTime = async (t: TimeOfDay, seconds?: number) => {
    await sky.set(t, seconds)
    lakes.forEach((lake) => lake.setSun(t))
  }
  await setTime(params.get('waktu') === 'sore' ? 'sore' : 'siang', 0)

  const world = [buildGround(map), buildBuildings(map.buildings, new Set()), ...lakes.map((l) => l.group)]
  for (const group of world) {
    scene.add(group)
    group.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) view.register(o.material) })
  }

  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  const [x, z] = params.get('titik')?.split(',').map(Number) ?? [spot[1], spot[2]]
  camera.position.set(x, 1.7, z)
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  let bench = params.has('bench') ? new Bench() : null
  if (bench) view.autoScale = false

  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (bench?.update(camera, dt)) bench = null
    lakes.forEach((lake) => lake.update(dt))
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
