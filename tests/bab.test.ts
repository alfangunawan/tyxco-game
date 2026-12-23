import { BAB1, tertinggal } from '../src/story/bab1.ts'
import { BAB2 } from '../src/story/bab2.ts'
import { BAB3 } from '../src/story/bab3.ts'
import { BAB4 } from '../src/story/bab4.ts'
import { BAB5 } from '../src/story/bab5.ts'
import { BAB6 } from '../src/story/bab6.ts'
import { BAB7 } from '../src/story/bab7.ts'
import { BAB8 } from '../src/story/bab8.ts'
import { MAKAN, menu } from '../src/story/makan.ts'
import { validate } from '../src/story/dialogue.ts'
import { CHAPTERS } from '../src/story/chapters.ts'
import { fresh } from '../src/story/save.ts'
import { Story } from '../src/story/story.ts'
import { eat, ipk, START } from '../src/story/status.ts'
import { playAll, scripts } from './playthrough.ts'

test.each(CHAPTERS.map((c) => [c.title, c] as const))('naskah bab %s sah, ringkas, dan tidak menyebut nama Alfan', (_, chapter) => {
  for (const s of scripts(chapter)) {
    expect(validate(s, 'mulai')).toEqual([])
    expect(Object.keys(s).length).toBeLessThanOrEqual(12)
    expect(JSON.stringify(s)).not.toContain('Alfan')
  }
})
test('pilihan setelah tertinggal sah', () => expect(validate(tertinggal, 'mulai')).toEqual([]))
test('semua kombinasi pilihan bab 1 mencapai akhir bab', () => {
  const ends = playAll([BAB1])
  expect(ends.length).toBeGreaterThanOrEqual(8)
  expect(ends.every((r) => r.step === null)).toBe(true)
  for (const { status } of ends) {
    expect(status.nilai).toHaveLength(1)
    expect(ipk(status)).toBeGreaterThanOrEqual(3.2)
    expect(status.relasi).toBeGreaterThan(20)
  }
})
test('nama Tyxco belum disebut di bab 1', () => expect(JSON.stringify(BAB1)).not.toMatch(/tyxco/i))

