import * as THREE from 'three'
import type { Quality } from './core/quality.ts'
import type { View } from './core/renderer.ts'
import { browserStorage } from './core/storage.ts'
import * as barisan from './games/barisan.ts'
import * as praktikum from './games/praktikum.ts'
import { DOORS } from './map/places.ts'
import { createRouter, routeLength } from './map/route.ts'
import type { MapData, P2 } from './map/types.ts'
import { FollowCamera, type Room } from './player/camera.ts'
import { Cast, circle, convoy, lane, opening } from './player/cast.ts'
import { crowd, loadCharacter, type Character } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { Input } from './player/input.ts'
import { nearestRoadPoint, RADIUS, step, WALK_SPEED, turnToward, type Mover } from './player/movement.ts'
import { dismount, MAX_SPEED, ride, type Rider } from './player/riding.ts'
import { tertinggal } from './story/bab1.ts'
import { CHAPTERS } from './story/chapters.ts'
import { Dialogue, type Script } from './story/dialogue.ts'
import { menu as mealAt, type ShopId } from './story/makan.ts'
import { addPhoto, fresh, store } from './story/save.ts'
import { eat, MEAL_PRICE, type Effect } from './story/status.ts'
import { Story, type CastId, type PlaceId } from './story/story.ts'
import type { Hud } from './ui/hud.ts'
import { PauseMenu, type StartScreen } from './ui/menu.ts'
import { Minimap } from './ui/minimap.ts'
import { PraktikumScreen } from './ui/praktikum.ts'
import { createDishes } from './world/dishes.ts'
import type { Motor } from './world/motor.ts'
import { createDormRoom, createLab, furnish, type Interior, type RoomPaint } from './world/rooms.ts'
import type { TimeOfDay } from './world/sky.ts'
import type { Warung } from './world/warung.ts'

/** Tepi selatan Danau Galau, menghadap air. */
export const START: P2 = [38, -186]
const TALK_DISTANCE = 2.5
const MOUNT_DISTANCE = 2
/** Turun hanya boleh saat hampir berhenti (m/s). */
const DISMOUNT_SPEED = 1
const WAVE_DISTANCE = 14
/** Jarak yang dianggap sudah sampai di tujuan (m). */
const ARRIVED = 7
/** Teman yang tertinggal sejauh ini langsung menunggu di tempat berikutnya (m). */
const OUT_OF_SIGHT = 30
const FRIENDS: CastId[] = ['ario', 'danis', 'zharif', 'alifio', 'fadhlan']
/** Lapangan di depan Tokong Nanas, di antara jalan masuk dan kanopinya. */
const NANAS: P2 = [-106, -227]
/** Jarak lari yang menghabiskan satu energi (m). */
const METERS_PER_ENERGY = 50
const DOOR_DISTANCE = 1.8
/** Kursi lab untuk pemain dan Zharif di sebelahnya; yang lain berdiri di samping meja. */
const LAB_SEATS = [10, 11]
/** Yang dibutuhkan untuk menyiapkan sebuah obrolan; `who` kosong bila hanya ada penjual. */
interface Scene { who: CastId | null; at: PlaceId; with: CastId[]; script: Script }
const ROOMS = { kamar: createDormRoom, kelas: createLab }
export type RoomId = keyof typeof ROOMS
const DOOR_HINT: Record<RoomId | 'keluar', string> = { kamar: 'Masuk kamar', kelas: 'Masuk kelas', keluar: 'Keluar' }
const STILL = { x: 0, z: 0, run: false }

/** Dunia luar yang sudah jadi, siap dimainkan. */
export interface World {
  map: MapData
  view: View
  canvas: HTMLCanvasElement
  ui: HTMLElement
  hud: Hud
  startScreen: StartScreen
  quality: Quality
  motor: Motor
  shops: Warung[]
  ground: Room
  /** Semua yang menghalangi pemain. */
  obstacles: P2[][]
  water: { rings: P2[][]; bridges: MapData['roads'] }
  /** Hanya gedung: yang menghalangi kamera. */
  buildings: Collider
  /** Titik terdekat yang bebas dari gedung dan air. */
  free(p: P2, radius: number): P2
  furnished(): boolean
  time(): TimeOfDay
  setTime(t: TimeOfDay, seconds?: number): Promise<void>
  preloadSky(t: TimeOfDay): void
  add(object: THREE.Object3D): void
  /** Menyembunyikan dunia luar selagi pemain di dalam ruangan. */
  indoors(on: boolean): void
  /** Gambar layar sekarang tanpa antarmuka (data URL JPEG). */
  snapshot(): string
  /** Memuat tekstur ruang dalam. */
  paint(): Promise<RoomPaint>
}
export interface Play {
  update(dt: number): void
  /** Aset yang tidak dibutuhkan di detik pertama. */
  loadRest(): Promise<void>
}

