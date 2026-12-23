import { panjang, type Susun } from '../games/susun.ts'
import { el } from './hud.ts'

/** Teks di layar susun. `baris`: nama tiap baris kosong; tanpa itu hanya nomornya. */
export interface Kata {
  nama: string; soal: string; kiri: string; kanan: string; kode: boolean; baris?: string[]
  petunjuk: string; tuntas: string; habis: string
}

/** Layar susun kartu: potongan di kiri, susunan pemain di kanan. */
export class SusunScreen {
  onPilih?: (i: number) => void
  onBatal?: (dari?: number) => void
  onPeriksa?: () => void
  /** `ulang`: pemain ingin mencoba lagi dari awal. */
  onSelesai?: (ulang: boolean) => void
  private root: HTMLElement
  private kata: Kata
  private box = el('susun')
  private clock = el('waktu')
  private shown: Susun | null = null

  constructor(root: HTMLElement, kata: Kata) {
    this.root = root
    this.kata = kata
    this.box.setAttribute('role', 'dialog')
    this.box.setAttribute('aria-label', kata.nama)
  }

  show(p: Susun | null) {
    const before = this.shown
    this.shown = p
    if (!p) return this.box.remove()
    if (!this.box.isConnected) this.root.append(this.box)
    this.clock.textContent = `${Math.floor(p.sisa / 60)}:${String(Math.floor(p.sisa % 60)).padStart(2, '0')}`
    this.clock.classList.toggle('mepet', p.sisa < 20)
    // Isi hanya digambar ulang bila berubah, bukan setiap detik.
    if (before && before.susunan === p.susunan && before.salah === p.salah && before.soal === p.soal && before.selesai === p.selesai) return
    this.box.replaceChildren(...(p.selesai ? this.result(p) : this.work(p)))
  }

  private button(text: string, action: () => void, kind = '') {
    const node = el(`tombol ${kind}`.trim(), text, 'button') as HTMLButtonElement
    node.addEventListener('click', action)
    return node
  }
  private card(nomor: string, text: string, action: () => void, kind = '') {
    const b = this.button('', action, `potongan${kind}`)
    b.append(el(/^\d+$/.test(nomor) ? 'nomor' : 'nomor golongan', nomor, 'span'), el(this.kata.kode ? 'kode' : 'tulisan', text, this.kata.kode ? 'code' : 'span'))
    return b
  }

  private work(p: Susun): HTMLElement[] {
    const { kata } = this, soal = p.daftar[p.soal], { potongan } = soal, semua = panjang(soal), full = p.susunan.length >= semua
    const head = el('kepala'), left = el('kolom'), right = el('kolom'), foot = el('baris')
    const name = (line: number) => kata.baris?.[line] ?? `Baris ${line + 1}`
    head.append(el('siapa', `${kata.soal} ${p.soal + 1} dari ${p.daftar.length}`), this.clock)
    left.append(el('isian', kata.kiri), ...potongan.map((text, i) => {
      const b = this.card(`${i + 1}`, text, () => this.onPilih?.(i))
      b.disabled = full || p.susunan.includes(i)
      return b
    }))
    right.append(el('isian', kata.kanan), ...Array.from({ length: semua }, (_, line) => {
      const piece = p.susunan[line]
      if (piece === undefined) return el('kosong', kata.baris ? name(line) : `${line + 1}`)
      const b = this.card(kata.baris?.[line] ?? `${line + 1}`, potongan[piece], () => this.onBatal?.(line), p.salah === line ? ' keliru' : '')
      b.title = 'Klik untuk melepas mulai dari baris ini'
      return b
    }))
    const check = this.button('Enter - Periksa', () => this.onPeriksa?.(), 'periksa'), undo = this.button('Backspace - Batal', () => this.onBatal?.())
    check.disabled = !full
    undo.disabled = !p.susunan.length
    foot.append(undo, check)
    const columns = el('dua')
    columns.append(left, right)
    const note = el('catatan', p.salah === null ? kata.petunjuk : `${name(p.salah)} belum pas. Coba susun lagi mulai dari situ.`)
    note.setAttribute('role', 'status')
    return [head, el('ucapan', soal.tujuan), columns, note, foot]
  }

  private result(p: Susun): HTMLElement[] {
    const foot = el('baris'), semua = p.daftar.length, all = p.benar === semua
    foot.append(this.button('1. Lanjut', () => this.onSelesai?.(false), 'periksa'))
    if (!all) foot.append(this.button('2. Coba lagi', () => this.onSelesai?.(true)))
    return [el('judul', all ? 'Semua benar!' : `${p.benar} dari ${semua} benar`, 'h2'), el('kalimat', all ? this.kata.tuntas : this.kata.habis, 'p'), foot]
  }
}
