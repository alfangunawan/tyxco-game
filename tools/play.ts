import { chromium } from 'playwright'

// Pakai: node tools/play.ts <folder>. Memotret pemain diam, berjalan, berlari, dan menabrak.
const dir = process.argv[2]
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)))
page.on('pageerror', (e) => console.log('pageerror', e.message))
await page.goto('http://localhost:5178/')
await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60_000 })
const start = page.getByRole('button', { name: 'Mulai' })
if (await start.count()) await start.click()
const test = <T>(code: string) => page.evaluate(code) as Promise<T>
const shot = (name: string) => page.screenshot({ path: `${dir}/p-${name}.png` })
await test('__test.look(0.6)'); await page.waitForTimeout(500); await shot('diam')
await test('__test.look(1.4)'); await page.keyboard.down('KeyW'); await page.waitForTimeout(900); await shot('jalan')
await page.keyboard.down('ShiftLeft'); await page.waitForTimeout(900); await shot('lari')
await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW')
await test('__test.teleport(-113, -205); __test.look(1.5708)'); await page.keyboard.down('KeyW'); await page.waitForTimeout(3500)
console.log('menabrak Tokong Nanas (sisi timur x=-119):', JSON.stringify(await test('__test.player()')))
await shot('tabrak'); await page.keyboard.up('KeyW')
await browser.close()
