import { langkah, mesin, permukaan } from './ambience.ts'
import type { Mixer } from './mixer.ts'

/** Langkah kaki pemain dan mesin motornya. */
export function createMotion(mixer: Mixer) {
  let walked = 0, fast = false, sound = 0
  return {
    /** `moved`: jarak yang ditempuh sejak frame sebelumnya (m). */
    step(moved: number, run: boolean, on: () => { room: boolean; paved: boolean }) {
      if (run !== fast) { fast = run; walked = 0 }
      const before = langkah(walked, run)
      walked += moved
      if (langkah(walked, run) === before) return
      sound = (sound + 1 + Math.floor(Math.random() * 4)) % 6
      mixer.once(`${permukaan(on())}${sound + 1}`, run ? 0.5 : 0.3, 0.92 + Math.random() * 0.16)
    },
    /** null: motor mati atau di dalam ruangan. */
    engine(speed: number | null) {
      if (speed === null) return mixer.loop({ langsam: 0, gas: 0 })
      const { laju, keras } = mesin(speed), moving = Math.min(1, Math.abs(speed) / 4)
      mixer.loop({ langsam: 0.35 * (1 - 0.7 * moving), gas: keras * moving * 0.6 }, { langsam: laju * 1.15, gas: laju })
    },
  }
}
