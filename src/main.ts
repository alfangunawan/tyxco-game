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
import { nearestRoadPoint, RADIUS, step, turnToward, type Mover } from './player/movement.ts'
import { ario as arioScript, arioLagi } from './story/ario.ts'
import { Dialogue } from './story/dialogue.ts'
import { Hud } from './ui/hud.ts'
import { PauseMenu, StartScreen } from './ui/menu.ts'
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
const ARIO: P2 = [32, -193]
const TALK_DISTANCE = 2.5
const WAVE_DISTANCE = 14
const STILL = { x: 0, z: 0, run: false }
const params = new URLSearchParams(location.search)
const ui = document.querySelector<HTMLElement>('#ui')!
const hud = new Hud(ui)
/** Mode foto dan bench memakai kamera bebas tanpa pemain dan tanpa layar awal. */
const photo = ['titik', 'lokasi', 'bench'].some((key) => params.has(key))

function webgl2Available(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null
}

async function start() {
  const startScreen = photo ? null : new StartScreen(ui)
  const response = await fetch('/map.json')
  if (!response.ok) throw new Error(`map.json: ${response.status}`)
  const map = (await response.json()) as MapData

  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const quality = savedQuality(params.get('grafis'))
  const settings = settingsFor(quality)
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
  // Tanpa tekstur, warna pengganti dipakai apa adanya.
  if (grass.map) grass.color.setRGB(0.72, 1.02, 0.42)
  addVariation(grass, 0.7)
  addVariation(asphalt, 0.45)
  addVariation(paving, 0.4)
  const trim = concrete.clone()
  trim.side = THREE.DoubleSide
  if (concrete.map) {
    trim.color.setScalar(2)
    concrete.color.setScalar(1.5)
  }

  const lakes = map.water.map((w) => createLake(w, w.id === DANAU_GALAU ? settings.reflection : 0, concrete))
  let time: TimeOfDay = 'siang'
  const setTime = async (t: TimeOfDay, seconds?: number) => {
    await sky.set(t, seconds, () => lakes.forEach((lake) => lake.setSun(t)))
    time = t
  }
  await setTime(params.get('waktu') === 'sore' ? 'sore' : 'siang', 0)

  const tower = map.buildings.find((b) => b.id === TOKONG_NANAS)
  const solids = map.buildings.map((b) => b.ring).concat(tower ? canopySolids(tower) : [])
  const waters = map.water.map((w) => w.ring)
  const collider = new Collider([...solids, ...waters])
  const buildings = new Collider(solids)
  const narrow = new Collider([], map.roads.filter((r) => r.width <= 2).map((r) => r.line))
  const wide = new Collider([], map.roads.filter((r) => r.width > 2).map((r) => r.line))
  const onRoad = (p: P2, margin: number) => narrow.blocked(p, 1 + margin) || wide.blocked(p, 3 + margin)
  const meeting = (p: P2) => [START, ARIO].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6)
  const treeBlocked = (p: P2) => meeting(p) || collider.blocked(p, 3.2) || onRoad(p, 0.9)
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

  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  const [x, z] = params.get('titik')?.split(',').map(Number) ?? [spot[1], spot[2]]
  camera.position.set(x, 1.7, z)
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  const post = ([px, pz]: P2, r: number): P2[] => [[px - r, pz - r], [px + r, pz - r], [px + r, pz + r], [px - r, pz + r]]
  const arioAt = collider.nearestFree(ARIO, 0.8)
  const walls = new Collider(
    [...solids, ...trees.map((t) => post(t, 0.3)), post(arioAt, 0.25)], [],
    { rings: waters, bridges: map.roads },
  )
  const input = new Input(window)
  const follow = new FollowCamera(camera, canvas)
  let mover: Mover = { pos: walls.nearestFree(START, RADIUS), heading: Math.PI, speed: 0 }
  let playing = false, met = false, name = '', menuShownAt = 0
  let talk: Dialogue | null = null
  const [player, friend] = photo ? [] : await Promise.all([loadCharacter('pemain'), loadCharacter('ario')])
  const menu = new PauseMenu(ui, quality, () => {
    mover = { ...mover, pos: walls.nearestFree(nearestRoadPoint(mover.pos, map.roads), RADIUS), speed: 0 }
  })

  // Browser boleh menolak mengunci kursor, misalnya sesaat setelah Esc; klik berikutnya mencoba lagi.
  const lock = () => { Promise.resolve(canvas.requestPointerLock()).catch(() => hud.askClick(true)) }
  const arioDistance = () => Math.hypot(mover.pos[0] - arioAt[0], mover.pos[1] - arioAt[1])
  const canTalk = () => playing && !talk && !menu.open && arioDistance() < TALK_DISTANCE
  const showMenu = () => { menuShownAt = performance.now(); menu.show(!talk); hud.askClick(false); document.exitPointerLock() }
  const refresh = () => {
    hud.showLine(talk?.current ?? null)
    if (talk && !talk.current) { talk = null; lock() }
  }
  const advance = () => { if (!menu.open) { talk?.advance(); refresh() } }
  const choose = (i: number) => { if (talk && !menu.open) { talk.choose(i); refresh() } }

  if (player && friend) {
    addToWorld(player.object)
    addToWorld(friend.object)
    friend.object.position.set(arioAt[0], 0, arioAt[1])
    canvas.addEventListener('click', () => { if (playing && !talk && !menu.open) lock() })
    // Saat kursor terkunci, Esc hanya melepas kunci dan tidak sampai ke halaman.
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) hud.askClick(false)
      if (!document.pointerLockElement && playing && !talk && !menu.open) showMenu()
    })
    menu.onClose = () => { if (!talk) lock() }
    hud.onAdvance = advance
    hud.onChoice = input.onChoice = choose
    input.onMenu = () => {
      if (!playing) return
      if (!menu.open) showMenu()
      else if (performance.now() - menuShownAt > 300) menu.close()
    }
    input.onInteract = () => {
      if (talk) return advance()
      if (!canTalk()) return
      talk = new Dialogue(met ? arioLagi : arioScript, 'mulai', { nama: name })
      talk.onEvent = (e) => { met = true; void setTime(e) }
      if (!met) void sky.preload('sore')
      document.exitPointerLock()
      refresh()
    }
    void startScreen!.started.then((chosen) => { name = chosen; playing = true; lock() })
  }

  let bench = params.has('bench') ? new Bench() : null
  if (bench) view.autoScale = false

  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (bench?.update(camera, dt)) bench = null
    if (player && friend) {
      mover = step(mover, playing && !talk && !menu.open ? input.state() : STILL, follow.yaw, dt, walls)
      const toPlayer = Math.atan2(mover.pos[0] - arioAt[0], mover.pos[1] - arioAt[1])
      if (talk) mover.heading = turnToward(mover.heading, toPlayer + Math.PI, dt * 6)
      player.object.position.set(mover.pos[0], 0, mover.pos[1])
      player.object.rotation.y = mover.heading
      player.play(mover.speed < 0.15 ? 'idle' : mover.speed < 2.6 ? 'walk' : 'run')
      player.update(dt, mover.speed)
      friend.object.rotation.y = turnToward(friend.object.rotation.y, toPlayer, dt * 4)
      friend.play(talk ? 'talk' : !met && arioDistance() < WAVE_DISTANCE ? 'wave' : 'idle')
      friend.update(dt)
      hud.showHint(canTalk())
      follow.update(player.object.position, dt, buildings)
    }
    plants.update(camera.position)
    lakes.forEach((lake) => lake.update(dt))
    view.render(dt)
    if (document.body.dataset.ready !== '1') {
      document.body.dataset.ready = '1'
      startScreen?.ready()
    }
  })
  if (import.meta.env.DEV) {
    Object.assign(window, {
      __test: {
        teleport: (px: number, pz: number) => { mover = { ...mover, pos: [px, pz], speed: 0 } },
        look: (yaw: number, pitch = 0.12) => { follow.yaw = yaw; follow.pitch = pitch },
        player: () => mover,
        nearArio: () => { mover = { ...mover, pos: walls.nearestFree([arioAt[0] + 1.2, arioAt[1] + 1.2], RADIUS), speed: 0 } },
        stuck: () => walls.blocked(mover.pos, RADIUS - 0.01),
        time: () => time,
        name: () => name,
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
