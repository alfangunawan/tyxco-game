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

/** Melanjutkan dari simpanan di misi `misi` bab `bab`. */
export async function resume(page: Page, bab: number, misi: number, status: object = {}, pilihan = {}, nama = 'Budi') {
  const save = { versi: 1, nama, bab, misi, status: { nilai: [], energi: 80, uang: 500, relasi: 20, ...status }, pilihan }
  await page.addInitScript((text) => { if (!localStorage.getItem('simpanan')) localStorage.setItem('simpanan', text) }, JSON.stringify(save))
  await page.goto('/')
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  await settled(page)
  return save
}
/** Mulai dengan cerita yang sudah tamat: kampus bebas dijelajahi dan motor terbuka. */
export const roam = (page: Page, status = {}) => resume(page, 99, 0, status)

/** Memulai percakapan di adegan sekarang dan memainkannya sampai habis; mengembalikan semua teksnya. */
export async function talkThrough(page: Page, pick = 1, during?: () => Promise<void>) {
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  await evaluate(page, '__test.toScene()')
  await expect(page.getByText(/^E - (Ngobrol|Duduk bareng)$/)).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(box).toBeVisible()
  await during?.()
  return finishTalk(page, pick)
}

/** Memainkan percakapan yang sedang terbuka sampai habis. */
export async function finishTalk(page: Page, pick = 1) {
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  // Obrolan susulan di meja yang sama baru muncul setelah jeda singkat.
  await expect(box).toBeVisible()
  let text = ''
  for (let i = 0; i < 40 && (await box.isVisible()); i++) {
    text += await box.innerText()
    await page.keyboard.press((await box.getByRole('button', { name: /^1/ }).count()) ? `Digit${pick}` : 'KeyE')
  }
  await expect(box).toBeHidden()
  return text
}

/** Pemain mengikuti barisan maba tiap frame dari dalam halaman, jadi tidak tertinggal saat komputernya sibuk. */
export const followLine = (page: Page) => evaluate(page, `(() => {
  const follow = () => { __test.keepUp(); if (__test.step() === 'main') requestAnimationFrame(follow) }
  follow()
})()`)
