import type { Line } from '../story/dialogue.ts'

export function el(className: string, text = '', tag = 'div'): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

export class Hud {
  readonly root: HTMLElement
  onAdvance?: () => void
  onChoice?: (index: number) => void
  private hint = el('petunjuk')
  private speed = el('laju')
  private box = el('dialog')
  private notice = el('petunjuk klik', 'Klik layar untuk lanjut')

  constructor(root: HTMLElement) {
    this.root = root
    this.hint.hidden = this.box.hidden = this.notice.hidden = this.speed.hidden = true
    this.box.setAttribute('role', 'dialog')
    this.box.setAttribute('aria-label', 'Percakapan')
    this.box.setAttribute('aria-live', 'polite')
    root.append(el('atribusi', '© OpenStreetMap contributors'), this.hint, this.notice, this.speed, this.box)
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

  fail(message: string) {
    this.root.append(el('gagal', message))
  }
}
