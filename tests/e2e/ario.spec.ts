import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate } from './helpers.ts'

test('bertemu Ario sampai sore', async ({ page }) => {
  const errors = collectErrors(page)
  await begin(page, 'Budi')
  await evaluate(page, '__test.nearArio()')
  await expect(page.getByText('E - Ngobrol')).toBeVisible()
  await page.keyboard.press('KeyE')
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  await expect(box).toBeVisible()

  // Selama ngobrol pemain diam.
  const before = await evaluate(page, '__test.player().pos')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(400)
  await page.keyboard.up('KeyW')
  expect(await evaluate(page, '__test.player().pos')).toEqual(before)

  let text = ''
  for (let i = 0; i < 30 && (await box.isVisible()); i++) {
    text += await box.innerText()
    await page.keyboard.press((await box.getByRole('button', { name: /^1/ }).count()) ? 'Digit1' : 'KeyE')
  }
  expect(text).toContain('Budi')
  await expect.poll(() => evaluate(page, '__test.time()'), { timeout: 20_000 }).toBe('sore')
  expect(errors).toEqual([])
})

test('nama kosong kembali ke Alfan, menu Esc, dan kembali ke jalan', async ({ page }) => {
  const errors = collectErrors(page)
  await begin(page, '   ')
  expect(await evaluate(page, '__test.name()')).toBe('Alfan')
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
