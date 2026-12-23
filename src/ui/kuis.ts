import { batas, DIAM, JEDA, type Kuis } from '../games/kuis.ts'
import { REAKSI, SAPAAN } from '../story/pertanyaan.ts'
import { el } from './hud.ts'

export interface Kata { nama: string; bantuan: string; judul(benar: number, semua: number): string; kalimat(benar: number, semua: number): string }

/** Tanya jawab di bagian bawah layar, supaya penanya dan pemain tetap terlihat. */
export class KuisScreen {
  onJawab?: (i: number) => void
  onBantuan?: () => void
  onLanjut?: () => void
  /** `ulang`: pemain ingin mencoba lagi dari awal. */
  onSelesai?: (ulang: boolean) => void
  private root: HTMLElement
  private kata: Kata
  private box = el('kuis')
  private clock = el('waktu')
  private bar = el('isi')
  private shown: Kuis | null = null

  constructor(root: HTMLElement, kata: Kata) {
    this.root = root
    this.kata = kata
    this.box.setAttribute('role', 'dialog')
    this.box.setAttribute('aria-label', kata.nama)
  }

  show(k: Kuis | null) {
    const before = this.shown
    this.shown = k
    if (!k) return this.box.remove()
    if (!this.box.isConnected) this.root.append(this.box)
    this.clock.textContent = `${Math.ceil(k.sisa)}`
    this.clock.classList.toggle('mepet', k.sisa < 5)
    this.bar.style.width = `${k.jawab === null ? (k.sisa / batas(k)) * 100 : (k.jeda / JEDA) * 100}%`
    // Isi hanya digambar ulang bila berubah, bukan setiap detik.
    if (before && before.nomor === k.nomor && before.jawab === k.jawab && before.dicoret === k.dicoret && before.selesai === k.selesai && before.bantuan === k.bantuan) return
    this.box.replaceChildren(...(k.selesai ? this.result(k) : this.ask(k)))
  }

  private button(text: string, action: () => void, kind = '') {
    const node = el(`tombol ${kind}`.trim(), text, 'button') as HTMLButtonElement
    node.addEventListener('click', action)
    return node
  }

  private ask(k: Kuis): HTMLElement[] {
    const soal = k.daftar[k.nomor], head = el('kepala'), track = el('batang'), answers = el('jawaban'), foot = el('baris'), who = SAPAAN[soal.who] ?? ''
    head.append(el('siapa', who), el('isian', `Pertanyaan ${k.nomor + 1} dari ${k.daftar.length}`), this.clock)
    track.append(this.bar)
    answers.append(...soal.jawaban.map((text, i) => {
      const done = k.jawab !== null, state = done && i === soal.benar ? ' tepat' : done && i === k.jawab ? ' keliru' : k.dicoret.includes(i) ? ' dicoret' : ''
      const b = this.button('', () => this.onJawab?.(i), `pilihan${state}`)
      b.append(el('nomor', `${i + 1}`, 'span'), el('isi-jawaban', text, 'span'))
      b.disabled = done || k.dicoret.includes(i)
      return b
    }))
    if (k.jawab === null) {
      if (k.bantuan) foot.append(this.button(`5 - ${this.kata.bantuan}`, () => this.onBantuan?.()))
      return [head, el('ucapan', soal.text), track, answers, ...(k.bantuan ? [foot] : [])]
    }
    const reaction = el('ucapan', REAKSI[soal.who]?.[k.jawab === DIAM ? 2 : k.jawab === soal.benar ? 0 : 1] ?? '')
    reaction.setAttribute('role', 'status')
    foot.append(this.button('Enter - Lanjut', () => this.onLanjut?.()))
    return [head, reaction, track, answers, foot]
  }

  private result(k: Kuis): HTMLElement[] {
    const foot = el('baris'), all = k.daftar.length
    foot.append(this.button('1. Lanjut', () => this.onSelesai?.(false), 'periksa'))
    if (k.benar < all) foot.append(this.button('2. Coba lagi', () => this.onSelesai?.(true)))
    return [el('judul', this.kata.judul(k.benar, all), 'h2'), el('kalimat', this.kata.kalimat(k.benar, all), 'p'), foot]
  }
}
