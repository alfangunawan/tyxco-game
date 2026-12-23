import type { RoomId } from '../play/places.ts'
import { MAX_SPEED } from '../player/riding.ts'
import type { TimeOfDay } from '../world/sky.ts'

/** Suara sekitar yang diputar berulang. */
export type Latar = 'burung' | 'jangkrik' | 'hujan' | 'warung' | 'ramai' | 'tepuk'
/** `shop`: jarak ke warung terdekat (m). `crowd` dan `applause`: 0 sampai 1. */
export interface Keadaan { time: TimeOfDay; room: RoomId | null; shop: number; crowd: number; applause: number }

const clamp = (x: number) => Math.min(1, Math.max(0, x))
/** Suara warung tidak terdengar lagi sejauh ini (m). */
const SHOP_RANGE = 25
/** Sisa suara luar di balik dinding. */
const INDOORS = 0.25
const BIRDS: Record<TimeOfDay, number> = { siang: 0.5, sore: 0.65, malam: 0, hujan: 0 }

/** Seberapa keras tiap suara sekitar, 0 sampai 1. */
export function latar({ time, room, shop, crowd, applause }: Keadaan): Record<Latar, number> {
  const outside = room === 'aula' ? 0 : room ? INDOORS : 1
  return {
    burung: BIRDS[time] * outside, jangkrik: time === 'malam' ? 0.55 * outside : 0, hujan: time === 'hujan' ? 0.8 * outside : 0,
    warung: room ? 0 : 0.7 * clamp(1 - shop / SHOP_RANGE) ** 2, ramai: clamp(crowd), tepuk: clamp(applause),
  }
}

const STRIDE = 0.75, RUNNING_STRIDE = 1.15
/** Jumlah langkah kaki sepanjang jarak itu (m). */
export const langkah = (jarak: number, lari: boolean) => Math.floor(jarak / (lari ? RUNNING_STRIDE : STRIDE))
export const permukaan = ({ room, paved }: { room: boolean; paved: boolean }): 'keras' | 'rumput' => (room || paved ? 'keras' : 'rumput')

/** `laju`: kecepatan putar rekaman mesin; `keras`: 0 sampai 1. */
export function mesin(speed: number): { laju: number; keras: number } {
  const v = clamp(Math.abs(speed) / MAX_SPEED)
  return { laju: 0.8 + 0.95 * v ** 0.8, keras: 0.4 + 0.5 * v }
}
