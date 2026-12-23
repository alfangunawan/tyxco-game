import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate } from './helpers.ts'

test('simpanan rusak tetap bisa mulai baru', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('simpanan', '{"versi":1,"bab":') } })
  await page.goto('/')
  await expect(page.getByText('Simpanan lama tidak terbaca. Mulai baru, ya.')).toBeVisible()
  await page.getByLabel('Nama kamu').fill('Budi')
  await page.getByRole('button', { name: 'Mulai' }).click({ timeout: 60_000 })
  await expect(page.getByRole('group', { name: 'Status' })).toBeVisible()
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(errors).toEqual([])

  await page.reload()
  await expect(page.getByText('Halo lagi, Budi.')).toBeVisible()
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  expect(await evaluate(page, '__test.name()')).toBe('Budi')

  // Hapus progres butuh dua klik.
  await page.waitForTimeout(500)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Hapus progres' }).click()
  await page.getByRole('button', { name: /^Yakin/ }).click()
  await expect(page.getByLabel('Nama kamu')).toHaveValue('Alfan')
})
test('browser yang melarang penyimpanan tetap bisa bermain', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('dilarang', 'SecurityError') } }))
  await begin(page)
  await expect(page.getByRole('group', { name: 'Status' })).toBeVisible()
  expect(errors).toEqual([])
})
