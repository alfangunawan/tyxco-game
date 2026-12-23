import type { P2 } from './types.ts'

/** Nomor OSM bangunan dan danau untuk tempat penting di cerita. */
export const PLACES = {
  tult: 1257717375, rektorat: 197341486, conventionHall: 359378607, tanjakan: 409445351, wartegDanis: 405081607, danauGalau: 196663971,
} as const

/** Tempat berdiri di depan pintu: Asrama Putra Gedung 1 dan kanopi timur Tokong Nanas. */
export const DOORS: Record<'kamar' | 'kelas', P2> = { kamar: [-282, -426], kelas: [-116.5, -229.5] }

/** Batas gerak pemain, sedikit di dalam tepi tanah. */
export const WORLD = { minX: -960, maxX: 960, minZ: -1070, maxZ: 1070 }

export const keepInWorld = ([x, z]: P2): P2 => [
  Math.min(WORLD.maxX, Math.max(WORLD.minX, x)), Math.min(WORLD.maxZ, Math.max(WORLD.minZ, z)),
]
