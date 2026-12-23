import * as THREE from 'three'
import { FRIENDS, type Chapter } from '../story/story.ts'
import type { Bagian, Slide } from '../ui/ending.ts'

/** Potret yang bisa ditampilkan, menurut urutan bab. Yang hilang atau rusak dilewati. */
export const kenangan = (album: Record<number, string>, chapters: Chapter[]): Slide[] =>
  chapters.flatMap(({ title }, i) => (typeof album[i] === 'string' && album[i].startsWith('data:image/jpeg') ? [{ gambar: album[i], judul: title }] : []))

const besar = (id: string) => id[0].toUpperCase() + id.slice(1)
export const kredit = (nama: string, julukan?: string): Bagian[] => [
  { judul: 'Tyxco', isi: [julukan ? `${nama}, ${julukan}` : nama, ...FRIENDS.map(besar)] },
  { judul: 'Peta', isi: ['© OpenStreetMap contributors', 'ODbL 1.0'] },
  { judul: 'Orang dan geraknya', isi: ['Microsoft Rocketbox'] },
  { judul: 'Tekstur, langit, dan benda', isi: ['Poly Haven'] },
  { judul: 'Suara sekitar', isi: ['BigSoundBank', 'OpenGameArt', 'Kenney'] },
  { judul: 'Suara tokoh dan musik', isi: ['Dibuat dengan Google Gemini TTS dan Lyria', 'Bukan rekaman orang'] },
  { judul: 'Dibuat dengan', isi: ['Three.js', 'N8AO', 'EZ-Tree'] },
  { judul: '', isi: ['Ceritanya fiksi. Tempatnya asli.', 'Terima kasih sudah kuliah bareng.'] },
]

const GRAVITY = 9.8
/** Kecepatan awal tiap topi (m/s) dan putarannya; dilempar sedikit bergantian supaya semuanya di puncak bersamaan. */
const THROWS = [[5.1, 0.2, 2.2], [5.6, -0.3, -2.6], [4.8, 0.15, 3.1], [5.9, -0.1, -1.9], [5.3, 0.3, 2.8], [5.0, -0.2, -2.3]]
const PEAK = Math.max(...THROWS.map(([up]) => up)) / GRAVITY

/** Melempar topi dari kepala pemakainya. Topi aslinya yang terbang, dan kembali terpasang saat `stop`. */
export function createToss(world: THREE.Object3D, caps: THREE.Object3D[]) {
  const flying = caps.map((cap, i) => {
    const head = cap.parent!, worn = cap.matrix.clone(), [up, side, spin] = THROWS[i % THROWS.length]
    cap.updateWorldMatrix(true, false)
    cap.matrixWorld.decompose(cap.position, cap.quaternion, cap.scale)
    // Titik asal topi ada di kaki pemakainya, jadi putarannya dipusatkan ke topinya sendiri.
    const box = new THREE.Box3().setFromObject(cap), center = box.isEmpty() ? cap.position.clone() : box.getCenter(new THREE.Vector3())
    world.add(cap)
    cap.matrixAutoUpdate = true
    return { cap, head, worn, up, side, spin, wait: PEAK - up / GRAVITY, center, offset: cap.position.clone().sub(center), turned: cap.quaternion.clone() }
  })
  const turn = new THREE.Quaternion(), axis = new THREE.Vector3()
  let time = 0
  return {
    get peaked() { return time >= PEAK },
    /** Seberapa tinggi tangan pelemparnya, 0 sampai 1. */
    get lift() { const t = Math.min(1, time / (PEAK * 0.45)); return t * t * (3 - 2 * t) },
    update(dt: number) {
      time += dt
      flying.forEach(({ cap, up, side, spin, wait, center, offset, turned }, i) => {
        const t = Math.max(0, time - wait)
        turn.setFromAxisAngle(axis.set(Math.cos(i * 2), 0.35, Math.sin(i * 2)).normalize(), spin * t)
        cap.position.copy(offset).applyQuaternion(turn).add(center)
        cap.position.x += side * t
        cap.position.y += up * t - (GRAVITY / 2) * t * t
        cap.quaternion.copy(turn).multiply(turned)
      })
    },
    stop() {
      for (const { cap, head, worn } of flying) {
        cap.matrixAutoUpdate = false
        cap.matrix.copy(worn)
        head.add(cap)
      }
    },
  }
}
