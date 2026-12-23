import { chromium } from 'playwright'

// Pakai: node tools/shot.ts <folder> <nama>=<query> ... Server dev harus sudah jalan.
const [dir, ...jobs] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })

async function shoot(job: string) {
  const [name, ...query] = job.split('=')
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 600)))
  page.on('pageerror', (e) => console.log(name, 'pageerror', e.message))
  await page.goto(`http://localhost:5178/?${query.join('=')}`)
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60_000 })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${dir}/${name}.png` })
  await page.close()
}
// Dua sekaligus: lebih cepat tanpa membebani GPU.
const queue = [...jobs]
await Promise.all([0, 1].map(async () => { for (let j; (j = queue.shift()); ) await shoot(j) }))
await browser.close()
