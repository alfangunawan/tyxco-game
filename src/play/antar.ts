import * as THREE from 'three'
import { loadModel } from '../core/assets.ts'
import { advance, hasilAngkut, hasilBerkas, hasilKelas, KARDUS, mulai, type Antar, type Hasil } from '../games/antar.ts'
import type { P2 } from '../map/types.ts'
import { ulangAngkut } from '../story/bab3.ts'
import { ulangKelas } from '../story/bab4.ts'
import { ulangBerkas } from '../story/bab6.ts'
import type { Script } from '../story/dialogue.ts'
import type { PlaceId } from '../story/story.ts'
import { best, type GameContext, type MiniGame } from './minigame.ts'
import { distance } from './session.ts'

interface Tugas {
  /** Tempat mulai; bisa bergantung pada pilihan sebelumnya. */
  dari(memory: Record<string, string>): PlaceId
  ke: PlaceId[]
  waktu: number
  muatan?: number
  /** Energi paling sedikit saat mulai, supaya lari saja cukup. */
  energi?: number
  /** Percakapan HP yang menawarkan mengulang; pilihan mengulang mengingat `ulang`. */
  ulang: Script
  /** Nama kontak yang mengirim pesannya; tanpa itu grup circle. */
  kontak?: string
  hasil(a: Antar): Hasil
  /** Hasil yang tidak perlu ditawari mengulang. */
  sempurna(a: Antar): boolean
}
export const ANGKUT: Tugas = {
  dari: () => 'asrama', ke: ['kos'], waktu: 240, muatan: KARDUS, ulang: ulangAngkut, hasil: hasilAngkut,
  sempurna: (a) => a.state === 'selesai' && a.muatan === KARDUS,
}

export const KELAS: Tugas = {
  dari: ({ jalan }) => (jalan === 'panitia' ? 'sc' : 'tult'), ke: ['kelas'], waktu: 180, energi: 40, ulang: ulangKelas, hasil: hasilKelas,
  sempurna: (a) => a.state === 'selesai',
}

export const BERKAS: Tugas = {
  dari: () => 'btp', ke: ['tult', 'rektorat', 'sc'], waktu: 300, ulang: ulangBerkas, kontak: 'Pak Surya', hasil: hasilBerkas,
  sempurna: (a) => a.state === 'selesai',
}

const clock = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`

/** Mengantar barang, berkas, atau diri sendiri lewat jalan, naik motor maupun jalan kaki. */
export function createAntar({ g, places, change, converse, done, parkMotor }: GameContext, tugas: Tugas) {
  const { world } = g, { motor, ground } = world
  let game: Antar | null = null, top: Hasil | null = null
  let last = { heading: 0, riding: false }
  let crate: THREE.Object3D | null = null
  /** Kardus yang sudah jatuh ke jalan. */
  const fallen: { box: THREE.Object3D; fall: THREE.Vector3; spin: number }[] = []

  const clear = () => {
    motor.cargo(0)
    for (const { box } of fallen.splice(0)) box.removeFromParent()
  }
  const begin = () => change(async () => {
    clear()
    if (tugas.muatan && !crate) {
      crate = (await loadModel('perabot/kardus/model.gltf')) ?? new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.5).translate(0, 0.17, 0), new THREE.MeshStandardMaterial({ color: 0xb08a5b, roughness: 0.9 }))
      crate.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
      // Didaftarkan ke dunia supaya bayangan dan cahayanya sama dengan benda lain.
      world.add(crate)
      crate.removeFromParent()
    }
    await places.arrive(tugas.dari(g.story.memory))
    parkMotor()
    if (g.story.status.energi < (tugas.energi ?? 0)) g.story.apply({ energi: tugas.energi! - g.story.status.energi })
    game = mulai(tugas.ke.map(places.placeAt), tugas.waktu, tugas.muatan)
    if (crate) motor.cargo(game.muatan, crate)
  })
  const drop = () => {
    if (!crate) return
    const { pos, heading, speed } = g.bike, box = crate.clone(), back: P2 = [pos[0] - Math.sin(heading) * 0.9, pos[1] - Math.cos(heading) * 0.9]
    box.position.set(back[0], motor.object.position.y + 1, back[1])
    box.rotation.y = heading + 0.6
    world.add(box)
    fallen.push({ box, fall: new THREE.Vector3(Math.sin(heading) * speed * 0.45, 0.6, Math.cos(heading) * speed * 0.45), spin: 5 })
  }
  const tumble = (dt: number) => {
    for (const { box, fall, spin } of fallen) {
      const floor = ground.height([box.position.x, box.position.z])
      if (box.position.y <= floor && fall.y <= 0) continue
      fall.y -= 9.8 * dt
      box.position.addScaledVector(fall, dt)
      box.rotation.x += spin * dt
      if (box.position.y > floor) continue
      box.position.y = floor
      box.rotation.x = 0
    }
  }
  const end = (a: Antar) => {
    game = null
    const now = tugas.hasil(a)
    top = best(top, now)
    const finish = () => { const { nilai, ingat } = top!; done({ effect: { nilai }, remember: ingat }) }
    if (tugas.sempurna(a)) return finish()
    let again = false
    converse(tugas.ulang, () => (again ? void begin() : finish()), { phone: true, contact: tugas.kontak, memory: now.ingat, remember: () => { again = true } })
  }
  /** Titik terdekat yang belum didatangi. */
  const goal = (): P2 | null => {
    const left = game?.titik.filter((_, i) => !game!.sampai[i]) ?? []
    return left.length ? left.reduce((a, b) => (distance(g.mover.pos, a) <= distance(g.mover.pos, b) ? a : b)) : null
  }

  return {
    modal: false,
    get running() { return game !== null },
    get state() { return game },
    set state(a) { game = a },
    goal,
    async start() { top = null; await begin() },
    update(dt) {
      if (!game) return
      // Yang jalan kaki cukup lewat; motor harus berhenti dulu.
      const { riding, bike, mover } = g, speed = riding ? Math.abs(bike.speed) : 0, same = riding && last.riding
      const swing = same && dt > 0 ? Math.abs(Math.atan2(Math.sin(bike.heading - last.heading), Math.cos(bike.heading - last.heading))) / dt : 0
      const crash = (riding && bike.crash) || 0, before = game.muatan
      const at = { pos: mover.pos, speed: speed + crash, turn: swing * speed, hit: crash > 1 }
      last = { heading: bike.heading, riding }
      game = advance(game, at, dt * g.rush)
      if (game.muatan < before) drop()
      if (crate) motor.cargo(game.muatan, crate, game.goyang)
      tumble(dt)
      if (game.state !== 'jalan') end(game)
    },
    linger: tumble,
    stop() { game = null; clear() },
    progress() {
      if (!game) return ''
      const spot = goal(), parts = [`Sisa ${clock(game.sisa)}`]
      if (tugas.muatan) parts.push(game.goyang > 0.45 ? 'Kardusnya goyang, pelan!' : `${game.muatan} kardus`)
      if (game.titik.length > 1) parts.push(`${game.sampai.filter(Boolean).length} dari ${game.titik.length} terkirim`)
      if (spot && g.riding && distance(g.mover.pos, spot) < 12) parts.push('Berhenti di sini')
      return parts.join(' · ')
    },
  } satisfies MiniGame & Record<string, unknown>
}