export async function createPlay(world: World): Promise<Play> {
  const { map, view, canvas, ui, hud, startScreen, quality, motor, shops, ground, buildings, water, obstacles, setTime } = world
  const { scene, camera } = view
  const outside = { walls: new Collider(obstacles, [], water), view: buildings, floor: ground, room: null as Interior | null }
  /** Motor tidak boleh masuk lewat pintu warung. */
  const rideWalls = new Collider([...obstacles, ...shops.map((s) => s.doorway)], [], water)
  const free = (p: P2) => outside.walls.nearestFree(p, RADIUS)
  const input = new Input(window), follow = new FollowCamera(camera, canvas), minimap = new Minimap(ui, map), screen = new PraktikumScreen(ui)

  /** Tempat pemain sekarang: dunia luar atau satu ruangan. */
  let here = outside, room: RoomId | null = null
  let mover: Mover = { pos: free(START), heading: Math.PI, speed: 0 }
  /** Tempat duduk pemain, atau null bila berdiri. */
  let seat: { pos: P2; heading: number } | null = null, seatAt: PlaceId | null = null
  /** Yang dipandang kamera selama ngobrol, atau null bila mengikuti pemain. */
  let focus: P2 | null = null
  /** Makan di luar cerita; selama itu adegan cerita menunggu. */
  let meal: (Scene & { at: ShopId }) | null = null
  let lab: praktikum.Praktikum | null = null
  /** Kamera diam untuk potret. */
  let shot: { eye: THREE.Vector3; look: THREE.Vector3 } | null = null
  /** Lebih dari nol selagi layar berganti; pemain dan mini-game berhenti. */
  let busy = 0
  let playing = false, name = '', menuShownAt = 0, ran = 0, riding = false
  let story = new Story(CHAPTERS, fresh(''))
  let talk: Dialogue | null = null, afterTalk = () => {}
  /** Menutup potret yang sedang ditampilkan. */
  let closePhoto: (() => void) | null = null

  const parked = outside.walls.nearestFree(nearestRoadPoint([START[0] + 4, START[1] + 3], map.roads), 0.6)
  let bike: Rider = { pos: parked, heading: Math.PI * 0.6, speed: 0, lean: 0, steer: 0 }
  motor.update(bike, 0)
  const player = await loadCharacter('pemain')
  world.add(player.object)
  world.add(motor.object)
  const cast = new Cast(world.add)
  cast.floor = ground.height

  const paused = () => busy > 0 || menu.open || minimap.big
  const idle = () => playing && !talk && !lab && !paused()
  /** Motor terkunci sampai cerita yang ada selesai. */
  const unlocked = () => story.chapter === null
  const distance = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const save = () => store(story.toSave(), browserStorage())
  // Browser boleh menolak mengunci kursor, misalnya sesaat setelah Esc; klik berikutnya mencoba lagi.
  const lock = () => { Promise.resolve(canvas.requestPointerLock()).catch(() => hud.askClick(true)) }

  const menu = new PauseMenu(ui, quality, () => {
    const from = riding ? bike.pos : mover.pos
    const pos = here.room ? here.room.spawn.pos : (riding ? rideWalls : here.walls).nearestFree(nearestRoadPoint(from, map.roads), riding ? 0.55 : RADIUS)
    if (riding) bike = { ...bike, pos, speed: 0 }
    mover = { ...mover, pos, speed: 0 }
  })

  // --- Tempat ---

  const interiors = new Map<RoomId, Promise<typeof outside>>()
  let paint: Promise<RoomPaint> | null = null
  /** Ruangan dimuat sekali, saat pertama kali dibutuhkan. */
  const loadRoom = (id: RoomId) => {
    if (!interiors.has(id)) interiors.set(id, (async () => {
      const it = ROOMS[id](await (paint ??= world.paint()))
      await furnish(it)
      it.group.visible = false
      world.add(it.group)
      return { walls: new Collider(it.solids), view: new Collider(it.walls), floor: { height: () => 0, ceiling: () => it.height }, room: it }
    })())
    return interiors.get(id)!
  }
  const roomOf = (at: PlaceId): RoomId | null => (at === 'kamar' || at === 'kelas' ? at : null)
  const shopOf = (at: PlaceId): Warung | null => (at === 'tanjakan' ? shops[0] : at === 'warteg' ? shops[1] : null)
  const lake = outside.walls.nearestFree(START, 2.2), square = outside.walls.nearestFree(NANAS, 2.2)
  /** Titik tujuan di dunia luar. */
  const placeAt = (at: PlaceId): P2 => shopOf(at)?.door ?? (at === 'kamar' || at === 'asrama' ? DOORS.kamar : at === 'kelas' ? DOORS.kelas : at === 'nanas' ? square : lake)
  const arrived = (at: PlaceId) => {
    if (roomOf(at)) return room === roomOf(at)
    return !room && distance(mover.pos, placeAt(at)) < (shopOf(at) ? 4 : ARRIVED)
  }

  const dishes = new Map<string, THREE.Group>()
  /** Menghidangkan makanan di depan `n` orang di warung itu; null membereskan meja. */
  const serve = (shop: Warung | null, n = 0) => {
    for (const d of dishes.values()) d.visible = false
    if (!shop) return
    const key = `${shops.indexOf(shop)}-${n}`
    if (!dishes.has(key)) { const d = createDishes(shop.seats.slice(0, n), shop.tableTop); dishes.set(key, d); world.add(d) }
    dishes.get(key)!.visible = true
  }
  /** Bangun dari kursi. Di warung berarti selesai makan dan membayar. */
  const release = () => {
    serve(null)
    if (seatAt && shopOf(seatAt)) {
      const key = `makan${story.semesters}`
      story.status = eat(story.status, !(key in story.memory))
      story.remember(key, 'ya')
    }
    seat = seatAt = focus = null
    follow.reach = 3.2
  }
  /** Tempat berdiri di samping kursi yang sedang diduduki. */
  const beside = (): P2 => (seatAt && shopOf(seatAt) ? [...shopOf(seatAt)!.inside] : here.walls.nearestFree(mover.pos, RADIUS))
  /** Menaruh pemain; kamera di belakangnya. */
  const put = (pos: P2, heading: number) => {
    release()
    mover = { pos, heading, speed: 0 }
    follow.yaw = heading + Math.PI
    follow.pitch = 0.12
  }
  const goTo = async (next: RoomId | null) => {
    const place = next ? await loadRoom(next) : outside
    if (here.room) here.room.group.visible = false
    if (place.room) {
      place.room.group.visible = true
      if (place.room.items.kartu) place.room.items.kartu.visible = story.step?.kind === 'ambil'
    }
    world.indoors(place.room !== null)
    here = place
    room = next
  }
  const outdoorsAt = (door: P2) => {
    const road = nearestRoadPoint(door, map.roads)
    put(free(door), Math.atan2(road[0] - door[0], road[1] - door[1]))
  }
  /** Memindahkan pemain ke sebuah tempat, tanpa transisi. */
  const arrive = async (at: PlaceId) => {
    await goTo(roomOf(at))
    const shop = shopOf(at), [x, z] = placeAt(at)
    if (here.room) put([...here.room.spawn.pos], here.room.spawn.heading)
    else if (at === 'asrama') outdoorsAt(DOORS.kamar)
    else if (shop) put([...shop.inside], Math.atan2(shop.inside[0] - shop.door[0], shop.inside[1] - shop.door[1]))
    else put(free([x, z + 2.4]), Math.PI)
    stage(true)
  }

  const hold = async (work: () => Promise<void> | void) => {
    busy++
    bike = { ...bike, speed: 0 }
    try { await work() } finally { busy-- }
  }
  /** Menjalankan perubahan tempat di balik layar gelap. */
  const change = (work: () => Promise<void> | void) => hold(() => hud.dark(work))
  const enter = (id: RoomId) => change(() => arrive(id))
  const leave = () => change(async () => { const door = DOORS[room!]; await goTo(null); outdoorsAt(door); stage(true) })
  /** Pintu yang bisa dilewati dari sini. */
  const doorway = (): RoomId | 'keluar' | null => {
    if (seat || riding || game) return null
    if (here.room) return distance(mover.pos, here.room.door) < DOOR_DISTANCE ? 'keluar' : null
    return (Object.keys(DOORS) as RoomId[]).find((id) => distance(mover.pos, DOORS[id]) < DOOR_DISTANCE) ?? null
  }

  // --- Teman ---

  let route: ((from: P2, to: P2) => P2[]) | null = null
  const current = (): Scene | null => meal ?? story.scene
  const members = () => { const s = current(); return s ? [...(s.who ? [s.who] : []), ...s.with] : [] }
  /** Kursi yang dipakai di tempat itu; yang pertama untuk pemain. */
  const seatsAt = (at: PlaceId) => shopOf(at)?.seats ?? (at === 'kelas' ? LAB_SEATS.map((i) => here.room!.seats[i]) : null)
  type Spot = { pos: P2; heading: number; pose: 'berdiri' | 'duduk'; y: number }
  /** Adegan yang sedang disiapkan: tempat setiap teman, dan tempat pemain bila mereka berdiri. */
  let staged: { scene: Scene; spots: Map<CastId, Spot>; slot: P2 | null; center: P2 } | null = null
  const settle = (id: CastId) => { const { pos, heading, pose, y } = staged!.spots.get(id)!; cast.place(id, pos, heading, pose, y) }
  /**
   * Menaruh teman di adegan berikutnya. Yang masih terlihat pemain berjalan ke sana lewat jalan;
   * `hidden` berarti layar sedang gelap, jadi semuanya langsung dipindah.
   */
  const stage = (hidden: boolean) => {
    const scene = current()
    if (!hidden && scene && staged?.scene === scene) return
    if (hidden || !scene) { cast.hideAll(); staged = null }
    if (!scene || roomOf(scene.at) !== room) return
    const ids = members(), n = ids.length
    // Tempat duduk pertama disisakan untuk pemain.
    const seats = seatsAt(scene.at)
    const center = seats ? seats[0].pos : placeAt(scene.at)
    const toward = Math.atan2(mover.pos[0] - center[0], mover.pos[1] - center[1])
    const sitting = (s: { pos: P2; heading: number }) => ({ ...s, pose: 'duduk' as const }), standing = (s: { pos: P2; heading: number }) => ({ ...s, pose: 'berdiri' as const })
    const spots = seats ? [...seats.slice(1).map(sitting), ...(here.room ? [standing(here.room.spots.samping)] : [])] : circle(center, toward, n, free).map(standing)
    staged = {
      scene, center, slot: seats ? null : free(opening(center, toward, n)),
      spots: new Map(ids.map((id, i) => [id, { ...spots[i], y: here.floor.height(spots[i].pos) }])),
    }
    for (const [i, id] of ids.entries()) {
      const now = cast.where(id), { pos } = staged.spots.get(id)!
      if (!now || distance(now, mover.pos) > OUT_OF_SIGHT) settle(id)
      else if (distance(now, pos) > 1) cast.walk(id, [...lane(route?.(now, placeAt(scene.at)) ?? [], i, ids.length), shopOf(scene.at)?.inside ?? pos], WALK_SPEED)
    }
  }
  /** Teman yang sudah jauh dari pemain, atau sudah sampai, langsung menempati tempatnya. */
  const catchUp = () => {
    if (!staged || room) return
    for (const [id, { pos, pose }] of staged.spots) {
      const now = cast.where(id)
      if (!now) continue
      if (cast.walking(id) ? distance(now, mover.pos) > OUT_OF_SIGHT : pose === 'duduk' && distance(now, pos) > 0.01) settle(id)
    }
  }

  // --- Percakapan ---

  const converse = (script: Script, done: () => void, memory = story.memory, remember = (k: string, v: string) => story.remember(k, v)) => {
    talk = new Dialogue(script, 'mulai', { nama: name }, { relasi: story.status.relasi, memory })
    talk.onEffect = (e) => story.apply(e)
    talk.onRemember = remember
    afterTalk = done
    document.exitPointerLock()
    refresh()
  }
  const refresh = () => {
    const line = talk?.current ?? null
    hud.showLine(line)
    const speaker = line && !line.self ? FRIENDS.find((id) => id === line.who.toLowerCase()) ?? null : null
    cast.speaker = speaker
    cast.laughing = new Set(line?.laugh ? members().filter((id) => id !== speaker) : [])
    player.gesture(line?.self ? 'talk' : line?.laugh ? 'laugh' : null)
    if (!talk || line) return
    talk = null
    afterTalk()
    if (!talk && !lab) lock()
  }
  const advance = () => { if (!menu.open) { talk?.advance(); refresh() } }
  const choose = (i: number) => { if (talk && !menu.open) { talk.choose(i); refresh() } }
  /** Pemain masuk ke lingkaran, dan kamera menyorot semuanya dari samping belakangnya. */
  const frame = () => {
    const { spots, slot, center } = staged!
    if (slot) mover = { pos: slot, heading: Math.atan2(center[0] - slot[0], center[1] - slot[1]), speed: 0 }
    const { pos, heading } = seat ?? mover, all = [pos, ...[...spots.values()].map((s) => s.pos)]
    focus = [all.reduce((sum, p) => sum + p[0], 0) / all.length, all.reduce((sum, p) => sum + p[1], 0) / all.length]
    follow.yaw = heading + Math.PI - 0.6
    follow.pitch = seat ? 0.3 : 0.1
    follow.reach = seat ? 2.6 : 3
  }
  const canTalk = () => {
    const s = story.step
    return s?.kind === 'ngobrol' && roomOf(s.at) === room && members().some((id) => { const p = cast.where(id); return p && distance(p, mover.pos) < TALK_DISTANCE })
  }
  /** Duduk bila tempatnya punya kursi, lalu kamera menyorot semuanya. */
  const join = (at: PlaceId) => {
    const seats = seatsAt(at)
    if (seats) { seat = seats[0]; seatAt = at }
    serve(shopOf(at), members().length + 1)
    for (const id of members()) if (cast.walking(id)) settle(id)
    frame()
  }
  const startTalk = () => {
    const s = story.step
    if (s?.kind !== 'ngobrol') return
    join(s.at)
    converse(s.script, () => {
      if (!seat) { focus = null; follow.reach = 3.2 }
      next()
    })
  }
  /** Makan kapan saja di luar adegan cerita. */
  const haveMeal = async (at: ShopId) => {
    const dompet = story.status.uang < MEAL_PRICE ? 'kosong' : 'ada'
    const { with: friends, script } = mealAt(story.chapter?.semester ?? Infinity, at)
    await change(() => { meal = { who: null, at, with: friends, script }; stage(true); join(at) })
    converse(script, () => void change(() => { const pos = beside(); meal = null; put(pos, mover.heading); stage(true) }), { ...story.memory, dompet })
  }

  // --- Jalannya cerita ---

  /** Menyelesaikan langkah sekarang dan memulai berikutnya. */
  const next = (result?: Effect) => {
    const { chapter } = story
    story.finish(result)
    if (story.chapter !== chapter) void openChapter()
    else void begin()
  }
  const begin = async () => {
    const s = story.step
    // Tetap duduk bila langkah berikutnya di kursi yang sama; `pindah` dan `potret` membangunkan di balik layar gelap.
    const stays = s?.kind === 'pindah' || s?.kind === 'potret' || (s?.kind === 'main' && s.game === 'praktikum') || (s?.kind === 'ngobrol' && s.at === seatAt)
    if (seat && !stays) put(beside(), mover.heading)
    stage(false)
    if (s?.kind === 'pergi' && s.ride && !room) parade()
    if (seat && s?.kind === 'ngobrol') startTalk()
    else if (s?.kind === 'pindah') {
      await change(async () => { await setTime(s.time, 0); await arrive(s.to); hideLine() })
      next()
    } else if (s?.kind === 'main') await (s.game === 'barisan' ? startGame() : startLab())
    else if (s?.kind === 'potret') await portrait(s.at)
  }
  /** Kartu bab menutupi layar selama teman dan ruangan dimuat. */
  const openChapter = async (title = story.chapter?.title, subtitle = `Semester ${story.chapter?.semester}`) => {
    const { mission } = story
    await hold(() => hud.chapterCard(title ?? `Bersambung ke semester ${CHAPTERS.length + 1}`, title ? subtitle : 'Kampusnya bebas dijelajahi. Motormu juga sudah bisa dipakai.', (async () => {
      await cast.load(FRIENDS)
      route ??= createRouter(map)
      hideLine()
      if (mission) { await setTime(mission.time, 0); await arrive(mission.at) }
      else if (room) await arrive('danau')
      else stage(true)
    })()))
    lock()
    await begin()
  }

  /** Rombongan berangkat duluan dari sekitar pemain. */
  const parade = () => {
    if (!staged) return
    const { scene } = staged, ids = members(), way = route?.(mover.pos, placeAt(scene.at)) ?? [], goal = shopOf(scene.at)?.inside ?? placeAt(scene.at)
    convoy(way.length > 1 ? way : [mover.pos, goal], ids.length).forEach(({ pos, heading, path }, i) => {
      const from = free(pos)
      cast.place(ids[i], from, heading, 'berdiri', ground.height(from))
      cast.walk(ids[i], [...path, goal], WALK_SPEED)
    })
  }

  /** Berjajar menghadap kamera, lalu dipotret. Di warung, di depan papan namanya. */
  const portrait = (place: PlaceId) => hold(async () => {
    const line = [...FRIENDS], shop = shopOf(place)
    await hud.dark(() => {
      const facing = shop ? Math.atan2(shop.door[0] - shop.inside[0], shop.door[1] - shop.inside[1]) : 0
      const [fx, fz] = [Math.sin(facing), Math.cos(facing)], [cx, cz] = placeAt(place), ahead = shop ? 1.6 : 0
      /** Titik `side` meter ke kanan dan `out` meter ke arah kamera. */
      const at = (side: number, out: number): P2 => [cx + fz * side + fx * (out + ahead), cz - fx * side + fz * (out + ahead)]
      line.forEach((id, i) => { const p = at((i < 3 ? i - 3 : i - 2) * 0.68, (i % 2) * 0.12); cast.place(id, p, facing, 'berdiri', ground.height(p)) })
      put(at(0, 0), facing)
      cast.laughing = new Set<CastId>(['danis', 'ario'])
      const eye = at(0.3, 3.3), look = at(0, 0)
      shot = { eye: new THREE.Vector3(eye[0], 1.5, eye[1]), look: new THREE.Vector3(look[0], shop ? 1.5 : 1.2, look[1]) }
    })
    await new Promise((done) => setTimeout(done, 900))
    const jpeg = world.snapshot(), { semester } = story.chapter!
    addPhoto(story.semesters, jpeg, browserStorage())
    document.exitPointerLock()
    await new Promise<void>((done) => { closePhoto = done; hud.showPhoto(jpeg, `Potret kenangan, semester ${semester}`, done) })
    closePhoto = null
    hud.showPhoto(null)
    cast.laughing = new Set()
    shot = null
  }).then(() => next())

  // --- Kejar barisan ---

  let line: Character[] = [], path: P2[] = [], game: barisan.Barisan | null = null
  /** Mempercepat waktu mini-game di tes. */
  let rush = 1
  const hideLine = () => { for (const c of line) c.object.visible = false }
  const linePlaces = () => (path.length && line.some((c) => c.object.visible) ? line.map((c): P2 => [c.object.position.x, c.object.position.z]) : [])
  const moveLine = (b: barisan.Barisan, dt: number) => {
    barisan.formation(b, path).forEach(({ pos, heading }, i) => {
      const { object } = line[i]
      object.position.set(pos[0], ground.height(pos), pos[1])
      object.rotation.y = turnToward(object.rotation.y, heading, dt * 5)
      line[i].play(b.state === 'jalan' ? 'walk' : 'idle')
      line[i].update(dt, b.state === 'jalan' ? 2.2 : 0)
    })
  }
  const startGame = () => change(async () => {
    if (room) await goTo(null)
    if (!line.length) {
      line = await crowd(['zharif', 'fadhlan', 'danis', 'alifio'], 8)
      for (const c of line) world.add(c.object)
    }
    // Barisan berhenti beberapa meter sebelum tepi danau.
    path = tail(route!(DOORS.kamar, lake), barisan.LENGTH + 9).slice()
    game = barisan.begin()
    for (const c of line) c.object.visible = true
    moveLine(game, 1)
    const { pos, heading } = barisan.pointAt(path, 0)
    const [x, z] = barisan.pointAt(path, game.travelled).pos
    put(free(pos), Math.atan2(x - pos[0], z - pos[1]) || heading)
    // Sedikit dari samping, supaya barisan tidak tertutup badan pemain.
    follow.yaw += 0.3
    stage(true)
  })
  const endGame = (state: 'sampai' | 'tertinggal') => {
    game = null
    if (state === 'sampai') { story.remember('telat', 'tidak'); return next({ nilai: 0.2, relasi: 5 }) }
    let again = false
    converse(tertinggal, () => {
      if (again) return void startGame()
      story.remember('telat', 'ya')
      next()
    }, {}, () => { again = true })
  }

  // --- Praktikum ---

  const showLab = (p: praktikum.Praktikum | null) => { lab = p; screen.show(p) }
  const startLab = () => { showLab(praktikum.mulai()); document.exitPointerLock() }
  const edit = (change: (p: praktikum.Praktikum) => praktikum.Praktikum) => { if (lab && !paused()) showLab(change(lab)) }
  const endLab = (again: boolean) => {
    if (!lab?.selesai || paused()) return
    const { nilai, kata } = praktikum.hasil(lab.benar)
    if (again) return startLab()
    showLab(null)
    story.remember('praktikum', kata)
    next({ nilai })
  }
  screen.onPilih = (i) => edit((p) => praktikum.pilih(p, i))
  screen.onBatal = (from) => edit((p) => praktikum.batal(p, from))
  screen.onPeriksa = () => edit(praktikum.periksa)
  screen.onSelesai = endLab
  input.onUndo = () => screen.onBatal!()
  input.onConfirm = () => (lab?.selesai ? endLab(false) : screen.onPeriksa!())

  // --- Motor ---

  const mount = () => {
    riding = true
    motor.seat.add(player.object)
    player.object.position.set(0, 0, 0)
    player.object.rotation.set(0, 0, 0)
    player.play('sit')
    player.ride(motor.grip)
    follow.reach = 5
  }
  const getOff = () => {
    riding = false
    bike = { ...bike, speed: 0, lean: 0 }
    mover = { pos: dismount(bike, outside.walls), heading: bike.heading, speed: 0 }
    scene.add(player.object)
    player.ride(null)
    follow.reach = 3.2
  }

  // --- Tombol ---

  /** Yang terjadi bila E ditekan sekarang. */
  const action = (): { text: string; run(): void } | null => {
    if (!idle()) return null
    if (riding) return Math.abs(bike.speed) < DISMOUNT_SPEED ? { text: 'Turun', run: getOff } : null
    if (canTalk()) return { text: seatsAt(story.scene!.at) ? 'Duduk bareng' : 'Ngobrol', run: startTalk }
    const s = story.step, desk = here.room?.spots.meja
    if (s?.kind === 'ambil' && room === roomOf(s.at) && desk && distance(mover.pos, desk.pos) < 1.3) {
      return { text: 'Ambil kartu nama', run() { here.room!.items.kartu.visible = false; next() } }
    }
    const bed = room === 'kamar' && here.room!.spots.ranjang
    if (bed && story.status.energi < 100 && distance(mover.pos, bed.pos) < 0.9) return { text: 'Istirahat', run: () => void change(() => story.apply({ energi: 100 })) }
    const shop = !room && !game && (['tanjakan', 'warteg'] as const).find((at) => distance(mover.pos, shopOf(at)!.inside) < 2)
    if (shop && story.scene?.at !== shop) return { text: `Makan (Rp${MEAL_PRICE}rb)`, run: () => void haveMeal(shop) }
    const door = doorway()
    if (door) return { text: DOOR_HINT[door], run: () => void (door === 'keluar' ? leave() : enter(door)) }
    if (unlocked() && !room && distance(mover.pos, bike.pos) < MOUNT_DISTANCE) return { text: 'Naik motor', run: mount }
    if (s?.kind === 'pergi' && s.ride && !room) return { text: s.ride, run: () => void change(() => arrive(s.to)) }
    return null
  }
  const showMenu = () => { menuShownAt = performance.now(); bike = { ...bike, speed: 0 }; menu.show(!talk && !lab); hud.askClick(false); document.exitPointerLock() }
  const toggleMap = () => {
    if (!playing || talk || lab || menu.open || busy) return
    minimap.toggleBig()
    if (!minimap.big) return lock()
    bike = { ...bike, speed: 0 }
    hud.askClick(false)
    document.exitPointerLock()
  }
  canvas.addEventListener('click', () => { if (idle()) lock() })
  // Saat kursor terkunci, Esc hanya melepas kunci dan tidak sampai ke halaman.
  document.addEventListener('pointerlockchange', () => {
    // Kunci yang diminta tepat sebelum percakapan atau praktikum dibuka baru datang sekarang.
    if (document.pointerLockElement && (talk || lab)) return document.exitPointerLock()
    if (document.pointerLockElement) hud.askClick(false)
    else if (idle()) showMenu()
  })
  menu.onClose = () => { if (!talk && !lab) lock() }
  hud.onAdvance = advance
  hud.onChoice = choose
  input.onChoice = (i) => { if (!lab) choose(i); else if (!lab.selesai) screen.onPilih!(i); else if (i < 2) endLab(i === 1 && lab.benar < praktikum.SOAL.length) }
  input.onMenu = () => {
    if (!playing || busy) return
    if (minimap.big) return toggleMap()
    if (!menu.open) showMenu()
    else if (performance.now() - menuShownAt > 300) menu.close()
  }
  input.onMap = toggleMap
  // Pindah tab atau aplikasi saat kursor tidak terkunci tidak memunculkan menu, jadi motor dan mini-game dihentikan di sini.
  window.addEventListener('blur', () => {
    bike = { ...bike, speed: 0 }
    if (playing && !paused() && !talk && ((lab && !lab.selesai) || game)) showMenu()
  })
  input.onInteract = () => {
    if (closePhoto) return closePhoto()
    if (talk) return advance()
    action()?.run()
  }
  void startScreen.started.then((chosen) => {
    name = chosen.nama
    story = new Story(CHAPTERS, chosen)
    story.onMission = save
    save()
    playing = true
    lock()
    if (story.chapter) void openChapter()
    else void hold(async () => { await cast.load(FRIENDS); route ??= createRouter(map) })
  })

  // --- Setiap frame ---

  let guide: { goal: P2; from: P2; path: P2[] } | null = null
  /** Tujuan sekarang di peta, beserta rute yang dihitung ulang setelah pemain cukup jauh berpindah. */
  const showGoal = () => {
    const s = story.step
    const at = s && ('to' in s ? s.to : 'at' in s ? s.at : null)
    if (!at || (roomOf(at) && roomOf(at) === room) || !route) { guide = null; return minimap.showGoal(null) }
    const goal = placeAt(at), from = room ? DOORS[room] : mover.pos
    if (guide?.goal !== goal || distance(guide.from, from) > 8) guide = { goal, from, path: route(from, goal) }
    minimap.showGoal(goal, guide.path)
  }
  /** Keterangan di bawah tujuan: sisa jalan, atau jarak dari barisan. */
  const progress = (): string => {
    if (game) return game.late > 0 ? 'Kamu tertinggal, ayo lari!' : `${Math.round(game.behind / 5) * 5} m di belakang barisan`
    const left = guide && !talk ? routeLength(guide.path) : 0
    return left > ARRIVED ? `${Math.round(left / 10) * 10} m lagi` : ''
  }
  const eye = new THREE.Vector3()
  let kept = story.status
  const update = (elapsed: number) => {
    // Jeda panjang, misalnya pindah tab, tidak menghabiskan waktu atau energi.
    const dt = Math.min(elapsed, 0.1)
    const s = story.step
    // Di jelajah bebas tidak ada akhir misi, jadi setiap perubahan langsung disimpan.
    if (playing && !story.chapter && story.status !== kept) { kept = story.status; save() }
    const controls = idle() && !seat ? input.state() : STILL
    if (riding) {
      bike = ride(bike, controls, dt, rideWalls)
      mover = { pos: bike.pos, heading: bike.heading, speed: 0 }
      motor.update(bike, dt)
      motor.object.position.y = ground.height(bike.pos)
      player.update(dt)
      if (Math.abs(bike.speed) > 1) follow.settle(bike.heading, dt)
    } else {
      mover = step(mover, controls, follow.yaw, dt, here.walls, story.status.energi <= 0)
      if (mover.speed > WALK_SPEED + 0.5) ran += mover.speed * dt
      if (ran >= METERS_PER_ENERGY) { ran -= METERS_PER_ENERGY; story.apply({ energi: -1 }) }
      // Motor yang parkir dan orang lain mendorong pemain ke samping, bukan ditembus.
      if (!seat && !shot) for (const [x, z] of [...(motor.object.visible ? [bike.pos] : []), ...cast.standing(), ...(game ? linePlaces() : [])]) {
        const dx = mover.pos[0] - x, dz = mover.pos[1] - z, away = Math.hypot(dx, dz)
        if (away < 0.6 && away > 1e-3) mover.pos = here.walls.move(mover.pos, [x + (dx / away) * 0.6, z + (dz / away) * 0.6], RADIUS)
      }
    }
    if (game && !paused() && !talk) {
      for (let i = 0; i < rush && game.state === 'jalan'; i++) game = barisan.advance(game, path, mover.pos, dt)
      moveLine(game, dt)
      if (game.state !== 'jalan') endGame(game.state)
    } else if (!game && line.some((c) => c.object.visible)) {
      // Barisan yang sudah bubar memberi jalan kepada pemain.
      for (const c of line) {
        const { position } = c.object, [x, z] = barisan.aside([position.x, position.z], mover.pos)
        position.set(x, ground.height([x, z]), z)
        c.play('idle')
        c.update(dt)
      }
      if (distance(mover.pos, linePlaces()[0]) > 70) hideLine()
    }
    if (lab && !lab.selesai && !paused()) showLab(praktikum.detik(lab, dt * rush))
    motor.object.visible = !room && unlocked()
    if (!riding) {
      const partner = talk && cast.speaker && cast.where(cast.speaker)
      if (seat) mover = { ...seat, speed: 0 }
      else if (partner) mover.heading = turnToward(mover.heading, Math.atan2(partner[0] - mover.pos[0], partner[1] - mover.pos[1]), dt * 6)
      player.object.position.set(mover.pos[0], here.floor.height(mover.pos), mover.pos[1])
      player.object.rotation.y = mover.heading
      player.play(seat ? 'sit' : mover.speed < 0.15 ? 'idle' : mover.speed < 2.6 ? 'walk' : 'run')
      player.update(dt, mover.speed)
    }
    catchUp()
    const host = s?.kind === 'ngobrol' && !talk ? cast.where(s.who) : null
    cast.update(dt, shot ? [shot.eye.x, shot.eye.z] : mover.pos, host && distance(host, mover.pos) < WAVE_DISTANCE ? (s as { who: CastId }).who : null)
    if (idle() && s?.kind === 'pergi' && arrived(s.to)) next()

    const can = action()
    hud.showHint(can && `E - ${can.text}`)
    hud.showSpeed(riding ? bike.speed : null)
    showGoal()
    hud.showObjective(story.chapter?.semester ?? 0, playing && !shot ? story.objective || null : null, progress())
    hud.showStatus(playing && !shot ? story.status : null, story.semesters)
    const fov = riding ? 60 + 8 * Math.max(0, bike.speed / MAX_SPEED) : 60
    if (Math.abs(fov - camera.fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 3)
      camera.updateProjectionMatrix()
      view.csm.updateFrustums()
    }
    if (playing) minimap.update(room ? DOORS[room] : mover.pos, mover.heading, motor.object.visible ? bike.pos : null)
    const at = focus ?? mover.pos
    // Saat duduk, kamera memandang lebih rendah supaya mejanya tidak tertutup kotak percakapan.
    eye.set(at[0], here.floor.height(at) - (seat && focus ? 0.5 : 0), at[1])
    if (shot) { camera.position.copy(shot.eye); camera.lookAt(shot.look) } else follow.update(eye, dt, here.view, here.floor)
  }
  if (import.meta.env.DEV) {
    Object.assign(window, {
      __test: {
        teleport: (px: number, pz: number) => { mover = { ...mover, pos: [px, pz], speed: 0 } },
        look: (yaw: number, pitch = 0.12) => { follow.yaw = yaw; follow.pitch = pitch },
        player: () => mover,
        bike: () => bike,
        riding: () => riding,
        nearMotor: () => { mover = { ...mover, pos: dismount(bike, outside.walls), speed: 0 } },
        openRoad: () => { bike = { ...bike, pos: [-90, -304.65], heading: -Math.PI / 2, speed: 0 }; motor.update(bike, 0) },
        distance: (d: number) => { follow.reach = d },
        frame: (dt: number) => update(dt),
        /** Ke depan teman di adegan sekarang. */
        toScene: () => { const at = story.scene!.at, shop = shopOf(at), [x, z] = placeAt(at); if (here.room) return put(here.walls.nearestFree([...staged!.spots.values()][0].pos, RADIUS), Math.PI); put(shop ? [...shop.inside] : free([x, z + 2]), Math.PI) },
        /** Ke tujuan langkah sekarang. */
        toGoal: () => { const s = story.step; if (s && 'to' in s) put(free(placeAt(s.to)), 0) },
        toDesk: () => put([...here.room!.spots.meja.pos], Math.PI / 2),
        step: () => story.step?.kind ?? null,
        mission: () => story.mission?.name ?? null,
        saved: () => story.toSave(),
        line: () => game && { ...game },
        /** Berjalan tepat di ekor barisan. */
        keepUp: () => { if (game) mover = { ...mover, pos: barisan.pointAt(path, game.travelled - 2).pos } },
        lake: () => lake,
        rush: (n: number) => { rush = n },
        /** Titik-titik ruangan yang sedang dimasuki. */
        points: () => here.room && { door: here.room.door, desk: here.room.spots.meja?.pos, seat: here.room.seats[LAB_SEATS[0]]?.pos },
        goal: () => { const s = story.step; return s && ('to' in s ? placeAt(s.to) : 'at' in s ? placeAt(s.at) : null) },
        busy: () => busy > 0,
        walking: (id: CastId) => cast.walking(id),
        where: (id: CastId) => cast.where(id),
        atShop: (i: number) => {
          const { door, inside } = shops[i], dx = door[0] - inside[0], dz = door[1] - inside[1], d = Math.hypot(dx, dz)
          mover = { ...mover, pos: [door[0] + (dx / d) * 7, door[1] + (dz / d) * 7], speed: 0 }
          follow.yaw = Math.atan2(dx, dz)
        },
        shop: (i: number) => ({ door: shops[i].door, inside: shops[i].inside }),
        inShop: (i: number) => Math.hypot(mover.pos[0] - shops[i].inside[0], mover.pos[1] - shops[i].inside[1]) < 1,
        furnished: () => world.furnished(),
        room: () => room,
        spawn: () => here.room?.spawn.pos,
        atDoor: (id: RoomId) => { put(free(DOORS[id]), 0); return mover.pos },
        toExit: () => { if (here.room) put([...here.room.door], 0) },
        enter: (id: RoomId) => enter(id),
        lab: () => lab && { ...lab },
        inside: (i: number) => put([...shops[i].inside], 0),
        sit: (i: number) => { seat = here.room!.seats[i] },
        floor: () => here.floor.height(mover.pos),
        stuck: () => here.walls.blocked(mover.pos, RADIUS - 0.01),
        time: () => world.time(),
        /** Mengumpulkan enam orang di tepi danau, atau di kursi warung ke-`shop`. */
        gather: async (shop: number | null) => {
          const friends = FRIENDS
          await cast.load(friends)
          if (shop === null) {
            const center = lake
            circle(center, 0, 5, free).forEach((s, i) => cast.place(friends[i], s.pos, s.heading, 'berdiri'))
            seat = null
            mover = { pos: [center[0], center[1] + 1.1], heading: Math.PI, speed: 0 }
          } else {
            const { seats } = shops[shop]
            friends.forEach((id, i) => cast.place(id, seats[i + 1].pos, seats[i + 1].heading, 'duduk', ground.height(seats[i + 1].pos)))
            seat = seats[0]
          }
        },
        laugh: (id: CastId) => cast.laughing.add(id),
        name: () => name,
        status: () => story.status,
        effect: (e: Effect) => story.apply(e),
      },
    })
  }
  return { update, async loadRest() { await Promise.all([player.loadRest(), cast.loadRest()]) } }
}

/** Bagian akhir jalur sepanjang `long` meter, tanpa beberapa meter terakhir di tepi danau. */
function tail(path: P2[], long: number): P2[] {
  const total = routeLength(path), from = Math.max(0, total - long), end = total - 9
  const inner: P2[] = []
  let passed = 0
  path.forEach((p, i) => {
    if (i) passed += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
    if (passed > from && passed < end) inner.push(p)
  })
  return [barisan.pointAt(path, from).pos, ...inner, barisan.pointAt(path, end).pos]
}
