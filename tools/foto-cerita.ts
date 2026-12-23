import { browser, idle as settle, open } from './game.ts'

// Pakai: node tools/foto-cerita.ts <folder>. Memainkan cerita dengan jalan pintas dan memotret setiap adegan.
const page = await open('cerita')
const shot = (name: string) => page.screenshot({ path: `${process.argv[2]}/c-${name}.png` })
const idle = () => settle(page)
const talk = async (name: string, lines: number[]) => {
  await page.evaluate('__test.toScene()')
  await page.waitForTimeout(1200)
  await shot(`${name}-temu`)
  await page.keyboard.press('KeyE')
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  await box.waitFor()
  for (let i = 0; await box.isVisible(); i++) {
    if (lines.includes(i)) { await page.waitForTimeout(700); await shot(`${name}-${i}`) }
    await page.keyboard.press((await box.getByRole('button', { name: /^1/ }).count()) ? 'Digit1' : 'KeyE')
  }
}
await page.waitForTimeout(400); await shot('kartu'); await idle()
await page.evaluate('__test.toDesk()'); await page.waitForTimeout(600); await shot('meja'); await page.keyboard.press('KeyE')
await page.evaluate('__test.toExit()'); await page.waitForTimeout(300); await page.keyboard.press('KeyE')
await page.waitForFunction('__test.line()'); await idle()
await page.waitForTimeout(700); await shot('barisan-awal')
await page.evaluate('__test.keepUp()'); await page.waitForTimeout(2500); await page.evaluate('__test.keepUp()'); await page.waitForTimeout(400); await shot('barisan')
await page.evaluate('__test.rush(12)')
while (await page.evaluate('__test.line()')) { await page.evaluate('__test.keepUp()'); await page.waitForTimeout(60) }
await page.waitForTimeout(500); await shot('sampai')
await talk('ario', [0, 4])
await page.waitForTimeout(800); await shot('ikut')
await page.evaluate('__test.toGoal()'); await page.waitForTimeout(500)
await talk('kelompok', [1, 4, 6])
await page.waitForFunction('__test.time() === "sore"', null, { timeout: 30_000 }); await idle()
await talk('sore', [0, 4])
await page.getByRole('img', { name: /^Potret/ }).waitFor(); await page.waitForTimeout(700); await shot('potret')
await page.keyboard.press('KeyE'); await page.waitForTimeout(900); await shot('bersambung')
await browser.close()
