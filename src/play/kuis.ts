import * as THREE from 'three'
import { coret, detik, hasilPresentasi, hasilSidang, jawab, lanjut, mulai, type Kuis, type Pertanyaan } from '../games/kuis.ts'
import { pilihPertanyaan, PRESENTASI, reaksi, SIDANG } from '../story/pertanyaan.ts'
import { KuisScreen, type Kata } from '../ui/kuis.ts'
import { best, type GameContext, type MiniGame } from './minigame.ts'
import { paused } from './session.ts'

interface Tugas {
  kata: Kata
  waktu: number
  daftar(memory: Record<string, string>, relasi: number): Pertanyaan[]
  bantuan(memory: Record<string, string>): boolean
  /** Jenis pertanyaan yang sudah disiapkan. */
  siap(memory: Record<string, string>): string[]
  hasil(benar: number): { nilai: number; ingat: Record<string, string> }
  /** Isi layar proyektor di pertanyaan ke-`nomor`. */
  layar(nomor: number): string[]
}
const LAYAR_LOMBA = [
  ['ANTRE', 'Makan siang tanpa menunggu lama', 'Tim Tiga Orang'],
  ['Data', '12 warung', '2 minggu pencatatan'],
  ['Tampilan', 'Tombol besar, warna kontras', 'Terbaca di bawah matahari'],
  ['Tanpa internet', 'Catatan terakhir', 'beserta jamnya'],
  ['Uji coba', 'Masukan pertama:', '"Foto lauknya kurang"'],
]
export const LOMBA: Tugas = {
  kata: {
    nama: 'Presentasi', bantuan: 'Lirik Alifio dan Zharif: coret dua jawaban',
    judul: (benar, semua) => (benar === semua ? 'Semua terjawab!' : `${benar} dari ${semua} terjawab`),
    kalimat: (benar) => (benar >= 4 ? 'Kedua juri saling mengangguk. Itu pertanda bagus.' : 'Jurinya berterima kasih. Kalian sudah berani maju.'),
  },
  waktu: 15, daftar: () => PRESENTASI, bantuan: () => true,
  siap: ({ bantuan, ukm }) => [bantuan, ...(ukm === 'desain' ? ['desain'] : [])],
  hasil: hasilPresentasi, layar: (nomor) => LAYAR_LOMBA[nomor],
}
const LAYAR_SIDANG = [
  ['Antre', 'Perkiraan antrean warung', 'untuk jam istirahat yang pendek'],
  ['Data', '12 warung', '2 minggu pencatatan'],
  ['Topik', 'Kenapa ini,', 'dan kenapa sekarang'],
  ['Cakupan', 'Di mana dan kapan', 'aplikasi ini berguna'],
  ['Uji coba', 'Dipakai di jalan', 'oleh orang yang lapar'],
  ['Penutup', 'Terima kasih', ''],
]
export const UJIAN: Tugas = {
  kata: {
    nama: 'Sidang', bantuan: 'Ingat bab satumu: coret dua jawaban',
    judul: (benar, semua) => (benar === semua ? 'Semua terjawab!' : `${benar} dari ${semua} terjawab`),
    kalimat: (benar) => (benar >= 4 ? 'Ketiga penguji menutup berkasnya dengan tenang.' : 'Ada yang perlu dirapikan. Para penguji berunding sebentar.'),
  },
  waktu: 20, daftar: (memory, relasi) => pilihPertanyaan(SIDANG, memory, relasi), bantuan: ({ argumen }) => argumen === 'semua',
  siap: () => [], hasil: hasilSidang, layar: (nomor) => LAYAR_SIDANG[nomor],
}

/** Penanya terlihat selama ini (detik) sebelum kamera berpindah ke pemain. */
const LOOK = 3.5

/** Tanya jawab di ruang sidang TULT: presentasi lomba dan sidang. */
export function createKuis({ g, places, voice, change, done }: GameContext, tugas: Tugas) {
  const { cast } = g, screen = new KuisScreen(g.world.ui, tugas.kata)
  let game: Kuis | null = null, top: ReturnType<Tugas['hasil']> | null = null, passed = 0
  const show = (k: Kuis | null) => {
    if (k && k.nomor !== game?.nomor) { passed = 0; g.here.room?.slide?.(tugas.layar(k.nomor)) }
    if (!k || k.selesai) voice.stop()
    else if (k.nomor !== game?.nomor) voice.say(k.daftar[k.nomor], g.name)
    else if (k.jawab !== null && game.jawab === null) voice.say({ who: k.daftar[k.nomor].who, text: reaksi(k) }, g.name)
    game = k
    screen.show(k)
  }
  /** Kamera berganti: penanya lebih dulu, lalu pemain selagi berpikir, dan penanya lagi saat bereaksi. */
  const film = () => {
    if (!game) return
    const { who } = game.daftar[game.nomor], asker = cast.where(who), listening = game.jawab === null && passed > LOOK
    cast.speaker = listening || game.selesai ? null : who
    if (!asker) return
    const [x, z] = asker, [px, pz] = g.mover.pos
    g.shot = listening || game.selesai
      ? { eye: new THREE.Vector3(0.55, 1.75, -0.35), look: new THREE.Vector3(px + 2, 1.2, pz - 0.6) }
      : { eye: new THREE.Vector3(x * 0.6 - 0.35, 1.45, z - 2.15), look: new THREE.Vector3(x, 0.98, z) }
  }
  const begin = () => {
    const { memory, status } = g.story
    game = null
    show(mulai(tugas.daftar(memory, status.relasi), tugas.waktu, tugas.bantuan(memory), tugas.siap(memory)))
    document.exitPointerLock()
    film()
  }
  const edit = (change: (k: Kuis) => Kuis) => { if (game && !paused(g)) { show(change(game)); film() } }
  const end = (again: boolean) => {
    if (!game?.selesai || paused(g)) return
    top = best(top, tugas.hasil(game.benar))
    if (again) return begin()
    const { nilai, ingat } = top
    show(null)
    cast.speaker = null
    done({ effect: { nilai }, remember: ingat })
  }
  screen.onJawab = (i) => edit((k) => jawab(k, i))
  screen.onBantuan = () => edit(coret)
  screen.onLanjut = () => edit(lanjut)
  screen.onSelesai = end

  return {
    modal: true,
    get running() { return game !== null && !game.selesai },
    get state() { return game },
    async start() {
      top = null
      if (g.room !== 'sidang') await change(() => places.arrive('sidang'))
      begin()
    },
    update(dt) {
      if (!game || game.selesai) return
      passed += dt * g.rush
      show(detik(game, dt * g.rush))
      film()
    },
    stop() { show(null) },
    press(key) {
      if (key === 'periksa') { if (game?.selesai) end(false); else screen.onLanjut!() }
      else if (key === 'batal') return
      else if (!game?.selesai) { if (key === 4) screen.onBantuan!(); else screen.onJawab!(key) }
      else if (key < 2) end(key === 1 && game.benar < game.daftar.length)
    },
  } satisfies MiniGame & Record<string, unknown>
}
