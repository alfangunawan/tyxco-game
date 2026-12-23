import { QUALITIES, saveQuality, type Quality } from '../core/quality.ts'
import { el } from './hud.ts'

const DEFAULT_NAME = 'Alfan'
const MAX_NAME = 20
const NAME_KEY = 'nama'

export const cleanName = (text: string) => text.trim().slice(0, MAX_NAME).trim() || DEFAULT_NAME

function button(text: string, action?: () => void): HTMLButtonElement {
  const node = el('tombol', text, 'button') as HTMLButtonElement
  if (action) node.addEventListener('click', action)
  return node
}

/** Layar awal. Tampil sejak dunia masih dimuat; tombolnya aktif setelah `ready`. */
export class StartScreen {
  readonly started: Promise<string>
  private screen = el('layar')
  private go = button('Memuat dunia…')

  constructor(root: HTMLElement) {
    const form = el('panel', '', 'form') as HTMLFormElement
    const label = el('isian', 'Nama kamu', 'label') as HTMLLabelElement
    const input = el('nama', '', 'input') as HTMLInputElement
    input.id = label.htmlFor = 'nama'
    input.maxLength = MAX_NAME
    input.autocomplete = 'off'
    input.value = cleanName(localStorage.getItem(NAME_KEY) ?? '')
    this.go.type = 'submit'
    this.go.disabled = true
    form.append(
      el('judul', 'Perjalanan Mahasiswa', 'h1'), el('kalimat', 'Hari pertama PKKMB. Ada yang melambai di tepi danau.', 'p'),
      label, input, this.go, el('kendali', 'WASD jalan · Shift lari · Mouse melihat · E ngobrol dan naik motor · M peta · Esc menu', 'p'),
    )
    this.screen.append(form)
    root.append(this.screen)
    this.started = new Promise((resolve) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        if (this.go.disabled) return
        const name = cleanName(input.value)
        localStorage.setItem(NAME_KEY, name)
        input.blur()
        this.screen.remove()
        resolve(name)
      })
    })
  }

  ready() {
    this.go.disabled = false
    this.go.textContent = 'Mulai'
  }
}

export class PauseMenu {
  onClose?: () => void
  private screen = el('layar')
  private road: HTMLButtonElement

  constructor(root: HTMLElement, quality: Quality, backToRoad: () => void) {
    const panel = el('panel'), row = el('baris')
    for (const q of QUALITIES) {
      const node = button(q[0].toUpperCase() + q.slice(1), () => { saveQuality(q); location.assign(location.pathname) })
      node.setAttribute('aria-pressed', String(q === quality))
      row.append(node)
    }
    this.road = button('Kembali ke jalan terdekat', () => { backToRoad(); this.close() })
    panel.append(
      el('judul', 'Jeda', 'h1'), button('Lanjut', () => this.close()),
      this.road,
      el('isian', 'Grafis (halaman dimuat ulang)'), row,
    )
    this.screen.append(panel)
    this.screen.hidden = true
    root.append(this.screen)
  }

  get open() { return !this.screen.hidden }
  show(canMove: boolean) {
    this.road.disabled = !canMove
    this.screen.hidden = false
  }
  close() {
    if (!this.open) return
    this.screen.hidden = true
    this.onClose?.()
  }
}
