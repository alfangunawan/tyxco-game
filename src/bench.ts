import type { PerspectiveCamera } from 'three'

export interface BenchResult { avgFps: number; low1Fps: number }

export function benchResult(frames: number[]): BenchResult {
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
  const slowest = [...frames].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(frames.length / 100)))
  return { avgFps: 1000 / mean(frames), low1Fps: 1000 / mean(slowest) }
}

/** Titik uji [x, z]: Tokong Nanas, Danau Galau, asrama putra, Jl. Sukabirus. */
export const BENCH_SPOTS: [string, number, number][] = [
  ['tokong-nanas', -90, -30], ['danau-galau', 45, -185], ['asrama', -315, -470], ['sukabirus', -140, 490],
]
const SECONDS_PER_SPOT = 7.5

/** Berputar 360 derajat di tiap titik uji. Mengembalikan true bila sudah selesai. */
export class Bench {
  private time = 0
  private frames: number[] = []

  update(camera: PerspectiveCamera, dt: number): boolean {
    const total = BENCH_SPOTS.length * SECONDS_PER_SPOT
    // Frame pertama di tiap titik memuat shader dan geometri baru, jadi tidak ikut dihitung.
    if (this.time % SECONDS_PER_SPOT > 1) this.frames.push(dt * 1000)
    this.time += dt
    if (this.time >= total) {
      ;(window as unknown as { __bench: BenchResult }).__bench = benchResult(this.frames)
      return true
    }
    const [, x, z] = BENCH_SPOTS[Math.floor(this.time / SECONDS_PER_SPOT)]
    camera.position.set(x, 1.7, z)
    camera.rotation.set(0, (this.time / SECONDS_PER_SPOT) * Math.PI * 2, 0)
    return false
  }
}
