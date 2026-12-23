import type { P2 } from './types.ts'

export const ORIGIN = { lat: -6.975, lon: 107.631 }
const M_PER_LAT = 110600
const M_PER_LON = 110496

/** Lintang/bujur ke meter: x ke timur, z ke selatan. */
export function project(lat: number, lon: number): P2 {
  return [(lon - ORIGIN.lon) * M_PER_LON, -(lat - ORIGIN.lat) * M_PER_LAT]
}
