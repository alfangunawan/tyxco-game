import type * as THREE from 'three'
import { TOKONG_NANAS } from '../map/corrections.ts'
import { PLACES } from '../map/places.ts'
import type { Building, P2 } from '../map/types.ts'
import { createConventionHall } from './conventionHall.ts'
import { createRektorat, rektoratSolids } from './rektorat.ts'
import { canopySolids, createTokongNanas } from './tokongNanas.ts'
import { createTult } from './tult.ts'

export interface Landmark {
  create(b: Building, paint?: THREE.Material): THREE.Group
  /** Menggantikan denah untuk tabrakan; tanpa ini dipakai denahnya. */
  solids?(b: Building): P2[][]
}

/** Gedung yang dimodelkan khusus, per nomor bangunan. */
export const LANDMARKS = new Map<number, Landmark>([
  [TOKONG_NANAS, { create: createTokongNanas, solids: (b) => [b.ring, ...canopySolids(b)] }],
  [PLACES.tult, { create: createTult }],
  [PLACES.rektorat, { create: createRektorat, solids: rektoratSolids }],
  [PLACES.conventionHall, { create: createConventionHall }],
])
