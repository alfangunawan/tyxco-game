import { readFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { createRouter } from '../src/map/route.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { browser, idle, open, ROAM } from './game.ts'

// Pakai: node tools/play.ts <folder> [bab1] [bab2] [motor]. Tanpa pilihan, ketiganya dimainkan bersamaan (±3 menit).
// Semua gerak lewat tombol, tanpa teleport; arah kamera diatur seperti mouse.
const dir = process.argv[2], chosen = process.argv.slice(3)
const shot = (page: Page, name: string) => page.screenshot({ path: `${dir}/p-${name}.png` })
const get = <T>(page: Page, code: string) => page.evaluate(`__test.${code}`) as Promise<T>
const apart = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])
const step = (page: Page) => get<string | null>(page, 'step()')

/** Berjalan melewati titik-titik itu sampai habis, atau sampai `until` terpenuhi. `run` memutuskan kapan berlari. */
async function walk(page: Page, path: P2[], run: () => Promise<boolean> | boolean = () => false, until: () => Promise<boolean> | boolean = () => false) {
  let running = false, last: P2 = [Infinity, 0], stuck = 0
  await page.keyboard.down('KeyW')
  for (const [i, to] of path.entries()) {
    for (let n = 0; n < 4000; n++) {
      const { pos } = await get<{ pos: P2 }>(page, 'player()')
      if (apart(pos, to) < (i === path.length - 1 ? 0.5 : 1.5) || (await until())) break
      await get(page, `look(${Math.atan2(pos[0] - to[0], pos[1] - to[1])})`)
      const fast = await run()
      if (fast !== running) { running = fast; await (fast ? page.keyboard.down('ShiftLeft') : page.keyboard.up('ShiftLeft')) }
      stuck = apart(pos, last) < 0.01 ? stuck + 1 : 0
      last = pos
      if (stuck > 25) {
        // Menyamping, seperti pemain yang tersangkut pohon atau orang.
        console.log('tersangkut di', pos.map(Math.round), 'menuju', to.map(Math.round))
        await page.keyboard.down('KeyD'); await page.waitForTimeout(500); await page.keyboard.up('KeyD')
        stuck = 0
      }
      await page.waitForTimeout(40)
    }
    if (await until()) break
  }
  if (running) await page.keyboard.up('ShiftLeft')
  await page.keyboard.up('KeyW')
}
/** Berjalan ke tujuan langkah sekarang lewat rute di peta. */
async function follow(page: Page, run = () => true) {
  const now = await step(page)
  const goal = await get<P2>(page, 'goal()')
  // Rute berakhir di jalan terdekat; sisanya lewat rumput.
  const path = [...route((await get<{ pos: P2 }>(page, 'player()')).pos, goal), goal]
  await walk(page, path, run, async () => (await step(page)) !== now || (now === 'ngobrol' && await page.getByText(/^E - (Ngobrol|Duduk)/).isVisible()))
}
async function talk(page: Page, name: string) {
  const box = page.getByRole('dialog', { name: 'Percakapan' })
  await box.waitFor({ timeout: 20_000 }); await page.waitForTimeout(600); await shot(page, name)
  while (await box.isVisible()) {
    await page.keyboard.press((await box.getByRole('button', { name: /^1/ }).count()) ? 'Digit1' : 'KeyE')
    await page.waitForTimeout(150)
  }
}
const press = async (page: Page, hint: RegExp) => { await page.getByText(hint).waitFor({ timeout: 15_000 }); await page.keyboard.press('KeyE') }
async function photo(page: Page, name: string) {
  await page.getByRole('img', { name: /^Potret/ }).waitFor({ timeout: 30_000 }); await page.waitForTimeout(700); await shot(page, name)
  await page.keyboard.press('KeyE')
}

