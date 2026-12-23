import { chromium, type Page } from 'playwright'

/** Status di awal permainan, untuk simpanan buatan alat dan tes. */
const status = { nilai: [], energi: 80, uang: 500, relasi: 20 }
/** Simpanan yang ceritanya sudah tamat: kampus bebas dijelajahi. */
export const ROAM = { versi: 1, nama: 'Alfan', bab: 99, misi: 0, status, pilihan: {} }

export const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })

/** Membuka permainan dan mencetak setiap galat; dengan `save`, permainan dilanjutkan dari simpanan itu. */
export async function open(name: string, save: object | null = null, photos: object | null = null): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 300)))
  page.on('pageerror', (e) => console.log(name, 'pageerror', e.message))
  if (save) await page.addInitScript((text) => localStorage.setItem('simpanan', text), JSON.stringify(save))
  if (photos) await page.addInitScript((text) => { if (!localStorage.getItem('potret')) localStorage.setItem('potret', text) }, JSON.stringify(photos))
  await page.goto('http://localhost:5178/')
  await page.getByRole('button', { name: save ? /^Lanjut/ : 'Mulai' }).click({ timeout: 60_000 })
  return page
}
export const idle = (page: Page) => page.waitForFunction('!__test.busy()', null, { timeout: 40_000 })
