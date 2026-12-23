import type { Line } from '../story/dialogue.ts'
import { ipk, type Status } from '../story/status.ts'

export function el(className: string, text = '', tag = 'div'): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

/** Kartu bab tampil paling sedikit selama ini (ms). */
const CARD_TIME = 2600

function meter(label: string) {
  const root = el('ukuran', label), bar = el('batang'), fill = el('isi')
  bar.setAttribute('role', 'meter')
  bar.setAttribute('aria-label', label)
  bar.append(fill)
  root.append(bar)
  return { root, set(value: number) { fill.style.width = `${value}%`; bar.setAttribute('aria-valuenow', String(Math.round(value))) } }
}

export class Hud {
  readonly root: HTMLElement
  onAdvance?: () => void
  onChoice?: (index: number) => void
  private hint = el('petunjuk')
  private speed = el('laju')
  private box = el('dialog')
  private goal = el('tujuan')
  private stats = el('status')
  private grade = el('angka')
  private money = el('angka')
  private energy = meter('Energi')
  private bond = meter('Relasi')
  private photo: HTMLElement | null = null
  private retry: HTMLElement | null = null
  private notice = el('petunjuk klik', 'Klik layar untuk lanjut')

  constructor(root: HTMLElement) {
    this.root = root
    this.hint.hidden = this.box.hidden = this.notice.hidden = this.speed.hidden = this.goal.hidden = this.stats.hidden = true
    this.goal.setAttribute('role', 'status')
    this.stats.setAttribute('role', 'group')
    this.stats.setAttribute('aria-label', 'Status')
    this.stats.append(this.grade, this.money, this.energy.root, this.bond.root)
    this.box.setAttribute('role', 'dialog')
    this.box.setAttribute('aria-label', 'Percakapan')
    this.box.setAttribute('aria-live', 'polite')
    root.append(el('atribusi', '© OpenStreetMap contributors'), this.goal, this.stats, this.hint, this.notice, this.speed, this.box)
  }

  showHint(text: string | null) {
    this.hint.hidden = !text
    if (text && this.hint.textContent !== text) this.hint.textContent = text
  }

  /** Laju motor dalam m/s, atau null saat jalan kaki. */
  showSpeed(speed: number | null) {
    this.speed.hidden = speed === null
    if (speed !== null) this.speed.textContent = `${Math.round(Math.abs(speed) * 3.6)} km/jam`
  }

  /** `far`: keterangan jarak di bawah tujuan. */
  showObjective(label: string, text: string | null, far = '') {
    this.goal.hidden = !text
    const next = `${label}|${text}|${far}`
    if (!text || this.goal.dataset.isi === next) return
    this.goal.dataset.isi = next
    const distance = el('jarak', far)
    // Pembaca layar cukup mendengar tujuannya, bukan setiap perubahan jarak.
    distance.setAttribute('aria-hidden', 'true')
    this.goal.replaceChildren(el('semester', label), el('langkah', text), ...(far ? [distance] : []))
  }

  /** IPK dihitung dari `semesters` semester yang sudah selesai. */
  showStatus(s: Status | null, semesters = 0) {
    this.stats.hidden = !s
    if (!s) return
    const grade = ipk(s, semesters)
    this.grade.textContent = `IPK ${grade === null ? '-' : grade.toFixed(2).replace('.', ',')}`
    this.money.textContent = `Rp${s.uang}rb`
    this.energy.set(s.energi)
    this.bond.set(s.relasi)
  }

  /** Potret kenangan dalam bingkai; null menutupnya. */
  showPhoto(jpeg: string | null, caption = '', onClose?: () => void) {
    this.photo?.remove()
    this.photo = null
    if (!jpeg) return
    const frame = el('potret'), card = el('cetak', '', 'figure'), image = document.createElement('img'), go = el('tombol', 'E - Lanjut', 'button')
    image.src = jpeg
    image.alt = caption
    go.addEventListener('click', () => onClose?.())
    card.append(image, el('keterangan', caption, 'figcaption'))
    frame.append(card, go)
    frame.animate([{ background: '#fff' }, { background: 'rgb(8 11 10 / 0.86)' }], 500)
    this.root.append(frame)
    this.photo = frame
  }

  /** Menggelapkan layar selama `work` dikerjakan. */
  async dark(work: () => Promise<void> | void): Promise<void> {
    const veil = el('gelap')
    this.root.append(veil)
    await veil.animate([{ opacity: 0 }, { opacity: 1 }], 300).finished
    veil.style.opacity = '1'
    try { await work() } finally {
      await veil.animate([{ opacity: 1 }, { opacity: 0 }], 400).finished
      veil.remove()
    }
  }

  /** Menutup layar dengan judul bab sampai `until` selesai. */
  async chapterCard(title: string, subtitle: string, until: Promise<unknown>): Promise<void> {
    const card = el('kartu')
    card.append(el('judul', title, 'h2'), el('kalimat', subtitle, 'p'))
    this.root.append(card)
    await Promise.allSettled([until, new Promise((done) => setTimeout(done, CARD_TIME))])
    await card.animate([{ opacity: 1 }, { opacity: 0 }], 600).finished
    card.remove()
  }

  /** Tampil bila browser menolak mengunci kursor, sehingga mouse belum menggerakkan kamera. */
  askClick(visible: boolean) {
    this.notice.hidden = !visible
  }

  showLine(line: Line | null) {
    this.box.hidden = !line
    if (!line) return
    this.box.replaceChildren(el('siapa', line.who), el('ucapan', line.text))
    const button = (text: string, action: () => void) => {
      const node = el('tombol', text, 'button')
      node.addEventListener('click', action)
      this.box.append(node)
    }
    if (line.choices) line.choices.forEach((c, i) => button(`${i + 1}. ${c.text}`, () => this.onChoice?.(i)))
    else button('E - Lanjut', () => this.onAdvance?.())
  }

  /** Kabar singkat di atas layar, juga di atas kartu bab. */
  notify(message: string) {
    const note = el('kabar', message)
    note.setAttribute('role', 'status')
    this.root.append(note)
    setTimeout(() => note.remove(), 9000)
  }

  /** Kabar bahwa tempatnya gagal dimuat, dengan tombol untuk mengulang; null menutupnya. */
  offerRetry(again: (() => void) | null) {
    this.retry?.remove()
    this.retry = null
    if (!again) return
    const box = el('ulang'), go = el('tombol', 'E - Coba lagi', 'button')
    box.setAttribute('role', 'alert')
    go.addEventListener('click', again)
    box.append(el('pesan-gagal', 'Tempatnya gagal dimuat. Coba lagi.', 'p'), go)
    this.root.append(box)
    this.retry = box
  }

  fail(message: string) {
    this.root.append(el('gagal', message))
  }
}
