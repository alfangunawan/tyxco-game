import { chromium } from 'playwright'

// Pakai: node tools/foto-ruang.ts <folder>. Memotret kamar asrama dan lab dari beberapa sudut.
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
type Shot = [string, number, number, number, number]
const shots: Record<string, Shot[]> = {
  kamar: [['1', 0.1, 1.9, 0.2, 0.15], ['2', 0, -1.9, 3.5, 0.2], ['3', 0.9, 0.1, -2, 0.3]],
  kelas: [['1', 0, 3.6, 0.5, 0.2], ['2', 0.2, -4.3, 3.6, 0.15], ['3', 0.9, 0.1, -1, 0.25], ['duduk', 0, 0, 1, 0.35]],
}
await Promise.all(Object.entries(shots).map(async ([room, list]) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)))
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  await page.goto('http://localhost:5178/')
  await page.getByRole('button', { name: 'Mulai' }).click({ timeout: 60_000 })
  await page.evaluate(`__test.enter('${room}')`)
  for (const [name, x, z, yaw, pitch] of list) {
    await page.evaluate(`${name === 'duduk' ? '__test.sit(10)' : `__test.teleport(${x}, ${z})`}; __test.look(${yaw}, ${pitch})`)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${process.argv[2]}/r-${room}-${name}.png` })
  }
}))
await browser.close()
