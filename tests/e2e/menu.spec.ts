import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate, roam } from './helpers.ts'

test('nama kosong kembali ke Alfan', async ({ page }) => {
  await begin(page, '   ')
  expect(await evaluate(page, '__test.name()')).toBe('Alfan')
})

test('menu Esc, kembali ke jalan, dan ganti grafis', async ({ page }) => {
  const errors = collectErrors(page)
  await roam(page)
  await evaluate(page, '__test.teleport(-150, -226)') // di dalam gedung
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeVisible()
  await page.getByRole('button', { name: 'Kembali ke jalan terdekat' }).click()
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeHidden()
  expect(await evaluate(page, '__test.stuck()')).toBe(false)

  await page.waitForTimeout(500)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Rendah' }).click()
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60_000 })
  expect(await page.evaluate(() => localStorage.getItem('grafis'))).toBe('rendah')
  expect(errors).toEqual([])
})
