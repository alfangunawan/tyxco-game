import { expect, test, type Page } from '@playwright/test'
import { collectErrors, evaluate, finishTalk, resume, settled, talkThrough } from './helpers.ts'

type Pos = [number, number]
const RATA = { nilai: [3.4, 3.2, 3.3, 3.4, 3.1, 3.5, 3.4, 3.5], relasi: 40 }
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Percakapan' })
const at = (page: Page) => evaluate<{ pos: Pos }>(page, '__test.player()').then((p) => p.pos)
const reel = (page: Page) => page.getByRole('dialog', { name: 'Putaran kenangan' })
const credits = (page: Page) => page.getByRole('dialog', { name: 'Kredit' })
const fase = (page: Page) => evaluate<string | null>(page, '__test.panggung().fase')
const layar = (page: Page) => evaluate<{ lines: string[]; margin: number }>(page, '__test.screen()')

const pindah = (page: Page, event: 'blur' | 'focus') => page.evaluate((name) => { window.dispatchEvent(new Event(name)) }, event)

/** Dari depan gedung sampai duduk di baris depan. */
async function duduk(page: Page) {
  await finishTalk(page)
  await masuk(page)
}
async function masuk(page: Page) {
  await evaluate(page, `__test.atDoor('aula')`)
  await expect(page.getByText('E - Masuk aula')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.room()'), { timeout: 30_000 }).toBe('aula')
  await settled(page)
  await evaluate(page, '__test.toScene()')
  await expect(page.getByText('E - Duduk bareng')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(dialog(page)).toContainText('Hadirin dimohon duduk')
}
/** Menekan E selama ada percakapan, sampai `until` terpenuhi; mengembalikan semua teksnya. */
async function maju(page: Page, until: () => Promise<boolean>) {
  let text = ''
  await expect.poll(async () => {
    if (await until()) return true
    if (await dialog(page).isVisible()) text += await dialog(page).innerText()
    else if (!(await page.getByText('E - Duduk bareng').isVisible())) return false
    await page.keyboard.press('KeyE')
    return false
  }, { timeout: 40_000, intervals: [30] }).toBe(true)
  return text
}
/** Sambutan rektor dan panggilan kelima teman dilewati dengan E, sampai pemain berdiri. */
const dipanggil = (page: Page) => maju(page, async () => (await fase(page)) === 'jalan')
const hold = async (page: Page, key: string, until: (p: Pos) => boolean) => {
  await page.keyboard.down(key)
  await expect.poll(async () => until(await at(page)), { timeout: 15_000, intervals: [40] }).toBe(true)
  await page.keyboard.up(key)
}

test('dari kursi sampai turun panggung, hanya dengan keyboard', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 8, 1, RATA)
  await duduk(page)
  const called = await dipanggil(page)
  for (const name of ['Ario', 'Danis', 'Zharif', 'Alifio', 'Fadhlan', 'Budi']) expect(called).toContain(`${name}, Sarjana Komputer`)
  await expect(page.getByText('Naik ke panggung')).toBeVisible()
  const far = (await evaluate<{ latar: Record<string, number> }>(page, '__test.sound()')).latar.tepuk
  // Berdiri di lorong, lewat depan barisan pertama, lalu naik tangga kiri.
  await hold(page, 'KeyW', ([, z]) => z < -6.6)
  await hold(page, 'KeyA', ([x]) => x < -7.3)
  await hold(page, 'KeyW', ([, z]) => z < -11.2)
  await hold(page, 'KeyD', ([x]) => x > -1.2)
  await expect(page.getByText('E - Terima ijazah')).toBeVisible()
  expect(await evaluate(page, '__test.floor()')).toBeCloseTo(0.8)
  await expect.poll(async () => (await evaluate<{ latar: Record<string, number> }>(page, '__test.sound()')).latar.tepuk).toBeGreaterThan(far + 0.2)
  await page.keyboard.press('KeyE')
  await expect(dialog(page)).toContainText('Kuncirnya saya pindahkan')
  await expect.poll(() => evaluate(page, '__test.tassel()')).toBeGreaterThan(0.99)
  expect(await finishTalk(page)).toContain('ITU TEMANKU')
  // Berkumpul di depan panggung; obrolannya mulai sendiri.
  await expect(dialog(page)).toBeVisible({ timeout: 20_000 })
  expect(await finishTalk(page)).toContain('Danau Galau.')
  await expect.poll(() => evaluate(page, '[__test.room(), __test.mission(), __test.time()].join()'), { timeout: 20_000 }).toBe(',Danau Galau,sore')
  expect(await evaluate(page, '__test.gowned().length')).toBe(6)
  expect(errors).toEqual([])
})

