import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, finishTalk, resume, settled, talkThrough } from './helpers.ts'

const OLD = {
  telat: 'tidak', kuis: 'makan', praktikum: 'sebagian', kardus: 'utuh', pindahan: 'tepat', ukm: 'desain', jalan: 'aslab', kelas: 'tepat',
  bantuan: 'data', lomba: 'menang', berkas: 'tepat', reuni: 'awal', topik: 'sempit', argumen: 'semua',
}
const status = { nilai: [3.4, 3.5, 3.5, 3.6, 3.6, 3.7, 3.7], uang: 2500 }
interface Kuis { nomor: number; benar: number; sisa: number; jawab: number | null; dicoret: number[]; daftar: { benar: number; text: string }[] }
const kuis = (page: Page) => evaluate<Kuis | null>(page, '__test.kuis()')
const show = (page: Page) => page.getByRole('dialog', { name: 'Sidang' })
const now = (page: Page) => evaluate<{ nilai: number[]; energi: number; relasi: number }>(page, '__test.status()')
/** Menjawab sisa pertanyaan dengan angka, semuanya benar atau semuanya salah. */
async function answer(page: Page, right: boolean) {
  for (let i = (await kuis(page))!.nomor; i < 6; i++) {
    const { daftar } = (await kuis(page))!
    await page.keyboard.press(`Digit${((daftar[i].benar + (right ? 0 : 1)) % 4) + 1}`)
    await expect.poll(async () => (await kuis(page))!.jawab).not.toBeNull()
    await page.keyboard.press('Enter')
  }
}
/** Potret, kartu penutup, lalu kampus bebas dengan motor. */
async function ending(page: Page) {
  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 8' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'Bersambung ke hari wisuda' })).toBeVisible()
  await settled(page)
  expect(await evaluate(page, '[__test.room(), __test.step(), __test.mission()].join()')).toBe(',,')
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByText('E - Turun')).toBeVisible()
}

test('bab 8: latihan, enam pertanyaan sesuai pilihan lama, lulus, disambut di luar, lalu kampus bebas', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 7, 0, status, OLD)
  expect(await evaluate(page, '[__test.room(), __test.time()].join()')).toBe('kos,malam')
  expect(await talkThrough(page, 1)).toContain('Nasi ayam atau nasi telur')
  expect(await finishTalk(page)).toContain('Tiga berkas, semuanya tepat waktu')
  await expect(show(page)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  expect(await now(page)).toMatchObject({ energi: 50 })
  const { daftar, sisa } = (await kuis(page))!
  expect(sisa).toBeGreaterThan(17)
  expect(daftar).toHaveLength(6)
  const asked = daftar.map((p) => p.text).join(' ')
  expect(asked).toContain('kamu persempit')
  expect(asked).toContain('kamu antar tepat waktu')
  // Teman-temannya menunggu di luar, bukan di ruangan.
  expect(await evaluate(page, "['ratna', 'surya', 'danis', 'ario'].map((id) => !!__test.where(id)).join()")).toBe('true,true,false,false')
  await page.keyboard.press('Escape')
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await expect(go).toBeVisible()
  const held = (await kuis(page))!.sisa
  await page.waitForTimeout(500)
  expect((await kuis(page))!.sisa).toBe(held)
  await go.click()
  await expect(go).toBeHidden()
  // Bab satunya beres, jadi ada satu bantuan.
  await page.keyboard.press('Digit5')
  await expect.poll(async () => (await kuis(page))!.dicoret.length).toBe(2)
  await answer(page, true)
  await expect(page.getByRole('heading', { name: 'Semua terjawab!' })).toBeVisible()
  await page.keyboard.press('Enter')
  expect(await finishTalk(page)).toContain('kamu dinyatakan lulus.')
  // Obrolan di depan TULT mulai sendiri.
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBeNull()
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toBeVisible({ timeout: 20_000 })
  const cheer = await finishTalk(page)
  expect(cheer).toContain('TEMANKU LULUS')
  expect(cheer).not.toContain('Ada revisi')
  await ending(page)
  expect((await now(page)).nilai[7]).toBeCloseTo(3.9)
  // Progresnya tersimpan.
  await page.reload()
  await expect(page.getByRole('button', { name: /^Lanjut/ })).toBeVisible({ timeout: 60_000 })
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('simpanan')!))).toMatchObject({ bab: 8, misi: 0, pilihan: { sidang: 'lulus', topik: 'sempit' } })
  expect(errors).toEqual([])
})

test('semua jawaban salah tetap lulus dengan revisi kecil', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 7, 0, { ...status, energi: 40 }, { ...OLD, topik: 'tetap', berkas: 'telat', argumen: 'nol' })
  await talkThrough(page, 2)
  expect(await finishTalk(page)).toContain('sudah saya maafkan')
  await expect(show(page)).toBeVisible({ timeout: 20_000 })
  expect(await now(page)).toMatchObject({ energi: 100, relasi: 25 })
  expect((await kuis(page))!.daftar.map((p) => p.text).join(' ')).toContain('kamu pertahankan')
  await expect(page.getByRole('button', { name: /^5 - / })).toBeHidden()
  await answer(page, false)
  await expect(page.getByRole('heading', { name: '0 dari 6 terjawab' })).toBeVisible()
  await page.keyboard.press('Digit1')
  expect(await finishTalk(page)).toContain('lulus, dengan revisi kecil')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 20_000 }).toBeNull()
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toBeVisible({ timeout: 20_000 })
  expect(await finishTalk(page)).toContain('Ada revisi, tapi kecil')
  await ending(page)
  expect((await now(page)).nilai[7]).toBeCloseTo(3.2)
  expect(errors).toEqual([])
})
