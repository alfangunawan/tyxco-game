export interface InputState { x: number; z: number; run: boolean }

const isTyping = (e: Event) => typeof HTMLElement !== 'undefined' && e.target instanceof HTMLInputElement
const onSlider = (e: Event) => isTyping(e) && (e.target as HTMLInputElement).type === 'range'
const onButton = (e: Event) => typeof HTMLElement !== 'undefined' && e.target instanceof HTMLButtonElement

export class Input {
  onInteract?: () => void
  onMenu?: () => void
  onMap?: () => void
  onChoice?: (index: number) => void
  /** Backspace dan Enter, dipakai mini-game praktikum. */
  onUndo?: () => void
  onConfirm?: () => void
  private held = new Set<string>()

  constructor(target: EventTarget) {
    target.addEventListener('keydown', (event) => {
      const e = event as KeyboardEvent
      // Penggeser memakai panahnya sendiri, tetapi Esc tetap menutup menunya.
      if (isTyping(e) && !(onSlider(e) && e.code === 'Escape')) return
      // macOS tidak mengirim keyup untuk tombol yang dilepas saat Cmd ditahan.
      if (e.metaKey || e.code.startsWith('Meta')) return this.held.clear()
      if (!e.repeat) {
        if (e.code === 'KeyE') this.onInteract?.()
        if (e.code === 'KeyM') this.onMap?.()
        if (e.code === 'Escape') this.onMenu?.()
        if (e.code === 'Backspace') this.onUndo?.()
        // Enter di atas tombol yang sedang dipilih sudah menekan tombol itu.
        if (e.code.endsWith('Enter') && !onButton(e)) this.onConfirm?.()
        const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
        if (digit) this.onChoice?.(Number(digit[1]) - 1)
      }
      if (e.code.startsWith('Arrow')) e.preventDefault()
      this.held.add(e.code)
    })
    target.addEventListener('keyup', (e) => this.held.delete((e as KeyboardEvent).code))
    // Tanpa ini, tombol yang dilepas di tab lain dianggap masih ditekan.
    target.addEventListener('blur', () => this.held.clear())
  }

  state(): InputState {
    const on = (...codes: string[]) => (codes.some((c) => this.held.has(c)) ? 1 : 0)
    return {
      x: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
      z: on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'),
      run: on('ShiftLeft', 'ShiftRight') === 1,
    }
  }
}
