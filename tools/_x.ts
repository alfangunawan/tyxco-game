import { browser, idle, open } from './game.ts'
const out = process.argv[2]
const save = { versi: 1, nama: 'Alfan', bab: 8, misi: 1, status: { nilai: [3.5, 3.4, 3.6, 3.3, 3.5, 3.6, 3.7, 3.8], energi: 80, uang: 500, relasi: 70 }, pilihan: {} }
const shot = async (p: any, n: string) => { await p.waitForTimeout(600); await p.screenshot({ path: `${out}/t4-${n}.png` }) }
const eye = (p: any, e: readonly number[], l: readonly number[]) => p.evaluate(`__test.eye([${e}], [${l}])`)
const page = await open('gedung', save), s = Date.now()
await idle(page)
console.log('kartu bab', Date.now() - s, 'ms')
await page.waitForTimeout(2000)
await shot(page, 'gedung')
for (let i = 0; i < 12 && await page.getByRole('dialog', { name: 'Percakapan' }).isVisible(); i++) await page.keyboard.press('KeyE')
await page.waitForTimeout(300)
await page.evaluate(`__test.teleport(26, -408); __test.look(-2.6)`)
await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await shot(page, 'jalan'); await page.keyboard.up('KeyW')
const t = Date.now()
await page.evaluate(`__test.enter('aula')`)
await idle(page)
console.log('masuk aula', Date.now() - t, 'ms')
await shot(page, 'masuk')
for (const [n, e, l] of [['panggung', [0, 1.7, 1], [0, 2.6, -12]], ['depan', [-2.2, 1.45, -8.1], [-2.85, 1, -5.2]], ['hadirin', [0, 2.5, -12.5], [0, 0.9, -2]], ['dekat', [3.4, 1.4, -6.6], [2.6, 0.95, -4.4]], ['rektor', [2.2, 2.2, -8.4], [3.4, 2.1, -11.2]]] as const) { await eye(page, e, l); await shot(page, n) }
await browser.close()
