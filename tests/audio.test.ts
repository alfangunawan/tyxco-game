import { langkah, latar, mesin, permukaan, type Keadaan } from '../src/audio/ambience.ts'
import { savedVolume, saveVolume, VOLUME } from '../src/core/volume.ts'
import { browserStorage } from '../src/core/storage.ts'
import { MAX_SPEED } from '../src/player/riding.ts'

const k = (x: Partial<Keadaan>): Keadaan => ({ time: 'siang', room: null, shop: 999, crowd: 0, applause: 0, ...x })

test('malam jangkrik tanpa burung, siang burung tanpa jangkrik', () => {
  expect(latar(k({ time: 'malam' }))).toMatchObject({ burung: 0 })
  expect(latar(k({ time: 'malam' })).jangkrik).toBeGreaterThan(0)
  expect(latar(k({}))).toMatchObject({ jangkrik: 0, hujan: 0 })
  expect(latar(k({})).burung).toBeGreaterThan(0)
  expect(latar(k({ time: 'hujan' })).burung).toBe(0)
})
test('hujan di dalam ruangan paling keras sepertiga dari di luar', () => {
  const out = latar(k({ time: 'hujan' })).hujan, inside = latar(k({ time: 'hujan', room: 'kelas' })).hujan
  expect(inside).toBeGreaterThan(0)
  expect(inside).toBeLessThanOrEqual(out / 3)
})
test('suara warung mengecil menurut jarak dan habis di 25 m', () => {
  const at = (shop: number) => latar(k({ shop })).warung
  expect(at(0)).toBeGreaterThan(at(8))
  expect(at(8)).toBeGreaterThan(at(20))
  expect(at(25)).toBe(0)
  expect(latar(k({ shop: 0, room: 'kos' })).warung).toBe(0)
  // Di aula hanya terdengar hadirinnya.
  expect(latar(k({ time: 'siang', shop: 0, room: 'aula', crowd: 0.3 }))).toEqual({ burung: 0, jangkrik: 0, hujan: 0, warung: 0, ramai: 0.3, tepuk: 0 })
})
test('semua kerasnya antara 0 dan 1', () => {
  for (const time of ['siang', 'sore', 'malam', 'hujan'] as const) for (const room of [null, 'kos'] as const) for (const shop of [0, 5, 100]) for (const n of [0, 1, 7]) {
    for (const v of Object.values(latar({ time, room, shop, crowd: n, applause: n }))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
  }
})
test('langkah mengikuti jarak, dan diam tidak berbunyi', () => {
  expect(langkah(0, false)).toBe(0)
  expect(langkah(0, true)).toBe(0)
  expect(langkah(7.5, false)).toBe(10)
  expect(langkah(7.5, true)).toBeLessThan(langkah(7.5, false))
})
test('permukaan: jalan, warung, dan ruangan keras; selain itu rumput', () => {
  expect(permukaan({ room: true, paved: false })).toBe('keras')
  expect(permukaan({ room: false, paved: true })).toBe('keras')
  expect(permukaan({ room: false, paved: false })).toBe('rumput')
})
test('nada mesin naik terus sampai laju tertinggi, juga saat mundur', () => {
  let before = -1
  for (let v = 0; v <= MAX_SPEED; v += 0.5) { const { laju } = mesin(v); expect(laju).toBeGreaterThan(before); before = laju }
  expect(mesin(-3)).toEqual(mesin(3))
  expect(mesin(0).keras).toBeGreaterThan(0)
  expect(mesin(MAX_SPEED).keras).toBeLessThanOrEqual(1)
})
test('volume tersimpan, dan isi yang rusak kembali ke bawaan', () => {
  expect(savedVolume()).toEqual(VOLUME)
  saveVolume({ musik: 0, suara: 20, efek: 100 })
  expect(savedVolume()).toEqual({ musik: 0, suara: 20, efek: 100 })
  for (const bad of ['{', '3', 'null', '{"musik":"keras","suara":-5,"efek":300}']) {
    browserStorage().setItem('suara', bad)
    expect(savedVolume()).toEqual(VOLUME)
  }
  browserStorage().setItem('suara', '{"musik":10}')
  expect(savedVolume()).toEqual({ ...VOLUME, musik: 10 })
})
