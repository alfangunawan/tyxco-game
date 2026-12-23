import { expect, test } from '@playwright/test'
import { collectErrors, evaluate, resume, roam, settled } from './helpers.ts'

type Mover = { pos: [number, number] }
const away = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

for (const [id, hint] of [['kos', 'Masuk kos'], ['sidang', 'Masuk ruang sidang']]) {
  test(`masuk dan keluar ruang ${id}`, async ({ page }) => {
    const errors = collectErrors(page)
    await roam(page)
    const door = await evaluate<[number, number]>(page, `__test.atDoor('${id}')`)
    await expect(page.getByText(`E - ${hint}`)).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBe(id)
    expect(await evaluate(page, '__test.stuck()')).toBe(false)
    await evaluate(page, '__test.toExit()')
    await expect(page.getByText('E - Keluar')).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 10_000 }).toBe(null)
    expect(away((await evaluate<Mover>(page, '__test.player()')).pos, door)).toBeLessThan(1.5)
    expect(errors).toEqual([])
  })
}

for (const broken of [false, true]) {
  test(`masuk dan keluar kamar${broken ? ' walau perabot gagal dimuat' : ''}`, async ({ page }) => {
    const errors = collectErrors(page)
    if (broken) await page.route('**/assets/perabot/**', (route) => route.abort())
    await roam(page)
    const door = await evaluate<[number, number]>(page, `__test.atDoor('kamar')`)
    await expect(page.getByText('E - Masuk kamar')).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBe('kamar')
    await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
    expect(await evaluate(page, '__test.stuck()')).toBe(false)

    if (!broken) {
      // "Kembali ke jalan terdekat" di dalam ruangan berarti kembali ke titik awal ruangan.
      await evaluate(page, '__test.teleport(0.6, 1)')
      // Selama layar gelap Esc diabaikan.
      await settled(page)
      await page.waitForTimeout(300)
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: /jalan terdekat/ }).click()
      expect(away((await evaluate<Mover>(page, '__test.player()')).pos, await evaluate(page, '__test.spawn()'))).toBeLessThan(0.1)
    }
    await evaluate(page, '__test.toExit()')
    await expect(page.getByText('E - Keluar')).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 10_000 }).toBe(null)
    expect(away((await evaluate<Mover>(page, '__test.player()')).pos, door)).toBeLessThan(1.5)
    expect(errors.filter((e) => !(broken && /Failed to load resource|ERR_FAILED/.test(e)))).toEqual([])
  })
}

test('kamar kos belum bisa dimasuki sebelum pindahan di semester 3', async ({ page }) => {
  await resume(page, 1, 1, { nilai: [3.4, 3.2] })
  await evaluate(page, `__test.atDoor('kelas')`)
  await expect(page.getByText('E - Masuk kelas')).toBeVisible()
  await evaluate(page, `__test.atDoor('kos')`)
  await expect(page.getByText('E - Masuk kelas')).toBeHidden()
  await page.waitForTimeout(300)
  await expect(page.getByText('E - Masuk kos')).toBeHidden()
})
