import type { Line } from '../story/dialogue.ts'
import { el } from './hud.ts'

/** Layar HP: percakapan grup yang muncul satu per satu. */
export class PhoneScreen {
  onAdvance?: () => void
  onChoice?: (index: number) => void
  private root: HTMLElement
  private phone = el('hp')
  private title = el('grup')
  private log = el('pesan-pesan')
  private foot = el('kaki')
  private shown: Line | null = null

  constructor(root: HTMLElement) {
    this.root = root
    this.phone.setAttribute('role', 'dialog')
    this.phone.setAttribute('aria-label', 'Pesan')
    this.log.setAttribute('aria-live', 'polite')
    this.phone.append(this.title, this.log, this.foot)
  }

  private bubble(who: string | null, text: string) {
    const b = el(`gelembung${who === null ? ' sendiri' : ''}`)
    if (who !== null) b.append(el('siapa', who))
    b.append(el('ucapan', text))
    this.log.append(b)
    b.scrollIntoView({ block: 'end' })
  }
  private button(text: string, action: () => void) {
    const node = el('tombol', text, 'button')
    node.addEventListener('click', action)
    return node
  }

  /** `contact`: pengirimnya; tanpa itu grup circle. */
  show(line: Line | null, contact = 'Grup Tyxco') {
    if (line === this.shown) return
    this.shown = line
    if (!line) { this.phone.remove(); this.log.replaceChildren(); return }
    this.title.textContent = contact
    if (!this.phone.isConnected) this.root.append(this.phone)
    this.foot.replaceChildren(...(line.choices
      ? line.choices.map((c, i) => this.button(`${i + 1}. ${c.text}`, () => this.onChoice?.(i)))
      : [this.button('E - Lanjut', () => this.onAdvance?.())]))
    this.bubble(line.self ? null : line.who, line.text)
  }
  /** Balasan yang dipilih pemain. */
  reply(text: string) { this.bubble(null, text) }
}
