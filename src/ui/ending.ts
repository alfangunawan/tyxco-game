import { el } from './hud.ts'

export interface Slide { gambar: string; judul: string }
export interface Bagian { judul: string; isi: string[] }

/** Lama tiap potret, dan yang terakhir (milidetik). */
const LONG = 3500, LAST = 6000, FADE = 700
/** Laju kredit bergulir (piksel per detik), dan lama kalimat terakhirnya diam. */
const SCROLL = 62, REST = 5000

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Memulai animasi yang ikut berhenti selama pemain di aplikasi lain. */
type Animate = (node: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => Animation

/** Layar penuh yang selesai sendiri atau dilewati; `play` berhenti begitu layarnya ditutup. */
function screen(root: HTMLElement, name: string, label: string, onDone: () => void, play: (stage: HTMLElement, animate: Animate) => Promise<void>) {
  const page = el(name), go = el('tombol', 'E - Lewati', 'button')
  const moving = new Set<Animation>(), watch = new AbortController()
  let open = true, away = false
  const animate: Animate = (node, frames, options) => {
    const a = node.animate(frames, options), done = () => { moving.delete(a) }
    moving.add(a)
    a.finished.then(done, done)
    if (away) a.pause()
    return a
  }
  // Musiknya berhenti saat pindah aplikasi, jadi gambarnya juga, supaya ending tidak lewat tanpa dilihat.
  window.addEventListener('blur', () => { away = true; for (const a of moving) a.pause() }, watch)
  window.addEventListener('focus', () => { away = false; for (const a of moving) a.play() }, watch)
  const close = () => {
    if (!open) return
    open = false
    watch.abort()
    page.remove()
    onDone()
  }
  page.setAttribute('role', 'dialog')
  page.setAttribute('aria-label', label)
  go.addEventListener('click', close)
  root.append(page)
  page.append(go)
  // Animasi yang dibatalkan karena layarnya ditutup bukan kesalahan.
  void play(page, animate).then(close, close)
  return close
}

/** Memutar potret satu per satu. Mengembalikan fungsi untuk melewatinya. */
export function showMemories(root: HTMLElement, slides: Slide[], onDone: () => void): () => void {
  return screen(root, 'kenangan', 'Putaran kenangan', onDone, async (page, animate) => {
    for (const [i, { gambar, judul }] of slides.entries()) {
      const card = el('cetak', '', 'figure'), view = el('bingkai'), image = document.createElement('img'), long = i === slides.length - 1 ? LAST : LONG
      image.src = gambar
      image.alt = `Potret kenangan, ${judul}`
      // Potret yang isinya tidak bisa dibaca dilewati.
      if (!(await image.decode().then(() => true, () => false))) continue
      if (!page.isConnected) return
      view.append(image)
      card.append(view, el('keterangan', judul, 'figcaption'))
      page.prepend(card)
      const side = i % 2 ? 1 : -1
      if (!calm()) animate(image, [{ transform: `scale(1.02) translateX(${side * 0.6}%)` }, { transform: `scale(1.09) translateX(${side * -1.2}%)` }], { duration: long, easing: 'linear', fill: 'both' })
      const cut = FADE / long
      await animate(card, [{ opacity: 0 }, { opacity: 1, offset: cut }, { opacity: 1, offset: 1 - cut }, { opacity: 0 }], { duration: long, fill: 'both' }).finished
      card.remove()
      if (!page.isConnected) return
    }
  })
}

/** Kredit bergulir; tanpa gerak bila sistemnya meminta begitu, dan ditutup sendiri oleh pemain. */
export function showCredits(root: HTMLElement, parts: Bagian[], onDone: () => void): () => void {
  return screen(root, 'kredit', 'Kredit', onDone, async (page, animate) => {
    const roll = el('gulungan')
    roll.append(el('judul', 'Perjalanan Mahasiswa', 'h2'))
    for (const { judul, isi } of parts) {
      const part = el('bagian', '', 'section')
      if (judul) part.append(el('golongan-kredit', judul, 'h3'))
      part.append(...isi.map((text) => el('kalimat', text, 'p')))
      roll.append(part)
    }
    page.prepend(roll)
    if (calm()) {
      page.classList.add('diam')
      return new Promise(() => {})
    }
    // Berhenti saat kalimat terakhir tepat di tengah layar.
    const last = roll.querySelector('.bagian:last-child')!, from = page.clientHeight, to = page.clientHeight / 2 - ((last as HTMLElement).offsetTop + last.clientHeight / 2)
    await animate(roll, [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: ((from - to) / SCROLL) * 1000, fill: 'forwards' }).finished
    await animate(page, [{ opacity: 1 }, { opacity: 1 }], { duration: REST }).finished
  })
}
