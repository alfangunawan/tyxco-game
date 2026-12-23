import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate, settled, talkThrough } from './helpers.ts'

test('simpanan rusak tetap bisa mulai baru', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('simpanan', '{"versi":1,"bab":') } })
  await page.goto('/')
  await expect(page.getByText('Simpanan lama tidak terbaca. Mulai baru, ya.')).toBeVisible()
  await page.getByLabel('Nama kamu').fill('Budi')
  await page.getByRole('button', { name: 'Mulai' }).click({ timeout: 60_000 })
  await expect(page.getByRole('group', { name: 'Status' })).toBeVisible()
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(errors).toEqual([])

  await page.reload()
  await expect(page.getByText('Halo lagi, Budi.')).toBeVisible()
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  expect(await evaluate(page, '__test.name()')).toBe('Budi')
  await settled(page)

  // Hapus progres butuh dua klik.
  await page.waitForTimeout(500)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Hapus progres' }).click()
  await page.getByRole('button', { name: /^Yakin/ }).click()
  await expect(page.getByLabel('Nama kamu')).toHaveValue('Alfan')
})
test('browser yang melarang penyimpanan tetap bisa bermain', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('dilarang', 'SecurityError') } }))
  await begin(page)
  await expect(page.getByRole('group', { name: 'Status' })).toBeVisible()
  expect(errors).toEqual([])
})

test('bab 1: dari kamar, ikut barisan, sampai bertemu Ario', async ({ page }) => {
  const errors = collectErrors(page)
  const step = () => evaluate(page, '__test.step()'), mission = () => evaluate(page, '__test.mission()')
  await begin(page, 'Budi')
  await expect(page.getByRole('heading', { name: 'Maba' })).toBeVisible()
  await settled(page)
  expect(await evaluate(page, '__test.room()')).toBe('kamar')
  await evaluate(page, '__test.toDesk()')
  await expect(page.getByText('E - Ambil kartu nama')).toBeVisible()
  await page.keyboard.press('KeyE')
  await evaluate(page, '__test.toExit()')
  await expect(page.getByText('E - Keluar')).toBeVisible()
  await page.keyboard.press('KeyE')

  // Barisan berhenti selama menu terbuka.
  await expect.poll(() => evaluate(page, '__test.line()?.time ?? 0'), { timeout: 20_000 }).toBeGreaterThan(0.3)
  await settled(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeVisible()
  const held = await evaluate(page, '__test.line()')
  await page.waitForTimeout(600)
  expect(await evaluate(page, '__test.line()')).toEqual(held)
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await evaluate(page, '__test.rush(12)')
  await expect.poll(async () => { await evaluate(page, '__test.keepUp()'); return step() }, { timeout: 40_000, intervals: [60] }).toBe('ngobrol')

  // Selama ngobrol pemain diam, dan percakapan tidak menutupi tujuan.
  const met = await talkThrough(page, 1, async () => {
    const before = await evaluate(page, '__test.player().pos')
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(300)
    await page.keyboard.up('KeyW')
    expect(await evaluate(page, '__test.player().pos')).toEqual(before)
    const box = (await page.getByRole('dialog', { name: 'Percakapan' }).boundingBox())!
    const goal = (await page.locator('.tujuan').boundingBox())!
    expect(goal.y + goal.height <= box.y || goal.x + goal.width <= box.x || box.x + box.width <= goal.x).toBe(true)
  })
  expect(met).toContain('Budi')
  expect(met).not.toContain('telat')
  expect(await mission()).toBe('Kelompok tujuh')
  const saved = await evaluate<{ status: { nilai: number[]; relasi: number } }>(page, '__test.saved()')
  expect(saved.status).toMatchObject({ relasi: 25 })
  expect(saved.status.nilai[0]).toBeCloseTo(3.4)

  expect(errors).toEqual([])
})

test('bab 1: kelompok tujuh, muat ulang di tengah misi, sampai potret kenangan', async ({ page }) => {
  const errors = collectErrors(page)
  const step = () => evaluate(page, '__test.step()'), mission = () => evaluate(page, '__test.mission()')
  const saved = { versi: 1, nama: 'Budi', bab: 0, misi: 1, status: { nilai: [3.4], energi: 77, uang: 500, relasi: 25 }, pilihan: { telat: 'tidak' } }
  await page.addInitScript((text) => { if (!localStorage.getItem('simpanan')) localStorage.setItem('simpanan', text) }, JSON.stringify(saved))
  await page.goto('/')
  await page.getByRole('button', { name: 'Lanjut Semester 1' }).click({ timeout: 60_000 })
  await settled(page)

  // Muat ulang di tengah misi mengulang misi itu dari awal.
  await evaluate(page, '__test.toGoal()')
  await expect.poll(step).toBe('ngobrol')
  await page.reload()
  await page.getByRole('button', { name: 'Lanjut Semester 1' }).click({ timeout: 60_000 })
  await settled(page)
  expect(await mission()).toBe('Kelompok tujuh')
  expect(await step()).toBe('pergi')
  expect(await evaluate(page, '__test.saved()')).toEqual(saved)

  await evaluate(page, '__test.toGoal()')
  await expect.poll(step).toBe('ngobrol')
  // Kelompok yang sudah menunggu tidak pindah tempat saat didatangi.
  expect(await evaluate(page, "__test.walking('danis')")).toBe(false)
  expect(await talkThrough(page, 1)).toContain('Fadhlan')
  await expect.poll(() => evaluate(page, '__test.time()'), { timeout: 30_000 }).toBe('sore')
  await expect.poll(step).toBe('ngobrol')
  await settled(page)
  expect(await talkThrough(page, 2)).toContain('Suara ketua kita')

  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 1' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect.poll(mission, { timeout: 20_000 }).not.toBe('Kelompok tujuh')
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('potret')!)).length)).toBe(1)
  expect(errors).toEqual([])
})

test('tertinggal barisan bisa diulang atau dilanjutkan', async ({ page }) => {
  await begin(page, 'Budi')
  await settled(page)
  await evaluate(page, '__test.toDesk()')
  await page.keyboard.press('KeyE')
  await evaluate(page, '__test.toExit()')
  await expect(page.getByText('E - Keluar')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.line() !== null'), { timeout: 20_000 }).toBe(true)
  await settled(page)
  await evaluate(page, '__test.rush(40)')
  const again = page.getByRole('button', { name: /Coba lagi/ })
  await expect(again).toBeVisible({ timeout: 30_000 })
  await page.keyboard.press('Digit1')
  await page.keyboard.press('KeyE')
  await expect(again).toBeHidden()
  await expect(again).toBeVisible({ timeout: 30_000 })
  await page.keyboard.press('Digit2')
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.step()')).toBe('ngobrol')
  expect(await talkThrough(page)).toContain('Woi, telat!')
})
