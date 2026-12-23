import * as THREE from 'three'
import { createToss, kenangan, kredit } from '../src/play/ending.ts'
import { CHAPTERS } from '../src/story/chapters.ts'
import { FRIENDS } from '../src/story/story.ts'
import { WISUDA } from '../src/story/wisuda.ts'

const JPEG = 'data:image/jpeg;base64,/9j/4AAQ'

test('potret hilang atau rusak dilewati, urutannya tetap', () => {
  const album = { 8: JPEG, 0: JPEG, 2: 'rusak', 3: 'data:text/html,x', 4: null, 7: JPEG, 12: JPEG } as unknown as Record<number, string>
  expect(kenangan(album, CHAPTERS).map((s) => s.judul)).toEqual([CHAPTERS[0].title, CHAPTERS[7].title, WISUDA.title])
})
test('album kosong tetap selesai', () => { expect(kenangan({}, CHAPTERS)).toEqual([]) })

test('kredit menyebut keenam anggota Tyxco, julukan pemain, dan semua sumbernya', () => {
  const all = kredit('Budi', 'Founder').flatMap((b) => [b.judul, ...b.isi]).join('\n')
  for (const text of ['Tyxco', 'Budi', 'Founder', 'Ario', 'Danis', 'Zharif', 'Alifio', 'Fadhlan', '© OpenStreetMap contributors', 'Rocketbox', 'Poly Haven', 'BigSoundBank', 'OpenGameArt', 'Google']) expect(all).toContain(text)
  expect(kredit('Budi', 'Founder').at(-1)!.isi.at(-1)).toBe('Terima kasih sudah kuliah bareng.')
  expect(FRIENDS).toHaveLength(5)
  // Simpanan lama tanpa julukan tidak menampilkan kata kosong.
  expect(JSON.stringify(kredit('Budi'))).not.toContain('undefined')
})

test('topi terbang bersamaan, dipotret saat hampir berhenti di puncak, lalu kembali persis ke kepala', () => {
  const world = new THREE.Scene(), heads = Array.from({ length: 6 }, (_, i) => {
    const head = new THREE.Bone(), cap = new THREE.Group()
    head.position.set(i * 0.68, 1.7, 2)
    head.scale.setScalar(0.01)
    cap.matrixAutoUpdate = false
    cap.matrix.makeScale(100, 100, 100)
    head.add(cap)
    world.add(head)
    return { head, cap }
  })
  world.updateMatrixWorld(true)
  const before = heads.map(({ cap }) => cap.matrixWorld.clone()), y = () => heads.map(({ cap }) => cap.getWorldPosition(new THREE.Vector3()).y)
  const toss = createToss(world, heads.map((h) => h.cap))
  expect(y().every((v) => Math.abs(v - 1.7) < 1e-6)).toBe(true)
  let last = y(), frames = 0
  while (!toss.peaked && frames++ < 300) { last = y(); toss.update(1 / 60) }
  const now = y()
  expect(frames).toBeLessThan(90)
  for (const [i, v] of now.entries()) {
    expect(v).toBeGreaterThan(2.6)
    expect(v).toBeLessThan(4)
    expect(Math.abs(v - last[i]) * 60).toBeLessThan(1.2)
  }
  // Tidak saling menempel, dan tidak ada yang diam lurus seperti papan.
  expect(new Set(now.map((v) => v.toFixed(2))).size).toBeGreaterThan(3)
  toss.stop()
  world.updateMatrixWorld(true)
  heads.forEach(({ head, cap }, i) => {
    expect(cap.parent).toBe(head)
    expect(cap.matrixAutoUpdate).toBe(false)
    cap.matrixWorld.elements.forEach((e, k) => expect(e).toBeCloseTo(before[i].elements[k], 9))
  })
})
