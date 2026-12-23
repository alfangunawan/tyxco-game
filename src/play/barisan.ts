import * as barisan from '../games/barisan.ts'
import { DOORS } from '../map/places.ts'
import { routeLength } from '../map/route.ts'
import type { P2 } from '../map/types.ts'
import { crowd, type Character } from '../player/character.ts'
import { turnToward } from '../player/movement.ts'
import { tertinggal } from '../story/bab1.ts'
import type { GameContext, MiniGame } from './minigame.ts'
import { distance } from './session.ts'

/** Kejar barisan maba dari asrama ke Danau Galau. */
export function createBarisan({ g, places, change, converse, done }: GameContext) {
  const { world, follow } = g, { ground } = world
  let line: Character[] = [], path: P2[] = [], game: barisan.Barisan | null = null
  const visible = () => line.some((c) => c.object.visible)
  const hide = () => { for (const c of line) c.object.visible = false }
  const spots = () => (path.length && visible() ? line.map((c): P2 => [c.object.position.x, c.object.position.z]) : [])
  const move = (b: barisan.Barisan, dt: number) => {
    barisan.formation(b, path).forEach(({ pos, heading }, i) => {
      const { object } = line[i]
      object.position.set(pos[0], ground.height(pos), pos[1])
      object.rotation.y = turnToward(object.rotation.y, heading, dt * 5)
      line[i].play(b.state === 'jalan' ? 'walk' : 'idle')
      line[i].update(dt, b.state === 'jalan' ? 2.2 : 0)
    })
  }
  const start = () => change(async () => {
    if (g.room) await places.goTo(null)
    if (!line.length) {
      line = await crowd(['zharif', 'fadhlan', 'danis', 'alifio'], 8)
      for (const c of line) world.add(c.object)
    }
    // Barisan berhenti beberapa meter sebelum tepi danau.
    path = tail(g.route!(DOORS.kamar, places.lake), barisan.LENGTH + 9)
    game = barisan.begin()
    for (const c of line) c.object.visible = true
    move(game, 1)
    const { pos, heading } = barisan.pointAt(path, 0)
    const [x, z] = barisan.pointAt(path, game.travelled).pos
    places.put(places.free(pos), Math.atan2(x - pos[0], z - pos[1]) || heading)
    // Sedikit dari samping, supaya barisan tidak tertutup badan pemain.
    follow.yaw += 0.3
  })
  const end = (state: 'sampai' | 'tertinggal') => {
    game = null
    if (state === 'sampai') return done({ effect: { nilai: 0.2, relasi: 5 }, remember: { telat: 'tidak' } })
    let again = false
    converse(tertinggal, () => {
      if (again) return void start()
      done({ effect: {}, remember: { telat: 'ya' } })
    }, { memory: {}, remember: () => { again = true } })
  }

  return {
    modal: false,
    get running() { return game !== null },
    get state() { return game },
    get path() { return path },
    start,
    update(dt) {
      if (!game) return
      for (let i = 0; i < g.rush && game.state === 'jalan'; i++) game = barisan.advance(game, path, g.mover.pos, dt)
      move(game, dt)
      if (game.state !== 'jalan') end(game.state)
    },
    stop: hide,
    progress: () => (!game ? '' : game.late > 0 ? 'Kamu tertinggal, ayo lari!' : `${Math.round(game.behind / 5) * 5} m di belakang barisan`),
    linger(dt) {
      if (!visible()) return
      // Barisan yang sudah bubar memberi jalan kepada pemain.
      for (const c of line) {
        const { position } = c.object, [x, z] = barisan.aside([position.x, position.z], g.mover.pos)
        position.set(x, ground.height([x, z]), z)
        c.play('idle')
        c.update(dt)
      }
      if (distance(g.mover.pos, spots()[0]) > 70) hide()
    },
    solids: () => (game ? spots() : []),
  } satisfies MiniGame & Record<string, unknown>
}

/** Bagian akhir jalur sepanjang `long` meter, tanpa beberapa meter terakhir di tepi danau. */
function tail(path: P2[], long: number): P2[] {
  const total = routeLength(path), from = Math.max(0, total - long), end = total - 9
  const inner: P2[] = []
  let passed = 0
  path.forEach((p, i) => {
    if (i) passed += distance(p, path[i - 1])
    if (passed > from && passed < end) inner.push(p)
  })
  return [barisan.pointAt(path, from).pos, ...inner, barisan.pointAt(path, end).pos]
}
