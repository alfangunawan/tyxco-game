import { readFileSync } from 'node:fs'
import { chromium, type Page } from 'playwright'
import type { MapData, P2 } from '../src/map/types.ts'
import { Collider } from '../src/player/collision.ts'

// Pakai: node tools/play.ts <folder>. Memainkan tiga alur sekaligus dan memotretnya.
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
/** Rute terpendek lewat jalan. Titik jalan OSM yang sama menyambungkan dua jalan. */
function route(from: P2, to: P2): P2[] {
  const gap = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const map = JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData
  const nodes = new Map<string, { p: P2; near: Map<string, number>; cost: number; prev?: string }>()
  // Sebagian gang di OSM menembus denah gedung; pemain pun akan memilih jalan lain.
  const buildings = new Collider(map.buildings.map((b) => b.ring))
  const clear = (a: P2, b: P2) => {
    const n = Math.ceil(gap(a, b))
    for (let k = 0; k <= n; k++) if (buildings.blocked([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], 0.8)) return false
    return true
  }
  const key = (p: P2) => p.join(',')
  for (const r of map.roads) {
    r.line.forEach((p, i) => {
      if (!nodes.has(key(p))) nodes.set(key(p), { p, near: new Map(), cost: Infinity })
      if (!i || !clear(r.line[i - 1], p)) return
      // Jalan setapak hanya bila perlu.
      const cost = gap(r.line[i - 1], p) * (r.width > 2 ? 1 : 3)
      nodes.get(key(p))!.near.set(key(r.line[i - 1]), cost)
      nodes.get(key(r.line[i - 1]))!.near.set(key(p), cost)
    })
  }
  // Mulai dari tujuan, sehingga jalan buntu di dekat motor tidak pernah terpilih.
  const open = new Set<string>(), end = [...nodes.values()].reduce((a, b) => (gap(a.p, to) < gap(b.p, to) ? a : b))
  end.cost = 0
  open.add(key(end.p))
  while (open.size) {
    const k = [...open].reduce((a, b) => (nodes.get(a)!.cost < nodes.get(b)!.cost ? a : b)), node = nodes.get(k)!
    open.delete(k)
    for (const [n, step] of node.near) {
      const next = nodes.get(n)!, cost = node.cost + step
      if (cost < next.cost) { next.cost = cost; next.prev = k; open.add(n) }
    }
  }
  let at = [...nodes.values()].filter((n) => n.cost < Infinity).reduce((a, b) => (gap(a.p, from) < gap(b.p, from) ? a : b))
  const out = [at.p]
  while (at.prev) { at = nodes.get(at.prev)!; out.push(at.p) }
  return out
}

/** Naik motor dari Danau Galau ke Tanjakan memakai tombol, tanpa teleport, lalu berjalan masuk. */
async function riding() {
  const page = await begin('motor')
  await start(page)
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
  for (const to of [goal, shop.door, shop.inside]) {
    await page.keyboard.down('KeyW')
    for (let n = 0; n < 200; n++) {
      const { pos } = await page.evaluate('__test.player()') as { pos: P2 }
      if (Math.hypot(to[0] - pos[0], to[1] - pos[1]) < 0.5) break
      await page.evaluate(`__test.look(${Math.atan2(pos[0] - to[0], pos[1] - to[1])})`)
      await page.waitForTimeout(40)
    }
    await page.keyboard.up('KeyW')
  }
  const arrived = await page.evaluate('__test.inShop(0)')
  console.log('sampai di dalam Tanjakan:', arrived)
  if (!arrived) process.exitCode = 1
  await page.waitForTimeout(500); await shot(page, 'tanjakan')
}
await Promise.all([meeting(), walking(), riding()])
await browser.close()
