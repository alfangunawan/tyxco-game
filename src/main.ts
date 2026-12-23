import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { loadModel, loadPbr } from './core/assets.ts'
import { createView } from './core/renderer.ts'
import { PLACES } from './map/places.ts'
import type { MapData, P2 } from './map/types.ts'
import { FollowCamera } from './player/camera.ts'
import { loadCharacter } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { Input } from './player/input.ts'
import { nearestRoadPoint, RADIUS, step, turnToward, type Mover } from './player/movement.ts'
import { dismount, MAX_SPEED, ride, type Rider } from './player/riding.ts'
import { ario as arioScript, arioLagi } from './story/ario.ts'
import { Dialogue } from './story/dialogue.ts'
import { Hud } from './ui/hud.ts'
import { PauseMenu, StartScreen } from './ui/menu.ts'
import { Minimap } from './ui/minimap.ts'
import { buildBuildings } from './world/buildings.ts'
import { addVariation, addWindows } from './world/facade.ts'
import { buildGround } from './world/ground.ts'
import { createLake } from './world/lake.ts'
import { LANDMARKS } from './world/landmarks.ts'
import { createMotor } from './world/motor.ts'
import { buildPlants, NOT_REFLECTED, scatter, type Plants } from './world/plants.ts'
import { buildingSigns, createLamps, createSigns, lampSpots } from './world/street.ts'
import { createSukabirus } from './world/sukabirus.ts'
import { createTanjakan, createWartegDanis } from './world/warung.ts'
import { createSky, type TimeOfDay } from './world/sky.ts'