async function bab1() {
  const page = await open('bab1'), began = Date.now()
  await idle(page)
  const { desk, door } = await get<{ desk: P2; door: P2 }>(page, 'points()')
  await walk(page, [desk], undefined, () => page.getByText('E - Ambil').isVisible()); await shot(page, 'kamar')
  await press(page, /^E - Ambil/)
  await walk(page, [[0.2, 1.4], door], undefined, () => page.getByText('E - Keluar').isVisible())
  await press(page, /^E - Keluar/)
  await page.waitForFunction('__test.line()', null, { timeout: 30_000 }); await idle(page)
  const line = () => get<{ behind: number } | null>(page, 'line()')
  const from = (await get<{ pos: P2 }>(page, 'player()')).pos, lake = route(from, await get<P2>(page, 'lake()'))
  const photos = setTimeout(() => void shot(page, 'barisan'), 20_000)
  // Berlari hanya bila jaraknya melebar, lalu menunggu barisan berhenti.
  await walk(page, lake, async () => ((await line())?.behind ?? 0) > 5, async () => !(await line()))
  await page.waitForFunction('!__test.line()', null, { timeout: 60_000 }); clearTimeout(photos)
  console.log('bab 1: barisan selesai', JSON.stringify((await get<{ nilai: number[] }>(page, 'status()')).nilai))
  await follow(page); await press(page, /^E - Ngobrol/); await talk(page, 'ario')
  await follow(page); await follow(page); await press(page, /^E - Ngobrol/); await talk(page, 'kelompok')
  await page.waitForFunction('__test.step() === "ngobrol" && __test.time() === "sore"', null, { timeout: 30_000 }); await idle(page)
  await follow(page); await press(page, /^E - Ngobrol/); await talk(page, 'sore')
  await photo(page, 'potret1')
  await page.waitForFunction('__test.mission() === "Praktikum"', null, { timeout: 20_000 }); await idle(page)
  console.log(`bab 1 selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik`)
}

async function bab2() {
  const page = await open('bab2', { ...ROAM, nama: 'Budi', bab: 1, status: { ...ROAM.status, nilai: [3.4], relasi: 43 } }), began = Date.now()
  await idle(page)
  const { seat } = await get<{ seat: P2 }>(page, 'points()')
  await walk(page, [[3.85, seat[1] + 0.3]], undefined, () => page.getByText('E - Duduk').isVisible()); await shot(page, 'lab')
  await press(page, /^E - Duduk/); await talk(page, 'praktikum')
  for (const answer of ['53412', '264153', '356214']) {
    for (const key of answer) { await page.keyboard.press(`Digit${key}`); await page.waitForTimeout(150) }
    await page.keyboard.press('Enter')
  }
  await page.getByRole('heading', { name: 'Semua benar!' }).waitFor(); await page.keyboard.press('Enter')
  await talk(page, 'kuis')
  await page.waitForFunction('__test.mission() === "Makan bareng"', null, { timeout: 30_000 }); await idle(page)
  // Berjalan sebentar bersama yang lain, lalu ikut rombongan.
  const from = (await get<{ pos: P2 }>(page, 'player()')).pos, until = Date.now() + 15_000
  await walk(page, route(from, await get<P2>(page, 'goal()')), undefined, () => Date.now() > until); await shot(page, 'berangkat')
  await press(page, /^E - Ikut rombongan/)
  await page.waitForFunction('__test.step() === "ngobrol"', null, { timeout: 20_000 }); await idle(page)
  await press(page, /^E - Duduk/); await talk(page, 'warteg')
  await photo(page, 'potret2')
  await page.getByRole('heading', { name: 'Bersambung ke semester 3' }).waitFor(); await shot(page, 'bersambung'); await idle(page)
  console.log(`bab 2 selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik; status`, JSON.stringify(await get(page, 'status()')))
}

const route = createRouter(JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData)

