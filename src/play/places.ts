import type * as THREE from 'three'
import { BANGKU, DOORS, SPOTS } from '../map/places.ts'
import type { P2 } from '../map/types.ts'
import { Collider } from '../player/collision.ts'
import { nearestRoadPoint, RADIUS } from '../player/movement.ts'
import { eat } from '../story/status.ts'
import type { PlaceId } from '../story/story.ts'
import { createDishes } from '../world/dishes.ts'
import { fillHall } from '../world/audience.ts'
import { createDormRoom } from '../world/rooms/asrama.ts'
import { createHall } from '../world/rooms/aula.ts'
import { daylight, furnish, type RoomPaint } from '../world/rooms/builder.ts'
import { createKosRoom } from '../world/rooms/kos.ts'
import { createLab } from '../world/rooms/lab.ts'
import { createHearingRoom } from '../world/rooms/sidang.ts'
import type { Warung } from '../world/warung.ts'
import { distance, type Area, type Seat, type Session } from './session.ts'

/** Tepi selatan Danau Galau, menghadap air. */
export const START: P2 = [38, -186]
/** Lapangan di depan Tokong Nanas, di antara jalan masuk dan kanopinya. */
const NANAS: P2 = [-106, -227]
/** Jarak yang dianggap sudah sampai di tujuan (m). */
export const ARRIVED = 7
const DOOR_DISTANCE = 1.8
/** Kursi lab untuk pemain dan Zharif di sebelahnya; yang lain berdiri di samping meja. */
const LAB_SEATS = [10, 11]
/** Dua tempat di bangku danau; pemain di sebelah lampu. */
const BANGKU_SEATS: Seat[] = [0.3, -0.3].map((side) => ({ pos: [BANGKU.pos[0] + Math.cos(BANGKU.heading) * side, BANGKU.pos[1] - Math.sin(BANGKU.heading) * side], heading: BANGKU.heading }))

/** Jumlah semester yang harus selesai sebelum pintunya bisa dibuka. */
const OPENS: Partial<Record<RoomId, number>> = { kos: 2, aula: 8 }
const ROOMS = { kamar: createDormRoom, kelas: createLab, kos: createKosRoom, sidang: createHearingRoom, aula: createHall }
export type RoomId = keyof typeof ROOMS
export const DOOR_HINT: Record<RoomId | 'keluar', string> = { kamar: 'Masuk kamar', kelas: 'Masuk kelas', kos: 'Masuk kos', sidang: 'Masuk ruang sidang', aula: 'Masuk aula', keluar: 'Keluar' }

export type Places = ReturnType<typeof createPlaces>

