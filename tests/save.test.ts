import { addPhoto, erase, fresh, load, photos, store } from '../src/story/save.ts'
import { BAB1 } from '../src/story/bab1.ts'
import { BAB2 } from '../src/story/bab2.ts'
import { Story, type Chapter } from '../src/story/story.ts'
import { memoryStorage, throwingStorage } from './memory.ts'

const SHAPE = [{ missions: [1, 2] }, { missions: [1, 2] }]

test('simpan lalu muat mengembalikan isi yang sama', () => {
  const s = memoryStorage(), save = { ...fresh('Budi'), bab: 1, misi: 1, pilihan: { ketua: 'ya' } }
  expect(load(s, SHAPE)).toBeNull()
  expect(store(save, s)).toBe(true)
  expect(load(s, SHAPE)).toEqual(save)
})
const base = fresh('Budi')
test.each([
  '{', 'null', '[]', '{"versi":0}', JSON.stringify({ ...base, versi: 2 }), JSON.stringify({ ...base, bab: -3 }), JSON.stringify({ ...base, bab: 0.5 }),
  JSON.stringify({ ...base, misi: 99 }), JSON.stringify({ ...base, nama: 5 }), JSON.stringify({ ...base, pilihan: { a: 1 } }),
  JSON.stringify({ ...base, status: { ...base.status, energi: null } }), JSON.stringify({ ...base, status: { ...base.status, nilai: ['4'] } }),
])('simpanan %s dilaporkan rusak', (text) => {
  expect(load(memoryStorage({ simpanan: text }), SHAPE)).toBe('rusak')
})
test('penyimpanan yang menolak tidak melempar galat', () => {
  const s = throwingStorage()
  expect(store(base, s)).toBe(false)
  expect(addPhoto(1, 'data:,', s)).toBe(false)
  expect(load(s, SHAPE)).toBeNull()
  expect(photos(s)).toEqual({})
  expect(() => erase(s)).not.toThrow()
})
test('potret per bab, dan hapus progres membuang semuanya kecuali setelan', () => {
  const s = memoryStorage({ grafis: 'rendah' })
  store(base, s)
  expect(addPhoto(1, 'data:a', s)).toBe(true)
  expect(addPhoto(1, 'data:b', s)).toBe(true)
  expect(addPhoto(2, 'data:c', s)).toBe(true)
  expect(photos(s)).toEqual({ 1: 'data:b', 2: 'data:c' })
  erase(s)
  expect(load(s, SHAPE)).toBeNull()
  expect(photos(s)).toEqual({})
  expect(s.getItem('grafis')).toBe('rendah')
})
test('simpanan tahap 3 yang tamat berlanjut ke bab berikutnya', () => {
  const TIGA: Chapter = { title: 'Tiga', semester: 3, start: { semester: 3.2, uang: 500 }, missions: [{ name: 'a', at: 'kamar', time: 'siang', steps: [{ kind: 'pergi', to: 'kos', text: 'x' }] }] }
  const lama = { versi: 1, nama: 'Budi', bab: 2, misi: 0, status: { nilai: [3.4, 3.95], energi: 60, uang: 985, relasi: 53 }, pilihan: { kuis: 'makan' } }
  const all = [BAB1, BAB2, TIGA], saved = load(memoryStorage({ simpanan: JSON.stringify(lama) }), all)
  expect(saved).toEqual(lama)
  expect(new Story(all, saved as typeof base)).toMatchObject({ chapter: TIGA, status: { uang: 1485, nilai: [3.4, 3.95, 3.2] }, memory: { kuis: 'makan' } })
})
