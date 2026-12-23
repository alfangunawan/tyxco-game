import { expect, test } from '@playwright/test'

test('halaman terbuka tanpa error dan atribusi terlihat', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/')
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60_000 })
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(errors).toEqual([])
})

test('tanpa WebGL2 muncul pesan yang jelas', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.goto('/')
  await expect(page.getByText('Browser ini belum bisa menjalankan game. Coba buka di Chrome terbaru.')).toBeVisible()
})