/** Naik motor dari Danau Galau ke Tanjakan memakai tombol, tanpa teleport, lalu berjalan masuk. */
async function riding() {
  const page = await open('motor', ROAM)
  await idle(page)
  await page.evaluate('__test.nearMotor()'); await page.waitForTimeout(300)
  await page.keyboard.press('KeyE')
  type Bike = { pos: P2; heading: number; speed: number }
  const bike = () => page.evaluate('__test.bike()') as Promise<Bike>
  const down = new Set<string>()
  const hold = async (k: string, on: boolean) => {
    if (on === down.has(k)) return
    await (on ? page.keyboard.down(k) : page.keyboard.up(k))
    if (on) down.add(k); else down.delete(k)
  }
  const shop = await page.evaluate('__test.shop(0)') as { door: P2; inside: P2 }
  const path = route((await bike()).pos, shop.door), began = Date.now()
  // Berhenti di jalan tepat di depan landaian.
  const long = Math.hypot(shop.door[0] - shop.inside[0], shop.door[1] - shop.inside[1])
  const goal: P2 = [0, 1].map((i) => shop.door[i] + ((shop.door[i] - shop.inside[i]) / long) * 8) as P2
  path.splice(-1, 1, goal)
  let i = 0, stuck = 0, retries = 0, meters = 0, last = (await bike()).pos, photos = 0
  while (Date.now() - began < 240_000) {
    const b = await bike(), gone = Math.hypot(b.pos[0] - last[0], b.pos[1] - last[1])
    meters += gone; last = b.pos
    stuck = gone < 0.03 ? stuck + 1 : 0
    if (stuck > 20) {
      console.log('motor mentok di', b.pos, 'menuju', path[i])
      if (++retries > 5) break
      // Mundur sambil berbelok, seperti pemain yang menabrak pohon.
      await hold('KeyW', false); await hold('KeyS', true); await hold('KeyD', false); await hold('KeyA', true)
      await page.waitForTimeout(2500)
      await hold('KeyS', false); await hold('KeyA', false)
      await hold('KeyW', true); await page.waitForTimeout(1200)
      stuck = 0
      continue
    }
    while (i < path.length - 1 && Math.hypot(path[i][0] - b.pos[0], path[i][1] - b.pos[1]) < 5) i++
    const dx = path[i][0] - b.pos[0], dz = path[i][1] - b.pos[1], away = Math.hypot(dx, dz)
    if (i === path.length - 1 && away < 4) break
    const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - b.heading), Math.cos(Math.atan2(dx, dz) - b.heading))
    await hold('KeyA', off > 0.08); await hold('KeyD', off < -0.08)
    const wanted = i === path.length - 1 && away < 15 ? 3 : Math.abs(off) > 0.35 ? 2.5 : away < 14 ? 5 : 11
    await hold('KeyW', b.speed < wanted); await hold('KeyS', b.speed > wanted + 1.5)
    if (meters > 250 * (photos + 1)) await shot(page, `motor${++photos}`)
    await page.waitForTimeout(40)
  }
  for (const k of ['KeyA', 'KeyD', 'KeyW']) await hold(k, false)
  await hold('KeyS', true); await page.waitForFunction('__test.bike().speed < 0.9'); await hold('KeyS', false)
  const end = await bike()
  console.log(`motor: ${meters.toFixed(0)} m dalam ${((Date.now() - began) / 1000).toFixed(0)} detik, berhenti ${Math.hypot(end.pos[0] - goal[0], end.pos[1] - goal[1]).toFixed(1)} m dari depan Tanjakan`)
  await shot(page, 'motor-tiba')
  await page.keyboard.press('KeyE'); await page.waitForTimeout(300)
  // Jalan kaki ke bawah landaian, ke pintu, lalu ke dalam.
  await walk(page, [goal, shop.door, shop.inside])
  const arrived = await page.evaluate('__test.inShop(0)')
  console.log('sampai di dalam Tanjakan:', arrived)
  if (!arrived) process.exitCode = 1
  await page.waitForTimeout(500); await shot(page, 'tanjakan')
}

const flows = { bab1, bab2, motor: riding }
// Bot yang tersangkut tidak boleh berjalan selamanya.
setTimeout(() => { console.log('GAGAL: melewati 5 menit'); process.exit(1) }, 300_000).unref()
await Promise.all(Object.entries(flows).filter(([name]) => !chosen.length || chosen.includes(name)).map(([name, run]) =>
  run().catch(async (e) => {
    console.log(name, 'GAGAL:', (e as Error).message.split('\n').slice(0, 4).join(' '))
    for (const [i, page] of browser.contexts().flatMap((c) => c.pages()).entries()) {
      await shot(page, `gagal-${name}-${i}`)
      console.log(await page.evaluate('JSON.stringify([__test.mission(), __test.step(), __test.player(), __test.goal(), __test.where("ario"), __test.busy()])'))
    }
    process.exitCode = 1
  })))
await browser.close()
