import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate, roam, settled } from './helpers.ts'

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

test('kursor yang lepas selagi layar gelap diminta lagi sesudahnya', async ({ page }) => {
  await roam(page)
  await page.mouse.click(640, 300)
  await expect.poll(() => evaluate(page, '!!document.pointerLockElement')).toBe(true)
  const hint = page.getByText('Klik layar untuk lanjut')
  await expect(hint).toBeHidden()
  await evaluate(page, `__test.atDoor('kamar')`)
  await expect(page.getByText('E - Masuk kamar')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.busy()')).toBe(true)
  // Esc saat kursor terkunci ditangani browser: kuncinya lepas, tombolnya tidak sampai ke halaman.
  await evaluate(page, 'document.exitPointerLock()')
  await settled(page)
  await expect(hint).toBeVisible()
  await page.mouse.click(640, 300)
  await expect(hint).toBeHidden()
})
