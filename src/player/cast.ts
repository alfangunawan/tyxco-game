import type * as THREE from 'three'
import { pointAt } from '../games/barisan.ts'
import { routeLength } from '../map/route.ts'
import type { P2 } from '../map/types.ts'
import { FRIENDS, type CastId } from '../story/story.ts'
import { loadCharacter, type Character, type Gesture } from './character.ts'
import { turnToward } from './movement.ts'
import type { Side } from './toga.ts'

const RUN_FROM = 2.6
const PERSONAL_SPACE = 0.95

/** `lesehan`: bersila di lantai. */
export type Pose = 'berdiri' | 'duduk' | 'lesehan'

interface Person {
  character: Character
  pos: P2
  heading: number
  pose: Pose
  shown: boolean
  /** Sisa jalur yang sedang dilalui. */
  path: P2[]
  speed: number
}

const reach = (n: number) => Math.max(1.1, ((n + 1) * PERSONAL_SPACE) / (Math.PI * 2))
/** Sisi lingkaran yang dikosongkan untuk pemain. */
export const opening = (center: P2, facing: number, n: number): P2 => [center[0] + Math.sin(facing) * reach(n), center[1] + Math.cos(facing) * reach(n)]

/** Tempat berdiri `n` teman mengelilingi `center`. Sisi `facing` dikosongkan untuk pemain; `free` menggeser tempat yang terhalang. */
export function circle(center: P2, facing: number, n: number, free: (p: P2) => P2 = (p) => p): { pos: P2; heading: number }[] {
  const radius = reach(n)
  return Array.from({ length: n }, (_, k) => {
    const a = facing + ((k + 1) / (n + 1)) * Math.PI * 2
    const pos = free([center[0] + Math.sin(a) * radius, center[1] + Math.cos(a) * radius])
    return { pos, heading: Math.atan2(center[0] - pos[0], center[1] - pos[1]) }
  })
}

/** Jalur yang digeser `side` meter ke samping. Arahnya diratakan beberapa meter, supaya lajur tidak bertemu di tikungan tajam. */
function shift(path: P2[], side: number): P2[] {
  const long = routeLength(path), steps = Math.ceil(long)
  if (!steps) return path
  return Array.from({ length: steps + 1 }, (_, i) => {
    const d = (i / steps) * long, [x, z] = pointAt(path, d).pos
    const [ax, az] = pointAt(path, d - 2).pos, [bx, bz] = pointAt(path, d + 2).pos, span = Math.hypot(bx - ax, bz - az) || 1
    return [x + ((bz - az) / span) * side, z - ((bx - ax) / span) * side]
  })
}
/** Lajur orang ke-`i` dari `n`, supaya yang berjalan ke tempat yang sama tidak saling menembus. */
export const lane = (path: P2[], i: number, n: number): P2[] => shift(path, (i - (n - 1) / 2) * 0.55)

/** Rombongan `n` orang berjalan berdua-dua di depan awal jalur. */
export function convoy(path: P2[], n: number): { pos: P2; heading: number; path: P2[] }[] {
  const rows = Math.ceil(n / 2)
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 2), alone = i === n - 1 && n % 2 === 1
    const own = shift(path, alone ? 0 : i % 2 ? 0.5 : -0.5), start = 1.6 + (rows - 1 - row) * 1.4
    let passed = 0
    const rest = own.filter((p, k) => {
      if (k) passed += Math.hypot(p[0] - own[k - 1][0], p[1] - own[k - 1][1])
      return passed > start
    })
    return { ...pointAt(own, start), path: rest }
  })
}

/** Orang-orang di sekitar pemain: di mana mereka, sedang apa, dan siapa yang bicara. */
export class Cast {
  speaker: CastId | null = null
  /** Isyarat selain berbicara, misalnya tertawa atau bertepuk tangan. */
  mood = new Map<CastId, Gesture>()
  /** Siapa menghadap siapa selama berdiri; tanpa ini mereka menoleh ke yang bicara atau ke pemain. */
  facing = new Map<CastId, CastId | 'pemain'>()
  private people = new Map<CastId, Person>()
  private loading = new Map<CastId, Promise<void>>()
  private rest = false
  private gowned = false
  private add: (o: THREE.Object3D) => void
  private create: (name: string) => Promise<Character>
  /** Tinggi lantai, untuk teman yang berjalan. */
  floor: (p: P2) => number = () => 0

  constructor(add: (o: THREE.Object3D) => void, create = loadCharacter) {
    this.add = add
    this.create = create
  }

  async load(ids: CastId[]): Promise<void> {
    await Promise.all(ids.map((id) => {
      if (!this.loading.has(id)) {
        this.loading.set(id, this.create(id).then((character) => {
          character.object.visible = false
          this.people.set(id, { character, pos: [0, 0], heading: 0, pose: 'berdiri', shown: false, path: [], speed: 0 })
          this.add(character.object)
          if (this.rest) void character.loadRest()
          // Rektor selalu bertoga; yang lain mengikuti acaranya.
          character.toga(id === 'rektor' || (this.gowned && FRIENDS.includes(id)))
        }))
      }
      return this.loading.get(id)!
    }))
  }

