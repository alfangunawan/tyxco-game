import type * as THREE from 'three'
import type { Quality } from '../core/quality.ts'
import type { View } from '../core/renderer.ts'
import type { MapData, P2 } from '../map/types.ts'
import type { FollowCamera, Room } from '../player/camera.ts'
import type { Cast } from '../player/cast.ts'
import type { Character } from '../player/character.ts'
import type { Collider } from '../player/collision.ts'
import type { Input } from '../player/input.ts'
import type { Mover } from '../player/movement.ts'
import type { Rider } from '../player/riding.ts'
import type { Dialogue, Script } from '../story/dialogue.ts'
import type { ShopId } from '../story/makan.ts'
import type { CastId, PlaceId, Story } from '../story/story.ts'
import type { Hud } from '../ui/hud.ts'
import type { PauseMenu, StartScreen } from '../ui/menu.ts'
import type { Minimap } from '../ui/minimap.ts'
import type { Motor } from '../world/motor.ts'
import type { Interior, RoomPaint } from '../world/rooms/builder.ts'
import type { TimeOfDay } from '../world/sky.ts'
import type { Warung } from '../world/warung.ts'
import type { MiniGame } from './minigame.ts'
import type { RoomId } from './places.ts'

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
  /** Aspal, paving, atau lantai warung. */
  paved(p: P2): boolean
  furnished(): boolean
  time(): TimeOfDay
  setTime(t: TimeOfDay, seconds?: number): Promise<void>
  /** Menyiapkan shader untuk pemandangan sekarang; dipanggil selagi layar gelap. */
  prepare(): Promise<void>
  preloadSky(t: TimeOfDay): void
  add(object: THREE.Object3D): void
  /** Menyembunyikan dunia luar selagi pemain di dalam ruangan. */
  indoors(on: boolean): void
  /** Gambar layar sekarang tanpa antarmuka (data URL JPEG). */
  snapshot(): string
  /** Memuat tekstur ruang dalam. */
  paint(): Promise<RoomPaint>
}

/** Dunia luar atau satu ruangan: yang menghalangi pemain, yang menghalangi kamera, dan lantainya. */
export interface Area { walls: Collider; view: Collider; floor: Room; room: Interior | null }
export interface Seat { pos: P2; heading: number }
/** Yang dibutuhkan untuk menyiapkan sebuah obrolan; `who` kosong bila hanya ada penjual. */
export interface Scene { who: CastId | null; at: PlaceId; with: CastId[]; script: Script }

/** Keadaan permainan yang dipakai bersama oleh berkas-berkas di folder ini. */
export interface Session {
  readonly world: World
  readonly outside: Area
  /** Motor tidak boleh masuk lewat pintu warung. */
  readonly rideWalls: Collider
  readonly input: Input
  readonly follow: FollowCamera
  readonly minimap: Minimap
  readonly player: Character
  readonly cast: Cast
  menu: PauseMenu
  story: Story
  name: string
  playing: boolean
  /** Lebih dari nol selagi layar berganti; pemain dan mini-game berhenti. */
  busy: number
  /** Pemain sedang di aplikasi atau tab lain. */
  away: boolean
  here: Area
  room: RoomId | null
  mover: Mover
  /** Tempat duduk pemain, atau null bila berdiri. */
  seat: Seat | null
  seatAt: PlaceId | null
  /** Yang dipandang kamera selama ngobrol, atau null bila mengikuti pemain. */
  focus: P2 | null
  /** Kamera diam untuk potret. */
  shot: { eye: THREE.Vector3; look: THREE.Vector3 } | null
  bike: Rider
  riding: boolean
  talk: Dialogue | null
  /** Makan di luar cerita; selama itu adegan cerita menunggu. */
  meal: (Scene & { at: ShopId }) | null
  /** Mini-game yang sedang dimainkan, juga saat hasilnya sedang dibicarakan. */
  active: MiniGame | null
  /** Rute di jalan; dihitung setelah kartu bab pertama. */
  route: (from: P2, to: P2) => P2[]
  /** Mengulang pemindahan yang gagal dimuat; null bila tidak ada. */
  retry: (() => void) | null
  /** Mempercepat waktu mini-game di tes. */
  rush: number
}

/** Yang sedang terjadi, dari yang paling menutupi layar. */
export type Mode = 'awal' | 'sibuk' | 'menu' | 'peta' | 'ngobrol' | 'layar' | 'duduk' | 'motor' | 'jalan'
export function mode(g: Session): Mode {
  if (!g.playing) return 'awal'
  if (g.busy) return 'sibuk'
  if (g.menu.open) return 'menu'
  if (g.minimap.big) return 'peta'
  if (g.talk) return 'ngobrol'
  if (g.active?.modal) return 'layar'
  return g.seat ? 'duduk' : g.riding ? 'motor' : 'jalan'
}
/** Waktu permainan berhenti. */
export const paused = (g: Session) => g.away || g.busy > 0 || g.menu.open || g.minimap.big
/** Pemain memegang kendali: tidak ada percakapan atau layar yang terbuka. */
export const idle = (g: Session) => ['duduk', 'motor', 'jalan'].includes(mode(g))

export const distance = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])

export async function hold(g: Session, work: () => Promise<void> | void) {
  g.busy++
  g.bike = { ...g.bike, speed: 0 }
  try { await work() } finally { g.busy-- }
}
/** Mengerjakan `work` sampai berhasil; setiap kali gagal, pemain diminta mencobanya lagi. */
export async function insist(g: Session, work: () => Promise<void>) {
  for (;;) {
    try { return await work() } catch (error) {
      console.warn('Tempat gagal dimuat.', error)
      await new Promise<void>((again) => { g.retry = again; g.world.hud.offerRetry(again) })
      g.retry = null
      g.world.hud.offerRetry(null)
    }
  }
}
/** Menjalankan perubahan tempat di balik layar gelap. */
export const change = (g: Session, work: () => Promise<void> | void) => hold(g, () => insist(g, () => g.world.hud.dark(work)))
