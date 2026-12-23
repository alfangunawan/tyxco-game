import * as THREE from 'three'
import './ui/style.css'
import { Bench, BENCH_SPOTS } from './bench.ts'
import { savedQuality, settingsFor } from './core/quality.ts'
import { loadModel, loadPbr } from './core/assets.ts'
import { createView } from './core/renderer.ts'
import { BANGKU, PLACES } from './map/places.ts'
import type { MapData, P2 } from './map/types.ts'
import { crowd, loadCharacter } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { createPlay, START } from './play.ts'
import { browserStorage } from './core/storage.ts'
import { CHAPTERS } from './story/chapters.ts'
import { load } from './story/save.ts'
import { Hud } from './ui/hud.ts'
import { StartScreen } from './ui/menu.ts'
import { buildBuildings } from './world/buildings.ts'
import { addVariation, addWindows, NIGHT } from './world/facade.ts'
import { buildGround } from './world/ground.ts'
import { createLake } from './world/lake.ts'
import { kosLamps } from './world/kos.ts'
import { LANDMARKS } from './world/landmarks.ts'
import { createMotor } from './world/motor.ts'
import { createNight } from './world/night.ts'
import { buildPlants, NOT_REFLECTED, scatter, type Plants } from './world/plants.ts'
import { createRain, wetness } from './world/rain.ts'
import { buildingSigns, createLamps, createSigns, LAMP_HEIGHT, lampSpots } from './world/street.ts'
import { createBangku } from './world/bangku.ts'
import { daylight, furnish } from './world/rooms/builder.ts'
import { fillHall } from './world/audience.ts'
import { createHall } from './world/rooms/aula.ts'
import { createKosRoom } from './world/rooms/kos.ts'
import { createSukabirus, poleLamps } from './world/sukabirus.ts'
import { createDishes } from './world/dishes.ts'
import { createTanjakan, createWartegDanis } from './world/warung.ts'
import { createSky, isTime, type TimeOfDay } from './world/sky.ts'

/** Pusat kampus [x, z], tempat pohon paling rapat. */
const CAMPUS_CENTER: P2 = [-100, -170]
const params = new URLSearchParams(location.search)
const ui = document.querySelector<HTMLElement>('#ui')!
const hud = new Hud(ui)
/** Mode foto dan bench memakai kamera bebas tanpa pemain dan tanpa layar awal. */
const photo = ['titik', 'lokasi', 'bench'].some((key) => params.has(key))

function webgl2Available(): boolean {
  return document.createElement('canvas').getContext('webgl2') !== null
}

