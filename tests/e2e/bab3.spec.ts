import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, resume, settled, talkThrough } from './helpers.ts'

interface Antar { sisa: number; muatan: number; goyang: number; sampai: boolean[] }
const antar = (page: Page) => evaluate<Antar | null>(page, '__test.antar()')
const step = (page: Page) => evaluate(page, '__test.step()')

/** Dari kamar asrama sampai kardus terikat di motor. */
async function load(page: Page) {
  await resume(page, 2, 0, { nilai: [3.4, 3.5], uang: 985 }, { telat: 'tidak', kuis: 'makan', praktikum: 'sebagian' })
  expect(await evaluate(page, '__test.room()')).toBe('kamar')
  expect(await talkThrough(page)).toContain('jangan ngebut pas belok')
  await expect.poll(() => antar(page), { timeout: 20_000 }).not.toBeNull()
  await settled(page)
}
async function mount(page: Page) {
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  await page.keyboard.press('KeyE')
  expect(await evaluate(page, '__test.riding()')).toBe(true)
}

test('bab 3: angkut kardus naik motor, kos baru, sampai potret Student Center', async ({ page }) => {
  const errors = collectErrors(page)
  await load(page)
  await expect(page.getByText(/Sisa \d:\d\d · 3 kardus/)).toBeVisible()
  await mount(page)

  // Esc saat ngebut menghentikan waktu, dan bukan tabrakan.
  await page.keyboard.down('KeyW')
  await expect.poll(async () => (await evaluate<{ speed: number }>(page, '__test.bike()')).speed, { timeout: 15_000 }).toBeGreaterThan(4.5)
  await evaluate(page, '__test.setAntar({ goyang: 0 })')
  await page.keyboard.press('Escape')
  await page.keyboard.up('KeyW')
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await expect(go).toBeVisible()
  const held = await antar(page)
  await page.waitForTimeout(600)
  expect(await antar(page)).toEqual(held)
  await go.click()
  await expect.poll(async () => (await antar(page))!.sisa).toBeLessThan(held!.sisa)
  expect(await antar(page)).toMatchObject({ muatan: 3, goyang: 0 })

  await evaluate(page, '__test.toDrop()')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 30_000 }).toBe('kos')
  await settled(page)
  expect(await evaluate(page, '__test.time()')).toBe('sore')
  expect(await evaluate(page, '__test.mission()')).toBe('Kamar baru')
  expect((await evaluate<{ status: { nilai: number[] } }>(page, '__test.saved()')).status.nilai[2]).toBeCloseTo(3.5)
  const kos = await talkThrough(page, 1)
  expect(kos).toContain('Kardusnya utuh semua')
  expect(kos).toContain('tetangga')

  // Dari dalam kos: keluar dulu, lalu ikut rombongan ke Student Center.
  await evaluate(page, '__test.toExit()')
  await expect(page.getByText('E - Keluar')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBeNull()
  await settled(page)
  await expect(page.getByText('E - Masuk kos')).toBeVisible()
  await evaluate(page, '__test.toGoal()')
  await expect.poll(() => step(page)).toBe('ngobrol')
  expect(await talkThrough(page)).toContain('sekelompok sama aku')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 3' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'Bersambung ke semester 4' })).toBeVisible()
  expect(errors).toEqual([])
})

test('waktu habis menawarkan ulang dengan muatan lengkap, lalu hasil terbaik dipakai', async ({ page }) => {
  const errors = collectErrors(page)
  await load(page)
  await mount(page)
  await evaluate(page, '__test.setAntar({ sisa: 0.2, muatan: 2 })')
  const chat = page.getByRole('dialog', { name: 'Pesan' })
  await expect(chat).toContainText('udah di depan kos dari tadi')
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  await page.keyboard.press('KeyE')
  await page.keyboard.press('KeyE')
  await page.getByRole('button', { name: /Coba lagi/ }).click()
  await page.keyboard.press('KeyE')
  await expect.poll(() => antar(page), { timeout: 20_000 }).toMatchObject({ muatan: 3 })
  await settled(page)
  // Motor dan pemain kembali ke asrama, berdekatan.
  const [bike, me] = await evaluate<[number, number][]>(page, '[__test.bike().pos, __test.player().pos]')
  expect(Math.hypot(me[0] + 282, me[1] + 426)).toBeLessThan(15)
  expect(Math.hypot(bike[0] - me[0], bike[1] - me[1])).toBeLessThan(25)

  // Percobaan kedua lebih buruk: yang dipakai tetap dua kardus dari yang pertama.
  await evaluate(page, '__test.setAntar({ sisa: 0.2, muatan: 1 })')
  await expect(chat).toBeVisible()
  await page.keyboard.press('KeyE')
  await page.keyboard.press('KeyE')
  await page.getByRole('button', { name: /Lanjut aja/ }).click()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 30_000 }).toBe('kos')
  await settled(page)
  expect((await evaluate<{ status: { nilai: number[] } }>(page, '__test.saved()')).status.nilai[2]).toBeCloseTo(3.4)
  expect(errors).toEqual([])
})

test('turun di tengah jalan lalu jalan kaki ke kos tetap selesai, dan ranjang kos memulihkan energi', async ({ page }) => {
  await load(page)
  await mount(page)
  await page.keyboard.press('KeyE')
  expect(await evaluate(page, '__test.riding()')).toBe(false)
  await evaluate(page, '__test.toDrop()')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 30_000 }).toBe('kos')
  await settled(page)
  await talkThrough(page, 2)
  // Motornya tidak tertinggal di asrama.
  const { pos } = await evaluate<{ pos: [number, number] }>(page, '__test.bike()')
  expect(Math.hypot(pos[0] + 243, pos[1] - 481)).toBeLessThan(40)
  await evaluate(page, '__test.effect({ energi: -60 }); __test.teleport(0.3, 0)')
  await expect(page.getByText('E - Istirahat')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.status().energi'), { timeout: 10_000 }).toBe(100)
})
