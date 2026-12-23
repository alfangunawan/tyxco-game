import { chromium, type Page } from 'playwright'

// Pakai: node tools/play.ts <folder>. Memainkan dua alur sekaligus dan memotretnya.
const dir = process.argv[2]
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })

async function begin(name: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 300)))
  page.on('pageerror', (e) => console.log(name, 'pageerror', e.message))
  await page.goto('http://localhost:5178/')
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60_000 })
  return page
}
const shot = (page: Page, name: string) => page.screenshot({ path: `${dir}/p-${name}.png` })
const start = (page: Page) => page.getByRole('button', { name: 'Mulai' }).click()

async function meeting() {
  const page = await begin('ario')
  await shot(page, 'layar'); await start(page); await page.waitForTimeout(700); await shot(page, 'awal')
  await page.evaluate('__test.nearArio(); __test.look(1.2, 0.1)'); await page.waitForTimeout(300)
  await page.keyboard.press('KeyE'); await page.waitForTimeout(700); await shot(page, 'ngobrol')
  for (let i = 0; i < 3; i++) await page.keyboard.press('KeyE')
  await shot(page, 'pilihan'); await page.keyboard.press('Digit1')
  for (let i = 0; i < 4; i++) await page.keyboard.press('KeyE')
  await page.waitForFunction('__test.time() === "sore"', null, { timeout: 20_000 })
  await page.waitForTimeout(1200); await shot(page, 'sore')
}

async function walking() {
  const page = await begin('jalan')
  await start(page)
  const go = async (code: string, ms: number) => {
    await page.evaluate(code); await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW')
    await page.waitForTimeout(ms); await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft')
    return JSON.stringify(await page.evaluate('__test.player().pos'))
  }
  console.log('jembatan ke barat dari x=-60 (tepi barat kolam x=-78):', await go('__test.teleport(-60, -230.03); __test.look(1.5)', 9000))
  await shot(page, 'jembatan')
  console.log('menabrak Tokong Nanas (sisi timur x=-119):', await go('__test.teleport(-113, -205); __test.look(1.5708)', 2500))
  await shot(page, 'tabrak')
}
await Promise.all([meeting(), walking()])
await browser.close()
