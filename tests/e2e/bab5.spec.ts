import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, finishTalk, resume, talkThrough } from './helpers.ts'

const OLD = { telat: 'tidak', kuis: 'makan', praktikum: 'sebagian', kardus: 'utuh', pindahan: 'tepat', ukm: 'desain', jalan: 'aslab', kelas: 'tepat' }
const status = { nilai: [3.4, 3.5, 3.5, 3.6], uang: 1500 }
interface Kuis { nomor: number; benar: number; sisa: number; jawab: number | null; dicoret: number[]; daftar: { benar: number }[] }
const kuis = (page: Page) => evaluate<Kuis | null>(page, '__test.kuis()')
const show = (page: Page) => page.getByRole('dialog', { name: 'Presentasi' })
/** Menjawab semua pertanyaan dengan angka; `right` pertama dijawab benar. */
async function answer(page: Page, right: number) {
  for (let i = (await kuis(page))!.nomor; i < 5; i++) {
    const { daftar } = (await kuis(page))!
    await page.keyboard.press(`Digit${((daftar[i].benar + (i < right ? 0 : 1)) % 4) + 1}`)
    await expect.poll(async () => (await kuis(page))!.jawab).not.toBeNull()
    await page.keyboard.press('Enter')
  }
}

test('bab 5: begadang, menang lomba hanya dengan keyboard, sampai potret', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 4, 0, status, OLD)
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'malam' })
  const text = await talkThrough(page, 2)
  expect(text).toContain('Catatan terakhir'.toLowerCase())
  expect(text).toContain('kita hitung ulang semuanya')
  // Di ruang sidang percakapannya mulai sendiri.
  expect(await finishTalk(page)).toContain('lima pertanyaan')
  await expect(show(page)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(await evaluate(page, '[__test.room(), __test.time()].join()')).toBe('sidang,siang')

  // Esc dan pindah aplikasi menghentikan waktu.
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await page.keyboard.press('Escape')
  await expect(go).toBeVisible()
  const held = (await kuis(page))!.sisa
  await page.waitForTimeout(600)
  expect((await kuis(page))!.sisa).toBe(held)
  await go.click()
  await expect(go).toBeHidden()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(go).toBeVisible()
  await go.click()
  await expect(go).toBeHidden()

  // Bantuan hanya sekali.
  await page.keyboard.press('Digit5')
  await expect.poll(async () => (await kuis(page))!.dicoret.length).toBe(2)
  await expect(page.getByRole('button', { name: /^5 - / })).toBeHidden()
  await answer(page, 4)
  await expect(page.getByRole('heading', { name: '4 dari 5 terjawab' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(show(page)).toBeHidden()
  const win = await finishTalk(page)
  expect(win).toContain('Selamat, kalian bertiga')
  expect(win).not.toContain('Bukan "Antre"')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 5' })).toBeVisible({ timeout: 20_000 })
  expect(await evaluate(page, '__test.room()')).toBeNull()
  expect((await evaluate<{ nilai: number[] }>(page, '__test.status()')).nilai[4]).toBeCloseTo(3.6)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: /^(Bersambung ke semester 6|Jarang Kumpul)$/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('kalah lomba: coba lagi menyimpan hasil terbaik, waktu habis tetap maju, cerita lanjut', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 4, 1, { ...status, nilai: [...status.nilai, 3.2] }, { ...OLD, bantuan: 'desain' })
  await finishTalk(page)
  await expect(show(page)).toBeVisible({ timeout: 20_000 })
  await answer(page, 3)
  await expect(page.getByRole('heading', { name: '3 dari 5 terjawab' })).toBeVisible()
  await page.keyboard.press('Digit2')
  await expect.poll(async () => (await kuis(page))!.nomor).toBe(0)
  // Diam sampai waktunya habis: dihitung salah, lalu maju sendiri.
  await evaluate(page, '__test.rush(12)')
  await expect.poll(async () => (await kuis(page))!.nomor, { timeout: 15_000 }).toBe(1)
  await evaluate(page, '__test.rush(1)')
  await answer(page, 0)
  await expect(page.getByRole('heading', { name: '0 dari 5 terjawab' })).toBeVisible()
  await page.keyboard.press('Digit1')
  const lose = await finishTalk(page)
  expect(lose).toContain('Bukan "Antre"')
  expect(lose).toContain('Nasi bungkus enam')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 5' })).toBeVisible({ timeout: 20_000 })
  expect((await evaluate<{ nilai: number[] }>(page, '__test.status()')).nilai[4]).toBeCloseTo(3.5)
  expect(errors).toEqual([])
})
