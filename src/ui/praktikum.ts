import { SOAL, type Praktikum } from '../games/praktikum.ts'
import { el } from './hud.ts'

/** Layar komputer lab: potongan kode di kiri, program yang disusun di kanan. */
export class PraktikumScreen {
  onPilih?: (i: number) => void
  onBatal?: (dari?: number) => void
  onPeriksa?: () => void
  /** `ulang`: pemain ingin mencoba lagi dari awal. */
  onSelesai?: (ulang: boolean) => void
  private root: HTMLElement
  private box = el('praktikum')
  private clock = el('waktu')
  private shown: Praktikum | null = null

  constructor(root: HTMLElement) {
    this.root = root
    this.box.setAttribute('role', 'dialog')
    this.box.setAttribute('aria-label', 'Praktikum')
  }

  show(p: Praktikum | null) {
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

  private work(p: Praktikum): HTMLElement[] {
    const { tujuan, potongan } = SOAL[p.soal], head = el('kepala'), left = el('kolom'), right = el('kolom'), foot = el('baris')
    head.append(el('siapa', `Soal ${p.soal + 1} dari ${SOAL.length}`), this.clock)
    left.append(el('isian', 'Potongan kode'), ...potongan.map((text, i) => {
      const b = this.button('', () => this.onPilih?.(i), 'potongan')
      b.append(el('nomor', `${i + 1}`, 'span'), el('kode', text, 'code'))
      b.disabled = p.susunan.includes(i)
      return b
    }))
    right.append(el('isian', 'Programmu'), ...potongan.map((_, line) => {
      const piece = p.susunan[line]
      if (piece === undefined) return el('kosong', `${line + 1}`)
      const b = this.button('', () => this.onBatal?.(line), `potongan${p.salah === line ? ' keliru' : ''}`)
      b.append(el('nomor', `${line + 1}`, 'span'), el('kode', potongan[piece], 'code'))
      b.title = 'Klik untuk melepas mulai dari baris ini'
      return b
    }))
    const check = this.button('Enter - Periksa', () => this.onPeriksa?.(), 'periksa'), undo = this.button('Backspace - Batal', () => this.onBatal?.())
    check.disabled = p.susunan.length < potongan.length
    undo.disabled = !p.susunan.length
    foot.append(undo, check)
    const columns = el('dua')
    columns.append(left, right)
    const note = el('catatan', p.salah === null ? 'Klik potongan atau tekan angkanya, berurutan dari baris pertama.' : `Baris ${p.salah + 1} belum pas. Coba susun lagi mulai dari situ.`)
    note.setAttribute('role', 'status')
    return [head, el('ucapan', tujuan), columns, note, foot]
  }

  private result(p: Praktikum): HTMLElement[] {
    const foot = el('baris'), all = p.benar === SOAL.length
    foot.append(this.button('1. Lanjut', () => this.onSelesai?.(false), 'periksa'))
    if (!all) foot.append(this.button('2. Coba lagi', () => this.onSelesai?.(true)))
    return [el('judul', all ? 'Semua benar!' : `${p.benar} dari ${SOAL.length} benar`, 'h2'), el('kalimat', all ? 'Kalian selesai sebelum waktunya habis.' : 'Waktunya habis. Nilainya tetap dihitung.', 'p'), foot]
  }
}
