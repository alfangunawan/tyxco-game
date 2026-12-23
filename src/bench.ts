import type { PerspectiveCamera } from 'three'

export interface Speed { avgFps: number; low1Fps: number }
export interface BenchResult extends Speed { spots: (Speed & { name: string })[] }
export interface Frame { spot: string; ms: number }

function speed(frames: number[]): Speed {
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
  const slowest = [...frames].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(frames.length / 100)))
  return { avgFps: 1000 / mean(frames), low1Fps: 1000 / mean(slowest) }
}

export function benchResult(frames: Frame[]): BenchResult {
  const names = [...new Set(frames.map((f) => f.spot))]
  return {
    ...speed(frames.map((f) => f.ms)),
    spots: names.map((name) => ({ name, ...speed(frames.filter((f) => f.spot === name).map((f) => f.ms)) })),
  }
}

/** Titik uji [x, z]. */
export const BENCH_SPOTS: [string, number, number][] = [
  ['tokong-nanas', -92, -213], ['danau-galau', 45, -185], ['tult', -314, -628], ['asrama', -315, -470], ['rektorat', -36, -112], ['tanjakan', -62, 512],
]
const SECONDS_PER_SPOT = 7
/** Awal tiap titik memuat shader, tekstur, dan geometri baru, jadi tidak ikut dihitung. */
const WARM_UP = 2

/** Berputar 360 derajat di tiap titik uji. Mengembalikan true bila sudah selesai. */
export class Bench {
  private time = 0
  private frames: Frame[] = []

  update(camera: PerspectiveCamera, dt: number): boolean {
    const spot = BENCH_SPOTS[Math.floor(this.time / SECONDS_PER_SPOT)]
    const passed = this.time % SECONDS_PER_SPOT
    if (passed > WARM_UP) this.frames.push({ spot: spot[0], ms: dt * 1000 })
    this.time += dt
    if (this.time >= BENCH_SPOTS.length * SECONDS_PER_SPOT) {
      ;(window as unknown as { __bench: BenchResult }).__bench = benchResult(this.frames)
      return true
    }
    const [, x, z] = BENCH_SPOTS[Math.floor(this.time / SECONDS_PER_SPOT)]
    const turn = Math.max(0, (this.time % SECONDS_PER_SPOT) - WARM_UP) / (SECONDS_PER_SPOT - WARM_UP)
    camera.position.set(x, 1.7, z)
    camera.rotation.set(0, turn * Math.PI * 2, 0)
    return false
  }
}
