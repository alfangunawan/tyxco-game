import { expect, test } from '@playwright/test'
import { collectErrors, evaluate, finishTalk, settled, talkThrough } from './helpers.ts'

const OLD = { telat: 'tidak', jalan: 'aslab', lomba: 'menang', sidang: 'lulus' }
const status = { nilai: Array(8).fill(3.4), uang: 2500 }

test('simpanan tahap 4 yang tamat melanjutkan ke hari wisuda sampai jelajah bebas', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript((text) => { if (!localStorage.getItem('simpanan')) localStorage.setItem('simpanan', text) },
    JSON.stringify({ versi: 1, nama: 'Budi', bab: 8, misi: 0, status: { energi: 80, relasi: 20, ...status }, pilihan: OLD }))
  await page.goto('/')
  await page.getByRole('button', { name: 'Lanjut hari wisuda' }).click({ timeout: 60_000 })
  await settled(page)
  expect(await evaluate(page, '[__test.room(), __test.mission()].join()')).toBe('kos,Toga')
  expect(await talkThrough(page, 1)).toContain('toga kantongnya di mana')
  expect(await finishTalk(page)).toContain('iklan kopi')
  await evaluate(page, '__test.toGoal()')
  expect(await talkThrough(page)).toContain('jangan dilepas setelah fotonya selesai')
  expect(await finishTalk(page)).toContain('Logo usaha kita udah jadi')
  expect(await finishTalk(page)).toContain('nyasarnya bareng')
  await expect(page.getByRole('img', { name: 'Potret kenangan, hari wisuda' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 20_000 }).toBe('Meja yang sama')
  expect(await talkThrough(page)).toContain('saya yang bayar semuanya')
  const last = await finishTalk(page)
  expect(last).toContain('enam orang, satu meja')
  expect(last).toContain('Bos Founder')
  await expect(page.getByRole('heading', { name: 'Kampusnya masih di sini' })).toBeVisible({ timeout: 20_000 })
  await settled(page)
  expect(await evaluate(page, '[__test.room(), __test.step(), __test.mission()].join()')).toBe(',,')
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  // Danis yang membayar.
  expect(await evaluate(page, '__test.status().uang')).toBe(2500)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Lanjut jelajah kampus' })).toBeVisible({ timeout: 60_000 })
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('simpanan')!))).toMatchObject({ bab: 9, misi: 0, pilihan: { julukan: 'Founder', kesan: 'tyxco' } })
  expect(errors).toEqual([])
})
