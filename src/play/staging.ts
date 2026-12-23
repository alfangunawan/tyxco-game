import * as THREE from 'three'
import type { P2 } from '../map/types.ts'
import { circle, convoy, lane, opening, type Pose } from '../player/cast.ts'
import { WALK_SPEED } from '../player/movement.ts'
import { FRIENDS, type CastId, type PlaceId } from '../story/story.ts'
import type { Places } from './places.ts'
import { distance, type Scene, type Session } from './session.ts'

/** Teman yang tertinggal sejauh ini langsung menunggu di tempat berikutnya (m). */
const OUT_OF_SIGHT = 30
const TALK_DISTANCE = 2.5
/** Kursi penguji di ruang sidang. */
const CHAIR: Partial<Record<CastId, string>> = { hendra: 'penguji1', ratna: 'penguji2', surya: 'penguji3' }
/** Yang mendampingi pemain di samping layar. */
const TEAM: CastId[] = ['alifio', 'zharif']
type Spot = { pos: P2; heading: number; pose: Pose; y: number }
export type Staging = ReturnType<typeof createStaging>

/** Menaruh teman-teman di adegan berikutnya, dan memberangkatkan mereka ke sana. */
export function createStaging(g: Session, places: Places) {
  const { cast, follow, world: { ground } } = g, { roomOf, shopOf, placeAt, seatsAt, free } = places
  const current = (): Scene | null => g.meal ?? g.story.scene
  const members = () => { const s = current(); return s ? [...(s.who ? [s.who] : []), ...s.with] : [] }
  /** Adegan yang sedang disiapkan: tempat setiap teman, dan tempat pemain bila mereka berdiri. */
  let staged: { scene: Scene; spots: Map<CastId, Spot>; slot: P2 | null; center: P2; acting: boolean } | null = null
  const settle = (id: CastId) => { const { pos, heading, pose, y } = staged!.spots.get(id)!; cast.place(id, pos, heading, pose, y) }

  /** Ruang sidang: penguji di mejanya, tim di samping layar, dan sisanya di kursi penonton. */
  const hearing = (ids: CastId[]) => {
    const { spots, seats } = g.here.room!, audience = ids.filter((id) => !CHAIR[id] && !TEAM.includes(id))
    return ids.map((id) => {
      const chair = CHAIR[id], beside = TEAM.indexOf(id)
      return chair ? { ...spots[chair], pose: 'duduk' as const } : beside >= 0 ? { ...spots[`tim${beside + 1}`], pose: 'berdiri' as const } : { ...seats[audience.indexOf(id) + 1], pose: 'duduk' as const }
    })
  }
  /** Di aula selama acara: rektor di mimbar atau di tengah panggung, dan teman-teman di kursi depan. */
  const ceremony = (ids: CastId[]) => {
    const { spots, seats } = g.here.room!
    return ids.map((id) => (id === 'rektor' ? { ...spots[g.story.step?.kind === 'main' ? 'rektor' : 'mimbar'], pose: 'berdiri' as const } : { ...seats[FRIENDS.indexOf(id) + 1], pose: 'duduk' as const }))
  }
  /** Setelah turun panggung semuanya berkumpul di depannya, dan rektor tetap di atas. */
  const together = (ids: CastId[], center: P2, toward: number) => {
    const friends = ids.filter((id) => id !== 'rektor'), around = circle(center, toward, friends.length)
    return ids.map((id) => ({ ...(id === 'rektor' ? g.here.room!.spots.rektor : around[friends.indexOf(id)]), pose: 'berdiri' as const }))
  }
  /** Kamera di aula: ke panggung selama ada yang bicara di sana, atau ke deretan kursi depan. */
  const watch = (stage: boolean) => {
    g.shot = stage ? { eye: new THREE.Vector3(0.25, 1.75, -3.2), look: new THREE.Vector3(2.3, 2.1, -11.2) } : { eye: new THREE.Vector3(-2.2, 1.45, -8.1), look: new THREE.Vector3(-2.85, 1, -5.2) }
  }
  /** Pemain di belakang podium, dan kamera melihat seisi ruangan dari belakangnya. */
  const present = () => {
    const { pos, heading } = g.here.room!.spots.penyaji
    g.mover = { pos: [...pos], heading, speed: 0 }
    g.shot = { eye: new THREE.Vector3(-3.05, 1.95, -4.15), look: new THREE.Vector3(0.7, 0.75, 0.6) }
  }

  /**
   * Menaruh teman di adegan berikutnya. Yang masih terlihat pemain berjalan ke sana lewat jalan;
   * `hidden` berarti layar sedang gelap, jadi semuanya langsung dipindah.
   */
  const stage = (hidden: boolean) => {
    const scene = current(), { here, mover } = g
    const acting = g.active !== null && g.story.step?.kind === 'main' && g.story.step.game === 'panggung'
    if (!hidden && scene && staged?.scene === scene && staged.acting === acting) return
    if (hidden || !scene) { cast.hideAll(); staged = null }
    if (!scene || roomOf(scene.at) !== g.room) return
    const ids = members(), n = ids.length
    // Tempat duduk pertama disisakan untuk pemain.
    const seats = g.room === 'aula' && !acting && scene.who !== 'rektor' ? null : seatsAt(scene.at)
    const center = seats ? seats[0].pos : places.meetingAt(scene.at)
    const toward = Math.atan2(mover.pos[0] - center[0], mover.pos[1] - center[1])
    const sitting = (s: { pos: P2; heading: number }) => ({ ...s, pose: here.room?.lounge ? 'lesehan' as const : 'duduk' as const }), standing = (s: { pos: P2; heading: number }) => ({ ...s, pose: 'berdiri' as const })
    const formal = roomOf(scene.at) === 'sidang', spots = formal ? hearing(ids) : g.room === 'aula' ? (seats ? ceremony(ids) : together(ids, center, toward)) : seats ? [...seats.slice(1).map(sitting), ...(here.room?.spots.samping ? [standing(here.room.spots.samping)] : [])] : circle(center, toward, n, free).map(standing)
    staged = {
      scene, center, acting, slot: formal ? [...here.room!.spots.penyaji.pos] : seats ? null : free(opening(center, toward, g.room === 'aula' ? n - 1 : n)),
      spots: new Map(ids.map((id, i) => [id, { ...spots[i], y: here.floor.height(spots[i].pos) }])),
    }
    if (formal) { for (const id of ids) settle(id); return present() }
    // Di aula orang tidak berjalan ke tempatnya: adegannya berganti di balik layar gelap.
    if (g.room === 'aula') { for (const id of ids) settle(id); return }
    for (const [i, id] of ids.entries()) {
      const now = cast.where(id), { pos } = staged.spots.get(id)!
      if (!now || distance(now, mover.pos) > OUT_OF_SIGHT) settle(id)
      else if (distance(now, pos) > 1) cast.walk(id, [...lane(g.route?.(now, placeAt(scene.at)) ?? [], i, ids.length), shopOf(scene.at)?.inside ?? pos], WALK_SPEED)
    }
  }
  /** Teman yang sudah jauh dari pemain, atau sudah sampai, langsung menempati tempatnya. */
  const catchUp = () => {
    if (!staged || g.room) return
    for (const [id, { pos, pose }] of staged.spots) {
      const now = cast.where(id)
      if (!now) continue
      if (cast.walking(id) ? distance(now, g.mover.pos) > OUT_OF_SIGHT : pose !== 'berdiri' && distance(now, pos) > 0.01) settle(id)
    }
  }
  /** Rombongan berangkat duluan dari sekitar pemain. */
  const parade = () => {
    if (!staged) return
    const { scene } = staged, ids = members(), { pos: from } = g.mover, goal = shopOf(scene.at)?.inside ?? placeAt(scene.at)
    const way = g.route?.(from, placeAt(scene.at)) ?? []
    convoy(way.length > 1 ? way : [from, goal], ids.length).forEach(({ pos, heading, path }, i) => {
      const start = free(pos)
      cast.place(ids[i], start, heading, 'berdiri', ground.height(start))
      cast.walk(ids[i], [...path, goal], WALK_SPEED)
    })
  }

  const canTalk = () => {
    const s = g.story.step
    if (s?.kind !== 'ngobrol' || roomOf(s.at) !== g.room) return false
    // Di warung cukup masuk; mejanya bisa agak jauh dari pintu.
    const shop = shopOf(s.at)
    return (shop && distance(shop.inside, g.mover.pos) < TALK_DISTANCE) || members().some((id) => { const p = cast.where(id); return p && distance(p, g.mover.pos) < TALK_DISTANCE })
  }
  /** Pemain masuk ke lingkaran, dan kamera menyorot semuanya dari samping belakangnya. */
  const frame = () => {
    if (g.room === 'sidang') return present()
    const { spots, slot, center } = staged!
    if (slot) g.mover = { pos: slot, heading: Math.atan2(center[0] - slot[0], center[1] - slot[1]), speed: 0 }
    const { pos, heading } = g.seat ?? g.mover, all = [pos, ...[...spots].filter(([id]) => id !== 'rektor').map(([, s]) => s.pos)]
    g.focus = [all.reduce((sum, p) => sum + p[0], 0) / all.length, all.reduce((sum, p) => sum + p[1], 0) / all.length]
    follow.yaw = heading + Math.PI - 0.6
    follow.pitch = g.seat ? 0.3 : 0.1
    follow.reach = g.seat ? 2.6 : 3
    // Di bangku danau kamera rendah dari samping, supaya bulan, lampu, dan pantulannya ikut terlihat.
    if (g.seatAt === 'bangku') { follow.yaw = heading + Math.PI - 1.05; follow.pitch = 0.02; follow.reach = 2.3 }
  }
  /** Duduk bila tempatnya punya kursi, lalu kamera menyorot semuanya. */
  const join = (at: PlaceId) => {
    const seats = staged?.slot ? null : seatsAt(at)
    if (seats) { g.seat = seats[0]; g.seatAt = at }
    places.serve(shopOf(at), members().length + 1)
    for (const id of members()) if (cast.walking(id)) settle(id)
    frame()
  }
  /** Tempat pertama di adegan sekarang. */
  const first = (): P2 | null => (staged ? [...staged.spots.values()][0].pos : null)

  return { watch, members, stage, catchUp, parade, canTalk, join, first }
}