export function createPlaces(g: Session) {
  const { world, outside, follow } = g, { shops, map } = world
  const free = (p: P2) => (g.room ? g.here : outside).walls.nearestFree(p, RADIUS)

  const interiors = new Map<RoomId, Promise<Area>>()
  let paint: Promise<RoomPaint> | null = null
  /** Ruangan dimuat sekali, saat pertama kali dibutuhkan. */
  const loadRoom = (id: RoomId) => {
    if (!interiors.has(id)) {
      const room = build(id)
      interiors.set(id, room)
      // Yang gagal tidak disimpan, supaya bisa dicoba lagi.
      room.catch(() => { interiors.delete(id); paint = null })
    }
    return interiors.get(id)!
  }
  const build = async (id: RoomId): Promise<Area> => {
    const it = ROOMS[id](await (paint ??= world.paint()))
    await furnish(it)
    if (id === 'aula') await fillHall(it)
    it.group.visible = false
    world.add(it.group)
    return { walls: new Collider(it.solids), view: new Collider(it.walls), floor: { height: it.rise ?? (() => 0), ceiling: () => it.height }, room: it }
  }
  const roomOf = (at: PlaceId): RoomId | null => (at in ROOMS ? at as RoomId : null)
  const shopOf = (at: PlaceId): Warung | null => (at === 'tanjakan' ? shops[0] : at === 'warteg' ? shops[1] : null)
  const lake = outside.walls.nearestFree(START, 2.2), square = outside.walls.nearestFree(NANAS, 2.2)
  /** Titik tujuan di dunia luar. */
  const grounds: Record<Exclude<PlaceId, 'warteg' | 'tanjakan'>, P2> = { ...DOORS, ...SPOTS, asrama: DOORS.kamar, nanas: square, danau: lake, bangku: BANGKU.pos }
  const placeAt = (at: PlaceId): P2 => (at === 'tanjakan' || at === 'warteg' ? shopOf(at)!.door : grounds[at])
  const arrived = (at: PlaceId) => {
    if (roomOf(at)) return g.room === roomOf(at)
    return !g.room && distance(g.mover.pos, placeAt(at)) < (shopOf(at) ? 4 : ARRIVED)
  }
  /** Kursi yang dipakai di tempat itu; yang pertama untuk pemain. */
  const seatsAt = (at: PlaceId): Seat[] | null => shopOf(at)?.seats ?? (at === 'kelas' ? LAB_SEATS.map((i) => g.here.room!.seats[i]) : at === 'kos' || at === 'aula' ? g.here.room!.seats : at === 'bangku' ? BANGKU_SEATS : null)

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
    const { story, seatAt } = g
    serve(null)
    if (seatAt && shopOf(seatAt)) {
      const key = `makan${story.semesters}`
      story.status = eat(story.status, !(key in story.memory))
      story.remember(key, 'ya')
    }
    g.seat = g.seatAt = g.focus = null
    follow.reach = 3.2
  }
  /** Tempat berdiri di samping kursi yang sedang diduduki. */
  const beside = (): P2 => (g.seatAt && shopOf(g.seatAt) ? [...shopOf(g.seatAt)!.inside] : g.here.walls.nearestFree(g.mover.pos, RADIUS))
  /** Menaruh pemain; kamera di belakangnya. */
  const put = (pos: P2, heading: number) => {
    release()
    g.mover = { pos, heading, speed: 0 }
    follow.yaw = heading + Math.PI
    follow.pitch = 0.12
  }
  const goTo = async (next: RoomId | null) => {
    g.shot = null
    const place = next ? await loadRoom(next) : outside
    if (g.here.room) g.here.room.group.visible = false
    if (place.room) {
      place.room.group.visible = true
      daylight(place.room, world.time())
      // Setelah hari wisuda aulanya kosong.
      if (place.room.audience) place.room.audience.visible = g.story.chapter !== null
      if (place.room.items.kartu) place.room.items.kartu.visible = g.story.step?.kind === 'ambil'
    }
    world.indoors(place.room !== null)
    g.here = place
    g.room = next
  }
  /** Tempat berkumpul: di dalam ruangan di tengahnya, selain itu titik tujuannya. */
  const meetingAt = (at: PlaceId): P2 => (roomOf(at) && g.here.room?.spots.tengah?.pos) || placeAt(at)
  const outdoorsAt = (door: P2) => {
    const road = nearestRoadPoint(door, map.roads)
    put(free(door), Math.atan2(road[0] - door[0], road[1] - door[1]))
  }
  /** Memindahkan pemain ke sebuah tempat, tanpa transisi. */
  const arrive = async (at: PlaceId) => {
    await goTo(roomOf(at))
    const shop = shopOf(at), [x, z] = placeAt(at)
    if (g.here.room) put([...g.here.room.spawn.pos], g.here.room.spawn.heading)
    else if (at === 'asrama') outdoorsAt(DOORS.kamar)
    // Menghadap gedungnya, supaya latarnya bukan lapangan.
    else if (at === 'gedung') { const [ex, ez] = DOORS.aula, turn = Math.atan2(ex - x, ez - z); put(free([x - Math.sin(turn) * 2.4, z - Math.cos(turn) * 2.4]), turn) }
    else if (shop) put([...shop.inside], Math.atan2(shop.inside[0] - shop.door[0], shop.inside[1] - shop.door[1]))
    else put(free([x, z + 2.4]), Math.PI)
  }
  const leave = async () => { const door = DOORS[g.room!]; await goTo(null); outdoorsAt(door) }
  /** Pintu yang bisa dilewati dari sini. */
  const doorway = (): RoomId | 'keluar' | null => {
    if (g.seat || g.riding || g.active) return null
    if (g.here.room) return distance(g.mover.pos, g.here.room.door) < DOOR_DISTANCE ? 'keluar' : null
    // Kamar kos baru ditempati di semester 3, dan aula baru dibuka di hari wisuda; sebelum itu isinya membocorkan cerita.
    return (Object.keys(DOORS) as RoomId[]).find((id) => distance(g.mover.pos, DOORS[id]) < DOOR_DISTANCE && g.story.semesters >= (OPENS[id] ?? 0)) ?? null
  }

  return { loadRoom, free, lake, roomOf, shopOf, placeAt, meetingAt, arrived, seatsAt, serve, release, beside, put, goTo, arrive, leave, doorway }
}