  /** Memuat gerak yang ditunda, juga untuk teman yang datang belakangan. */
  async loadRest(): Promise<void> {
    this.rest = true
    await Promise.all([...this.people.values()].map((p) => p.character.loadRest()))
  }

  /** Teman-teman memakai atau melepas toga; dipanggil selagi layar gelap. */
  toga(on: boolean) {
    this.gowned = on
    for (const id of FRIENDS) this.people.get(id)?.character.toga(on)
  }
  /** Semua yang tampil mengangkat tangan. */
  raise(amount: number) { for (const p of this.people.values()) p.character.raise(amount) }
  cap(id: CastId): THREE.Object3D | null { return this.people.get(id)?.character.cap ?? null }
  tassel(id: CastId, side: Side) { this.people.get(id)?.character.tassel(side) }

  place(id: CastId, pos: P2, heading: number, pose: Person['pose'], y = 0) {
    const p = this.people.get(id)
    if (!p) return
    Object.assign(p, { pos, heading, pose, shown: true, path: [], speed: 0 })
    p.character.object.visible = true
    p.character.object.position.set(pos[0], y, pos[1])
    p.character.object.rotation.y = heading
    p.character.play(pose === 'berdiri' ? 'idle' : 'sit')
    p.character.lounge(pose === 'lesehan')
  }

  hide(id: CastId) {
    const p = this.people.get(id)
    if (!p) return
    p.shown = p.character.object.visible = false
    p.path = []
  }

  hideAll() { for (const id of this.people.keys()) this.hide(id) }

  walk(id: CastId, path: P2[], speed: number) {
    const p = this.people.get(id)
    if (!p) return
    Object.assign(p, { path: [...path], speed, pose: 'berdiri' })
    p.character.lounge(false)
  }

  where(id: CastId): P2 | null {
    const p = this.people.get(id)
    return p?.shown ? p.pos : null
  }

  walking(id: CastId): boolean { return (this.people.get(id)?.path.length ?? 0) > 0 }

  /** Teman terdekat dalam jarak itu. */
  near(pos: P2, distance: number): CastId | null {
    let best: CastId | null = null
    for (const [id, p] of this.people) {
      const d = Math.hypot(p.pos[0] - pos[0], p.pos[1] - pos[1])
      if (p.shown && d < distance) { distance = d; best = id }
    }
    return best
  }

  /** Posisi semua yang berdiri, supaya pemain tidak menembus mereka. */
  standing(): P2[] {
    return [...this.people.values()].filter((p) => p.shown && p.pose === 'berdiri').map((p) => p.pos)
  }

  update(dt: number, player: P2, waving: CastId | null = null) {
    const focus = (this.speaker && this.where(this.speaker)) ?? player
    for (const [id, p] of this.people) {
      if (!p.shown) continue
      const { object } = p.character
      const walked = p.path.length > 0, moving = this.follow(p, dt)
      if (!moving && p.pose === 'berdiri') {
        const partner = this.facing.get(id), [x, z] = partner === 'pemain' ? player : (partner && this.where(partner)) ?? (id === this.speaker ? player : focus)
        // Hanya menoleh ke orang yang dekat; yang jauh tidak dipedulikan.
        const far = Math.hypot(x - p.pos[0], z - p.pos[1])
        if (far < 14 && far > 0.05) p.heading = turnToward(p.heading, Math.atan2(x - p.pos[0], z - p.pos[1]), dt * 4)
      }
      if (walked) object.position.set(p.pos[0], this.floor(p.pos), p.pos[1])
      object.rotation.y = p.heading
      p.character.play(moving ? (p.speed < RUN_FROM ? 'walk' : 'run') : p.pose !== 'berdiri' ? 'sit' : id === waving ? 'wave' : 'idle')
      p.character.gesture(this.mood.get(id) ?? (id === this.speaker ? 'talk' : null))
      p.character.update(dt, moving ? p.speed : 0)
    }
  }

  private follow(p: Person, dt: number): boolean {
    let left = p.speed * dt
    while (p.path.length && left > 0) {
      const [x, z] = p.path[0], dx = x - p.pos[0], dz = z - p.pos[1], d = Math.hypot(dx, dz)
      if (d > 1e-6) p.heading = turnToward(p.heading, Math.atan2(dx, dz), Math.min(1, dt * 8))
      if (d <= left) { p.pos = [x, z]; p.path.shift(); left -= d; continue }
      p.pos = [p.pos[0] + (dx / d) * left, p.pos[1] + (dz / d) * left]
      left = 0
    }
    return p.path.length > 0
  }
}
