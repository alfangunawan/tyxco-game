import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate } from './helpers.ts'

for (const [i, name] of ['Tanjakan', 'Warteg Danis'].entries()) {
  for (const broken of [false, true]) {
    test(`jalan kaki masuk ke ${name}${broken ? ' walau perabot gagal dimuat' : ''}`, async ({ page }) => {
      const errors = collectErrors(page)
      if (broken) await page.route('**/assets/perabot/**', (route) => route.abort())
      await begin(page)
      await evaluate(page, `__test.atShop(${i})`)
      expect(await evaluate(page, `__test.inShop(${i})`)).toBe(false)
      await page.keyboard.down('KeyW')
      await expect.poll(() => evaluate(page, `__test.inShop(${i})`), { timeout: 15_000 }).toBe(true)
      await page.keyboard.up('KeyW')
      expect(await evaluate(page, '__test.stuck()')).toBe(false)
      expect(await evaluate<number>(page, '__test.floor()')).toBeCloseTo(i ? 0.04 : 0.5, 2)
      await expect.poll(() => evaluate(page, '__test.furnished()'), { timeout: 15_000 }).toBe(true)
      await page.waitForTimeout(300)
      expect(errors.filter((e) => !(broken && /Failed to load resource|ERR_FAILED/.test(e)))).toEqual([])
    })
  }
}
