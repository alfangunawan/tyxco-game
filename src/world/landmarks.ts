import type * as THREE from 'three'
import { TOKONG_NANAS } from '../map/corrections.ts'
import { PLACES } from '../map/places.ts'
import type { Building, P2 } from '../map/types.ts'
import { asramaSolids, createAsrama } from './asrama.ts'
import { conventionHallSolids, createConventionHall } from './conventionHall.ts'
import { createKos, kosSolids } from './kos.ts'
import { createRektorat, rektoratSolids } from './rektorat.ts'
import { canopySolids, createTokongNanas } from './tokongNanas.ts'
import { createTult, tultSolids } from './tult.ts'

export interface Landmark {
  create(b: Building, paint?: THREE.Material, tiles?: THREE.Material): THREE.Group
  /** Menggantikan denah untuk tabrakan; tanpa ini dipakai denahnya. */
  solids?(b: Building): P2[][]
}

/** Asrama Putra 1-11, Asrama Putri 12 dan A-F. */
const ASRAMA = [389136970, 1293369768, 1293369769, 1293369770, 1293369771, 1293369772, 1293369773, 1293369774, 1293369775,
  1293369776, 1293369777, 1293369778, 1293369791, 1293369792, 1293369793, 1293369794, 1293369795, 1293369796]

/** Gedung yang dimodelkan khusus, per nomor bangunan. */
export const LANDMARKS = new Map<number, Landmark>([
  [TOKONG_NANAS, { create: createTokongNanas, solids: (b) => [b.ring, ...canopySolids(b)] }],
  [PLACES.tult, { create: createTult, solids: tultSolids }],
  [PLACES.rektorat, { create: createRektorat, solids: rektoratSolids }],
  [PLACES.conventionHall, { create: createConventionHall, solids: conventionHallSolids }],
  [PLACES.kos, { create: createKos, solids: kosSolids }],
  ...ASRAMA.map((id): [number, Landmark] => [id, { create: createAsrama, solids: asramaSolids }]),
])
