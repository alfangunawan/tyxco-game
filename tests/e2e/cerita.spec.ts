import { expect, test } from '@playwright/test'
import { begin, collectErrors, evaluate, finishTalk, resume, roam, settled, talkThrough } from './helpers.ts'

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
  await expect(page.getByText('Progres tidak bisa disimpan di browser ini.')).toBeVisible()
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
  const saved = await resume(page, 0, 1, { nilai: [3.4], energi: 77, relasi: 25 }, { telat: 'tidak' })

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

test('bab 2: praktikum hanya dengan keyboard, lalu memilih belajar', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 1, 0, { nilai: [3.4] })
  expect(await evaluate(page, '__test.room()')).toBe('kelas')
  await talkThrough(page)
  const lab = page.getByRole('dialog', { name: 'Praktikum' })
  await expect(lab).toBeVisible()

  // Waktu berhenti selama menu terbuka, dan menu tidak tertutup layar praktikum.
  await page.keyboard.press('Escape')
  const go = page.getByRole('button', { name: 'Lanjut', exact: true })
  await expect(go).toBeVisible()
  const held = await evaluate(page, '__test.lab().sisa')
  await page.waitForTimeout(700)
  expect(await evaluate(page, '__test.lab().sisa')).toBe(held)
  await go.click()
  await expect(go).toBeHidden()
  // Pindah ke aplikasi lain juga menghentikan waktu.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(go).toBeVisible()
  await go.click()

  // Salah dulu, lalu diperbaiki dengan Backspace.
  for (const key of '32451') await page.keyboard.press(`Digit${key}`)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Baris 2 belum pas.')).toBeVisible()
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')
  for (const answer of ['53412', '264153', '356214']) {
    for (const key of answer) await page.keyboard.press(`Digit${key}`)
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('heading', { name: 'Semua benar!' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(lab).toBeHidden()
  const text = await finishTalk(page, 1)
  expect(text).toContain('Tiga-tiganya benar!')
  expect(text).toContain('ikut belajar')
  await expect.poll(() => evaluate(page, '__test.mission()'), { timeout: 30_000 }).toBe('Makan bareng')
  expect(await evaluate(page, '__test.time()')).toBe('sore')
  expect((await evaluate<{ status: { nilai: number[] } }>(page, '__test.saved()')).status.nilai[1]).toBeCloseTo(3.95)
  expect(errors).toEqual([])
})

test('bab 2: makan bareng, nama Tyxco, potret, lalu bebas naik motor', async ({ page }) => {
  const errors = collectErrors(page)
  await resume(page, 1, 1, { nilai: [3.4, 3.5], uang: 1000, energi: 50 }, { praktikum: 'sebagian', kuis: 'makan' })
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Ikut rombongan')).toBeVisible() // bukan "Naik motor"
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.step()'), { timeout: 20_000 }).toBe('ngobrol')
  await settled(page)
  expect(await talkThrough(page, 1)).toContain('Pak Bos Danis')
  // Dua obrolan di meja yang sama diberi jeda.
  await page.waitForTimeout(500)
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Percakapan' })).toBeVisible()
  const text = await finishTalk(page, 1)
  expect(text).toContain('Artinya nggak usah dijelasin ke orang luar.')

  await expect(page.getByRole('img', { name: 'Potret kenangan, semester 2' })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('KeyE')
  await expect(page.getByRole('heading', { name: 'Bersambung ke semester 3' })).toBeVisible()
  await settled(page)
  // Satu kali makan: -15 ribu, energi +40, relasi +5 (dan +5 dari pilihan nama).
  expect(await evaluate(page, '__test.status()')).toMatchObject({ uang: 985, energi: 90, relasi: 30 })
  await evaluate(page, '__test.nearMotor()')
  await expect(page.getByText('E - Naik motor')).toBeVisible()
  expect(errors).toEqual([])
})

test('makan sendiri kapan saja, ditraktir saat uang habis, dan istirahat di kamar', async ({ page }) => {
  await roam(page, { uang: 20, energi: 5 })
  for (const treated of [false, true]) {
    await evaluate(page, '__test.inside(1)')
    await expect(page.getByText('E - Makan (Rp15rb)')).toBeVisible()
    await page.keyboard.press('KeyE')
    await expect(page.getByRole('dialog', { name: 'Percakapan' })).toBeVisible({ timeout: 10_000 })
    expect((await finishTalk(page)).includes('kali ini aku yang bayar')).toBe(treated)
    await settled(page)
    expect(await evaluate(page, '__test.status()')).toMatchObject({ uang: 5, relasi: 25 })
  }
  expect(await evaluate(page, '__test.status()')).toMatchObject({ energi: 85 })
  await evaluate(page, "__test.enter('kamar')")
  await settled(page)
  await evaluate(page, '__test.teleport(-0.7, 0.2)')
  await expect(page.getByText('E - Istirahat')).toBeVisible()
  await page.keyboard.press('KeyE')
  await expect.poll(() => evaluate(page, '__test.status().energi'), { timeout: 10_000 }).toBe(100)

  // Perubahan di jelajah bebas langsung tersimpan.
  await page.reload()
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  await settled(page)
  expect(await evaluate(page, '__test.status()')).toMatchObject({ uang: 5, relasi: 25, energi: 100 })
})

test('meninggalkan tab saat berlari tidak menguras energi', async ({ page }) => {
  await roam(page, { energi: 80 })
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await expect.poll(() => evaluate(page, '__test.player().speed'), { timeout: 10_000 }).toBeGreaterThan(3)
  await evaluate(page, '__test.frame(600)')
  await evaluate(page, '__test.frame(0.016)')
  expect(await evaluate(page, '__test.status().energi')).toBeGreaterThanOrEqual(79)
})
