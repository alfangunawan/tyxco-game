export function el(className: string, text = '', tag = 'div'): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

export class Hud {
  readonly root: HTMLElement

  constructor(root: HTMLElement) {
    this.root = root
    root.append(el('atribusi', '© OpenStreetMap contributors'))
  }

  fail(message: string) {
    this.root.append(el('gagal', message))
  }
}
