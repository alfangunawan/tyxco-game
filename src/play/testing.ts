import * as THREE from 'three'
import * as barisan from '../games/barisan.ts'
import { DOORS } from '../map/places.ts'
import type { P2 } from '../map/types.ts'
import { circle } from '../player/cast.ts'
import { RADIUS } from '../player/movement.ts'
import { dismount } from '../player/riding.ts'
import type { Effect } from '../story/status.ts'
import { FRIENDS, type CastId } from '../story/story.ts'
import type { TimeOfDay } from '../world/sky.ts'
import type { createAntar } from './antar.ts'
import type { createKuis } from './kuis.ts'
import type { createBarisan } from './barisan.ts'
import type { createPanggung } from './panggung.ts'
import type { Mixer } from '../audio/mixer.ts'
import type { Places, RoomId } from './places.ts'
import type { Session } from './session.ts'
import type { Staging } from './staging.ts'
import type { createSusun } from './susun.ts'

interface Parts {
  mixer: Mixer
  places: Places
  staging: Staging
  barisan: ReturnType<typeof createBarisan>
  panggung: ReturnType<typeof createPanggung>
  susun: Record<string, ReturnType<typeof createSusun>>
  antar: Record<string, ReturnType<typeof createAntar>>
  kuis: Record<string, ReturnType<typeof createKuis>>
  tossed(): number
  update(dt: number): void
  enter(id: RoomId): Promise<void>
}

