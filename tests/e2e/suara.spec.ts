import { expect, test, type Page } from '@playwright/test'
import { ucapan, type Baris } from '../../src/story/suara.ts'
import { collectErrors, evaluate, finishTalk, resume, roam, settled, talkThrough } from './helpers.ts'

interface Sound { jalan: string | null; lagu: string | null; ucapan: string | null; suara: number; latar: Record<string, number>; volume: Record<string, number> }
const sound = (page: Page) => evaluate<Sound>(page, '__test.sound()')
/** Ucapan yang seharusnya terdengar untuk baris yang tampil. */
const expected = async (page: Page, name: string) => { const line = await evaluate<Baris | null>(page, '__test.raw()'); return line && ucapan(line, name)?.id }
/** Rekaman pengganti untuk semua ucapan, supaya tes ini tidak bergantung pada hasil rekamannya. */
async function fakeVoices(page: Page, seconds = 3) {
  const rate = 8000, wav = Buffer.alloc(44 + rate * seconds * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(wav.length - 44, 40)
  await page.route('**/assets/suara/*.mp3', (r) => r.fulfill({ contentType: 'audio/mpeg', body: wav }))
  const { semuaUcapan } = await import('../../src/story/suara.ts')
  await page.route('**/assets/suara/daftar.json', (r) => r.fulfill({ json: Object.fromEntries(semuaUcapan().map((u) => [u.id, seconds])) }))
}

test('ucapan cocok dengan barisnya, hanya satu yang berbunyi, dan jeda mendiamkan semuanya', async ({ page }) => {
  const errors = collectErrors(page)
  await fakeVoices(page)
  await resume(page, 7, 0)
  expect(await sound(page)).toMatchObject({ jalan: 'running', suara: 0 })
  expect((await sound(page)).latar.jangkrik).toBeGreaterThan(0)
  await evaluate(page, '__test.toScene()')
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await sound(page)).ucapan).toBe(await expected(page, 'Budi'))
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await sound(page)).ucapan).toBe(await expected(page, 'Budi'))
  // Ditekan cepat: ucapan lama berhenti begitu yang baru mulai.
  for (let i = 0; i < 4; i++) await page.keyboard.press('KeyE')
  await expect.poll(async () => (await sound(page)).suara).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await expect.poll(async () => (await sound(page)).jalan).toBe('suspended')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect.poll(async () => (await sound(page)).jalan).toBe('running')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect.poll(async () => (await sound(page)).jalan).toBe('suspended')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect.poll(async () => (await sound(page)).jalan).toBe('running')
  await finishTalk(page)
  await expect.poll(async () => (await sound(page)).ucapan).toBeNull()
  expect(errors).toEqual([])
})

test('penggeser suara bisa dipakai dengan keyboard, langsung berlaku, dan tersimpan', async ({ page }) => {
  await roam(page)
  await page.keyboard.press('Escape')
  const slider = page.getByRole('slider', { name: 'Musik' })
  await expect(slider).toHaveValue('45')
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveValue('55')
  expect((await sound(page)).volume).toEqual({ musik: 55, suara: 100, efek: 70 })
  await page.getByRole('slider', { name: 'Suara tokoh' }).fill('0')
  await page.waitForTimeout(400)
  await page.keyboard.press('Escape')
  await expect(slider).toBeHidden()
  await page.reload()
  await page.getByRole('button', { name: /^Lanjut/ }).click({ timeout: 60_000 })
  await settled(page)
  expect((await sound(page)).volume).toEqual({ musik: 55, suara: 0, efek: 70 })
})

for (const [name, broken] of [
  ['tanpa AudioContext', (page: Page) => page.addInitScript(() => { Reflect.deleteProperty(window, 'AudioContext'); Reflect.deleteProperty(window, 'webkitAudioContext') })],
  ['tanpa satu pun berkas suara', (page: Page) => page.route(/\/assets\/(suara|musik|bunyi)\//, (r) => r.fulfill({ status: 404, body: '' }))],
] as const) test(`${name}, cerita tetap jalan`, async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await broken(page)
  await resume(page, 7, 0)
  await page.keyboard.press('Escape')
  await page.getByRole('slider', { name: 'Suara sekitar' }).fill('20')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  expect(await talkThrough(page)).toContain('Saudara Budi')
  expect(errors).toEqual([])
})
