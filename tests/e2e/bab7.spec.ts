import { expect, test, type Page } from '@playwright/test'
import { ARGUMEN } from '../../src/story/soal.ts'
import { collectErrors, evaluate, resume, settled, talkThrough } from './helpers.ts'

const OLD = {
  telat: 'tidak', kuis: 'makan', praktikum: 'sebagian', kardus: 'utuh', pindahan: 'tepat', ukm: 'desain', jalan: 'aslab', kelas: 'tepat',
  bantuan: 'data', lomba: 'menang', berkas: 'tepat', reuni: 'awal',
}
const status = { nilai: [3.4, 3.5, 3.5, 3.6, 3.6, 3.7], uang: 2000 }
const step = (page: Page) => evaluate(page, '__test.step()')
const mission = (page: Page) => evaluate(page, '__test.mission()')
const grade = async (page: Page) => (await evaluate<{ nilai: number[] }>(page, '__test.status()')).nilai[6]
const chat = (page: Page) => page.getByRole('dialog', { name: 'Pesan' })
const cards = (page: Page) => page.getByRole('dialog', { name: 'Argumen TA' })

async function readChat(page: Page) {
  let text = ''
  await expect(page.getByText('E - Buka HP')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(chat(page)).toBeVisible()
  for (let i = 0; i < 20 && (await chat(page).isVisible()); i++) { text = await chat(page).innerText(); await page.keyboard.press('KeyE') }
  await expect(chat(page)).toBeHidden()
  return text
}

test('bab 7: bimbingan, danau malam, argumen hanya dengan keyboard, sampai potret', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 6, 0, status, OLD)
  expect(await evaluate(page, '__test.time()')).toBe('sore')
  await evaluate(page, '__test.toScene()')
  expect(await talkThrough(page)).toContain('Juara itu modal')
  await expect.poll(() => step(page), { timeout: 20_000 }).toBe('pesan')
  await settled(page)
  expect(await evaluate(page, '[__test.room(), __test.time()].join()')).toBe('kos,malam')
  // Sendirian di kamar.
  expect(await evaluate(page, "['danis', 'fadhlan', 'ario'].map((id) => !!__test.where(id)).join()")).toBe('false,false,false')
  const text = await readChat(page)
  expect(text).toContain('Fadhlan')
  expect(text).not.toContain('Grup Tyxco')
  await expect.poll(() => mission(page)).toBe('Danau malam')

  await evaluate(page, '__test.toExit()')
  await expect(page.getByText('E - Keluar')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBeNull()
  await settled(page)
  await evaluate(page, '__test.toGoal()')
  await expect.poll(() => step(page)).toBe('ngobrol')
  await evaluate(page, '__test.toScene()')
  expect(await talkThrough(page, 2)).toContain('Kecil tapi beres')
  await expect.poll(() => mission(page), { timeout: 20_000 }).toBe('Argumen')
  await settled(page)

  expect(await readChat(page)).toContain('Topiknya saya persempit')
  await expect(cards(page)).toContainText('Alasan 1 dari 3')
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  // Memakai pengecoh tidak pernah benar, dan barisnya ditunjukkan dengan namanya.
  const [{ urutan: [first], pengecoh }] = ARGUMEN
  for (const k of [...first.slice(0, 3), pengecoh![0]]) await page.keyboard.press(`Digit${k + 1}`)
  await page.keyboard.press('Enter')
  await expect(cards(page).getByRole('status')).toContainText('Manfaat belum pas')
  await page.keyboard.press('Backspace')
  await page.keyboard.press(`Digit${first[3] + 1}`)
  await page.keyboard.press('Enter')
  await expect(cards(page)).toContainText('Alasan 2 dari 3')
  // Waktu berhenti selama menu terbuka.
  await page.keyboard.press('Escape')
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await expect(go).toBeVisible()
  const held = await evaluate(page, '__test.lab().sisa')
  await page.waitForTimeout(400)
  expect(await evaluate(page, '__test.lab().sisa')).toBe(held)
  await go.click()
  await expect(go).toBeHidden()
  for (const { urutan: [order] } of ARGUMEN.slice(1)) {
    for (const k of order) await page.keyboard.press(`Digit${k + 1}`)
    await page.keyboard.press('Enter')
  }
  await expect(cards(page).getByRole('heading', { name: 'Semua benar!' })).toBeVisible()
  await page.keyboard.press('Digit1')
  await expect.poll(() => step(page), { timeout: 20_000 }).toBe('ngobrol')
  await settled(page)
  expect(await evaluate(page, '__test.time()')).toBe('siang')
  expect(await grade(page)).toBeCloseTo(3.7)
  await evaluate(page, '__test.toScene()')
  expect(await talkThrough(page)).toContain('tiga-tiganya nyambung')
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 7' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: /^(Bersambung ke semester 8|Sidang)$/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('memuat ulang di misi "Danau malam" langsung malam di bangku danau, berdua dengan Fadhlan', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 6, 1, { ...status, nilai: [...status.nilai, 3.1] }, OLD)
  expect(await evaluate(page, '__test.weather()')).toMatchObject({ waktu: 'malam' })
  expect(await step(page)).toBe('ngobrol')
  await expect(page.getByText('E - Duduk bareng')).toBeVisible()
  await page.keyboard.press('KeyE')
  const [fadhlan, { pos }] = await Promise.all([evaluate<number[]>(page, "__test.where('fadhlan')"), evaluate<{ pos: number[] }>(page, '__test.player()')])
  expect(Math.hypot(fadhlan[0] - pos[0], fadhlan[1] - pos[1])).toBeCloseTo(0.6)
  expect(await evaluate(page, "!!__test.where('danis')")).toBe(false)
  expect(errors).toEqual([])
})

test('argumen: waktu habis boleh diulang, dan hasil terbaiknya yang dipakai', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 6, 2, { ...status, nilai: [...status.nilai, 3.1] }, { ...OLD, topik: 'tetap' })
  await readChat(page)
  await expect(cards(page)).toBeVisible()
  await evaluate(page, '__test.rush(4000)')
  await expect(cards(page).getByRole('heading', { name: '0 dari 3 benar' })).toBeVisible()
  await evaluate(page, '__test.rush(1)')
  await page.keyboard.press('Digit2')
  await expect(cards(page)).toContainText('Alasan 1 dari 3')
  for (const k of ARGUMEN[0].urutan[0]) await page.keyboard.press(`Digit${k + 1}`)
  await page.keyboard.press('Enter')
  await evaluate(page, '__test.rush(4000)')
  await expect(cards(page).getByRole('heading', { name: '1 dari 3 benar' })).toBeVisible()
  await page.keyboard.press('Digit1')
  await expect.poll(() => step(page), { timeout: 20_000 }).toBe('ngobrol')
  expect(await grade(page)).toBeCloseTo(3.3)
  expect(errors).toEqual([])
})
