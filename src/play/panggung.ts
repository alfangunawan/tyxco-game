import * as THREE from 'three'
import type { P2 } from '../map/types.ts'
import type { Line } from '../story/dialogue.ts'
import { julukan } from '../story/julukan.ts'
import { ipk } from '../story/status.ts'
import { FRIENDS, type CastId } from '../story/story.ts'
import { AKHIR, PANGGILAN } from '../story/wisuda.ts'
import type { GameContext, MiniGame } from './minigame.ts'
import { distance, paused } from './session.ts'

/** Lama tampil tiap baris panggilan sebelum maju sendiri (detik); lebih lama bila suaranya belum selesai. */
const CALL = 4, REPLY = 2.6
/** Yang dipanggil muncul di puncak tangga, supaya sampai di depan rektor sebelum barisnya habis. */
const ENTRY: P2 = [-6.6, -10.2], STROLL = 1.7
const NEAR = 1.3
/** Tempat berdiri setelah turun, di depan panggung. */
const BELOW: P2 = [0, -5.95]
/** Kuncir dipindah mulai detik ke berapa, dan berapa lama. */
const TASSEL_AT = 1.1, TASSEL_TIME = 0.9
/** Tepuk tangan terdengar penuh di depan rektor, dan mengecil sampai sejauh ini (m). */
const CLAP_RANGE = 13
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** Sudut kamera: orang di panggung, pemain dan rektor bersama layarnya, kursi teman-teman, dan wajah pemain. */
const VIEW = {
  panggung: { eye: v(-3.6, 2.15, -5.9), look: v(-1.4, 2.35, -12) },
  rektor: { eye: v(-1.9, 2.1, -8), look: v(2.3, 3.05, -14) },
  kursi: { eye: v(-2.2, 1.45, -8.1), look: v(-2.85, 1, -5.2) },
  wajah: { eye: v(0.55, 2.4, -10.35), look: v(-0.4, 2.28, -11.5) },
}
const GELAR = 'Sarjana Komputer', SAMBUTAN = ['', 'Selamat datang', 'para wisudawan', 'dan keluarga']

/** Kelima teman dipanggil, lalu pemain berjalan sendiri ke panggung dan diwisuda. */
export function createPanggung({ g, places, mixer, voice, change, converse, advance, done }: GameContext) {
  const { cast, player } = g
  let fase: 'panggil' | 'jalan' | 'akhir' | null = null, line: Line | null = null, onLine = 0, elapsed = 0, called: CastId | null = null
  const hall = () => g.here.room!, stage = () => hall().spots.panggung
  const slide = (lines: string[]) => hall().slide?.(lines)

  /** Yang sudah diwisuda kembali ke kursinya selagi kamera melihat ke tempat lain. */
  const sitDown = () => {
    if (!called) return
    const { pos, heading } = hall().seats[FRIENDS.indexOf(called) + 1]
    cast.facing.clear()
    cast.place(called, pos, heading, 'duduk')
    called = null
  }
  const callUp = (id: CastId, text: string) => {
    sitDown()
    called = id
    cast.place(id, [...ENTRY], Math.PI / 2, 'berdiri', g.here.floor.height(ENTRY))
    cast.walk(id, [[...stage().pos]], STROLL)
    cast.facing.set(id, 'rektor').set('rektor', id)
    slide([text.split(',')[0], GELAR])
  }
  /** Baris panggilan yang baru tampil. */
  const announce = ({ naik, who, text }: Line) => {
    const friend = FRIENDS.some((id) => who.toLowerCase() === id)
    if (naik) callUp(naik, text)
    else if (friend && called) cast.tassel(called, 'kanan')
    else if (!friend) {
      sitDown()
      slide([g.name, GELAR])
      mixer.music('wisuda')
    }
    if (called) cast.mood.delete(called)
    g.shot = friend ? VIEW.kursi : VIEW.panggung
  }
  const standUp = () => {
    fase = 'jalan'
    sitDown()
    places.put(places.beside(), Math.PI)
    g.shot = null
    cast.mood = new Map(FRIENDS.map((id) => [id, 'clap']))
  }

  const receive = () => {
    const name = julukan(g.story.status, g.story.memory), grade = `IPK ${(ipk(g.story.status) ?? 0).toFixed(2).replace('.', ',')}`
    fase = 'akhir'
    elapsed = 0
    line = null
    g.mover = { pos: [...stage().pos], heading: stage().heading, speed: 0 }
    g.shot = VIEW.rektor
    cast.facing.set('rektor', 'pemain')
    slide([g.name, GELAR, grade])
    // Naskahnya memilih pengumuman menurut julukan.
    g.story.remember('julukan', name)
    converse(AKHIR, () => void finish(name))
    reveal = () => slide([g.name, GELAR, grade, name])
  }
  let reveal = () => {}
  const finish = async (name: string) => {
    await change(() => {
      stop()
      g.active = null
      slide(SAMBUTAN)
      places.put([...BELOW], Math.PI)
    })
    done({ effect: {}, remember: { julukan: name } })
  }
  const stop = () => {
    if (fase) g.shot = null
    fase = line = called = null
    cast.facing.clear()
  }

  return {
    modal: false,
    get running() { return fase === 'jalan' },
    get fase() { return fase },
    async start() {
      await change(() => {})
      fase = 'panggil'
      line = null
      converse(PANGGILAN, standUp)
    },
    update() {},
    /** Selama ada yang bicara, waktu `update` berhenti; adegannya tetap berjalan di sini. */
    linger(dt) {
      const now = g.talk?.raw
      if (!fase || !now || paused(g)) return
      onLine += dt
      elapsed += dt
      if (now !== line) {
        line = now
        onLine = 0
        const { current } = g.talk!
        if (fase === 'panggil') announce(current!)
        else {
          if (now.cheer && now.when) reveal()
          g.shot = current!.self ? VIEW.wajah : now.who === 'Danis' ? VIEW.kursi : VIEW.rektor
        }
      }
      if (fase === 'akhir') player.tassel('kanan', Math.min(1, Math.max(0, (elapsed - TASSEL_AT) / TASSEL_TIME)))
      else if (onLine > Math.max(now.naik ? CALL : REPLY, voice.length(now, g.name) + 0.4)) advance()
    },
    stop,
    progress: () => (g.here.floor.height(g.mover.pos) > 0.7 ? 'Rektor menunggu di tengah' : 'Tangganya di sebelah kiri'),
    action: () => (fase === 'jalan' && distance(g.mover.pos, stage().pos) < NEAR ? { text: 'Terima ijazah', run: receive } : null),
    applause: () => (fase === 'jalan' ? Math.max(0.2, 1 - distance(g.mover.pos, stage().pos) / CLAP_RANGE) : fase ? 0.35 : 0),
  } satisfies MiniGame & Record<string, unknown>
}
