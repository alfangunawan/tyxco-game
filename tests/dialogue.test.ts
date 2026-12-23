import { ario, arioLagi } from '../src/story/ario.ts'
import { Dialogue, validate, type Script } from '../src/story/dialogue.ts'
import type { Effect } from '../src/story/status.ts'

test('naskah Ario utuh: tidak ada tujuan hilang atau baris tak terjangkau', () => {
  expect(validate(ario, 'mulai')).toEqual([])
  expect(validate(arioLagi, 'mulai')).toEqual([])
})
test('naskah rusak dilaporkan', () => {
  const s: Script = { a: { who: 'x', text: '', next: 'hilang' }, b: { who: 'x', text: '' } }
  expect(validate(s, 'a')).toHaveLength(2)
  expect(validate(s, 'z').length).toBeGreaterThan(0)
})
test('nama pemain masuk ke teks dan pilihan bercabang', () => {
  const d = new Dialogue({ a: { who: 'Ario', text: 'Halo {nama}', choices: [{ text: 'x', next: 'b' }] }, b: { who: 'Ario', text: 'ok' } }, 'a', { nama: 'Alfan' })
  expect(d.current!.text).toBe('Halo Alfan')
  d.advance(); expect(d.current!.text).toBe('Halo Alfan') // harus memilih dulu
  d.choose(5); expect(d.current!.text).toBe('Halo Alfan')
  d.choose(0); expect(d.current!.text).toBe('ok')
  d.advance(); expect(d.current).toBeNull()
})
test('nama dengan tanda khusus tampil apa adanya', () => {
  const d = new Dialogue({ a: { who: '{nama}', text: '{nama} dan {nama}' } }, 'a', { nama: '$& <b>' })
  expect(d.current).toMatchObject({ who: '$& <b>', text: '$& <b> dan $& <b>' })
})
test('naskah Ario selesai lewat pilihan mana pun, tanpa menyebut Tyxco', () => {
  for (const pick of [0, 1]) {
    const d = new Dialogue(ario, 'mulai', { nama: 'Alfan' })
    for (let i = 0; d.current && i < 50; i++) {
      expect(d.current.text).not.toMatch(/tyxco/i)
      if (d.current.choices) d.choose(pick)
      else d.advance()
    }
    expect(d.current).toBeNull()
  }
})
test('baris bersyarat dilewati, akibat pilihan dikirim sekali', () => {
  const script: Script = {
    mulai: { who: 'Ario', text: 'Akrab.', when: { relasi: 50 }, next: 'tanya' },
    tanya: { who: 'Ario', text: 'Ikut?', choices: [{ text: 'Ikut', next: 'ingat', effect: { relasi: 5 }, remember: ['ikut', 'ya'] }] },
    ingat: { who: 'Ario', text: 'Sip, ikut.', when: { key: 'ikut', is: 'ya' }, next: 'akhir' },
    akhir: { who: 'Ario', text: 'Dah.' },
  }
  expect(validate(script, 'mulai')).toEqual([])
  const got: Effect[] = [], kept: string[][] = [], memory = {}
  const d = new Dialogue(script, 'mulai', { nama: 'Budi' }, { relasi: 20, memory })
  d.onEffect = (e) => got.push(e)
  d.onRemember = (...kv) => kept.push(kv)
  expect(d.current?.text).toBe('Ikut?')
  d.choose(0); d.choose(0)
  expect(d.current?.text).toBe('Sip, ikut.')
  expect(got).toEqual([{ relasi: 5 }])
  expect(kept).toEqual([['ikut', 'ya']])
  expect(memory).toEqual({})
  expect(new Dialogue(script, 'mulai', { nama: 'Budi' }, { relasi: 50, memory }).current?.text).toBe('Akrab.')
})
test('baris bersyarat tanpa lanjutan dilaporkan', () => {
  expect(validate({ mulai: { who: 'x', text: '', when: { relasi: 1 } } }, 'mulai')).toHaveLength(1)
})
