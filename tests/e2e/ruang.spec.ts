import { expect, test } from '@playwright/test'
import { collectErrors, evaluate, finishTalk, resume, roam, settled } from './helpers.ts'

type Mover = { pos: [number, number] }
const away = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

for (const [id, hint] of [['kos', 'Masuk kos'], ['sidang', 'Masuk ruang sidang'], ['aula', 'Masuk aula']]) {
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
  // Aula baru dibuka di hari wisuda.
  await evaluate(page, `__test.atDoor('aula')`)
  await page.waitForTimeout(300)
  await expect(page.getByText('E - Masuk aula')).toBeHidden()
})

test('di aula: berenam bertoga di baris depan, dan hadirinnya sudah duduk', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 8, 1, { nilai: [3.4, 3.2, 3.3, 3.4, 3.1, 3.5, 3.6, 3.7] })
  expect(await evaluate(page, '__test.gowned()')).toEqual(['pemain', 'ario', 'danis', 'zharif', 'alifio', 'fadhlan'])
  await finishTalk(page)
  await evaluate(page, `__test.atDoor('aula')`)
  await expect(page.getByText('E - Masuk aula')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 30_000 }).toBe('aula')
  await settled(page)
  await evaluate(page, '__test.toScene()')
  await expect(page.getByText('E - Duduk bareng')).toBeVisible()
  expect(await evaluate(page, '__test.audience()')).toBe(true)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toContainText('Hadirin dimohon duduk')
  await page.waitForTimeout(300)
  expect(errors).toEqual([])
})
test('jelajah bebas: aula kosong dan tidak ada yang bertoga', async ({ page }) => {
  await roam(page)
  await evaluate(page, `__test.enter('aula')`)
  expect(await evaluate(page, '__test.audience()')).toBe(false)
  expect(await evaluate(page, '__test.gowned()')).toEqual([])
})

test('ruangan yang gagal dibuat bisa dicoba lagi dengan E', async ({ page }) => {
  await roam(page)
  await evaluate(page, `__test.atDoor('kamar')`)
  await expect(page.getByText('E - Masuk kamar')).toBeVisible()
  // Kehabisan memori gambar: browser menolak membuat kanvas untuk poster dan papan di dalamnya.
  await evaluate(page, `(() => { const asli = document.createElement; window.pulih = () => { document.createElement = asli }; document.createElement = function (tag, ...rest) { if (tag === 'canvas') throw new Error('memori habis'); return asli.call(document, tag, ...rest) } })()`)
  await page.keyboard.press('KeyE')
  const note = page.getByText('Tempatnya gagal dimuat. Coba lagi.')
  await expect(note).toBeVisible()
  await expect(page.locator('.gelap')).toHaveCount(0)
  expect(await evaluate(page, '__test.room()')).toBe(null)
  await evaluate(page, 'pulih()')
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBe('kamar')
  await settled(page)
  await expect(note).toBeHidden()
})
