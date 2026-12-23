import { readFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { createRouter } from '../src/map/route.ts'
import type { MapData, P2 } from '../src/map/types.ts'
import { browser, idle, open, ROAM } from './game.ts'

// Pakai: node tools/play.ts <folder> <alur...>, misalnya bab3 bab4 sambung. Paling banyak tiga sekaligus supaya laptop tidak kewalahan.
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
  await press(page, /^E - Duduk/); await talk(page, 'warteg'); await talk(page, 'nama')
  await photo(page, 'potret2')
  await page.getByRole('heading', { name: 'Anak Kos' }).waitFor(); await shot(page, 'semester3'); await idle(page)
  console.log(`bab 2 selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik; status`, JSON.stringify(await get(page, 'status()')))
}

const route = createRouter(JSON.parse(readFileSync('public/map.json', 'utf8')) as MapData)

type Bike = { pos: P2; heading: number; speed: number }
const bike = (page: Page) => get<Bike>(page, 'bike()')

/** Mengendarai motor ke `goal` lewat jalan memakai tombol, lalu berhenti. `until` mengakhirinya lebih awal. Mengembalikan jaraknya. */
async function ride(page: Page, name: string, goal: P2, until: () => Promise<boolean> = async () => false): Promise<number> {
  const down = new Set<string>(), hold = async (k: string, on: boolean) => {
    if (on === down.has(k)) return
    await (on ? page.keyboard.down(k) : page.keyboard.up(k))
    if (on) down.add(k); else down.delete(k)
  }
  const path = route((await bike(page)).pos, goal), began = Date.now()
  path.push(goal)
  /** Batas waktu memutari rintangan; 0 bila tidak sedang memutar. */
  let detour = 0
  let i = 0, stuck = 0, retries = 0, meters = 0, last = (await bike(page)).pos, photos = 0
  while (Date.now() - began < 240_000) {
    const b = await bike(page), gone = apart(b.pos, last)
    meters += gone; last = b.pos
    stuck = gone < 0.03 ? stuck + 1 : 0
    if (stuck > 20) {
      console.log(name, 'motor mentok di', b.pos.map(Math.round), 'menuju', path[i].map(Math.round))
      if (++retries > 20) throw new Error('motor mentok berkali-kali')
      // Mundur sambil memutar moncong ke tujuan; tiap percobaan keempat mundur lurus, lalu lewat sisi lain rintangannya.
      const veer = Math.sin(Math.atan2(path[i][0] - b.pos[0], path[i][1] - b.pos[1]) - b.heading), straight = retries % 4 === 0
      await hold('KeyW', false); await hold('KeyA', !straight && veer < 0); await hold('KeyD', !straight && veer >= 0); await hold('KeyS', true)
      await page.waitForTimeout(straight ? 2200 : 1300)
      await hold('KeyS', false); await hold('KeyA', false); await hold('KeyD', false)
      stuck = 0
      if (!straight) continue
      const back = (await bike(page)).pos, side = retries % 8 ? 1 : -1, long = apart(path[i], back) || 1, u = (path[i][0] - back[0]) / long, v = (path[i][1] - back[1]) / long
      path.splice(i, 0, [back[0] + u * 3 - v * side * 2, back[1] + v * 3 + u * side * 2])
      detour = Date.now() + 5000
      continue
    }
    // Tikungan tajam, misalnya ke mulut gang, diambil pelan dan tidak dipotong.
    const [p, q, n] = [path[i - 1] ?? b.pos, path[i], path[i + 1] ?? path[i]]
    const sharp = n !== q && Math.cos(Math.atan2(q[0] - p[0], q[1] - p[1]) - Math.atan2(n[0] - q[0], n[1] - q[1])) < 0.75
    if (i < path.length - 1 && (apart(q, b.pos) < (sharp ? 1.8 : 4) || (detour && Date.now() > detour))) { i++; detour = 0; continue }
    const dx = path[i][0] - b.pos[0], dz = path[i][1] - b.pos[1], away = Math.hypot(dx, dz)
    if ((i === path.length - 1 && away < 4) || (await until())) break
    const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - b.heading), Math.cos(Math.atan2(dx, dz) - b.heading))
    await hold('KeyA', off > 0.08); await hold('KeyD', off < -0.08)
    const wanted = i === path.length - 1 && away < 15 ? 3 : Math.abs(off) > 0.35 ? 2.5 : sharp && away < 10 ? 2.5 : away < 8 ? 8 : 11
    await hold('KeyW', b.speed < wanted); await hold('KeyS', b.speed > wanted + 1.5)
    if (meters > 250 * (photos + 1)) await shot(page, `${name}-motor${++photos}`)
    await page.waitForTimeout(40)
  }
  for (const k of ['KeyA', 'KeyD', 'KeyW']) await hold(k, false)
  await hold('KeyS', true); await page.waitForFunction('__test.bike().speed < 0.9'); await hold('KeyS', false)
  console.log(`${name}: naik motor ${meters.toFixed(0)} m dalam ${((Date.now() - began) / 1000).toFixed(0)} detik, berhenti ${apart((await bike(page)).pos, goal).toFixed(1)} m dari tujuan`)
  return meters
}
/** Titik di jalan tepat di depan landaian warung. */
const before = ({ door, inside }: { door: P2; inside: P2 }): P2 => [0, 1].map((i) => door[i] + ((door[i] - inside[i]) / apart(door, inside)) * 8) as P2