test('semua kombinasi pilihan dan hasil mini-game mencapai akhir bab 2', () => {
  const all = playAll([BAB1, BAB2])
  expect(all.length).toBeGreaterThanOrEqual(16)
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(2)
    expect(r.status.nilai[1]).toBeGreaterThanOrEqual(3)
    expect(r.status.uang).toBe(1000)
  }
  expect(Math.max(...all.map((r) => r.status.nilai[1]))).toBeCloseTo(3.95)
})
test('setiap kombinasi bab 1-3 mencapai akhir dengan tiga nilai', () => {
  const all = playAll([BAB1, BAB2, BAB3])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(3)
    expect(r.status.uang).toBe(1500)
  }
  const last = all.map((r) => r.status.nilai[2])
  expect(Math.min(...last)).toBeCloseTo(3.2)
  expect(Math.max(...last)).toBeCloseTo(3.5)
  expect(new Set(all.map((r) => r.memory.ukm))).toEqual(new Set(['musik', 'desain']))
})
test('bab 4 bercabang: tiap jalan punya rapatnya sendiri, dan keduanya sampai akhir', () => {
  const all = playAll([BAB1, BAB2, BAB3, BAB4])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(4)
    expect(['aslab', 'panitia']).toContain(r.memory.jalan)
    expect(['tepat', 'telat']).toContain(r.memory.kelas)
  }
  expect(new Set(all.map((r) => `${r.memory.jalan} ${r.memory.kelas}`)).size).toBe(4)
  const last = all.map((r) => r.status.nilai[3])
  expect(Math.min(...last)).toBeCloseTo(3.1)
  expect(Math.max(...last)).toBeCloseTo(3.6)
  const tempat = (jalan: string) => new Story([BAB4], { ...fresh('Budi'), misi: 1, pilihan: { jalan } })
  expect(tempat('aslab').place).toBe('tult')
  expect(tempat('panitia').place).toBe('sc')
  expect(tempat('panitia').scene?.who).toBe('ario')
})
test('bab 5: menang atau kalah, begadang memberi bantuan, dan semuanya sampai akhir', () => {
  const all = playAll([BAB1, BAB2, BAB3, BAB4, BAB5])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(5)
    expect(['desain', 'data']).toContain(r.memory.bantuan)
  }
  expect(new Set(all.map((r) => r.memory.lomba))).toEqual(new Set(['menang', 'kalah']))
  const last = all.map((r) => r.status.nilai[4])
  expect(Math.min(...last)).toBeCloseTo(3.2)
  expect(Math.max(...last)).toBeCloseTo(3.7)
})
test('bab 6: berkas dan reuni punya dua akhir masing-masing, dan semuanya sampai akhir', () => {
  const all = playAll([BAB1, BAB2, BAB3, BAB4, BAB5, BAB6])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(6)
  }
  expect(new Set(all.map((r) => `${r.memory.berkas} ${r.memory.reuni}`))).toEqual(new Set(['tepat awal', 'tepat belakangan', 'telat awal', 'telat belakangan']))
  const last = all.map((r) => r.status.nilai[5])
  expect(Math.min(...last)).toBeCloseTo(3.3)
  expect(Math.max(...last)).toBeCloseTo(3.7)
  const reuni = (kapan: string) => new Story([BAB6], { ...fresh('Budi'), misi: 1, pilihan: { reuni: kapan } }).place
  expect([reuni('awal'), reuni('belakangan')]).toEqual(['sc', 'kos'])
})
test('sebelum reuni, makan hanya ditemani Danis atau sendirian', () => {
  for (const shop of ['warteg', 'tanjakan'] as const) expect(menu(6, shop).with.filter((id) => id !== 'danis')).toEqual([])
  const [magang, reuni] = BAB6.missions
  expect(magang.steps.flatMap((s) => (s.kind === 'ngobrol' ? [s.who, ...s.with] : []))).toEqual(['surya'])
  expect(reuni.steps.find((s) => s.kind === 'ngobrol')).toMatchObject({ at: 'tanjakan', with: expect.arrayContaining(['ario', 'danis', 'zharif', 'alifio']) })
})
test('bab 7: topik dan argumen diingat, danau malam bisa dibuka langsung, dan semuanya sampai akhir', () => {
  const all = playAll([BAB1, BAB2, BAB3, BAB4, BAB5, BAB6, BAB7])
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(7)
  }
  expect(new Set(all.map((r) => `${r.memory.topik} ${r.memory.argumen}`)).size).toBe(6)
  const last = all.map((r) => r.status.nilai[6])
  expect(Math.min(...last)).toBeCloseTo(3.1)
  expect(Math.max(...last)).toBeCloseTo(3.7)
  const malam = new Story([BAB7], { ...fresh('Budi'), misi: 1 })
  expect([malam.mission!.name, malam.place, malam.mission!.time]).toEqual(['Danau malam', 'bangku', 'malam'])
  // Berdua saja dengan Fadhlan, jadi Fadhlan tidak sekaligus makan di warung.
  expect(malam.people).toEqual(['fadhlan'])
  for (const shop of ['warteg', 'tanjakan'] as const) {
    const { with: teman, script } = menu(7, shop)
    expect([...teman, ...Object.values(script).map((l) => l.who.toLowerCase())]).not.toContain('fadhlan')
  }
})
test('setiap kombinasi pilihan selama delapan semester mencapai akhir', () => {
  const all = playAll(CHAPTERS)
  for (const r of all) {
    expect(r.step).toBeNull()
    expect(r.status.nilai).toHaveLength(8)
    expect(['lulus', 'revisi']).toContain(r.memory.sidang)
  }
  const last = all.map((r) => r.status.nilai[7])
  expect(Math.min(...last)).toBeCloseTo(3.2)
  expect(Math.max(...last)).toBeCloseTo(3.9)
  const semua = all.map((r) => ipk(r.status)!)
  expect(Math.max(...semua)).toBeGreaterThanOrEqual(3.51)
  expect(Math.min(...semua)).toBeLessThan(3.51)
}, 10_000)
test('bab 8: di ruang sidang hanya ada penguji, dan kelima teman menunggu di luar', () => {
  const orang = BAB8.missions[1].steps.flatMap((s) => (s.kind === 'ngobrol' ? [{ at: s.at, who: [s.who, ...s.with].sort() }] : []))
  expect(orang).toEqual([
    { at: 'sidang', who: ['hendra', 'ratna', 'surya'] }, { at: 'sidang', who: ['hendra', 'ratna', 'surya'] },
    { at: 'tult', who: ['alifio', 'ario', 'danis', 'fadhlan', 'zharif'] },
  ])
})
test('Tyxco dipakai sebagai nama, dan artinya tidak dijelaskan', () => {
  const text = JSON.stringify(BAB2)
  expect(text).toContain("Artinya nggak usah dijelasin ke orang luar.")
  expect(text).not.toMatch(/pribumi|cina|china|tionghoa/i)
})
test('uang kosong tetap bisa makan', () => expect(eat({ ...START, uang: 0 }, true)).toMatchObject({ uang: 0, energi: 100, relasi: 25 }))
test('makan membayar 15 ribu, dan berkali-kali tidak menumpuk relasi', () => {
  const s = { ...START, energi: 30 }
  expect(eat(s, true)).toMatchObject({ uang: 485, energi: 70, relasi: 25 })
  expect(eat(s, false).relasi).toBe(s.relasi)
  expect(eat({ ...s, uang: 10 }, false).uang).toBe(10)
})
test('naskah makan sah di setiap bab, di kedua warung, juga saat dompet kosong', () => {
  for (const both of Object.values(MAKAN)) for (const { script } of Object.values(both)) {
    expect(validate(script, 'mulai')).toEqual([])
    expect(Object.keys(script).length).toBeLessThanOrEqual(12)
    expect(JSON.stringify(script)).not.toContain('Alfan')
  }
  // Setelah bab terakhir, naskah bab terakhir tetap dipakai.
  expect(menu(99, 'warteg')).toBe(MAKAN[Math.max(...Object.keys(MAKAN).map(Number))].warteg)
  expect(menu(1, 'tanjakan')).toBe(MAKAN[1].tanjakan)
})
test('rombongan yang berangkat dari sebuah obrolan hanya berisi orang yang ikut obrolan itu', () => {
  for (const { missions } of CHAPTERS) for (const { steps } of missions) steps.forEach((s, i) => {
    if (s.kind !== 'pergi' || !s.ride) return
    const fits = (o: (typeof steps)[number]) => !o.when || !s.when || JSON.stringify(o.when) === JSON.stringify(s.when)
    const before = steps.slice(0, i).filter(fits).at(-1), next = steps.slice(i + 1).filter(fits).find((o) => o.kind === 'ngobrol')
    if (before?.kind !== 'ngobrol' || next?.kind !== 'ngobrol') return
    expect([before.who, ...before.with]).toEqual(expect.arrayContaining([next.who, ...next.with]))
  })
})
