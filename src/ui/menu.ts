import { QUALITIES, saveQuality, type Quality } from '../core/quality.ts'
import { browserStorage } from '../core/storage.ts'
import { JALUR, type Jalur, type Volume } from '../core/volume.ts'
import { erase, fresh, type Save } from '../story/save.ts'
import { labelOf, type Chapter } from '../story/story.ts'
import { el } from './hud.ts'

const DEFAULT_NAME = 'Alfan'
const MAX_NAME = 20

export const cleanName = (text: string) => text.trim().slice(0, MAX_NAME).trim() || DEFAULT_NAME

const CONTROLS = 'WASD jalan · Shift lari · Mouse melihat · E interaksi · M peta · Esc menu'

function button(text: string, action?: () => void): HTMLButtonElement {
  const node = el('tombol', text, 'button') as HTMLButtonElement
  if (action) node.addEventListener('click', action)
  return node
}

/** Layar awal. Tampil sejak dunia masih dimuat; tombolnya aktif setelah `ready`. */
export class StartScreen {
  /** Simpanan yang dilanjutkan, atau yang baru dengan nama isian. */
  readonly started: Promise<Save>
  private screen = el('layar')
  private go: HTMLButtonElement[] = []

  /** `chapters`: semua bab, untuk menyebut sampai di mana simpanannya. */
  constructor(root: HTMLElement, saved: Save | 'rusak' | null, chapters: Chapter[]) {
    root.append(this.screen)
    this.started = new Promise((resolve) => {
      const finish = (save: Save) => {
        (document.activeElement as HTMLElement | null)?.blur()
        this.screen.remove()
        resolve(save)
      }
      if (saved && saved !== 'rusak') this.offer(saved, chapters, finish)
      else this.ask(finish, saved === 'rusak' ? 'Simpanan lama tidak terbaca. Mulai baru, ya.' : 'Hari pertama jadi mahasiswa. Siap?')
    })
  }

  ready() {
    this.loaded = true
    for (const b of this.go) { b.disabled = false; b.textContent = b.dataset.teks! }
  }

  private loaded = false
  private main(text: string) {
    const b = button(this.loaded ? text : 'Memuat dunia…')
    b.dataset.teks = text
    b.type = 'submit'
    b.disabled = !this.loaded
    this.go = [b]
    return b
  }

  private panel(intro: string, onSubmit: () => void, ...content: HTMLElement[]) {
    const form = el('panel', '', 'form') as HTMLFormElement
    form.append(el('judul', 'Perjalanan Mahasiswa', 'h1'), el('kalimat', intro, 'p'), ...content, el('kendali', CONTROLS, 'p'))
    form.addEventListener('submit', (e) => { e.preventDefault(); if (this.loaded) onSubmit() })
    this.screen.replaceChildren(form)
  }

  private offer(saved: Save, chapters: Chapter[], finish: (save: Save) => void) {
    const chapter = chapters[saved.bab], where = !chapter ? 'jelajah kampus' : chapter.label?.toLowerCase() ?? labelOf(chapter)
    const again = button('Mulai baru', () => this.ask(finish, 'Progres lama akan dihapus begitu kamu mulai.', saved.nama))
    again.type = 'button'
    this.panel(`Halo lagi, ${saved.nama}.`, () => finish(saved), this.main(`Lanjut ${where}`), again)
  }

  private ask(finish: (save: Save) => void, intro: string, name = DEFAULT_NAME) {
    const label = el('isian', 'Nama kamu', 'label') as HTMLLabelElement
    const input = el('nama', '', 'input') as HTMLInputElement
    input.id = label.htmlFor = 'nama'
    input.maxLength = MAX_NAME
    input.autocomplete = 'off'
    input.value = name
    this.panel(intro, () => { erase(browserStorage()); finish(fresh(cleanName(input.value))) }, label, input, this.main('Mulai'))
  }
}

const WIPE = 'Hapus progres'
const JUDUL: Record<Jalur, string> = { musik: 'Musik', suara: 'Suara tokoh', efek: 'Suara sekitar' }

export class PauseMenu {
  onClose?: () => void
  onVolume?: (jalur: Jalur, level: number) => void
  private screen = el('layar')
  private road: HTMLButtonElement
  private wipe: HTMLButtonElement

  constructor(root: HTMLElement, quality: Quality, volume: Volume, backToRoad: () => void) {
    const panel = el('panel'), row = el('baris'), sliders = el('penggeser')
    for (const j of JALUR) {
      const label = el('isian', JUDUL[j], 'label') as HTMLLabelElement, slider = el('geser', '', 'input') as HTMLInputElement
      Object.assign(slider, { id: `volume-${j}`, type: 'range', min: '0', max: '100', step: '5', value: `${volume[j]}` })
      label.htmlFor = slider.id
      slider.addEventListener('input', () => this.onVolume?.(j, slider.valueAsNumber))
      sliders.append(label, slider)
    }
    for (const q of QUALITIES) {
      const node = button(q[0].toUpperCase() + q.slice(1), () => { saveQuality(q); location.assign(location.pathname) })
      node.setAttribute('aria-pressed', String(q === quality))
      row.append(node)
    }
    this.road = button('Kembali ke jalan terdekat', () => { backToRoad(); this.close() })
    this.wipe = button(WIPE, () => {
      if (this.wipe.textContent === WIPE) { this.wipe.textContent = 'Yakin? Klik sekali lagi untuk menghapus'; return }
      erase(browserStorage())
      location.assign(location.pathname)
    })
    panel.append(
      el('judul', 'Jeda', 'h1'), button('Lanjut', () => this.close()),
      this.road, sliders,
      el('isian', 'Grafis (halaman dimuat ulang)'), row,
      this.wipe,
    )
    this.screen.append(panel)
    this.screen.hidden = true
    root.append(this.screen)
  }

  get open() { return !this.screen.hidden }
  show(canMove: boolean) {
    this.road.disabled = !canMove
    this.wipe.textContent = WIPE
    this.screen.hidden = false
  }
  close() {
    if (!this.open) return
    // Fokus yang tertinggal di tombol tersembunyi akan menelan tombol Enter.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    this.screen.hidden = true
    this.onClose?.()
  }
}
