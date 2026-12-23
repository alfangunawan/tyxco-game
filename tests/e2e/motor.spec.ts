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
