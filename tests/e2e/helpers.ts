import { expect, type Page } from '@playwright/test'

export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return errors
}
export const evaluate = <T>(page: Page, code: string) => page.evaluate(code) as Promise<T>

export async function begin(page: Page, name = 'Alfan') {
  await page.goto('/')
  await expect(page.getByLabel('Nama kamu')).toHaveValue('Alfan')
  await page.getByLabel('Nama kamu').fill(name)
  await page.getByRole('button', { name: 'Mulai' }).click({ timeout: 60_000 })
}

/** Menunggu kartu bab atau layar gelap selesai. */
export const settled = (page: Page) => expect.poll(() => evaluate(page, '__test.busy()'), { timeout: 40_000 }).toBe(false)

/** Mulai dengan cerita yang sudah tamat: kampus bebas dijelajahi dan motor terbuka. */
export async function roam(page: Page) {
  const status = { nilai: [], energi: 80, uang: 500, relasi: 20 }
  const save = JSON.stringify({ versi: 1, nama: 'Alfan', bab: 99, misi: 0, status, pilihan: {} })
  await page.addInitScript((text) => { if (!localStorage.getItem('simpanan')) localStorage.setItem('simpanan', text) }, save)
  await page.goto('/')
  await page.getByRole('button', { name: 'Lanjut jelajah kampus' }).click({ timeout: 60_000 })
  await settled(page)
}

/** Memulai percakapan di adegan sekarang dan memainkannya sampai habis; mengembalikan semua teksnya. */
export async function talkThrough(page: Page, pick = 1, during?: () => Promise<void>) {
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  await evaluate(page, '__test.toScene()')
  await expect(page.getByText(/^E - (Ngobrol|Duduk bareng)$/)).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(box).toBeVisible()
  await during?.()
  let text = ''
  for (let i = 0; i < 40 && (await box.isVisible()); i++) {
    text += await box.innerText()
    await page.keyboard.press((await box.getByRole('button', { name: /^1/ }).count()) ? `Digit${pick}` : 'KeyE')
  }
  await expect(box).toBeHidden()
  return text
}
