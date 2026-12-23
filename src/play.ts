import * as THREE from 'three'
import type { Quality } from './core/quality.ts'
import type { View } from './core/renderer.ts'
import { DOORS } from './map/places.ts'
import type { MapData, P2 } from './map/types.ts'
import { FollowCamera, type Room } from './player/camera.ts'
import { Cast, circle } from './player/cast.ts'
import { loadCharacter } from './player/character.ts'
import { Collider } from './player/collision.ts'
import { Input } from './player/input.ts'
import { nearestRoadPoint, RADIUS, step, WALK_SPEED, turnToward, type Mover } from './player/movement.ts'
import { dismount, MAX_SPEED, ride, type Rider } from './player/riding.ts'
import { ario as arioScript, arioLagi } from './story/ario.ts'
import { browserStorage } from './core/storage.ts'
import { CHAPTERS } from './story/chapters.ts'
import { Dialogue } from './story/dialogue.ts'
import { fresh, store } from './story/save.ts'
import type { Effect } from './story/status.ts'
import { Story, type CastId } from './story/story.ts'
import type { Hud } from './ui/hud.ts'
import { PauseMenu, type StartScreen } from './ui/menu.ts'
import { Minimap } from './ui/minimap.ts'
import type { Motor } from './world/motor.ts'
import type { TimeOfDay } from './world/sky.ts'
import { createDormRoom, createLab, furnish, type Interior, type RoomPaint } from './world/rooms.ts'
import type { Warung } from './world/warung.ts'

/** Tepi selatan Danau Galau, menghadap air. */
export const START: P2 = [38, -186]
export const ARIO: P2 = [32, -193]
const TALK_DISTANCE = 2.5
const MOUNT_DISTANCE = 2
/** Turun hanya boleh saat hampir berhenti (m/s). */
const DISMOUNT_SPEED = 1
const WAVE_DISTANCE = 14
/** Jarak lari yang menghabiskan satu energi (m). */
const METERS_PER_ENERGY = 50
const DOOR_DISTANCE = 1.8
const ROOMS = { kamar: createDormRoom, kelas: createLab }
export type RoomId = keyof typeof ROOMS
const DOOR_HINT: Record<RoomId | 'keluar', string> = { kamar: 'E - Masuk kamar', kelas: 'E - Masuk kelas', keluar: 'E - Keluar' }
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
  /** Memuat tekstur ruang dalam. */
  paint(): Promise<RoomPaint>
}
export interface Play {
  update(dt: number): void
  /** Aset yang tidak dibutuhkan di detik pertama. */
  loadRest(): Promise<void>
}

