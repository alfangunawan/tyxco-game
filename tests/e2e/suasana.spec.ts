import { expect, test } from '@playwright/test'
import { collectErrors, evaluate, roam } from './helpers.ts'

const weather = '__test.weather()'
type Weather = { waktu: string; lampu: number; hujan: boolean; basah: boolean }

test('malam: lampu menyala, mati di dalam kamar, dan menyala lagi setelah keluar', async ({ page }) => {
  const errors = collectErrors(page)
  await roam(page)
  expect(await evaluate<Weather>(page, weather)).toEqual({ waktu: 'siang', lampu: 0, hujan: false, basah: false })
  await evaluate(page, `__test.setTime('malam')`)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'malam', lampu: 6, hujan: false })
  await evaluate(page, `__test.enter('kamar')`)
  expect(await evaluate(page, '__test.room()')).toBe('kamar')
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'malam', lampu: 0 })
  await evaluate(page, '__test.toExit()')
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 10_000 }).toBe(null)
  await expect.poll(() => evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'malam', lampu: 6 })
  await evaluate(page, `__test.setTime('siang')`)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'siang', lampu: 0 })
  expect(errors).toEqual([])
})
test('hujan: tidak turun di dalam ruangan, dan jalan kering lagi saat siang', async ({ page }) => {
  const errors = collectErrors(page)
  await roam(page)
  await evaluate(page, `__test.setTime('hujan')`)
  expect(await evaluate<Weather>(page, weather)).toEqual({ waktu: 'hujan', lampu: 0, hujan: true, basah: true })
  await evaluate(page, `__test.enter('kelas')`)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'hujan', hujan: false })
  await evaluate(page, '__test.toExit()')
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 10_000 }).toBe(null)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ hujan: true })
  await evaluate(page, `__test.setTime('siang')`)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'siang', hujan: false, basah: false })
  expect(errors).toEqual([])
})
test('langit malam gagal dimuat: tetap gelap dan bisa dimainkan', async ({ page }) => {
  await page.route('**/qwantani_moonrise_puresky.hdr', (route) => route.abort())
  await roam(page)
  await evaluate(page, `__test.setTime('malam')`)
  expect(await evaluate<Weather>(page, weather)).toMatchObject({ waktu: 'malam', lampu: 6 })
})
