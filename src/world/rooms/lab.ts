import * as THREE from 'three'
import { books, Builder, DARK, DARK_WOOD, DESK_TOP, hex, page, PLASTIC, STEEL, WHITE, WOOD, type Interior, type RoomPaint, type Spot } from './builder.ts'

const ROWS = [-2.9, -1.65, -0.4, 0.85, 2.1, 3.35], COLUMNS = [-2.95, -1.75, 1.75, 2.95]

/** Lab komputer di Tokong Nanas, 9 x 11 m, 24 kursi menghadap utara. */
export function createLab(paint: RoomPaint): Interior {
  const height = 3.4, b = new Builder(paint, 4.5, 5.5, height), windows: [number, number, number, number][] = [[-4, -1.2, 1.1, 2.6], [0.4, 3.2, 1.1, 2.6]]
  b.shell(WHITE, windows)
  b.door(3.85, hex(0x6f7d86))
  // Kerai mendatar, turun separuh.
  for (const [z0, z1] of windows) {
    b.box(b.plain, PLASTIC, 4.42, 4.48, 2.58, 2.66, z0, z1)
    for (let k = 0; k < 16; k++) {
      const g = b.plain.block(0, 0, 0, 0.045, 0.003, z1 - z0 - 0.06).rotateZ(0.5).translate(4.45, 2.54 - k * 0.05, (z0 + z1) / 2)
      b.plain.painted(g, PLASTIC)
    }
  }
  // Papan tulis, layar proyektor, dan proyektornya.
  b.box(b.plain, STEEL, -4.05, -1.35, 0.95, 2.25, -5.5, -5.47)
  b.add(page(['Praktikum Algoritma', '', '1. Baca soal sampai habis', '2. Tulis langkahnya dulu', '3. Baru ngoding', '', 'Tanya boleh, nyontek jangan :)'], 2.6, 1.2,
    { paper: '#f5f6f4', ink: '#1f4a8a', font: '"Marker Felt", "Comic Sans MS", cursive', size: 52 }), -2.7, 1.6, -5.465)
  b.box(b.plain, STEEL, -2.9, -2.1, 0.92, 0.95, -5.5, -5.4)
  b.box(b.plain, PLASTIC, -0.85, 2.45, 2.95, 3.05, -5.48, -5.38)
  b.add(page(['Pertemuan 1', 'Urutan, percabangan, perulangan', '', 'Waktu: 150 detik per kelompok', 'Satu komputer, dua orang'], 3.1, 1.75,
    { paper: '#f7f8fb', ink: '#26303c', font: '"Helvetica Neue", Arial, sans-serif', size: 50 }, 0.75), 0.8, 2.05, -5.42)
  b.soft(b.plain, PLASTIC, 0.8, 2.85, -1.2, 0.36, 0.13, 0.3, 0.03)
  b.bar(PLASTIC, [0.8, 2.9, -1.2], [0.8, height, -1.2], 0.02)
  b.plain.painted(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 24).rotateX(Math.PI / 2).translate(0.8, 2.85, -1.36), DARK)

  // Meja dosen.
  b.box(b.wood, WOOD, 2.6, 4.1, 0.72, 0.76, -4.6, -3.95)
  b.box(b.wood, DARK_WOOD, 2.64, 4.06, 0.12, 0.72, -4.0, -3.97)
  for (const x of [2.62, 4.05]) b.box(b.wood, WOOD, x, x + 0.03, 0, 0.72, -4.6, -3.95)
  books(b, 3.9, 0.76, -4.3, 4)
  b.solid(2.6, 4.1, -4.6, -3.95)

  // Tiap meja: layar, papan ketik, tetikus, dan unit komputer di bawahnya.
  const code = page(['def rata(nilai):', '    total = 0', '    for n in nilai:', '        total += n', '    return total / len(nilai)', '', 'print(rata([80, 90, 100]))'], 0.46, 0.26,
    { paper: '#17202b', ink: '#9fd3a6', font: 'Menlo, monospace', size: 40 }, 0.8)
  const seats: Spot[] = [], furniture: Interior['furniture'] = []
  for (const z of ROWS) {
    for (const x of COLUMNS) {
      b.soft(b.plain, DARK, x, DESK_TOP + 0.27, z - 0.12, 0.5, 0.3, 0.03, 0.008)
      b.box(b.plain, DARK, x - 0.025, x + 0.025, DESK_TOP, DESK_TOP + 0.16, z - 0.16, z - 0.14)
      b.soft(b.plain, DARK, x, DESK_TOP + 0.008, z - 0.14, 0.22, 0.014, 0.15, 0.006)
      b.soft(b.plain, hex(0x2a2d31), x - 0.04, DESK_TOP + 0.012, z + 0.1, 0.4, 0.018, 0.13, 0.006)
      for (let k = 0; k < 4; k++) b.box(b.plain, hex(0x4a4e54), x - 0.225, x + 0.145, DESK_TOP + 0.02, DESK_TOP + 0.025, z + 0.052 + k * 0.028, z + 0.072 + k * 0.028)
      b.soft(b.plain, hex(0x2a2d31), x + 0.24, DESK_TOP + 0.016, z + 0.1, 0.055, 0.028, 0.095, 0.013)
      if (code) b.add(code.clone(), x, DESK_TOP + 0.27, z - 0.103)
      furniture.push({ kind: 'meja-kelas', x, z, turn: Math.PI }, { kind: 'kursi-kelas', x, z: z + 0.52, turn: Math.PI })
      seats.push({ pos: [x, z + 0.52], heading: Math.PI })
    }
    for (const s of [-1, 1]) b.solid(s < 0 ? -3.32 : 1.38, s < 0 ? -1.38 : 3.32, z - 0.29, z + 0.84)
  }
  // Pendingin ruangan di dinding barat.
  for (const z of [-2.4, 2.4]) {
    b.soft(b.plain, WHITE, -4.39, 2.85, z, 0.22, 0.3, 0.95, 0.04)
    b.box(b.plain, hex(0x3a3d40), -4.29, -4.275, 2.72, 2.745, z - 0.4, z + 0.4)
  }
  for (const z of [-4, 0, 4]) b.socket(-1, 0.3, z)
  for (const x of [-2.3, 2.3]) for (const z of [-3.6, 0, 3.6]) b.lamp(x, z, 0.6, 1.2)
  for (const z of [-2.8, 2.8]) b.light(0, z, 26, 16)
  // Rangka plafon.
  for (let x = -4.2; x < 4.4; x += 1.2) b.box(b.plain, PLASTIC, x - 0.012, x + 0.012, height - 0.008, height, -5.5, 5.5)
  for (let z = -5.4; z < 5.4; z += 1.2) b.box(b.plain, PLASTIC, -4.5, 4.5, height - 0.008, height, z - 0.012, z + 0.012)

  b.finish()
  return {
    group: b.group, walls: b.walls, panes: b.panes, solids: [...b.walls, ...b.low], height, items: {}, seats, furniture, moving: [],
    spawn: { pos: [3.85, 4.7], heading: Math.PI, speed: 0 }, door: [3.85, 4.95],
    spots: { samping: { pos: [1.02, ROWS[2] - 0.05], heading: 0.95 }, depan: { pos: [0, -4.2], heading: 0 } },
  }
}