/** Naik motor dari Danau Galau ke Tanjakan memakai tombol, tanpa teleport, lalu berjalan masuk. */
async function riding() {
  const page = await open('motor', ROAM)
  await idle(page)
  await page.evaluate('__test.nearMotor()'); await page.waitForTimeout(300)
  await page.keyboard.press('KeyE')
  const shop = await get<{ door: P2; inside: P2 }>(page, 'shop(0)'), goal = before(shop)
  await ride(page, 'motor', goal); await shot(page, 'motor-tiba')
  await page.keyboard.press('KeyE'); await page.waitForTimeout(300)
  // Jalan kaki ke bawah landaian, ke pintu, lalu ke dalam.
  await walk(page, [goal, shop.door, shop.inside])
  const arrived = await page.evaluate('__test.inShop(0)')
  console.log('sampai di dalam Tanjakan:', arrived)
  if (!arrived) process.exitCode = 1
  await page.waitForTimeout(500); await shot(page, 'tanjakan')
}

// --- Bab 3 sampai 8: satu pemain otomatis yang membaca langkah cerita ---

const windows = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].filter((d) => d.checkVisibility()).map((d) => d.getAttribute('aria-label')))
const hint = async (page: Page, text: RegExp) => page.getByText(text).isVisible()

/** Menjawab semua pertanyaan dengan benar. */
async function quiz(page: Page, name: string) {
  type K = { nomor: number; jawab: number | null; daftar: { benar: number }[] }
  await page.waitForTimeout(800); await shot(page, `${name}-kuis`)
  for (;;) {
    const k = await get<K | null>(page, 'kuis()')
    if (!k) return
    if (k.nomor >= k.daftar.length || k.jawab !== null) await page.keyboard.press('Enter')
    else await page.keyboard.press(`Digit${k.daftar[k.nomor].benar + 1}`)
    await page.waitForTimeout(400)
  }
}
async function arrange(page: Page, name: string) {
  type S = { soal: number; selesai: boolean; daftar: { urutan: number[][] }[] }
  await page.waitForTimeout(800); await shot(page, `${name}-susun`)
  for (;;) {
    const s = await get<S | null>(page, 'lab()')
    if (!s) return
    if (!s.selesai) for (const k of s.daftar[s.soal].urutan[0]) { await page.keyboard.press(`Digit${k + 1}`); await page.waitForTimeout(120) }
    await page.keyboard.press('Enter'); await page.waitForTimeout(200)
  }
}
/** Percakapan atau pesan sampai tertutup; tawaran mengulang mini-game ditolak. */
async function chat(page: Page, name: string, title: string, quick: boolean) {
  const box = page.getByRole('dialog', { name: title })
  if (!quick) { await page.waitForTimeout(500); await shot(page, name) }
  for (let i = 0; i < 60 && (await box.isVisible()); i++) {
    const first = box.getByRole('button', { name: /^1/ })
    await page.keyboard.press(!(await first.count()) ? 'KeyE' : /lagi/i.test(await first.innerText()) ? 'Digit2' : 'Digit1')
    await page.waitForTimeout(quick ? 30 : 150)
  }
}
async function leave(page: Page) {
  const { door } = await get<{ door: P2 }>(page, 'points()')
  await walk(page, [door], undefined, () => hint(page, /^E - Keluar/))
  await press(page, /^E - Keluar/)
  await page.waitForFunction('__test.room() === null && !__test.busy()', null, { timeout: 20_000 })
}
/** Ke `goal` lewat tombol: keluar ruangan dulu, dan naik motor bila jauh. */
async function go(page: Page, name: string, goal: P2, done: () => Promise<boolean>) {
  if (await get(page, 'room()')) await leave(page)
  const me = (await get<{ pos: P2 }>(page, 'player()')).pos, on = await get<boolean>(page, 'riding()'), shop = await get<{ door: P2; inside: P2 }>(page, 'shop(0)')
  const uphill = apart(goal, shop.door) < 1, stop = uphill ? before(shop) : goal
  if (on || apart(me, goal) > 60) {
    if (!on) {
      const park = (await bike(page)).pos
      await walk(page, [...(apart(me, park) > 15 ? route(me, park) : []), park], () => true, () => hint(page, /^E - Naik motor/))
      await press(page, /^E - Naik motor/); await page.waitForTimeout(300)
    }
    if (apart((await bike(page)).pos, stop) > 4) await ride(page, name, stop, done)
    if (await done()) return
    await page.waitForTimeout(400)
    if (await done()) return
    await press(page, /^E - Turun/); await page.waitForTimeout(300)
  }
  const from = (await get<{ pos: P2 }>(page, 'player()')).pos
  await walk(page, uphill ? [stop, shop.door, shop.inside] : [...(apart(from, goal) > 15 ? route(from, goal) : []), goal], () => true, done)
}
const SAVES: Record<number, object> = {
  3: {}, 4: { ukm: 'musik' }, 5: { ukm: 'musik' }, 6: { ukm: 'musik', lomba: 'menang' }, 7: { lomba: 'menang' }, 8: { lomba: 'menang', topik: 'tetap', argumen: 'semua', berkas: 'tepat' },
}
/** Memainkan cerita sampai potret bab `last`; `quick` memakai jalan pintas, bukan tombol arah. */
async function story(page: Page, last: number, quick = false, mission: string | null = null) {
  // Dengan `mission`, berhenti begitu misi itu selesai.
  let state = '', since = Date.now()
  for (;;) {
    // Potret menahan permainan sampai ditutup.
    await page.waitForFunction("!__test.busy() || [...document.querySelectorAll('img')].some((i) => i.alt.startsWith('Potret') && i.checkVisibility()) || [...document.querySelectorAll('button')].some((b) => b.textContent === 'E - Lewati')", null, { timeout: 40_000 })
    // Setelah kredit ceritanya tamat.
    if ((await get(page, 'mission()')) === null && !(await get(page, 'busy()'))) return
    // Yang tidak maju-maju dihentikan dengan keterangan, bukan ditunggu sampai batas waktu.
    const fresh = await page.evaluate('JSON.stringify([__test.mission(), __test.step(), __test.room(), __test.player().pos.map(Math.round), __test.kuis()?.nomor, __test.lab()?.soal, __test.panggung().fase])') as string + (await windows(page)).join()
    if (fresh !== state) { state = fresh; since = Date.now() }
    if (mission && (await get(page, 'mission()')) !== mission) return
    if (Date.now() - since > 20_000) throw new Error(`macet: ${state}`)
    const now = await step(page), open = await windows(page), semester = (await get<{ nilai: number[] }>(page, 'status()')).nilai.length, name = (await get<{ bab: number }>(page, 'saved()')).bab === 8 ? 'wisuda' : `bab${semester}`
    if (await page.getByRole('button', { name: 'E - Lewati' }).isVisible()) {
      // Putaran kenangan dan kredit ditonton sebentar, lalu dilewati.
      for (const i of [1, 2]) { await page.waitForTimeout(3500); await shot(page, `${name}-${now}${i}`) }
      await page.keyboard.press('KeyE'); await page.waitForTimeout(800)
      continue
    }
    if (await page.getByRole('img', { name: /^Potret/ }).isVisible()) {
      await page.waitForTimeout(700); await shot(page, `${name}-potret`)
      await page.keyboard.press('KeyE'); await page.waitForTimeout(600)
      if (semester >= last) return
      continue
    }
    const title = open.find((t) => t === 'Percakapan' || t === 'Pesan')
    if (title) { await chat(page, `${name}-${now}-${Date.now() % 1000}`, title, quick); continue }
    if (open.includes('Presentasi') || open.includes('Sidang')) { await quiz(page, name); continue }
    if (open.includes('Argumen TA')) { await arrange(page, name); continue }
    const moved = async () => (await step(page)) !== now
    if (now === 'pesan') {
      // HP bisa dibuka di atas motor yang berhenti.
      await press(page, /^E - Buka HP/); await page.waitForTimeout(300)
    } else if (now === 'ngobrol') {
      if (await get(page, 'riding()')) { await press(page, /^E - Turun/); await page.waitForTimeout(300) }
      const ready = /^E - (Ngobrol|Duduk)/
      if (!(await hint(page, ready))) {
        const goal = await get<P2>(page, 'goal()')
        if (quick) await get(page, 'toScene()')
        else if (await get(page, 'room()')) {
          const near = await get<P2 | null>(page, "where('ario')")
          if (near) await walk(page, [near], undefined, () => hint(page, ready))
        } else await go(page, name, goal, () => hint(page, ready))
        await page.waitForTimeout(300)
      }
      if (await hint(page, ready)) { await page.keyboard.press('KeyE'); await page.waitForTimeout(300) }
    } else if (now === 'pergi') {
      if (await hint(page, /^E - Masuk aula/)) { await page.keyboard.press('KeyE'); await page.waitForTimeout(400) }
      else if (quick) { if (await get(page, 'room()')) { await get(page, 'toExit()'); await press(page, /^E - Keluar/); await page.waitForTimeout(300); await idle(page) } await get(page, 'toGoal()'); await page.waitForTimeout(300) }
      else await go(page, name, await get<P2>(page, 'goal()'), async () => (await moved()) || hint(page, /^E - Masuk aula/))
    } else if (now === 'main') {
      if ((await get<{ fase: string | null }>(page, 'panggung()')).fase === 'jalan') {
        if (quick) await get(page, 'toRector()')
        // Dari kursi depan ke tangga barat, naik, lalu ke tengah panggung.
        else await walk(page, [[0, -6.9], [-7.5, -6.9], [-7.5, -9.6], [-7.5, -11.3], [-1, -11.3]], undefined, () => hint(page, /^E - Terima ijazah/))
        await press(page, /^E - Terima ijazah/); await page.waitForTimeout(1500); await shot(page, `${name}-panggung`)
        continue
      }
      const target = (await get<{ tujuan: P2 | null } | null>(page, 'antar()'))?.tujuan
      if (!target) { await page.waitForTimeout(200); continue }
      if (quick) { await get(page, 'toDrop()'); await page.waitForTimeout(300); continue }
      const left = JSON.stringify(target)
      await go(page, name, target, async () => JSON.stringify((await get<{ tujuan: P2 | null } | null>(page, 'antar()'))?.tujuan) !== left)
    } else await page.waitForTimeout(200)
  }
}
/** Satu bab sampai potretnya; `misi` membatasinya ke satu misi. */
const chapter = (n: number, misi?: number) => async () => {
  const page = await open(`bab${n}`, { ...ROAM, nama: 'Budi', bab: n - 1, misi: misi ?? 0, status: { nilai: Array(n - 1).fill(3.4), energi: 90, uang: 1500, relasi: 60 }, pilihan: SAVES[n] }), began = Date.now()
  await idle(page)
  await story(page, n, false, misi === 0 ? await get<string>(page, 'mission()') : null)
  console.log(`bab ${n}${misi === undefined ? '' : ` misi ${misi + 1}`} selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik; status`, JSON.stringify(await get(page, 'status()')))
}

