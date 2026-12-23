import { browserStorage } from './storage.ts'

export type Quality = 'rendah' | 'sedang' | 'tinggi'
export interface QualitySettings {
  cascades: 1 | 2 | 3
  shadowSize: number
  ao: boolean
  /** Kepadatan rumput, 0 sampai 1. */
  grass: number
  /** Di dalam jarak ini (m) pohon memakai model penuh, di luarnya model ringan. */
  trees: number
  /** Resolusi pantulan danau dalam piksel. */
  reflection: number
  maxPixelRatio: number
}

const SETTINGS: Record<Quality, QualitySettings> = {
  rendah: { cascades: 1, shadowSize: 1024, ao: false, grass: 0, trees: 35, reflection: 256, maxPixelRatio: 1 },
  sedang: { cascades: 2, shadowSize: 2048, ao: true, grass: 0.5, trees: 50, reflection: 512, maxPixelRatio: 1.25 },
  tinggi: { cascades: 3, shadowSize: 2048, ao: true, grass: 1, trees: 65, reflection: 1024, maxPixelRatio: 1.5 },
}
const STORAGE_KEY = 'grafis'

export const QUALITIES = Object.keys(SETTINGS) as Quality[]
export const settingsFor = (q: Quality): QualitySettings => SETTINGS[q]

export function savedQuality(override: string | null = null): Quality {
  const saved = (override ?? browserStorage().getItem(STORAGE_KEY)) as Quality
  return QUALITIES.includes(saved) ? saved : 'sedang'
}
export function saveQuality(q: Quality) {
  try { browserStorage().setItem(STORAGE_KEY, q) } catch { /* Penyimpanan penuh: pilihan hanya berlaku lewat alamat. */ }
}

/** Skala resolusi berikutnya, dari rata-rata lama frame (ms). */
export function nextScale(scale: number, avgFrameMs: number): number {
  // Rata-rata selama ini berarti tab sempat ditinggal, bukan gambar yang berat.
  if (avgFrameMs > 200) return scale
  const next = avgFrameMs > 25 ? scale - 0.1 : avgFrameMs < 17.5 ? scale + 0.05 : scale
  return Math.min(1, Math.max(0.5, Math.round(next * 100) / 100))
}