export async function createPlay(world: World): Promise<Play> {
  const { map, view, canvas, ui, hud, startScreen, quality, motor, shops, ground, buildings, water, setTime } = world
  const { scene, camera } = view
  const arioAt = world.free(ARIO, 0.8)
  const { obstacles } = world
  const outside = { walls: new Collider(obstacles, [], water), view: buildings, floor: ground, room: null as Interior | null }
  /** Tempat pemain sekarang: dunia luar atau satu ruangan. */
  let here = outside, room: RoomId | null = null, busy = false
  /** Motor tidak boleh masuk lewat pintu warung. */
  const rideWalls = new Collider([...obstacles, ...shops.map((s) => s.doorway)], [], water)
  const input = new Input(window)
  const follow = new FollowCamera(camera, canvas)
  let mover: Mover = { pos: outside.walls.nearestFree(START, RADIUS), heading: Math.PI, speed: 0 }
  let playing = false, met = false, name = '', menuShownAt = 0, ran = 0
  let story = new Story(CHAPTERS, fresh(''))
  const save = () => store(story.toSave(), browserStorage())
  let talk: Dialogue | null = null
  let riding = false
  const parked = outside.walls.nearestFree(nearestRoadPoint([START[0] + 4, START[1] + 3], map.roads), 0.6)
  let bike: Rider = { pos: parked, heading: Math.PI * 0.6, speed: 0, lean: 0, steer: 0 }
  motor.update(bike, 0)
  const cast = new Cast(world.add)
  cast.floor = ground.height
  const [player] = await Promise.all([loadCharacter('pemain'), cast.load(['ario'])])
  cast.place('ario', arioAt, 0, 'berdiri')
  /** Tempat duduk pemain, atau null bila berdiri. */
  let seat: { pos: P2; heading: number } | null = null
  const minimap = new Minimap(ui, map)
  const menu = new PauseMenu(ui, quality, () => {
    const from = riding ? bike.pos : mover.pos
    const pos = here.room ? here.room.spawn.pos : (riding ? rideWalls : here.walls).nearestFree(nearestRoadPoint(from, map.roads), riding ? 0.55 : RADIUS)
    if (riding) bike = { ...bike, pos, speed: 0 }
    mover = { ...mover, pos, speed: 0 }
  })

  // Browser boleh menolak mengunci kursor, misalnya sesaat setelah Esc; klik berikutnya mencoba lagi.
  const lock = () => { Promise.resolve(canvas.requestPointerLock()).catch(() => hud.askClick(true)) }
  const paused = () => busy || menu.open || minimap.big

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
  /** Menaruh pemain; kamera di belakangnya. */
  const put = (pos: P2, heading: number) => {
    seat = null
    mover = { pos, heading, speed: 0 }
    follow.yaw = heading + Math.PI
    follow.pitch = 0.12
  }
  const goTo = async (next: RoomId | null) => {
    const place = next ? await loadRoom(next) : outside
    if (here.room) here.room.group.visible = false
    if (place.room) place.room.group.visible = true
    motor.object.visible = !place.room
    world.indoors(place.room !== null)
    here = place
    room = next
  }
  /** Menjalankan perubahan tempat di balik layar gelap. */
  const change = async (work: () => Promise<void> | void) => {
    if (busy) return
    busy = true
    try { await hud.dark(work) } finally { busy = false }
  }
  const enter = (id: RoomId) => change(async () => { await goTo(id); put([...here.room!.spawn.pos], here.room!.spawn.heading) })
  const leave = () => change(async () => {
    const door = DOORS[room!], from = nearestRoadPoint(door, map.roads)
    await goTo(null)
    put(outside.walls.nearestFree(door, RADIUS), Math.atan2(from[0] - door[0], from[1] - door[1]))
  })
  /** Pintu yang bisa dilewati dari sini. */
  const doorway = (): RoomId | 'keluar' | null => {
    if (!playing || talk || seat || riding || paused()) return null
    const close = (p: P2) => Math.hypot(mover.pos[0] - p[0], mover.pos[1] - p[1]) < DOOR_DISTANCE
    if (here.room) return close(here.room.door) ? 'keluar' : null
    return (Object.keys(DOORS) as RoomId[]).find((id) => close(DOORS[id])) ?? null
  }
  const canTalk = () => playing && !talk && !riding && !seat && !paused() && cast.near(mover.pos, TALK_DISTANCE) === 'ario'
  const canMount = () => playing && !talk && !paused() && !riding && !room && Math.hypot(mover.pos[0] - bike.pos[0], mover.pos[1] - bike.pos[1]) < MOUNT_DISTANCE
  const canDismount = () => riding && !paused() && Math.abs(bike.speed) < DISMOUNT_SPEED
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
  const showMenu = () => { menuShownAt = performance.now(); bike = { ...bike, speed: 0 }; menu.show(!talk); hud.askClick(false); document.exitPointerLock() }
  const toggleMap = () => {
    if (!playing || talk || menu.open) return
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

  world.add(player.object)
  world.add(motor.object)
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
    if (minimap.big) return toggleMap()
    if (!menu.open) showMenu()
    else if (performance.now() - menuShownAt > 300) menu.close()
  }
  input.onMap = toggleMap
  // Pindah tab saat kursor tidak terkunci tidak memunculkan menu, jadi motor dihentikan di sini.
  window.addEventListener('blur', () => { bike = { ...bike, speed: 0 } })
  input.onInteract = () => {
    if (talk) return advance()
    if (canDismount()) return getOff()
    const door = doorway()
    if (!canTalk() && door) return void (door === 'keluar' ? leave() : enter(door))
    if (!canTalk()) return canMount() ? mount() : undefined
    talk = new Dialogue(met ? arioLagi : arioScript, 'mulai', { nama: name })
    if (!met) world.preloadSky('sore')
    document.exitPointerLock()
    refresh()
  }
  void startScreen.started.then((chosen) => {
    name = chosen.nama
    story = new Story(CHAPTERS, chosen)
    story.onMission = save
    save()
    playing = true
    lock()
  })

  const eye = new THREE.Vector3()
  const update = (dt: number) => {
    const controls = playing && !talk && !seat && !paused() ? input.state() : STILL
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
      // Motor yang parkir dan teman mendorong pemain ke samping, bukan ditembus.
      if (!seat) for (const [x, z] of [...(room ? [] : [bike.pos]), ...cast.standing()]) {
        const dx = mover.pos[0] - x, dz = mover.pos[1] - z, away = Math.hypot(dx, dz)
        if (away < 0.6 && away > 1e-3) mover.pos = here.walls.move(mover.pos, [x + (dx / away) * 0.6, z + (dz / away) * 0.6], RADIUS)
      }
    }
    const partner = talk && cast.where('ario')
    cast.speaker = talk ? 'ario' : null
    if (!riding) {
      if (seat) mover = { ...seat, speed: 0 }
      else if (partner) mover.heading = turnToward(mover.heading, Math.atan2(partner[0] - mover.pos[0], partner[1] - mover.pos[1]), dt * 6)
      player.object.position.set(mover.pos[0], here.floor.height(mover.pos), mover.pos[1])
      player.object.rotation.y = mover.heading
      player.play(seat ? 'sit' : mover.speed < 0.15 ? 'idle' : mover.speed < 2.6 ? 'walk' : 'run')
      player.update(dt, mover.speed)
    }
    cast.update(dt, mover.pos, !met && !talk && cast.near(mover.pos, WAVE_DISTANCE) === 'ario' ? 'ario' : null)
    const door = doorway()
    hud.showHint(canTalk() ? 'E - Ngobrol' : door ? DOOR_HINT[door] : canMount() ? 'E - Naik motor' : canDismount() ? 'E - Turun' : null)
    hud.showSpeed(riding ? bike.speed : null)
    hud.showObjective(story.chapter?.semester ?? 0, playing ? story.objective || null : null)
    hud.showStatus(playing ? story.status : null, story.semesters)
    const fov = riding ? 60 + 8 * Math.max(0, bike.speed / MAX_SPEED) : 60
    if (Math.abs(fov - camera.fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 3)
      camera.updateProjectionMatrix()
      view.csm.updateFrustums()
    }
    if (playing) minimap.update(room ? DOORS[room] : mover.pos, mover.heading, bike.pos)
    eye.set(mover.pos[0], here.floor.height(mover.pos), mover.pos[1])
    follow.update(eye, dt, here.view, here.floor)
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
        nearArio: () => { mover = { ...mover, pos: outside.walls.nearestFree([arioAt[0] + 1.2, arioAt[1] + 1.2], RADIUS), speed: 0 } },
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
        atDoor: (id: RoomId) => { put(outside.walls.nearestFree(DOORS[id], RADIUS), 0); return mover.pos },
        toExit: () => { if (here.room) put([...here.room.door], 0) },
        enter: (id: RoomId) => enter(id),
        sit: (i: number) => { seat = here.room!.seats[i] },
        floor: () => here.floor.height(mover.pos),
        stuck: () => here.walls.blocked(mover.pos, RADIUS - 0.01),
        time: () => world.time(),
        /** Mengumpulkan enam orang di tepi danau, atau di kursi warung ke-`shop`. */
        gather: async (shop: number | null) => {
          const friends = ['ario', 'danis', 'zharif', 'alifio', 'fadhlan'] as const
          await cast.load([...friends])
          if (shop === null) {
            const center = outside.walls.nearestFree(START, 2.5)
            circle(center, 0, 5, (p) => outside.walls.nearestFree(p, RADIUS)).forEach((s, i) => cast.place(friends[i], s.pos, s.heading, 'berdiri'))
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
  return { update, async loadRest() { await cast.loadRest() } }
}
