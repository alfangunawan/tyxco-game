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

test('unduhan awal di bawah 60 MB', async ({ page }) => {
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Mulai' })).toBeEnabled({ timeout: 60_000 })
  // Animasi susulan mulai diunduh setelah tombolnya aktif; itu bukan bagian dari unduhan awal.
  const megabytes = await page.evaluate(() =>
    (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((r) => r.startTime < performance.getEntriesByName('siap')[0].startTime).reduce((sum, r) => sum + r.transferSize, 0) / 1e6)
  console.log(`unduhan awal ${megabytes.toFixed(1)} MB`)
  expect(megabytes).toBeGreaterThan(10)
  expect(megabytes).toBeLessThan(60)
})

test('tanpa WebGL2 muncul pesan yang jelas', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.goto('/')
  await expect(page.getByText('Browser ini belum bisa menjalankan game. Coba buka di Chrome terbaru.')).toBeVisible()
})