/** Hari wisuda dari kamar kos sampai kredit, hanya dengan tombol. */
async function wisuda() {
  const page = await open('wisuda', { ...ROAM, nama: 'Budi', bab: 8, status: { nilai: [3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.6], energi: 90, uang: 1500, relasi: 60 }, pilihan: { ...SAVES[8], sidang: 'lulus' } }), began = Date.now()
  await idle(page)
  await story(page, 99)
  await page.waitForTimeout(800); await shot(page, 'tamat')
  console.log(`wisuda selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik; julukan`, (await get<{ pilihan: { julukan?: string } }>(page, 'saved()')).pilihan.julukan)
}

/** Dari simpanan tamat bab 2 sampai kredit tanpa memuat ulang, dengan jalan pintas. Potret lama harus utuh. */
async function sambung() {
  const page = await open('sambung', { ...ROAM, nama: 'Budi', bab: 2, status: { nilai: [3.4, 3.4], energi: 90, uang: 1500, relasi: 60 } }, { 0: 'data:image/jpeg;base64,AAAA', 1: 'data:image/jpeg;base64,BBBB' }), began = Date.now()
  await story(page, 99, true)
  const album = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('potret') ?? '{}') as Record<string, string>).map(([k, v]) => [k, v.length] as const))
  const old = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('potret')!); return a[0]?.endsWith('AAAA') && a[1]?.endsWith('BBBB') })
  console.log(`sambung selesai dalam ${((Date.now() - began) / 1000).toFixed(0)} detik; potret`, JSON.stringify(album), 'potret lama utuh:', old)
  const end = await get<{ bab: number; pilihan: Record<string, string>; status: { nilai: number[]; relasi: number } }>(page, 'saved()'), ipk = end.status.nilai.reduce((a, b) => a + b, 0) / end.status.nilai.length
  const fits = ipk >= 3.505 ? 'Cumlaude' : end.pilihan.lomba === 'menang' ? 'Founder' : null
  console.log('julukan', end.pilihan.julukan, 'IPK', ipk.toFixed(2), 'lomba', end.pilihan.lomba, 'bab', end.bab)
  if (album.length !== 9 || !old || end.bab !== 9 || (fits && end.pilihan.julukan !== fits)) { console.log('sambung TIDAK SESUAI'); process.exitCode = 1 }
}

