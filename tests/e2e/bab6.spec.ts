import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, resume, settled, talkThrough } from './helpers.ts'

const OLD = { telat: 'tidak', kuis: 'makan', praktikum: 'sebagian', kardus: 'utuh', pindahan: 'tepat', ukm: 'desain', jalan: 'aslab', kelas: 'tepat', bantuan: 'data', lomba: 'menang' }
const status = { nilai: [3.4, 3.5, 3.5, 3.6, 3.6], uang: 2000 }
interface Antar { sisa: number; sampai: boolean[] }
const antar = (page: Page) => evaluate<Antar | null>(page, '__test.antar()')
const step = (page: Page) => evaluate(page, '__test.step()')
const mission = (page: Page) => evaluate(page, '__test.mission()')
const grade = async (page: Page) => (await evaluate<{ nilai: number[] }>(page, '__test.status()')).nilai[5]
const chat = (page: Page) => page.getByRole('dialog', { name: 'Pesan' })
/** Dari Pak Surya sampai antarannya mulai, lalu naik motor. */
async function errand(page: Page) {
  expect(await talkThrough(page)).toContain('Loketnya tutup lima menit lagi')
  await expect.poll(() => antar(page), { timeout: 20_000 }).toMatchObject({ sampai: [false, false, false] })
  await settled(page)
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  await page.keyboard.press('KeyE')
}
/** Percakapan HP hanya dengan keyboard, sampai layarnya tertutup. */
async function readChat(page: Page, pick: number) {
  let text = ''
  for (let i = 0; i < 20 && (await chat(page).isVisible()); i++) {
    text = await chat(page).innerText()
    await page.keyboard.press((await chat(page).getByRole('button', { name: /^1/ }).count()) ? `Digit${pick}` : 'KeyE')
  }
  await expect(chat(page)).toBeHidden()
  return text
}
/** Ke Tanjakan, reuni, sampai potret. */
async function reunion(page: Page) {
  await evaluate(page, '__test.toGoal()')
  await expect.poll(() => step(page)).toBe('ngobrol')
  await settled(page)
  const text = await talkThrough(page)
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 6' })).toBeVisible({ timeout: 20_000 })
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'malam' })
  return text
}

test('bab 6: tiga berkas dengan urutan terbalik, grup yang sepi, reuni malam di Tanjakan', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 5, 0, status, OLD)
  await errand(page)
  for (const [at, sampai] of [[2, [false, false, true]], [1, [false, true, true]]] as const) {
    await evaluate(page, `__test.toDrop(${at})`)
    await expect.poll(async () => (await antar(page))?.sampai).toEqual(sampai)
  }
  await expect(page.getByText(/2 dari 3 terkirim/)).toBeVisible()
  await evaluate(page, '__test.toDrop(0)')
  await expect.poll(() => step(page)).toBe('pesan')
  expect(await grade(page)).toBeCloseTo(3.5)

  // Turun dulu, lalu buka HP; semuanya dengan keyboard.
  await expect(page.getByText('E - Turun')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByText('E - Buka HP')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(chat(page)).toContainText('Grup Tyxco')
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(await readChat(page, 1)).toContain('Nggak usah dibales, datang aja.')
  await expect.poll(() => mission(page), { timeout: 20_000 }).toBe('Reuni')
  await settled(page)
  expect(await evaluate(page, '[__test.room(), __test.time()].join()')).toBe('kos,malam')
  await evaluate(page, '__test.toExit()')
  await expect(page.getByText('E - Keluar')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBeNull()
  await settled(page)
  const text = await reunion(page)
  expect(text).toContain('Kursimu kujagain')
  expect(text).toContain('satu-satunya yang konsisten')
  expect(await grade(page)).toBeCloseTo(3.7)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: /^(Bersambung ke semester 7|Revisi)$/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('loket keburu tutup: Pak Surya menawari ulang, cerita tetap lanjut, dan yang langsung berangkat mulai dari SC', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 5, 0, status, OLD)
  await errand(page)
  await evaluate(page, '__test.setAntar({ sisa: 0.1 })')
  await expect(chat(page)).toContainText('Loketnya sudah tutup')
  await expect(chat(page)).not.toContainText('Grup Tyxco')
  await readChat(page, 1)
  // Diulang dari awal: waktunya penuh lagi dan motornya kembali ke dekat pemain.
  await expect.poll(async () => (await antar(page))?.sisa ?? 0, { timeout: 20_000 }).toBeGreaterThan(280)
  await settled(page)
  await evaluate(page, '__test.setAntar({ sisa: 0.1 })')
  await expect(chat(page)).toContainText('Loketnya sudah tutup')
  await readChat(page, 2)
  expect(await step(page)).toBe('pesan')
  expect(await grade(page)).toBeCloseTo(3.3)
  await expect(page.getByText('E - Buka HP')).toBeVisible()
  await page.keyboard.press('KeyE')
  await readChat(page, 2)
  await expect.poll(() => mission(page), { timeout: 20_000 }).toBe('Reuni')
  await settled(page)
  const { pos } = await evaluate<{ pos: [number, number] }>(page, '__test.player()')
  expect(Math.hypot(pos[0] + 200, pos[1] - 262)).toBeLessThan(8)
  expect(await reunion(page)).toContain('Yang pertama nongol malah kamu')
  expect(errors).toEqual([])
})

test('sebelum reuni, warteg hanya ditemani Danis dan Tanjakan sepi', async ({ page }) => {
  await resume(page, 5, 0, status, OLD)
  await evaluate(page, "__test.inside(1)")
  await expect(page.getByText(/^E - Makan/)).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toContainText('Meja enam orang, yang duduk dua')
  expect(await evaluate(page, "['danis', 'ario', 'fadhlan'].map((id) => !!__test.where(id)).join()")).toBe('true,false,false')
})
