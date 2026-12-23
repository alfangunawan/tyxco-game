import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate } from './helpers.ts'

interface Bike { pos: [number, number]; speed: number }

test('naik motor, ngebut, jeda, lalu turun', async ({ page }) => {
  const errors = collectErrors(page)
  await begin(page)
  // Jalan panjang yang lurus supaya tidak menabrak.
  await evaluate(page, '__test.openRoad(); __test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  await page.keyboard.press('KeyE')
  expect(await evaluate(page, '__test.riding()')).toBe(true)

  const before = await evaluate<Bike>(page, '__test.bike()')
  await page.keyboard.down('KeyW')
  await expect.poll(async () => (await evaluate<Bike>(page, '__test.bike()')).speed, { timeout: 15_000 }).toBeGreaterThan(5)
  const fast = await evaluate<Bike>(page, '__test.bike()')
  expect(Math.hypot(fast.pos[0] - before.pos[0], fast.pos[1] - before.pos[1])).toBeGreaterThan(2)

  // Gas dilepas selama menu terbuka, jadi motor harus diam setelah lanjut.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeVisible()
  await page.keyboard.up('KeyW')
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await page.waitForTimeout(200)
  expect((await evaluate<Bike>(page, '__test.bike()')).speed).toBe(0)

  await page.keyboard.press('KeyE')
  expect(await evaluate(page, '__test.riding()')).toBe(false)
  expect(await evaluate(page, '__test.stuck()')).toBe(false)
  expect(errors).toEqual([])
})

test('peta besar terbuka dengan M dan tertutup dengan Esc', async ({ page }) => {
  const errors = collectErrors(page)
  await begin(page)
  await expect(page.getByRole('img', { name: 'Peta sekitar' })).toBeVisible()
  await page.keyboard.press('KeyM')
  const big = page.getByRole('img', { name: /Peta besar.*Tanjakan/ })
  await expect(big).toBeVisible()
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  const before = await evaluate<{ pos: [number, number] }>(page, '__test.player()')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(500)
  await page.keyboard.up('KeyW')
  expect((await evaluate<{ pos: [number, number] }>(page, '__test.player()')).pos).toEqual(before.pos)

  await page.keyboard.press('Escape')
  await expect(big).toBeHidden()
  await page.waitForTimeout(300)
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeHidden()
  await page.keyboard.press('KeyM')
  await expect(big).toBeVisible()
  await page.keyboard.press('KeyM')
  await expect(big).toBeHidden()
  expect(errors).toEqual([])
})

test('motor berhenti saat pindah tab walau gas masih ditahan', async ({ page }) => {
  await begin(page)
  await evaluate(page, '__test.openRoad(); __test.nearMotor()')
  await page.keyboard.press('KeyE')
  await page.keyboard.down('KeyW')
  await expect.poll(async () => (await evaluate<Bike>(page, '__test.bike()')).speed, { timeout: 15_000 }).toBeGreaterThan(5)
  await evaluate(page, "window.dispatchEvent(new Event('blur'))")
  await page.waitForTimeout(150)
  expect((await evaluate<Bike>(page, '__test.bike()')).speed).toBe(0)
})
