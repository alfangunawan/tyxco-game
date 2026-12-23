import { browser, idle, open, ROAM } from './game.ts'

// Pakai: node tools/foto-ruang.ts <folder>. Memotret kamar asrama, lab, dan aula dari beberapa sudut.
type Shot = [string, number, number, number, number]
const shots: Record<string, Shot[]> = {
  kamar: [['1', 0.1, 1.9, 0.2, 0.15], ['2', 0, -1.9, 3.5, 0.2], ['3', 0.9, 0.1, -2, 0.3]],
  kelas: [['1', 0, 3.6, 0.5, 0.2], ['2', 0.2, -4.3, 3.6, 0.15], ['3', 0.9, 0.1, -1, 0.25], ['duduk', 0, 0, 1, 0.35]],
  aula: [['1', 0, 13.6, 0, 0.12], ['2', 0, -3.5, 0.2, 0.1], ['3', 0, -7, 2.8, 0.15]],
}
await Promise.all(Object.entries(shots).map(async ([room, list]) => {
  const page = await open(room, ROAM)
  await idle(page)
  await page.evaluate(`__test.enter('${room}')`)
  for (const [name, x, z, yaw, pitch] of list) {
    await page.evaluate(`${name === 'duduk' ? '__test.sit(10)' : `__test.teleport(${x}, ${z})`}; __test.look(${yaw}, ${pitch})`)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${process.argv[2]}/r-${room}-${name}.png` })
  }
}))
await browser.close()
