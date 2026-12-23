import { PLACES } from './places.ts'
import type { Building, MapData } from './types.ts'

/**
 * Perbaikan untuk data OSM yang keliru. OSM menaruh nama "Gedung Tokong Nanas" pada Gedung Damar,
 * sedangkan gedung aslinya, di barat Danau Galau, belum digambar (hanya kanopi pintunya yang ada).
 * Denah di bawah adalah perkiraan sendiri (ketelitian beberapa meter), perlu dicek pemilik.
 */
export const GEDUNG_DAMAR = 1293369802
export const CANOPY = 1469641409
/** Kanopi pintu Rektorat, tercatat di OSM seperti gedung tiga lantai; kini bagian dari model Rektorat. */
export const REKTORAT_CANOPY = 1469641412
/** Nomor negatif: bukan benda OSM. */
export const TOKONG_NANAS = -1

const tokongNanas: Building = {
  id: TOKONG_NANAS, name: 'Gedung Tokong Nanas', kind: 'university', levels: 10, height: 35,
  ring: [[-173, -262], [-119, -262], [-119, -197], [-173, -197]],
}

export function applyCorrections(map: MapData): MapData {
  const buildings = map.buildings
    .filter((b) => b.id !== CANOPY && b.id !== REKTORAT_CANOPY && b.id !== TOKONG_NANAS)
    .map((b) => (b.id === GEDUNG_DAMAR ? { ...b, name: 'Gedung Damar', levels: 3, height: 10.5 }
      // Foto pemilik memperlihatkan satu lantai.
      : b.id === PLACES.tanjakan ? { ...b, levels: 1, height: 3.5 } : b))
  return { ...map, buildings: [...buildings, tokongNanas] }
}