for (const [julukan, status, pilihan] of [
  ['Cumlaude', { nilai: [3.6, 3.5, 3.6, 3.5, 3.6, 3.5, 3.6, 3.5] }, {}], ['Founder', {}, { lomba: 'menang' }],
  ['Aktivis', { relasi: 80 }, { jalan: 'panitia' }], ['Pejuang', {}, {}],
] as const) {
  test(`julukan ${julukan} tampil di layar panggung bersama nama dan IPK`, async ({ page }) => {
    await resume(page, 8, 1, { ...RATA, ...status }, pilihan)
    await duduk(page)
    await dipanggil(page)
    await evaluate(page, '__test.toRector()')
    await expect(page.getByText('E - Terima ijazah')).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect(dialog(page)).toContainText('Kuncirnya')
    // Julukannya baru muncul saat diumumkan.
    expect((await layar(page)).lines.join()).not.toContain(julukan)
    await page.keyboard.press('KeyE')
    await expect(dialog(page)).toContainText(`${julukan}!`)
    await expect.poll(async () => (await layar(page)).lines.filter(Boolean)).toEqual(['Budi', 'Sarjana Komputer', `IPK ${julukan === 'Cumlaude' ? '3,55' : '3,35'}`, julukan])
  })
}

test('panggilan maju sendiri; Esc di jalan ke panggung menghentikan semuanya; pintu tertutup sampai selesai', async ({ page }) => {
  await resume(page, 8, 1, RATA)
  await duduk(page)
  await maju(page, async () => (await dialog(page).innerText()).includes('Kami panggil satu per satu'))
  await page.keyboard.press('KeyE')
  await expect(dialog(page)).toContainText('Ario, Sarjana Komputer', { timeout: 15_000 })
  // Pindah aplikasi: panggilannya menunggu, tidak lewat tanpa suara.
  await pindah(page, 'blur')
  await page.waitForTimeout(6_000)
  await expect(dialog(page)).toContainText('Ario, Sarjana Komputer')
  await pindah(page, 'focus')
  await expect(dialog(page)).toContainText('Jangan jatuh', { timeout: 8_000 })
  await expect(dialog(page)).toContainText('Danis, Sarjana Komputer', { timeout: 8_000 })
  await dipanggil(page)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(400)
  await page.keyboard.press('Escape')
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await expect(go).toBeVisible()
  await page.waitForTimeout(400)
  const still = await at(page)
  await page.waitForTimeout(400)
  expect(await at(page)).toEqual(still)
  await go.click()
  await page.keyboard.up('KeyW')
  await expect(go).toBeHidden()
  await hold(page, 'KeyW', ([, z]) => z < still[1] - 0.5)
  await evaluate(page, '__test.toExit()')
  await page.waitForTimeout(300)
  await expect(page.getByText('E - Keluar')).toBeHidden()
})

test('memuat ulang di tengah acara mengulang misinya, tetap bertoga, kuncir masih di kiri', async ({ page }) => {
  await resume(page, 8, 1, RATA)
  await duduk(page)
  await dipanggil(page)
  await page.reload()
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  await settled(page)
  expect(await evaluate(page, '[__test.mission(), __test.gowned().length, __test.tassel()].join()')).toBe('Dipanggil,6,0')
  await duduk(page)
})

test('nama 20 huruf terlebar tetap muat di layar panggung', async ({ page }) => {
  await resume(page, 8, 1, RATA, {}, 'W'.repeat(20))
  await duduk(page)
  await dipanggil(page)
  await evaluate(page, '__test.toRector()')
  await page.keyboard.press('KeyE')
  await expect(dialog(page)).toContainText('Kuncirnya')
  const { lines, margin } = await layar(page)
  expect(lines).toContain('W'.repeat(20))
  expect(margin).toBeGreaterThan(0.02)
})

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
  // Di dalam aula: duduk, dipanggil, lalu turun lagi ke teman-temannya.
  await masuk(page)
  await dipanggil(page)
  await evaluate(page, '__test.toRector()')
  await expect(page.getByText('E - Terima ijazah')).toBeVisible()
  await page.keyboard.press('KeyE')
  expect(await finishTalk(page)).toContain('ITU TEMANKU')
  expect(await finishTalk(page)).toContain('Logo usaha kita udah jadi')
  expect(await finishTalk(page)).toContain('nyasarnya bareng')
  await expect(page.getByRole('img', { name: 'Potret kenangan, hari wisuda' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect(reel(page)).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 20_000 }).toBe('Meja yang sama')
  expect(await talkThrough(page)).toContain('saya yang bayar semuanya')
  const last = await finishTalk(page)
  expect(last).toContain('enam orang, satu meja')
  expect(last).toContain('Bos Founder')
  await expect(credits(page)).toBeVisible()
  await page.keyboard.press('KeyE')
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

/** Potret kecil yang sah, berbeda warna tiap bab. */
const potret = (page: Page, colors: string[]) => page.evaluate((list) => list.map((c) => {
  const canvas = document.createElement('canvas')
  canvas.width = 80; canvas.height = 45
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = c; ctx.fillRect(0, 0, 80, 45)
  return canvas.toDataURL('image/jpeg')
}), colors)
const album = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('potret') ?? '{}') as Record<string, string>)
const isiAlbum = (page: Page, data: Record<string, string>) => page.addInitScript((text) => { if (!localStorage.getItem('potret')) localStorage.setItem('potret', text) }, JSON.stringify(data))