async function start() {
  const startScreen = photo ? null : new StartScreen(ui, load(browserStorage(), CHAPTERS), CHAPTERS)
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
  const lakes = map.water.map((w) => createLake(w, w.id === PLACES.danauGalau ? settings.reflection : 0, concrete, (on) => plants?.simplify(on)))
  const wanted = params.get('waktu'), first: TimeOfDay = isTime(wanted) ? wanted : 'siang'
  void sky.preload(first)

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
  const plots = new Collider(shops.map((s) => s.plot))
  const furniture = new Collider([...signs.map((s) => post(s.pos, 0.15)), ...lampsAt.map((p) => post(p, 0.12))])
  const meeting = (p: P2) => [START, BANGKU.pos].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 8)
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
  /** Semua yang disembunyikan selagi pemain di dalam ruangan. */
  const outdoors = new THREE.Group()
  scene.add(outdoors)
  const addToWorld = (object: THREE.Object3D, parent: THREE.Object3D = outdoors) => {
    object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      for (const m of [o.material].flat()) {
        if (!(m instanceof THREE.MeshStandardMaterial) || registered.has(m)) continue
        registered.add(m)
        view.register(m)
      }
    })
    parent.add(object)
  }
  world.forEach((o) => addToWorld(o))
  const bangku = createBangku(BANGKU, addToWorld)
  addToWorld(bangku.group)
  const street = createSukabirus(map, shops, paint, plaster, addToWorld)
  addToWorld(street.group)

  const spot = BENCH_SPOTS.find(([name]) => name === params.get('lokasi')) ?? BENCH_SPOTS[1]
  const [x, z, up = 1.7] = params.get('titik')?.split(',').map(Number) ?? [spot[1], spot[2]]
  camera.position.set(x, up, z)
  camera.rotation.set(0, THREE.MathUtils.degToRad(Number(params.get('arah') ?? 0)), 0)

  const night = createNight([...lampsAt.map((pos) => ({ pos, height: LAMP_HEIGHT, power: 24 })), ...poleLamps(map), ...shops.flatMap((s) => s.lamps), ...kosLamps(place(PLACES.kos))])
  const rain = createRain(), wetRoad = wetness([asphalt, paving]), wetGrass = wetness([grass], 0.7, 1), motor = createMotor()
  outdoors.add(night.group, rain.object)
  let time = first
  const setTime = (t: TimeOfDay, seconds?: number) => sky.set(t, seconds, () => {
    time = t
    NIGHT.value = t === 'malam' ? 1 : 0
    lakes.forEach((lake) => lake.setSun(t))
    night.set(t === 'malam')
    rain.set(t === 'hujan')
    wetRoad(t === 'hujan')
    wetGrass(t === 'hujan')
    motor.headlight(t === 'malam', false)
  })
  await setTime(first, 0)

  const obstacles = [
    ...solids, ...shops.flatMap((s) => s.solids), ...street.solids, ...trees.map((t) => post(t, 0.3)), ...signs.map((s) => post(s.pos, 0.3)), bangku.solid, ...lampsAt.map((p) => post(p, 0.12)),
  ]
  const indoors = (on: boolean) => { outdoors.visible = !on; sky.indoors(on) }
  const roomPaint = async () => {
    const [wall, floor, wood, cloth] = await Promise.all([
      loadPbr('painted_plaster_wall', 2, 0xffffff), loadPbr('floor_tiles_06', 1.6, 0xc9c4b8), loadPbr('ash_veneer', 1, 0xffffff), loadPbr('cotton_jersey', 0.5, 0xffffff),
    ])
    for (const m of [wall, wood, cloth]) m.vertexColors = true
    // Warna dinding dari cat; teksturnya hanya memberi timbul.
    wall.map = null
    return { wall, floor, wood, cloth }
  }
  const play = startScreen && await createPlay({
    map, view, canvas, ui, hud, startScreen, quality, motor, shops, ground, obstacles, water: { rings: waters, bridges: map.roads }, buildings,
    free: (p, radius) => collider.nearestFree(p, radius), paved: (p) => onRoad(p, 0) || plots.blocked(p, 0), furnished: () => street.furnished,
    time: () => time, setTime, prepare: () => view.prepare(), preloadSky: (t) => void sky.preload(t), add: (o) => addToWorld(o, scene),
    snapshot() {
      // Gambar harus dibaca di tugas yang sama dengan saat digambar.
      view.render(0)
      const small = document.createElement('canvas')
      small.width = 800
      small.height = 450
      const { width: w, height: h } = canvas, k = Math.max(800 / w, 450 / h)
      small.getContext('2d')!.drawImage(canvas, (800 - w * k) / 2, (450 - h * k) / 2, w * k, h * k)
      return small.toDataURL('image/jpeg', 0.85)
    },
    indoors, paint: roomPaint,
  })

  // Tidak dibutuhkan di detik pertama, jadi tidak menahan tombol Mulai.
  const loadLater = async () => {
    void play?.loadRest()
    void bangku.load()
    const model = await loadModel('perabot/lampu/model.gltf')
    if (!model) return
    lamps.detail(model)
    addToWorld(lamps.group)
  }

  const models = params.has('bench') ? await benchModels() : null
  /** Pemain dan motor di setiap titik uji, berenam di warteg dan di kamar kos, dan barisan delapan orang. */
  async function benchModels() {
    const names = ['pemain', 'ario', 'danis', 'zharif', 'alifio', 'fadhlan'], { seats, tableTop } = shops[1]
    const [player, line, ...six] = await Promise.all([loadCharacter('pemain'), crowd(names.slice(2), 8), ...names.map((n) => loadCharacter(n))])
    const kos = createKosRoom(await roomPaint())
    await furnish(kos)
    daylight(kos, 'malam')
    addToWorld(kos.group, scene)
    const hall = createHall(await roomPaint())
    await fillHall(hall)
    addToWorld(hall.group, scene)
    kos.group.visible = hall.group.visible = false
    /** Mendudukkan keenamnya: di warteg, lesehan di kamar kos, atau bertoga di aula. */
    const sit = (home: boolean, formal = false) => six.forEach((c, i) => {
      const { pos, heading } = (home ? kos.seats : formal ? hall.seats : seats)[i]
      c.toga(formal)
      c.object.position.set(pos[0], home || formal ? 0 : ground.height(pos), pos[1])
      c.object.rotation.y = heading
      c.lounge(home)
      c.play('sit')
    })
    const dishes = createDishes(seats, tableTop)
    for (const o of [player.object, motor.object, dishes, ...line.map((c) => c.object)]) addToWorld(o)
    for (const c of six) addToWorld(c.object, scene)
    sit(false)
    return { player, line, six, dishes, kos, hall, sit }
  }
  let settled = false, changing = false
  let bench = params.has('bench') ? new Bench(params.get('bench')) : null
  if (bench) view.autoScale = false

  let last = performance.now()
  view.renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, now - last) / 1000
    last = now
    if (bench && bench.time !== time && !changing) {
      changing = true
      void setTime(bench.time, 0).then(() => view.prepare()).then(() => { changing = false })
    }
    if (settled && !changing && bench?.update(camera, dt)) bench = null
    if (models) {
      const here = bench?.spot, home = here === 'kos-berenam', formal = here === 'aula', eating = here === 'warteg-berenam' || home || formal, marching = here === 'barisan'
      models.dishes.visible = here === 'warteg-berenam'
      if (models.hall.group.visible !== formal) {
        models.hall.group.visible = formal
        models.sit(false, formal)
        indoors(formal)
      }
      if (formal) models.hall.crowd!(dt, 1)
      if (models.kos.group.visible !== home) {
        models.kos.group.visible = home
        models.sit(home)
        indoors(home)
      }
      for (const c of models.six) { c.object.visible = eating; if (eating) c.update(dt) }
      models.player.object.visible = motor.object.visible = !eating
      const { x: cx, z: cz } = camera.position, yaw = camera.rotation.y, at = (d: number, s: number): P2 => [cx - Math.sin(yaw) * d + Math.cos(yaw) * s, cz - Math.cos(yaw) * d - Math.sin(yaw) * s]
      const [px, pz] = at(3.5, -0.7)
      models.player.object.position.set(px, 0, pz)
      models.player.play('walk')
      models.player.update(dt, 1.4)
      models.line.forEach((c, i) => {
        c.object.visible = marching
        if (!marching) return
        const [lx, lz] = at(5 + Math.floor(i / 2) * 1.15, 0.6 + (i % 2) * 0.95)
        c.object.position.set(lx, 0, lz)
        c.object.rotation.y = yaw + Math.PI
        c.play('walk')
        c.update(dt, 2.2)
      })
      motor.update({ pos: at(4.5, 1), heading: Math.PI * 0.6, speed: 0, lean: 0, steer: 0 }, dt)
      motor.headlight(time === 'malam', true)
    }
    play?.update(dt)
    plants?.update(camera.position)
    lamps.update(camera.position)
    street.update(camera.position)
    if (outdoors.visible) {
      night.update(camera.position, dt)
      rain.update(camera, dt, view.renderer, scene)
    }
    lakes.forEach((lake) => lake.update(dt))
    view.render(dt)
    if (document.body.dataset.ready !== '1') {
      document.body.dataset.ready = '1'
      performance.mark('siap')
      startScreen?.ready()
      void loadLater().then(() => { settled = true })
    }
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
