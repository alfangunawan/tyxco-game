import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, resume, settled, talkThrough } from './helpers.ts'

const OLD = { telat: 'tidak', kuis: 'makan', praktikum: 'sebagian', kardus: 'utuh', pindahan: 'tepat', ukm: 'desain' }
const status = { nilai: [3.4, 3.5, 3.5], uang: 1500 }
const step = (page: Page) => evaluate(page, '__test.step()')
const mission = (page: Page) => evaluate(page, '__test.mission()')
const grade = async (page: Page) => (await evaluate<{ nilai: number[] }>(page, '__test.status()')).nilai[3]
const near = async (page: Page, x: number, z: number, d: number) => {
  const { pos } = await evaluate<{ pos: [number, number] }>(page, '__test.player()')
  expect(Math.hypot(pos[0] - x, pos[1] - z)).toBeLessThan(d)
}
/** Menunggu kejar kelas dimulai, lalu memeriksa motornya dekat. */
async function chase(page: Page) {
  await expect.poll(() => evaluate(page, '__test.antar()'), { timeout: 20_000 }).toMatchObject({ sampai: [false] })
  await settled(page)
  const [bike, me] = await evaluate<[number, number][]>(page, '[__test.bike().pos, __test.player().pos]')
  expect(Math.hypot(bike[0] - me[0], bike[1] - me[1])).toBeLessThan(12)
}

test('bab 4 lewat lab: arahan Pak Hendra, hujan, kejar kelas naik motor, teduh, potret', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 3, 0, { ...status, energi: 10 }, OLD)
  expect(await talkThrough(page, 1)).toContain('Pak Hendra')
  await expect.poll(() => evaluate(page, '__test.time()'), { timeout: 20_000 }).toBe('sore')
  await settled(page)
  expect(await talkThrough(page)).toContain('Tapi diam-diam')
  await expect.poll(() => mission(page), { timeout: 20_000 }).toBe('Pintu jam delapan')
  await settled(page)
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'hujan', hujan: true })
  expect(await evaluate(page, "__test.where('zharif')")).not.toBeNull()
  expect(await talkThrough(page)).toContain('mobilnya Pak Hendra')
  await chase(page)
  // Energinya dicukupkan supaya lari saja pun bisa sampai.
  expect(await evaluate(page, '__test.status()')).toMatchObject({ energi: 40 })
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  await page.keyboard.press('KeyE')
  await evaluate(page, '__test.toDrop()')
  await expect.poll(() => step(page), { timeout: 20_000 }).toBe('ngobrol')
  // Turun dari motor dulu, baru ngobrol.
  await expect(page.getByText('E - Turun')).toBeVisible()
  await page.keyboard.press('KeyE')
  const text = await talkThrough(page)
  expect(text).toContain('Tepat waktu!')
  expect(text).toContain('Asisten baru kita')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 4' })).toBeVisible({ timeout: 20_000 })
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'siang', hujan: false, basah: false })
  expect(await grade(page)).toBeCloseTo(3.6)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: /^(Bersambung ke semester 5|Tim Tiga Orang)$/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('bab 4 lewat panitia: rapat Ario, lalu misi kedua dimulai di Student Center', async ({ page }) => {
  await resume(page, 3, 0, status, OLD)
  expect(await talkThrough(page, 2)).toContain('MANTAP')
  await expect(page.getByText('E - Ikut Ario')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => step(page), { timeout: 20_000 }).toBe('ngobrol')
  await settled(page)
  expect(await talkThrough(page)).toContain('Ario nyanyi lagi')
  await expect.poll(() => mission(page), { timeout: 20_000 }).toBe('Pintu jam delapan')
  await settled(page)
  await near(page, -200, 262, 8)
  expect(await evaluate(page, '__test.status()')).toMatchObject({ relasi: 32 })
})

test('memuat ulang di misi kedua tetap di cabangnya dan langsung hujan; telat mengubah sambutan', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 3, 1, { ...status, nilai: [...status.nilai, 3.1] }, { ...OLD, jalan: 'panitia' })
  await near(page, -200, 262, 8)
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'hujan', hujan: true, basah: true })
  expect(await talkThrough(page)).toContain('sisanya nasi kotak')
  await chase(page)
  await expect(page.getByText(/^Sisa [23]:\d\d$/)).toBeVisible()
  await evaluate(page, '__test.setAntar({ sisa: 0.1 })')
  const chat = page.getByRole('dialog', { name: 'Pesan' })
  await expect(chat).toContainText('Daftar hadirnya udah diambil')
  await page.keyboard.press('KeyE')
  await page.keyboard.press('Digit2')
  await page.keyboard.press('KeyE')
  await expect(chat).toBeHidden()
  expect(await step(page)).toBe('pergi')
  await evaluate(page, '__test.toGoal()')
  await expect.poll(() => step(page)).toBe('ngobrol')
  expect(await talkThrough(page)).toContain('Telat dikit')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 4' })).toBeVisible({ timeout: 20_000 })
  expect(await grade(page)).toBeCloseTo(3.1)
  expect(errors).toEqual([])
})