const DANAU_GALAU = 196663971
/** Pusat kampus [x, z], tempat pohon paling rapat. */
const CAMPUS_CENTER: P2 = [-100, -170]
/** Tepi selatan Danau Galau, menghadap air. */
const START: P2 = [38, -186]
const ARIO: P2 = [32, -193]
const TALK_DISTANCE = 2.5
const MOUNT_DISTANCE = 2
/** Turun hanya boleh saat hampir berhenti (m/s). */
const DISMOUNT_SPEED = 1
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
  camera.layers.enable(NOT_REFLECTED)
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

  let plants: Plants | null = null
  const lakes = map.water.map((w) => createLake(w, w.id === DANAU_GALAU ? settings.reflection : 0, concrete, (on) => plants?.simplify(on)))
  let time: TimeOfDay = 'siang'
  const setTime = async (t: TimeOfDay, seconds?: number) => {
    await sky.set(t, seconds, () => lakes.forEach((lake) => lake.setSun(t)))
    time = t
  }
  await setTime(params.get('waktu') === 'sore' ? 'sore' : 'siang', 0)

  // Tekstur warung baru dipasang saat didekati; sebelum itu cat polos.
  const plaster = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
  const tin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 })
  const floor = new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.5 })
  const paint = { wall: plaster, tin, floor, tiles }
  const place = (id: number) => map.buildings.find((b) => b.id === id)!
  const shops = [createTanjakan(place(PLACES.tanjakan), paint), createWartegDanis(place(PLACES.wartegDanis), paint)]
  const shopIds = new Set<number>([PLACES.tanjakan, PLACES.wartegDanis])
  /** Lantai dan plafon warung; di luar warung tanahnya datar. */
  const ground = {
    height: (p: P2) => Math.max(...shops.map((s) => s.height(p))),
    ceiling: (p: P2) => Math.min(...shops.map((s) => s.ceiling(p))),
  }

  const solids = map.buildings.filter((b) => !shopIds.has(b.id)).flatMap((b) => LANDMARKS.get(b.id)?.solids?.(b) ?? [b.ring])
  const waters = map.water.map((w) => w.ring)
  // Pohon dan rumput tetap di luar seluruh denah, termasuk di bawah kanopi.
  const collider = new Collider([...map.buildings.map((b) => b.ring), ...solids, ...waters, ...shops.map((s) => s.plot)])
  const buildings = new Collider([...solids, ...shops.flatMap((s) => s.walls)])
  const narrow = new Collider([], map.roads.filter((r) => r.width <= 2).map((r) => r.line))
  const wide = new Collider([], map.roads.filter((r) => r.width > 2).map((r) => r.line))
  const onRoad = (p: P2, margin: number) => narrow.blocked(p, 1 + margin) || wide.blocked(p, 3 + margin)
  const post = ([px, pz]: P2, r: number): P2[] => [[px - r, pz - r], [px + r, pz - r], [px + r, pz + r], [px - r, pz + r]]
  const signs = buildingSigns(map), lampsAt = lampSpots(map)
  const furniture = new Collider([...signs.map((s) => post(s.pos, 0.15)), ...lampsAt.map((p) => post(p, 0.12))])
  const meeting = (p: P2) => [START, ARIO].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6)
  const treeBlocked = (p: P2) => meeting(p) || collider.blocked(p, 3.2) || onRoad(p, 0.9) || furniture.blocked(p, 3)
  const [cx, cz] = CAMPUS_CENTER, area = (r: number): P2[] => [[cx - r, cz - r], [cx + r, cz - r], [cx + r, cz + r], [cx - r, cz + r]]
  const trees = [...scatter(area(330), 900, treeBlocked, 5), ...scatter(area(900), 900, treeBlocked, 6)]
  plants = await buildPlants(trees, settings.grass, (p) => collider.blocked(p, 1.8) || onRoad(p, 0.15), settings.trees)

  const lamps = createLamps(lampsAt)

  const world = [
    createSigns(signs, wall),
    lamps.group,
    buildGround(map, { grass, asphalt, paving }),
    ...shops.map((s) => s.group),
    buildBuildings(map.buildings, new Set([...LANDMARKS.keys(), ...shopIds]), { wall, roof: tiles, trim }),
    ...map.buildings.flatMap((b) => LANDMARKS.get(b.id)?.create(b, wall, tiles) ?? []),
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
  const street = createSukabirus(map, shops, paint, plaster, addToWorld)
  addToWorld(street.group)

  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  const [x, z, up = 1.7] = params.get('titik')?.split(',').map(Number) ?? [spot[1], spot[2]]
  camera.position.set(x, up, z)
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  const arioAt = collider.nearestFree(ARIO, 0.8)
  const obstacles = [
    ...solids, ...shops.flatMap((s) => s.solids), ...street.solids, ...trees.map((t) => post(t, 0.3)), ...signs.map((s) => post(s.pos, 0.3)), ...lampsAt.map((p) => post(p, 0.12)), post(arioAt, 0.25),
  ]
  const water = { rings: waters, bridges: map.roads }
  const walls = new Collider(obstacles, [], water)
  /** Motor tidak boleh masuk lewat pintu warung. */
  const rideWalls = new Collider([...obstacles, ...shops.map((s) => s.doorway)], [], water)
  const input = new Input(window)
  const follow = new FollowCamera(camera, canvas)
  let mover: Mover = { pos: walls.nearestFree(START, RADIUS), heading: Math.PI, speed: 0 }
  let playing = false, met = false, name = '', menuShownAt = 0
  let talk: Dialogue | null = null
  let riding = false
  const parked = walls.nearestFree(nearestRoadPoint([START[0] + 4, START[1] + 3], map.roads), 0.6)
  let bike: Rider = { pos: parked, heading: Math.PI * 0.6, speed: 0, lean: 0, steer: 0 }
  const motor = createMotor()
  motor.update(bike, 0)
  const [player, friend] = photo ? [] : await Promise.all([loadCharacter('pemain'), loadCharacter('ario')])
  const minimap = photo ? null : new Minimap(ui, map)
  const menu = new PauseMenu(ui, quality, () => {
    const from = riding ? bike.pos : mover.pos
    const pos = (riding ? rideWalls : walls).nearestFree(nearestRoadPoint(from, map.roads), riding ? 0.55 : RADIUS)
    if (riding) bike = { ...bike, pos, speed: 0 }
    mover = { ...mover, pos, speed: 0 }
  })

  // Browser boleh menolak mengunci kursor, misalnya sesaat setelah Esc; klik berikutnya mencoba lagi.
  const lock = () => { Promise.resolve(canvas.requestPointerLock()).catch(() => hud.askClick(true)) }
  const arioDistance = () => Math.hypot(mover.pos[0] - arioAt[0], mover.pos[1] - arioAt[1])
  const paused = () => menu.open || minimap?.big === true
  const canTalk = () => playing && !talk && !riding && !paused() && arioDistance() < TALK_DISTANCE
  const canMount = () => playing && !talk && !paused() && !riding && Math.hypot(mover.pos[0] - bike.pos[0], mover.pos[1] - bike.pos[1]) < MOUNT_DISTANCE
  const canDismount = () => riding && !paused() && Math.abs(bike.speed) < DISMOUNT_SPEED
  const mount = () => {
    if (!player) return
    riding = true
    motor.seat.add(player.object)
    player.object.position.set(0, 0, 0)
    player.object.rotation.set(0, 0, 0)
    player.play('sit')
    player.ride(motor.grip)
    follow.reach = 5
  }
  const getOff = () => {
    if (!player) return
    riding = false
    bike = { ...bike, speed: 0, lean: 0 }
    mover = { pos: dismount(bike, walls), heading: bike.heading, speed: 0 }
    scene.add(player.object)
    player.ride(null)
    follow.reach = 3.2
  }
  const showMenu = () => { menuShownAt = performance.now(); bike = { ...bike, speed: 0 }; menu.show(!talk); hud.askClick(false); document.exitPointerLock() }
  const toggleMap = () => {
    if (!minimap || !playing || talk || menu.open) return
    minimap.toggleBig()
    if (!minimap.big) return lock()
    bike = { ...bike, speed: 0 }
    hud.askClick(false)
    document.exitPointerLock()
  }
  const refresh = () => {
    hud.showLine(talk?.current ?? null)
    if (!talk || talk.current) return
    talk = null
    lock()
    if (!met) { met = true; void setTime('sore') }
  }
  const advance = () => { if (!menu.open) { talk?.advance(); refresh() } }
  const choose = (i: number) => { if (talk && !menu.open) { talk.choose(i); refresh() } }

  if (player && friend) {
    addToWorld(player.object)
    addToWorld(friend.object)
    addToWorld(motor.object)
    friend.object.position.set(arioAt[0], 0, arioAt[1])
    canvas.addEventListener('click', () => { if (playing && !talk && !paused()) lock() })
    // Saat kursor terkunci, Esc hanya melepas kunci dan tidak sampai ke halaman.
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) hud.askClick(false)
      if (!document.pointerLockElement && playing && !talk && !paused()) showMenu()
    })
    menu.onClose = () => { if (!talk) lock() }
    hud.onAdvance = advance
    hud.onChoice = input.onChoice = choose
    input.onMenu = () => {
      if (!playing) return
      if (minimap?.big) return toggleMap()
      if (!menu.open) showMenu()
      else if (performance.now() - menuShownAt > 300) menu.close()
    }
    input.onMap = toggleMap
    // Pindah tab saat kursor tidak terkunci tidak memunculkan menu, jadi motor dihentikan di sini.
    window.addEventListener('blur', () => { bike = { ...bike, speed: 0 } })
    input.onInteract = () => {
      if (talk) return advance()
      if (canDismount()) return getOff()
      if (!canTalk()) return canMount() ? mount() : undefined
      talk = new Dialogue(met ? arioLagi : arioScript, 'mulai', { nama: name })
      if (!met) void sky.preload('sore')
      document.exitPointerLock()
      refresh()
    }
    void startScreen!.started.then((chosen) => { name = chosen; playing = true; lock() })
  }

  // Tidak dibutuhkan di detik pertama, jadi tidak menahan tombol Mulai.
  const loadLater = async () => {
    void friend?.loadRest()
    const model = await loadModel('perabot/lampu/model.gltf')
    if (!model) return
    lamps.detail(model)
    addToWorld(lamps.group)
  }

  const models = params.has('bench') ? { player: await loadCharacter('pemain'), motor } : null
  if (models) { addToWorld(models.player.object); addToWorld(motor.object) }
  let settled = false
  let bench = params.has('bench') ? new Bench() : null
  if (bench) view.autoScale = false

  const eye = new THREE.Vector3()
  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (settled && bench?.update(camera, dt)) bench = null
    if (models) {
      const { x: cx, z: cz } = camera.position, yaw = camera.rotation.y, at = (d: number, s: number): P2 => [cx - Math.sin(yaw) * d + Math.cos(yaw) * s, cz - Math.cos(yaw) * d - Math.sin(yaw) * s]
      const [px, pz] = at(3.5, -0.7)
      models.player.object.position.set(px, 0, pz)
      models.player.play('walk')
      models.player.update(dt, 1.4)
      motor.update({ ...bike, pos: at(4.5, 1) }, dt)
    }
    if (player && friend) {
      const controls = playing && !talk && !paused() ? input.state() : STILL
      if (riding) {
        bike = ride(bike, controls, dt, rideWalls)
        mover = { pos: bike.pos, heading: bike.heading, speed: 0 }
        motor.update(bike, dt)
        motor.object.position.y = ground.height(bike.pos)
        player.update(dt)
        if (Math.abs(bike.speed) > 1) follow.settle(bike.heading, dt)
      } else {
        mover = step(mover, controls, follow.yaw, dt, walls)
        // Motor yang parkir mendorong pemain ke samping, bukan ditembus.
        const dx = mover.pos[0] - bike.pos[0], dz = mover.pos[1] - bike.pos[1], away = Math.hypot(dx, dz)
        if (away < 0.6 && away > 1e-3) mover.pos = walls.move(mover.pos, [bike.pos[0] + (dx / away) * 0.6, bike.pos[1] + (dz / away) * 0.6], RADIUS)
      }
      const toPlayer = Math.atan2(mover.pos[0] - arioAt[0], mover.pos[1] - arioAt[1])
      if (!riding) {
        if (talk) mover.heading = turnToward(mover.heading, toPlayer + Math.PI, dt * 6)
        player.object.position.set(mover.pos[0], ground.height(mover.pos), mover.pos[1])
        player.object.rotation.y = mover.heading
        player.play(mover.speed < 0.15 ? 'idle' : mover.speed < 2.6 ? 'walk' : 'run')
        player.update(dt, mover.speed)
      }
      friend.object.rotation.y = turnToward(friend.object.rotation.y, toPlayer, dt * 4)
      friend.play(talk ? 'talk' : !met && arioDistance() < WAVE_DISTANCE ? 'wave' : 'idle')
      friend.update(dt)
      hud.showHint(canTalk() ? 'E - Ngobrol' : canMount() ? 'E - Naik motor' : canDismount() ? 'E - Turun' : null)
      hud.showSpeed(riding ? bike.speed : null)
      const fov = riding ? 60 + 8 * Math.max(0, bike.speed / MAX_SPEED) : 60
      if (Math.abs(fov - camera.fov) > 0.05) {
        camera.fov += (fov - camera.fov) * Math.min(1, dt * 3)
        camera.updateProjectionMatrix()
        view.csm.updateFrustums()
      }
      if (playing) minimap?.update(mover.pos, mover.heading, bike.pos)
      eye.set(mover.pos[0], ground.height(mover.pos), mover.pos[1])
      follow.update(eye, dt, buildings, ground)
    }
    plants?.update(camera.position)
    lamps.update(camera.position)
    street.update(camera.position)
    lakes.forEach((lake) => lake.update(dt))
    view.render(dt)
    if (document.body.dataset.ready !== '1') {
      document.body.dataset.ready = '1'
      startScreen?.ready()
      void loadLater().then(() => { settled = true })
    }
  })
  if (import.meta.env.DEV) {
    Object.assign(window, {
      __test: {
        teleport: (px: number, pz: number) => { mover = { ...mover, pos: [px, pz], speed: 0 } },
        look: (yaw: number, pitch = 0.12) => { follow.yaw = yaw; follow.pitch = pitch },
        player: () => mover,
        bike: () => bike,
        riding: () => riding,
        nearMotor: () => { mover = { ...mover, pos: dismount(bike, walls), speed: 0 } },
        openRoad: () => { bike = { ...bike, pos: [-90, -304.65], heading: -Math.PI / 2, speed: 0 }; motor.update(bike, 0) },
        distance: (d: number) => { follow.reach = d },
        nearArio: () => { mover = { ...mover, pos: walls.nearestFree([arioAt[0] + 1.2, arioAt[1] + 1.2], RADIUS), speed: 0 } },
        atShop: (i: number) => {
          const { door, inside } = shops[i], dx = door[0] - inside[0], dz = door[1] - inside[1], d = Math.hypot(dx, dz)
          mover = { ...mover, pos: [door[0] + (dx / d) * 7, door[1] + (dz / d) * 7], speed: 0 }
          follow.yaw = Math.atan2(dx, dz)
        },
        shop: (i: number) => ({ door: shops[i].door, inside: shops[i].inside }),
        inShop: (i: number) => Math.hypot(mover.pos[0] - shops[i].inside[0], mover.pos[1] - shops[i].inside[1]) < 1,
        furnished: () => street.furnished,
        floor: () => ground.height(mover.pos),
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
