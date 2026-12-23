import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { loadPbr } from './core/assets.ts'
import { createView } from './core/renderer.ts'
import type { MapData, P2 } from './map/types.ts'
import { Collider } from './player/collision.ts'
import { Hud } from './ui/hud.ts'
import { buildBuildings } from './world/buildings.ts'
import { addVariation, addWindows } from './world/facade.ts'
import { buildGround } from './world/ground.ts'
import { createLake } from './world/lake.ts'
import { buildPlants, scatter } from './world/plants.ts'
import { createSky, type TimeOfDay } from './world/sky.ts'

const DANAU_GALAU = 196663971
/** Pusat kampus [x, z], tempat pohon paling rapat. */
const CAMPUS_CENTER: P2 = [-100, -170]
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
  const [concrete, tiles, grass, asphalt, paving] = await Promise.all([
    loadPbr('concrete_wall_006', 3, 0xa8a49b), loadPbr('clay_roof_tiles_02', 2, 0x8d5a44),
    loadPbr('grass_ground', 3.5, 0x6d7a4a), loadPbr('asphalt_02', 4, 0x4a4a4c), loadPbr('concrete_pavers_02', 2, 0x9a958c),
  ])
  const wall = concrete.clone()
  wall.color.set(0xffffff)
  wall.vertexColors = true
  wall.normalScale.setScalar(0.6)
  addWindows(wall)
  grass.color.setRGB(0.72, 1.02, 0.42)
  addVariation(grass, 0.7)
  addVariation(asphalt, 0.45)
  addVariation(paving, 0.4)
  const trim = concrete.clone()
  trim.side = THREE.DoubleSide
  trim.color.setScalar(2)
  concrete.color.setScalar(1.5)

  const lakes = map.water.map((w) => createLake(w, w.id === DANAU_GALAU ? settings.reflection : 0, concrete))
  const setTime = async (t: TimeOfDay, seconds?: number) => {
    await sky.set(t, seconds)
    lakes.forEach((lake) => lake.setSun(t))
  }
  await setTime(params.get('waktu') === 'sore' ? 'sore' : 'siang', 0)

  const solids = map.buildings.map((b) => b.ring).concat(map.water.map((w) => w.ring))
  const collider = new Collider(solids)
  const narrow = new Collider([], map.roads.filter((r) => r.width <= 2).map((r) => r.line))
  const wide = new Collider([], map.roads.filter((r) => r.width > 2).map((r) => r.line))
  const onRoad = (p: P2, margin: number) => narrow.blocked(p, 1 + margin) || wide.blocked(p, 3 + margin)
  const treeBlocked = (p: P2) => collider.blocked(p, 3.2) || onRoad(p, 0.9)
  const [cx, cz] = CAMPUS_CENTER, area = (r: number): P2[] => [[cx - r, cz - r], [cx + r, cz - r], [cx + r, cz + r], [cx - r, cz + r]]
  const trees = [...scatter(area(330), 900, treeBlocked, 5), ...scatter(area(900), 900, treeBlocked, 6)]
  const plants = await buildPlants(trees, settings.grass, (p) => collider.blocked(p, 1.8) || onRoad(p, 0.15))

  const world = [
    buildGround(map, { grass, asphalt, paving }),
    buildBuildings(map.buildings, new Set(), { wall, roof: tiles, trim }),
    plants.group,
    ...lakes.map((l) => l.group),
  ]
  const registered = new Set<THREE.Material>()
  for (const group of world) {
    scene.add(group)
    group.traverse((o) => { 
      if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial) || registered.has(o.material)) return
      registered.add(o.material)
      view.register(o.material)
     })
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
    plants.update(camera.position)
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