const flows = { bab1, bab2, motor: riding, bab3: chapter(3), bab4: chapter(4), bab5: chapter(5), bab6: chapter(6, 0), bab6b: chapter(6, 1), bab7: chapter(7), bab8: chapter(8), wisuda, sambung }
if (!chosen.length || chosen.length > 3 || chosen.some((c) => !(c in flows))) { console.log('Pilih satu sampai tiga alur:', Object.keys(flows).join(' ')); process.exit(1) }
// Bot yang tersangkut tidak boleh berjalan selamanya.
const minutes = chosen.some((f) => f === 'sambung' || f === 'bab6') ? 8 : 5
setTimeout(() => { console.log(`GAGAL: melewati ${minutes} menit`); process.exit(1) }, minutes * 60_000).unref()
await Promise.all(Object.entries(flows).filter(([name]) => chosen.includes(name)).map(([name, run]) =>
  run().catch(async (e) => {
    console.log(name, 'GAGAL:', (e as Error).message.split('\n').slice(0, 4).join(' '))
    for (const [i, page] of browser.contexts().flatMap((c) => c.pages()).entries()) {
      await shot(page, `gagal-${name}-${i}`)
      console.log(await page.evaluate('JSON.stringify([__test.mission(), __test.step(), __test.player(), __test.goal(), __test.where("ario"), __test.busy()])'))
    }
    process.exitCode = 1
  })))
await browser.close()
