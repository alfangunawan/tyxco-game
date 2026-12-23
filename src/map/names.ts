import { PLACES } from './places.ts'
import type { Building, P2 } from './types.ts'

/** Nama yang dipakai di cerita, menggantikan nama OSM. */
const OWN_NAMES: Record<number, string> = {
  [PLACES.tult]: 'TULT', [PLACES.rektorat]: 'Rektorat', [PLACES.conventionHall]: 'Convention Hall',
  [PLACES.tanjakan]: 'Tanjakan', [PLACES.wartegDanis]: 'Warteg Danis',
}
const CAMPUS = { minX: -480, maxX: 300, minZ: -720, maxZ: 340 }
/** Daftar izin: hanya nama gedung kampus, sehingga merek dari OSM tidak pernah ikut. */
const ALLOWED = /^(Gedung |Fakultas |Grha |Asrama Put|Kantin |BAAK$|Student |Sekre UKM$|Bandung Techno Park$|Dormitory Hall$|Sport Center)/

export const centerOf = (ring: P2[]): P2 => {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]
}

/** Nama yang boleh terlihat pemain, atau null. */
export function publicName(b: Building): string | null {
  if (OWN_NAMES[b.id]) return OWN_NAMES[b.id]
  if (!b.name || !ALLOWED.test(b.name) || /SMK/.test(b.name)) return null
  const [x, z] = centerOf(b.ring)
  if (x < CAMPUS.minX || x > CAMPUS.maxX || z < CAMPUS.minZ || z > CAMPUS.maxZ) return null
  return b.name.replace(' Telkom University', '').replace(' IT Telkom', '')
}
