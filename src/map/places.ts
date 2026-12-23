import type { P2 } from './types.ts'

/** Nomor OSM bangunan dan danau untuk tempat penting di cerita. */
export const PLACES = {
  tult: 1257717375, rektorat: 197341486, conventionHall: 359378607, tanjakan: 409445351, wartegDanis: 405081607, danauGalau: 196663971,
  kos: 405079963, studentCenter: 359378614, techPark: 616273504,
} as const

/** Tempat berdiri di depan pintu: Asrama Putra Gedung 1, kanopi timur Tokong Nanas, kos di Sukabirus, pintu selatan TULT, dan pintu timur laut Convention Hall. */
export const DOORS: Record<'kamar' | 'kelas' | 'kos' | 'sidang' | 'aula', P2> = { kamar: [-282, -426], kelas: [-116.5, -229.5], kos: [-243.4, 480.75], sidang: [-319.5, -636.8], aula: [23, -402.2] }

/** Titik kumpul di luar ruangan. */
export const SPOTS: Record<'sc' | 'tult' | 'kanopi' | 'rektorat' | 'btp' | 'gedung', P2> = { sc: [-200, 262], tult: [-308, -636], kanopi: [-115.4, -229.5], rektorat: [-41.4, -114], btp: [-61.5, -495], gedung: [30.4, -415.4] }

/** Bangku di tepi timur-selatan Danau Galau, menghadap air dan lampu di seberangnya. */
export const BANGKU: { pos: P2; heading: number } = { pos: [48.6, -203.5], heading: 1.97 }

/** Batas gerak pemain, sedikit di dalam tepi tanah. */
export const WORLD = { minX: -960, maxX: 960, minZ: -1070, maxZ: 1070 }

export const keepInWorld = ([x, z]: P2): P2 => [
  Math.min(WORLD.maxX, Math.max(WORLD.minX, x)), Math.min(WORLD.maxZ, Math.max(WORLD.minZ, z)),
]
/** Titik tengah tiang kanopi Rektorat; tebalnya 0,8 m. */
export const TIANG_REKTORAT: P2[] = [[-39.2, -119.1], [-39.2, -106.1], [-42.4, -116.2], [-42.4, -109]]
/** Denah bak tanaman di depan kanopi Rektorat. */
export const BAK_REKTORAT: P2[] = [[-37.4, -119.1], [-35.8, -119.1], [-35.8, -106.1], [-37.4, -106.1]]