/** Jalan pintas untuk tes dan foto, hanya di mode dev. */
export function exposeForTests(g: Session, { mixer, places, staging, barisan: line, panggung, susun, antar, kuis, tossed, update, enter }: Parts) {
  const antaran = () => Object.values(antar).find((a) => a.state)
  const { world, outside, cast, follow } = g, { put, free, placeAt, shopOf } = places, { shops, ground } = world
  Object.assign(window, {
    __test: {
      teleport: (px: number, pz: number) => { g.mover = { ...g.mover, pos: [px, pz], speed: 0 } },
      look: (yaw: number, pitch = 0.12) => { follow.yaw = yaw; follow.pitch = pitch },
      player: () => g.mover,
      bike: () => g.bike,
      riding: () => g.riding,
      nearMotor: () => { g.mover = { ...g.mover, pos: dismount(g.bike, outside.walls), speed: 0 } },
      openRoad: () => { g.bike = { ...g.bike, pos: [-90, -304.65], heading: -Math.PI / 2, speed: 0 }; world.motor.update(g.bike, 0) },
      distance: (d: number) => { follow.reach = d },
      frame: (dt: number) => update(dt),
      /** Ke depan teman di adegan sekarang. */
      toScene: () => {
        const at = g.story.scene!.at, shop = shopOf(at), [x, z] = placeAt(at)
        if (g.here.room) return put(g.here.walls.nearestFree(staging.first()!, RADIUS), Math.PI)
        put(shop ? [...shop.inside] : free([x, z + 1.2]), Math.PI)
      },
      /** Ke tujuan langkah sekarang. */
      toGoal: () => { const s = g.story.step; if (s && 'to' in s) put(free(placeAt(s.to)), 0) },
      toDesk: () => put([...g.here.room!.spots.meja.pos], Math.PI / 2),
      step: () => g.story.step?.kind ?? null,
      mission: () => g.story.mission?.name ?? null,
      saved: () => g.story.toSave(),
      line: () => line.state && { ...line.state },
      /** Berjalan tepat di ekor barisan. */
      keepUp: () => { if (line.state) g.mover = { ...g.mover, pos: barisan.pointAt(line.path, line.state.travelled - 2).pos } },
      lake: () => places.lake,
      rush: (n: number) => { g.rush = n },
      /** Titik-titik ruangan yang sedang dimasuki. */
      points: () => g.here.room && { door: g.here.room.door, desk: g.here.room.spots.meja?.pos, seat: places.seatsAt(g.room!)?.[0].pos },
      goal: () => { const s = g.story.step; return s && ('to' in s ? placeAt(s.to) : 'at' in s ? placeAt(s.at) : null) },
      busy: () => g.busy > 0,
      walking: (id: CastId) => cast.walking(id),
      where: (id: CastId) => cast.where(id),
      atShop: (i: number) => {
        const { door, inside } = shops[i], dx = door[0] - inside[0], dz = door[1] - inside[1], d = Math.hypot(dx, dz)
        g.mover = { ...g.mover, pos: [door[0] + (dx / d) * 7, door[1] + (dz / d) * 7], speed: 0 }
        follow.yaw = Math.atan2(dx, dz)
      },
      shop: (i: number) => ({ door: shops[i].door, inside: shops[i].inside }),
      inShop: (i: number) => Math.hypot(g.mover.pos[0] - shops[i].inside[0], g.mover.pos[1] - shops[i].inside[1]) < 1,
      furnished: () => world.furnished(),
      room: () => g.room,
      gowned: () => ['pemain' as const, ...FRIENDS].filter((id) => (id === 'pemain' ? g.player.cap : cast.cap(id))),
      panggung: () => ({ fase: panggung.fase }),
      toRector: () => { const { pos, heading } = g.here.room!.spots.panggung; g.mover = { pos: [...pos], heading, speed: 0 } },
      /** Tinggi topi terendah saat dilempar dan dipotret (m). */
      tossed: () => tossed(),
      /** 0: kuncir topi pemain di kiri, 1: di kanan. */
      tassel: () => (g.player.cap ? (-0.75 - g.player.cap.children[1].rotation.y) / (Math.PI - 1.5) : null),
      /** Isi layar panggung, dan bagian lebarnya yang kosong di tepi tersempit. */
      screen: () => {
        const board = g.here.room!.group.getObjectByName('layar') as THREE.Mesh, { image } = (board.material as THREE.MeshStandardMaterial).map!, canvas = image as HTMLCanvasElement
        const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
        const inked = (x: number) => { for (let y = 0; y < height; y++) if (data[(y * width + x) * 4] > 120) return true; return false }
        let left = 0, right = 0
        while (left < width && !inked(left)) left++
        while (right < width && !inked(width - 1 - right)) right++
        return { lines: board.userData.lines as string[], margin: Math.min(left, right) / width }
      },
      /** Hadirin aula terlihat. */
      audience: () => g.here.room?.audience?.visible ?? null,
      spawn: () => g.here.room?.spawn.pos,
      atDoor: (id: RoomId) => { put(free(DOORS[id]), 0); return g.mover.pos },
      toExit: () => { if (g.here.room) put([...g.here.room.door], 0) },
      enter: (id: RoomId) => enter(id),
      antar: () => { const a = antaran(); return a ? { ...a.state!, tujuan: a.goal() } : null },
      /** Mengubah keadaan antaran, misalnya sisa waktu atau muatan. */
      setAntar: (change: object) => { const a = antaran(); if (a) a.state = { ...a.state!, ...change } },
      /** Motor beserta penumpangnya, atau pemain saja, berhenti di tujuan antaran. */
      toDrop: (i?: number) => {
        const a = antaran(), at = i === undefined ? a?.goal() : a?.state?.titik[i]
        if (!at) return
        if (g.riding) g.bike = { ...g.bike, pos: g.rideWalls.nearestFree(at, 0.55), speed: 0 }
        g.mover = { ...g.mover, pos: g.riding ? g.bike.pos : free(at), speed: 0 }
      },
      kuis: () => Object.values(kuis).find((k) => k.state)?.state ?? null,
      lab: () => Object.values(susun).find((s) => s.state)?.state ?? null,
      inside: (i: number) => put([...shops[i].inside], 0),
      sit: (i: number) => { g.seat = g.here.room!.seats[i] },
      floor: () => g.here.floor.height(g.mover.pos),
      stuck: () => g.here.walls.blocked(g.mover.pos, RADIUS - 0.01),
      time: () => world.time(),
      setTime: async (t: TimeOfDay) => { await world.setTime(t, 0); await world.prepare() },
      /** Suasana yang benar-benar terlihat di dunia sekarang. */
      weather: () => {
        let lampu = 0, hujan = false, basah = false
        world.view.scene.traverseVisible((o) => {
          if (o.name === 'lampu-malam') lampu++
          if (o.name === 'hujan') hujan = true
          if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && o.material.name === 'asphalt_02') basah = o.material.roughness < 0.5
        })
        return { waktu: world.time(), lampu, hujan, basah }
      },
      /** Mengumpulkan enam orang di tepi danau, atau di kursi warung ke-`shop`. */
      gather: async (shop: number | null) => {
        await cast.load(FRIENDS)
        if (shop === null) {
          const center: P2 = places.lake
          circle(center, 0, 5, free).forEach((s, i) => cast.place(FRIENDS[i], s.pos, s.heading, 'berdiri'))
          g.seat = null
          g.mover = { pos: [center[0], center[1] + 1.1], heading: Math.PI, speed: 0 }
        } else {
          const { seats } = shops[shop]
          FRIENDS.forEach((id, i) => cast.place(id, seats[i + 1].pos, seats[i + 1].heading, 'duduk', ground.height(seats[i + 1].pos)))
          g.seat = seats[0]
        }
      },
      /** Menaruh orang di ruangan ini: di kursi, di lantai, atau berdiri. */
      seatAll: async (ids: CastId[], where: 'seats' | string[]) => {
        await cast.load(ids)
        const { room } = g.here, spots = where === 'seats' ? room!.seats.slice(1) : where.map((k) => room!.spots[k])
        ids.forEach((id, i) => cast.place(id, spots[i].pos, spots[i].heading, room!.lounge ? 'lesehan' : /penguji/.test(where[i]) ? 'duduk' : 'berdiri'))
      },
      eye: (eye: [number, number, number] | null, look: [number, number, number] = [0, 0, 0]) => { g.shot = eye && { eye: new THREE.Vector3(...eye), look: new THREE.Vector3(...look) } },
      mood: (id: CastId, gesture: 'laugh' | 'clap' | 'cheer') => cast.mood.set(id, gesture),
      laugh: (id: CastId) => cast.mood.set(id, 'laugh'),
      name: () => g.name,
      sound: () => mixer.state,
      /** Baris naskah mentah yang sedang tampil. */
      raw: () => g.talk?.raw ?? null,
      status: () => g.story.status,
      effect: (e: Effect) => g.story.apply(e),
    },
  })
}
