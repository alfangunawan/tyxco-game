import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { loadPbr } from './core/assets.ts'
import { createView } from './core/renderer.ts'
import { TOKONG_NANAS } from './map/corrections.ts'
import type { MapData, P2 } from './map/types.ts'
import { FollowCamera } from './player/camera.ts'
import { loadCharacter } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { Input } from './player/input.ts'
import { RADIUS, step, type Mover } from './player/movement.ts'
import { Hud } from './ui/hud.ts'
import { buildBuildings } from './world/buildings.ts'
import { addVariation, addWindows } from './world/facade.ts'
import { buildGround } from './world/ground.ts'
import { createLake } from './world/lake.ts'
import { buildPlants, scatter } from './world/plants.ts'
import { createSky, type TimeOfDay } from './world/sky.ts'
import { canopySolids, createTokongNanas } from './world/tokongNanas.ts'

const DANAU_GALAU = 196663971
/** Pusat kampus [x, z], tempat pohon paling rapat. */
const CAMPUS_CENTER: P2 = [-100, -170]
/** Tepi selatan Danau Galau, menghadap air. */
const START: P2 = [38, -186]
const params = new URLSearchParams(location.search)
const hud = new Hud(document.querySelector<HTMLElement>('#ui')!)

function webgl2Available(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null
}

async function start() {
  const response = await fetch('/map.json')
  if (!response.ok) throw new Error(`map.json: ${response.status}`)
  const map = (await response.json()) as MapData

  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const settings = settingsFor(savedQuality(params.get('grafis')))
  const view = createView(canvas, settings)
  const { scene, camera } = view
  const sky = createSky(view)
  const [concrete, tiles, grass, asphalt, paving] = await Promise.all([
    loadPbr('concrete_wall_006', 3, 0xa8a49b), loadPbr('clay_roof_tiles_02', 2, 0x8d5a44),
    loadPbr('grass_ground', 3.5, 0x6d7a4a), loadPbr('asphalt_02', 4, 0x4a4a4c), loadPbr('concrete_pavers_02', 2, 0x9a958c),
  ])
  const wall = concrete.clone()
  wall.color.set(0xffffff)
  wall.aoMap = null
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

  const tower = map.buildings.find((b) => b.id === TOKONG_NANAS)
  const solids = [...map.buildings, ...map.water].map((b) => b.ring).concat(tower ? canopySolids(tower) : [])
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
    buildBuildings(map.buildings, new Set([TOKONG_NANAS]), { wall, roof: tiles, trim }),
    ...(tower ? [createTokongNanas(tower, wall)] : []),
    plants.group,
    ...lakes.map((l) => l.group),
  ]
  const registered = new Set<THREE.Material>()
  const addToWorld = (object: THREE.Object3D) => {
    object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      for (const m of [o.material].flat()) {
        if (!(m instanceof THREE.MeshStandardMaterial) || registered.has(m)) continue
        registered.add(m)
        view.register(m)
      }
    })
    scene.add(object)
  }
  world.forEach(addToWorld)

  // Mode foto dan bench memakai kamera bebas tanpa pemain.
  const photo = ['titik', 'lokasi', 'bench'].some((key) => params.has(key))
  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  const [x, z] = params.get('titik')?.split(',').map(Number) ?? [spot[1], spot[2]]
  camera.position.set(x, 1.7, z)
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  const trunks = trees.map(([tx, tz]): P2[] => [[tx - 0.3, tz - 0.3], [tx + 0.3, tz - 0.3], [tx + 0.3, tz + 0.3], [tx - 0.3, tz + 0.3]])
  const walls = new Collider([...solids, ...trunks])
  const player = await loadCharacter('pemain')
  const input = new Input(window)
  const follow = new FollowCamera(camera, canvas)
  let mover: Mover = { pos: walls.nearestFree(START, RADIUS), heading: Math.PI, speed: 0 }
  if (!photo) {
    addToWorld(player.object)
    canvas.addEventListener('click', () => canvas.requestPointerLock())
  }

  let bench = params.has('bench') ? new Bench() : null
  if (bench) view.autoScale = false

  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (bench?.update(camera, dt)) bench = null
    if (!photo) {
      mover = step(mover, input.state(), follow.yaw, dt, walls)
      player.object.position.set(mover.pos[0], 0, mover.pos[1])
      player.object.rotation.y = mover.heading
      player.play(mover.speed < 0.15 ? 'idle' : mover.speed < 2.6 ? 'walk' : 'run')
      player.update(dt, mover.speed)
      follow.update(player.object.position, dt, collider)
    }
    plants.update(camera.position)
    lakes.forEach((lake) => lake.update(dt))
    view.render(dt)
    document.body.dataset.ready = '1'
  })
  if (import.meta.env.DEV) {
    Object.assign(window, {
      __test: {
        teleport: (px: number, pz: number) => { mover = { ...mover, pos: [px, pz], speed: 0 } },
        look: (yaw: number, pitch = 0.12) => { follow.yaw = yaw; follow.pitch = pitch },
        player: () => mover,
      },
    })
  }
}

if (!webgl2Available()) {
  hud.fail('Browser ini belum bisa menjalankan game. Coba buka di Chrome terbaru.')
} else {
  start().catch((error) => {
    console.error(error)
    hud.fail('Dunia gagal dimuat. Coba muat ulang halaman ini.')
  })
}
