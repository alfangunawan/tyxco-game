import { browser, idle, open, ROAM } from './game.ts'

// Pakai: node tools/foto-tyxco.ts <folder>. Memotret keenam anggota Tyxco di tiga tempat.
const page = await open('tyxco', ROAM)
await idle(page)
// [nama, warung, yaw, pitch, jarak]
const shots: [string, number | null, number, number, number][] = [
  ['danau', null, 0.5, 0.1, 3.6], ['danau-dekat', null, 2.6, 0.05, 2.6],
  ['tanjakan', 0, 0.6, 0.25, 3], ['tanjakan-2', 0, 2.6, 0.15, 2.4], ['warteg', 1, 0.6, 0.25, 2.6], ['warteg-2', 1, 3.4, 0.2, 2.2],
]
for (const [name, shop, yaw, pitch, far] of shots) {
  await page.evaluate(`__test.gather(${shop}); __test.laugh('fadhlan'); __test.look(${yaw}, ${pitch}); __test.distance(${far})`)
  await page.waitForTimeout(name.endsWith('2') || name.endsWith('dekat') ? 1000 : 3500)
  await page.screenshot({ path: `${process.argv[2]}/t-${name}.png` })
}
await browser.close()
