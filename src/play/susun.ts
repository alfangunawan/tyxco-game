import * as susun from '../games/susun.ts'
import { ARGUMEN, SOAL } from '../story/soal.ts'
import type { PlaceId } from '../story/story.ts'
import { SusunScreen, type Kata } from '../ui/susun.ts'
import { best, type GameContext, type MiniGame } from './minigame.ts'
import { paused } from './session.ts'

/** `at`: tempat pemain duduk selama mengerjakannya; langkah sebelumnya harus sudah di sana. */
interface Tugas { daftar: susun.Soal[]; waktu: number; at?: PlaceId; hasil(benar: number): susun.Hasil; kata: Kata }

export const PRAKTIKUM: Tugas = {
  daftar: SOAL, waktu: 150, hasil: susun.hasilPraktikum,
  kata: {
    nama: 'Praktikum', soal: 'Soal', kiri: 'Potongan kode', kanan: 'Programmu', kode: true,
    petunjuk: 'Klik potongan atau tekan angkanya, berurutan dari baris pertama.',
    tuntas: 'Kalian selesai sebelum waktunya habis.', habis: 'Waktunya habis. Nilainya tetap dihitung.',
  },
}
export const SKRIPSI: Tugas = {
  daftar: ARGUMEN, waktu: 180, at: 'kos', hasil: susun.hasilArgumen,
  kata: {
    nama: 'Argumen TA', soal: 'Alasan', kiri: 'Kalimat di kepalamu', kanan: 'Bab satu', kode: false, baris: ['Masalah', 'Bukti', 'Cara', 'Manfaat'],
    petunjuk: 'Klik kalimat atau tekan angkanya, mulai dari masalahnya. Satu kalimat tidak terpakai.',
    tuntas: 'Tiga alasan, semuanya nyambung.', habis: 'Sudah larut. Yang sudah jadi tetap dikirim ke Bu Ratna.',
  },
}

/** Menyusun potongan di layar: praktikum kode dan argumen TA. */
export function createSusun({ g, places, done }: GameContext, tugas: Tugas) {
  const screen = new SusunScreen(g.world.ui, tugas.kata)
  let game: susun.Susun | null = null, top: susun.Hasil | null = null
  const show = (p: susun.Susun | null) => { game = p; screen.show(p) }
  const begin = () => { show(susun.mulai(tugas.daftar, tugas.waktu)); document.exitPointerLock() }
  const edit = (aturan: (p: susun.Susun) => susun.Susun) => { if (game && !paused(g)) show(aturan(game)) }
  const end = (again: boolean) => {
    if (!game?.selesai || paused(g)) return
    top = best(top, tugas.hasil(game.benar))
    if (again) return begin()
    const { nilai, ingat } = top
    show(null)
    done({ effect: { nilai }, remember: ingat })
  }
  screen.onPilih = (i) => edit((p) => susun.pilih(p, i))
  screen.onBatal = (from) => edit((p) => susun.batal(p, from))
  screen.onPeriksa = () => edit(susun.periksa)
  screen.onSelesai = end

  return {
    modal: true,
    get running() { return game !== null && !game.selesai },
    get state() { return game },
    async start() {
      const { at } = tugas
      top = null
      if (at) { g.seat = places.seatsAt(at)![0]; g.seatAt = at }
      begin()
    },
    update(dt) { if (game) show(susun.detik(game, dt * g.rush)) },
    stop: () => show(null),
    press(key) {
      if (key === 'batal') screen.onBatal!()
      else if (key === 'periksa') { if (game?.selesai) end(false); else screen.onPeriksa!() }
      else if (!game?.selesai) screen.onPilih!(key)
      else if (key < 2) end(key === 1 && game.benar < tugas.daftar.length)
    },
  } satisfies MiniGame & Record<string, unknown>
}
