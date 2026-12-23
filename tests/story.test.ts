import { fresh } from '../src/story/save.ts'
import { Story, type Chapter, type Step } from '../src/story/story.ts'

const go = { kind: 'pergi', to: 'danau', text: 'Ke danau' } as const
const CHAPTERS: Chapter[] = [
  { title: 'Satu', semester: 1, start: { semester: 3 }, missions: [{ name: 'a', at: 'danau', time: 'siang', steps: [go, go] }, { name: 'b', at: 'danau', time: 'siang', steps: [go, go], effect: { nilai: 0.5 } }] },
  { title: 'Dua', semester: 2, start: { semester: 2, uang: 100 }, missions: [{ name: 'c', at: 'danau', time: 'siang', steps: [go] }] },
]

test('muat ulang di tengah misi mengulang misi itu tanpa menggandakan status', () => {
  const a = new Story(CHAPTERS, fresh('Budi'))
  a.finish(); a.finish({ relasi: 10 })
  const saved = a.toSave()
  expect(saved).toMatchObject({ bab: 0, misi: 1, status: { relasi: 30 } })
  a.remember('ikut', 'ya')
  a.finish({ relasi: 10 })
  expect(a.status.relasi).toBe(40)
  expect(a.toSave()).toEqual(saved)
  const again = new Story(CHAPTERS, structuredClone(saved))
  expect(again.status).toEqual(saved.status)
  expect(again.memory).toEqual({})
})
test('uang saku dan semester baru hanya masuk sekali walau dimuat ulang di awal bab', () => {
  const a = new Story(CHAPTERS, fresh('Budi'))
  for (let i = 0; i < 4; i++) a.finish()
  expect(a.chapter!.title).toBe('Dua')
  expect(a.status).toMatchObject({ uang: 600, nilai: [3.5, 2] })
  let b = new Story(CHAPTERS, a.toSave())
  b = new Story(CHAPTERS, b.toSave())
  expect(b.status).toEqual(a.status)
})
test('sesudah bab terakhir tidak ada langkah, dan perubahan langsung ikut tersimpan', () => {
  const a = new Story(CHAPTERS, fresh('Budi'))
  let missions = 0
  a.onMission = () => { missions++ }
  for (let i = 0; i < 9; i++) a.finish()
  expect(missions).toBe(3)
  expect(a).toMatchObject({ step: null, chapter: null, objective: '' })
  a.apply({ uang: -50 })
  expect(a.toSave()).toMatchObject({ bab: 2, misi: 0, status: { uang: 550 } })
  expect(new Story(CHAPTERS, a.toSave()).step).toBeNull()
})
test('adegan berikutnya di misi ini diketahui lebih dulu', () => {
  const talk: Step = { kind: 'ngobrol', who: 'ario', at: 'danau', with: [], text: 'x', script: {} }
  const a = new Story([{ title: 'x', semester: 1, missions: [{ name: 'a', at: 'danau', time: 'siang', steps: [go, talk, go] }] }], fresh('Budi'))
  expect(a.scene).toBe(talk)
  a.finish(); a.finish()
  expect(a.scene).toBeNull()
})
test('semester yang selesai dihitung untuk IPK', () => {
  const a = new Story(CHAPTERS, fresh('Budi'))
  expect(a.semesters).toBe(0)
  for (let i = 0; i < 4; i++) a.finish()
  expect(a.semesters).toBe(1)
})