test('dari danau sampai jelajah bebas, hanya dengan keyboard; potret lama utuh dan pakaian kembali biasa', async ({ page }) => {
  const errors = collectErrors(page), lama = Object.fromEntries((await potret(page, ['red', 'orange', 'gold', 'green', 'teal', 'blue', 'purple', 'brown'])).map((p, i) => [i, p]))
  await isiAlbum(page, lama)
  await resume(page, 8, 2, RATA, { julukan: 'Pejuang', kesan: 'tyxco' })
  expect(await evaluate(page, '__test.tassel()')).toBeCloseTo(1)
  await maju(page, async () => (await evaluate(page, '__test.step()')) === 'potret')
  await expect(page.getByRole('img', { name: 'Potret kenangan, hari wisuda' })).toBeVisible({ timeout: 20_000 })
  // Topinya di udara saat dipotret, lalu kembali ke kepala.
  expect(await evaluate(page, '__test.tossed()')).toBeGreaterThan(2.6)
  expect(await evaluate(page, '__test.gowned().length')).toBe(6)
  const kini = await album(page)
  expect(kini).toMatchObject(lama)
  expect(kini[8]).toMatch(/^data:image\/jpeg/)
  await page.keyboard.press('KeyE')
  await expect(reel(page).getByRole('img', { name: 'Potret kenangan, Maba' })).toBeVisible()
  await expect(page.getByText('© OpenStreetMap contributors')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(reel(page)).toBeHidden()
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 20_000 }).toBe('Meja yang sama')
  await settled(page)
  await expect(page.getByText('E - Duduk bareng')).toBeVisible()
  const text = await maju(page, () => credits(page).isVisible())
  expect(text).toContain('Buat yang paling lama berjuang')
  expect(text).toContain('Cuma pulang dulu')
  await expect(credits(page)).toContainText('Budi, Pejuang')
  await expect(page.getByText('© OpenStreetMap contributors').last()).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'Kampusnya masih di sini' })).toBeVisible({ timeout: 20_000 })
  await settled(page)
  expect(await evaluate(page, '__test.gowned()')).toEqual([])
  await page.reload()
  await page.getByRole('button', { name: 'Lanjut jelajah kampus' }).click({ timeout: 60_000 })
  await settled(page)
  expect(await evaluate(page, '__test.gowned()')).toEqual([])
  expect(await album(page)).toEqual(kini)
  expect(errors).toEqual([])
})

test('album rusak: yang tidak terbaca dilewati tanpa layar kosong, dan putarannya selesai sendiri', async ({ page }) => {
  await isiAlbum(page, { 1: 'rusak', 3: 'data:image/jpeg;base64,AAAA' })
  await resume(page, 8, 2, RATA, { julukan: 'Pejuang' })
  await maju(page, async () => (await evaluate(page, '__test.step()')) === 'potret')
  await expect(page.getByRole('img', { name: 'Potret kenangan, hari wisuda' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect(reel(page).getByRole('img')).toHaveAccessibleName('Potret kenangan, Hari Wisuda')
  await expect(reel(page)).toBeHidden({ timeout: 15_000 })
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 20_000 }).toBe('Meja yang sama')
})

test('pindah aplikasi menghentikan putaran kenangan dan kredit, lalu lanjut dari tempatnya', async ({ page }) => {
  await isiAlbum(page, Object.fromEntries((await potret(page, ['red', 'green'])).map((p, i) => [i, p])))
  await resume(page, 8, 2, RATA, { julukan: 'Pejuang' })
  await maju(page, async () => (await evaluate(page, '__test.step()')) === 'potret')
  await expect(page.getByRole('img', { name: 'Potret kenangan, hari wisuda' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  const maba = reel(page).getByRole('img', { name: 'Potret kenangan, Maba' })
  await expect(maba).toBeVisible()
  await pindah(page, 'blur')
  await page.waitForTimeout(5_000)
  await expect(maba).toBeVisible()
  await pindah(page, 'focus')
  await expect(maba).toBeHidden({ timeout: 6_000 })
  await expect(reel(page).getByRole('img')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 20_000 }).toBe('Meja yang sama')
  await maju(page, () => credits(page).isVisible())
  const title = credits(page).getByRole('heading', { name: 'Perjalanan Mahasiswa' }), y = async () => (await title.boundingBox())!.y
  await pindah(page, 'blur')
  const before = await y()
  await page.waitForTimeout(1_200)
  expect(await y()).toBe(before)
  await pindah(page, 'focus')
  await expect.poll(y).toBeLessThan(before - 20)
})

test('kurangi gerak: kredit diam dan menunggu ditutup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await resume(page, 8, 3, RATA, { julukan: 'Aktivis' })
  await maju(page, () => credits(page).isVisible())
  const last = credits(page).getByText('Terima kasih sudah kuliah bareng.')
  const before = await last.boundingBox()
  await page.waitForTimeout(1200)
  expect(await last.boundingBox()).toEqual(before)
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'Kampusnya masih di sini' })).toBeVisible({ timeout: 20_000 })
})
