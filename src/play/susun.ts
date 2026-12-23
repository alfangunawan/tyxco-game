import * as praktikum from '../games/praktikum.ts'
import { PraktikumScreen } from '../ui/praktikum.ts'
import { best, type GameContext, type MiniGame } from './minigame.ts'
import { paused } from './session.ts'

/** Menyusun potongan di layar: praktikum kode. */
export function createSusun({ g, done }: GameContext) {
  const screen = new PraktikumScreen(g.world.ui)
  let game: praktikum.Praktikum | null = null, top: ReturnType<typeof praktikum.hasil> | null = null
  const show = (p: praktikum.Praktikum | null) => { game = p; screen.show(p) }
  const begin = () => { show(praktikum.mulai()); document.exitPointerLock() }
  const edit = (change: (p: praktikum.Praktikum) => praktikum.Praktikum) => { if (game && !paused(g)) show(change(game)) }
  const end = (again: boolean) => {
    if (!game?.selesai || paused(g)) return
    top = best(top, praktikum.hasil(game.benar))
    if (again) return begin()
    const { nilai, kata } = top
    show(null)
    done({ effect: { nilai }, remember: { praktikum: kata } })
  }
  screen.onPilih = (i) => edit((p) => praktikum.pilih(p, i))
  screen.onBatal = (from) => edit((p) => praktikum.batal(p, from))
  screen.onPeriksa = () => edit(praktikum.periksa)
  screen.onSelesai = end

  return {
    modal: true,
    get running() { return game !== null && !game.selesai },
    get state() { return game },
    async start() { top = null; begin() },
    update(dt) { if (game) show(praktikum.detik(game, dt * g.rush)) },
    stop: () => show(null),
    press(key) {
      if (key === 'batal') screen.onBatal!()
      else if (key === 'periksa') { if (game?.selesai) end(false); else screen.onPeriksa!() }
      else if (!game?.selesai) screen.onPilih!(key)
      else if (key < 2) end(key === 1 && game.benar < praktikum.SOAL.length)
    },
  } satisfies MiniGame & Record<string, unknown>
}
