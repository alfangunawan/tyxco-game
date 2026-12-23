# Tahap 2: Seluruh Kampus, Motor, dan Minimap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemain bisa menjelajahi seluruh kampus dan Jl. Sukabirus, naik motor, membaca minimap, dan masuk ke Tanjakan serta Warteg Danis.

**Architecture:** Tiap gedung ikonik adalah satu fungsi `create…(b: Building, paint?) => THREE.Group` di berkas sendiri, didaftarkan di `src/world/landmarks.ts` bersama bidang tabrakannya. Semuanya memakai pembuat balok bersama yang diangkat dari `tokongNanas.ts`. Gerak motor adalah fungsi murni seperti `step`, dan peta 2D digambar sekali ke kanvas dari `map.json`.

**Tech Stack:** Sama dengan tahap 1, tanpa pustaka baru: TypeScript 7.1, Vite 8.4, Vitest 5.1, three 0.187, n8ao 2.1, ez-tree 1.1, earcut 3.3, Playwright 1.66.

**Spec:** `docs/superpowers/specs/2026-12-23-perjalanan-mahasiswa-telu-design.md` (bagian 4, 5, 8, 9, dan 10 butir 2)

## Cakupan

Masuk: enam gedung ikonik yang tersisa, papan nama gedung, suasana Jl. Sukabirus, motor, minimap dan peta besar, batas dunia, serta enam kekurangan kecil tahap 1.

Tidak masuk: misi, status, simpan, interior kamar dan kelas (tahap 3); malam dan hujan (tahap 4, saat pertama dipakai cerita); suara (tahap 5). Menurut cerita motor baru terbuka di bab 3; di tahap ini motor langsung tersedia di dekat titik mulai supaya bisa dicoba.

## Global Constraints

- Tampilan realistis, tidak low-poly atau kartun.
- Atribusi "© OpenStreetMap contributors" selalu terlihat, juga di atas peta besar.
- Game tidak memanggil server OSM ketika dimainkan.
- MacBook Air M2, 1080p di Chrome, grafis sedang: target 60 fps, 1% terendah minimal 30 fps di setiap titik uji.
- Muatan awal maksimal 60 MB. Perabot dan isi warung dimuat setelah permainan mulai.
- Tanpa logo resmi kampus. Merek waralaba tidak muncul di dunia maupun di peta.
- Papan nama memakai "Tanjakan" dan "Warteg Danis", bukan nama usaha aslinya.
- Gambar Google dan foto publik hanya acuan bentuk dan warna: tidak disimpan, tidak dijadikan tekstur. Orang, pelat nomor, dan nomor telepon tidak dibawa.
- Teks berbahasa Indonesia santai. Dijalankan lokal, tidak diunggah.
- Aset pihak ketiga hanya yang ada di tabel berikut, setelah pemilik mengizinkan unduhan, dan dicatat di `CREDITS.md`.
- Satuan meter, x ke timur, z ke selatan, y ke atas; titik asal lintang -6.9750, bujur 107.6310.

### Aset yang perlu izin

| Aset | Sumber | Lisensi | Ukuran | Untuk |
|---|---|---|---|---|
| Animasi `m_sit_chair_breathe_01` | Microsoft Rocketbox | MIT | 2,5 MB | Duduk di motor dan warung |
| Tekstur `corrugated_iron_02` 1k | Poly Haven | CC0 | 2,0 MB | Atap seng |
| Tekstur `floor_tiles_06` 1k | Poly Haven | CC0 | 0,5 MB | Lantai warung |
| Tekstur `painted_plaster_wall` 1k | Poly Haven | CC0 | 2,1 MB | Dinding warung |
| Model `street_lamp_01` 1k | Poly Haven | CC0 | 2,2 MB | Lampu jalan kampus |
| Model `painted_wooden_bench` 1k | Poly Haven | CC0 | 2,0 MB | Bangku warung |
| Model `wooden_table_02` 1k | Poly Haven | CC0 | 0,5 MB | Meja warung |

Model motor matic realistis yang berlisensi bebas tidak ditemukan, jadi motor dimodelkan lewat kode tanpa merek.

## Review Focus

1. Turun dari motor di samping tembok atau di jembatan: pemain tidak boleh muncul di dalam gedung atau air (Task 2).
2. Motor ngebut ke dinding tipis atau setelah jeda panjang: tidak boleh menembus (Task 2).
3. Pindah tab atau membuka menu sambil menahan gas: motor berhenti, tidak jalan sendiri (Task 2).
4. Pintu warung: pemain bisa masuk dan keluar jalan kaki, dan kamera tidak terjebak di luar dinding (Task 6).
5. Aset warung gagal dimuat: warung tetap berdiri dan bisa dimasuki dengan perabot pengganti (Task 6).

## Struktur Berkas

| Berkas | Tanggung jawab |
|---|---|
| `src/world/kit.ts` | Pembuat balok, tabung, dan papan nama bercat dengan UV meter; diangkat dari `tokongNanas.ts` |
| `src/world/landmarks.ts` | Daftar id ke pembuat model dan bidang tabrakan |
| `src/world/{tult,rektorat,asrama,conventionHall,warung}.ts` | Satu gedung ikonik per berkas |
| `src/world/street.ts` | Tiang listrik, kabel, lampu jalan, motor parkir, papan nama gedung |
| `src/player/riding.ts` | Gerak motor (murni) |
| `src/world/motor.ts` | Model motor |
| `src/ui/minimap.ts` | Minimap dan peta besar |
| `src/map/places.ts` | Id dan titik tempat penting dalam satu berkas konfigurasi |

---

### Task 1: Kekurangan kecil tahap 1 dan batas dunia

**Files:** Modify `src/main.ts`, `src/world/sky.ts`, `src/player/input.ts`, `src/player/collision.ts`, `src/core/renderer.ts`, `src/core/quality.ts`, `src/ui/{hud,menu}.ts`; Create `src/map/places.ts`; Test `tests/player.test.ts`, `tests/collision.test.ts`, `tests/quality.test.ts`

**Interfaces (Produces):**

```ts
// places.ts
export const PLACES = { tult: 1257717375, rektorat: 197341486, conventionHall: 359378607, tanjakan: 409445351, wartegDanis: 405081607 } as const
export const WORLD = { minX: -960, maxX: 960, minZ: -1070, maxZ: 1070 }
export const keepInWorld: (p: P2) => P2
// sky.ts: set(t, seconds, onApply?: () => void)   dipanggil saat layar gelap
// quality.ts: nextScale mengabaikan rata-rata frame di atas 200 ms (mengembalikan skala semula)
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('tombol Cmd melepas semua tombol jalan', () => {
  const t = new EventTarget(), i = new Input(t)
  const key = (type: string, code: string) => t.dispatchEvent(Object.assign(new Event(type), { code }))
  key('keydown', 'KeyW'); key('keydown', 'MetaLeft')
  expect(i.state().z).toBe(0)
})
test('jalan lebar di tepi kolam tidak menjadi jembatan', () => {
  const pond: P2[] = [[0, 0], [20, 0], [20, 20], [0, 20]]
  const c = new Collider([], [], { rings: [pond], bridges: [{ line: [[-5, -0.5], [25, -0.5]], width: 8 }] })
  expect(c.blocked([10, 2], 0.35)).toBe(true)
})
test('jeda panjang tidak menurunkan resolusi', () => expect(nextScale(1, 900)).toBe(1))
test('posisi di luar peta ditarik ke batas', () => {
  expect(keepInWorld([5000, 0])).toEqual([WORLD.maxX, 0]); expect(keepInWorld([1, 2])).toEqual([1, 2])
})
```

- [ ] **Step 2:** `npm test` GAGAL pada keempatnya, lalu implementasikan. Jembatan hanya sah bila garis tengah jalan benar-benar berada di dalam cincin air.
- [ ] **Step 3:** Tanpa tes unit, periksa di browser: matahari danau diganti lewat `onApply` bersamaan dengan langit; warna pada `grass`, `concrete`, dan `trim` hanya dikalikan bila `material.map` ada; "Kembali ke jalan" nonaktif selama dialog; bila kursor gagal dikunci muncul "Klik layar untuk lanjut".
- [ ] **Step 4:** `npm test` dan `npx playwright test` LULUS. Commit `fix: kekurangan kecil tahap 1 dan batas dunia`.

### Task 2: Naik motor

**Files:** Create `src/player/riding.ts`, `src/world/motor.ts`; Modify `src/player/{character,camera}.ts`, `src/main.ts`, `src/ui/hud.ts`, `tools/fetch-assets.ts`, `CREDITS.md`; Test `tests/riding.test.ts`, `tests/e2e/motor.spec.ts`

**Interfaces:** Consumes `Collider`, `InputState`, `MAX_DT`, `keepInWorld`. Produces:

```ts
interface Rider { pos: P2; heading: number; speed: number; lean: number; steer: number }  // speed negatif = mundur
ride(m: Rider, i: InputState, dt: number, c: Collider): Rider
dismount(m: Rider, c: Collider): P2          // titik bebas di sisi kiri, lalu kanan, lalu nearestFree
MAX_SPEED = 11.1   // 40 km/jam
createMotor(): { object: THREE.Group; update(r: Rider, dt: number): void }  // roda berputar, setang belok, badan miring
// character.ts: Action bertambah 'sit' dan 'ride' (pose duduk dengan lengan ke setang)
// camera.ts: FollowCamera.distance dapat diatur; 3,2 jalan kaki dan 5 di motor
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const open = new Collider([]), gas = { x: 0, z: -1, run: false }, idle = { x: 0, z: 0, run: false }
const run = (m: Rider, i: InputState, s: number, c = open) => { for (let k = 0; k < s * 60; k++) m = ride(m, i, 1 / 60, c); return m }
const rest: Rider = { pos: [0, 0], heading: 0, speed: 0, lean: 0, steer: 0 }

test('gas sampai 40 km/jam, lepas gas melambat sampai berhenti', () => {
  const fast = run(rest, gas, 10)
  expect(fast.speed).toBeGreaterThan(10); expect(fast.speed).toBeLessThanOrEqual(11.1)
  expect(run(fast, idle, 8).speed).toBe(0)
})
test('mundur pelan dan tidak bisa berbelok saat diam', () => {
  expect(run(rest, { x: 0, z: 1, run: false }, 5).speed).toBeCloseTo(-1.5, 1)
  expect(run(rest, { x: 1, z: 0, run: false }, 2).heading).toBe(0)
})
test('belok kanan memutar searah jarum jam dan badan miring ke dalam', () => {
  const m = run(run(rest, gas, 3), { x: 1, z: -1, run: false }, 1)
  expect(m.heading).toBeLessThan(0); expect(m.lean).toBeGreaterThan(0)
})
test('tidak menembus dinding setebal 0,3 m walau jeda 5 detik', () => {
  const wall = new Collider([[[-20, 10], [20, 10], [20, 10.3], [-20, 10.3]]])
  let m = run(rest, gas, 0.5, wall)
  for (let k = 0; k < 100; k++) m = ride(m, gas, 5, wall)
  expect(m.pos[1]).toBeLessThan(10); expect(m.speed).toBeLessThan(0.5)
})
test('turun di samping tembok selalu di tempat bebas', () => {
  const c = new Collider([[[0.6, -5], [5, -5], [5, 5], [0.6, 5]], [[-5, -5], [-0.6, -5], [-0.6, 5], [-5, 5]]])
  expect(c.blocked(dismount(rest, c), 0.34)).toBe(false)
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu tulis `ride` (percepatan 3,5 m/s², rem 8, hambat 2, laju belok dibatasi agar percepatan samping maksimal 5 m/s², radius tabrakan 0,5). LULUS.
- [ ] **Step 3:** Unduh aset yang diizinkan. Modelkan motor matic generik dengan permukaan melengkung (`LatheGeometry`, `ExtrudeGeometry` berbevel, `TubeGeometry`): roda berjari-jari, cakram, sayap depan, dek, jok, lampu, spion, knalpot, pelat kosong. Cat memakai `MeshPhysicalMaterial` dengan clearcoat.
- [ ] **Step 4:** Motor parkir di jalan dekat titik mulai. Dalam 2 m muncul "E - Naik motor"; di atas motor "E - Turun" bila laju di bawah 1 m/s. Dialog dengan Ario didahulukan bila keduanya terjangkau. Menu dan blur menghentikan gas. HUD menampilkan laju dalam km/jam. "Kembali ke jalan" juga memindahkan motor.
- [ ] **Step 5:** E2e: naik motor, tahan W 3 detik, laju di atas 5 m/s dan posisi berpindah; buka Esc saat gas ditahan lalu lanjut, laju menjadi 0; turun, `__test.stuck()` bernilai false; tanpa error konsol.
- [ ] **Step 6:** Potret motor dari samping, depan, dan saat dinaiki; perbaiki sampai tangan memegang setang dan kaki di dek. Semua tes LULUS. Commit `feat: naik motor`.

### Task 3: Minimap dan peta besar

**Files:** Create `src/ui/minimap.ts`; Modify `src/player/input.ts` (`onMap`), `src/main.ts`, `src/ui/style.css`; Test `tests/minimap.test.ts`, `tests/e2e/motor.spec.ts`

**Interfaces (Produces):**

```ts
labelsFor(map: MapData): { text: string; pos: P2 }[]   // hanya nama yang boleh tampil
toPixel(p: P2, view: { center: P2; metersPerPixel: number; size: [number, number] }): [number, number]
class Minimap { constructor(root: HTMLElement, map: MapData); update(pos: P2, heading: number, motor: P2): void; toggleBig(): void; big: boolean }
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const names = labelsFor(map).map((l) => l.text)
test('tempat cerita ada di peta, waralaba tidak', () => {
  for (const n of ['Tanjakan', 'Warteg Danis', 'Gedung Tokong Nanas', 'Danau Galau', 'TULT']) expect(names).toContain(n)
  expect(names.join('|')).not.toMatch(/starbucks|indomaret|alfamidi|borma|yogya|transmart|tj mart/i)
})
test('utara di atas dan pemain di tengah', () => {
  const v = { center: [10, 20] as P2, metersPerPixel: 2, size: [200, 200] as [number, number] }
  expect(toPixel([10, 20], v)).toEqual([100, 100]); expect(toPixel([10, 0], v)).toEqual([100, 90])
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. Dunia digambar sekali ke kanvas tersembunyi 2048 px; tiap frame hanya menyalin potongannya. Minimap 180 px di kanan atas, selebar 300 m, utara di atas, panah pemain dan tanda motor. Label memakai daftar izin (tempat cerita, gedung kampus), bukan daftar larangan.
- [ ] **Step 3:** M membuka peta besar satu layar berlabel; M atau Esc menutupnya; pemain diam selama terbuka; atribusi tetap terlihat. E2e: buka dengan M, label "Tanjakan" terbaca lewat `aria-label` kanvas, tutup dengan Esc tanpa membuka menu jeda.
- [ ] **Step 4:** Semua tes LULUS. Commit `feat: minimap dan peta besar`.

### Task 4: TULT, Rektorat, dan Convention Hall

**Files:** Create `src/world/{kit,landmarks,tult,rektorat,conventionHall}.ts`; Modify `src/world/tokongNanas.ts` (memakai `kit`), `src/map/corrections.ts`, `src/main.ts`; Test `tests/landmarks.test.ts`

**Interfaces (Produces):**

```ts
// kit.ts
class Kit { constructor(paint?: THREE.Material); block(...); tube(...); painted(g, color); glass(g, color?); build(): THREE.Group }
sign(text: string, width: number, height: number, colors: { board: string; ink: string }): THREE.Mesh | null
// landmarks.ts
interface Landmark { create(b: Building, paint?: THREE.Material): THREE.Group; solids?(b: Building): P2[][] }  // solids menggantikan denah untuk tabrakan
const LANDMARKS: Map<number, Landmark>
```

Ciri dari foto publik (perlu dicek pemilik):

| Gedung | Ciri | Tinggi model |
|---|---|---|
| TULT | Tabung kaca hijau kebiruan bergaris lantai putih; dua sayap dinding putih polos menjulang di belakang; puncak drum putih; kaki melebar bertingkat dengan tangga lebar di depan | 70-85 m |
| Rektorat | Tengah menonjol melengkung dari kaca, mahkota biru, undakan putih di puncak; dua sayap kaca berkisi abu-abu dengan lis merah di atap; kanopi melengkung bertiang | 18-26 m |
| Convention Hall | Cangkang lengkung krem ditopang rangka pipa merah; muka kaca tinggi; kanopi rendah merah-putih | 16-24 m |

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test.each([['tult', 70, 85], ['rektorat', 18, 26], ['conventionHall', 16, 24]] as const)('%s: tinggi wajar dan berdiri di denahnya', (key, lo, hi) => {
  const b = map.buildings.find((x) => x.id === PLACES[key])!, box = new THREE.Box3().setFromObject(LANDMARKS.get(b.id)!.create(b))
  expect(box.max.y).toBeGreaterThanOrEqual(lo); expect(box.max.y).toBeLessThanOrEqual(hi); expect(box.min.y).toBeGreaterThan(-0.5)
  const xs = b.ring.map((p) => p[0]), zs = b.ring.map((p) => p[1])
  expect((box.min.x + box.max.x) / 2).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, -1)
  expect((box.min.z + box.max.z) / 2).toBeCloseTo((Math.min(...zs) + Math.max(...zs)) / 2, -1)
})
test('model lebih dari 150 ribu segitiga ditolak', () => { /* hitung index/3 semua mesh tiap landmark, expect < 150_000 */ })
```

- [ ] **Step 2:** Sebelum memodelkan, cocokkan label ketiga gedung dengan peta publik seperti pada Tokong Nanas; kesalahan masuk ke `corrections.ts` beserta tesnya. Tentukan arah muka masing-masing.
- [ ] **Step 3:** Angkat pembuat balok ke `kit.ts`; tes Tokong Nanas tetap LULUS tanpa diubah.
- [ ] **Step 4:** `npm test` GAGAL untuk tiga gedung, lalu modelkan. Papan nama "TULT", "Rektorat", "Convention Hall" tanpa logo. LULUS.
- [ ] **Step 5:** Potret tiap gedung dari depan, serong, dan jauh; bandingkan dengan foto publik; perbaiki. Commit `feat: TULT, Rektorat, dan Convention Hall`.

### Task 5: Asrama dan papan nama gedung kampus

**Files:** Create `src/world/asrama.ts`, `src/world/street.ts`; Modify `src/world/landmarks.ts`, `src/main.ts`; Test `tests/landmarks.test.ts`, `tests/street.test.ts`

**Interfaces (Produces):** `createAsrama(b)` dipakai semua bangunan `kind === 'dormitory'` bernama "Asrama Putra/Putri"; `buildingSigns(map: MapData): { text: string; pos: P2; facing: number }[]`.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('semua asrama Tel-U memakai model asrama, asrama SMK tidak', () => {
  const dorms = map.buildings.filter((b) => /^Asrama Put(ra|ri)/.test(b.name ?? ''))
  expect(dorms.length).toBeGreaterThanOrEqual(18)
  for (const b of dorms) expect(LANDMARKS.has(b.id)).toBe(true)
})
test('papan nama berdiri bebas, menghadap jalan, tanpa merek', () => {
  const signs = buildingSigns(map), solid = new Collider(map.buildings.map((b) => b.ring))
  expect(signs.length).toBeGreaterThan(15)
  for (const s of signs) expect(solid.blocked(s.pos, 0.2)).toBe(false)
  expect(signs.map((s) => s.text).join('|')).not.toMatch(/mart|starbucks|indomaret|alfamidi/i)
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. Ciri asrama: 4 lantai putih dengan bagian bawah abu-abu, bingkai tegak merah, jendela kecil berderet, atap pelana cokelat, tangga darurat baja di ujung, teras masuk merah, nomor gedung di dinding ujung. Geometri dibuat sekali dan dipakai lewat instancing.
- [ ] **Step 3:** Lampu jalan `street_lamp_01` tiap 30 m di jalan `service` dalam 350 m dari pusat kampus, lewat instancing.
- [ ] **Step 4:** Semua tes LULUS, potret asrama. Commit `feat: asrama dan papan nama gedung`.

### Task 6: Tanjakan, Warteg Danis, dan Jl. Sukabirus

**Files:** Create `src/world/warung.ts`; Modify `src/world/{street,landmarks}.ts`, `src/map/corrections.ts`, `src/core/assets.ts` (`loadModel`), `src/main.ts`; Test `tests/warung.test.ts`, `tests/e2e/warung.spec.ts`

**Interfaces (Produces):**

```ts
interface Warung { group: THREE.Group; solids: P2[][]; door: P2; seats: { pos: P2; heading: number }[]; inside: P2 }
createTanjakan(b: Building): Warung; createWartegDanis(b: Building): Warung
powerLines(map: MapData): { poles: P2[]; spans: [number, number][] }
loadModel(path: string): Promise<THREE.Group | null>   // lewat tryLoad
```

Kursi untuk enam orang di masing-masing warung. Tanjakan dikoreksi menjadi satu lantai. Ciri fasad dan isi mengikuti spec bagian 5.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test.each([['tanjakan', createTanjakan], ['wartegDanis', createWartegDanis]] as const)('%s bisa dimasuki dan punya enam kursi', (key, create) => {
  const b = map.buildings.find((x) => x.id === PLACES[key])!, w = create(b)
  const others = map.buildings.filter((x) => x.id !== b.id).map((x) => x.ring), c = new Collider([...others, ...w.solids])
  const road = nearestRoadPoint(w.door, map.roads)
  let p = road
  for (const goal of [w.door, w.inside]) p = c.move(p, goal, RADIUS)
  expect(Math.hypot(p[0] - w.inside[0], p[1] - w.inside[1])).toBeLessThan(0.3)
  for (const goal of [w.door, road]) p = c.move(p, goal, RADIUS)
  expect(Math.hypot(p[0] - road[0], p[1] - road[1])).toBeLessThan(0.3)
  expect(w.seats).toHaveLength(6)
  for (const s of w.seats) expect(inside(s.pos, b.ring)).toBe(true)
})
test('tiang listrik tidak berdiri di jalan, gedung, atau air', () => { /* tiap poles: Collider bangunan+air tidak blocked(0.2); jarak ke garis jalan lebih dari width/2 */ })
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. Bila bangunan lain menutup jalur pintu, geser pintu ke sisi yang terbuka dan catat keputusannya.
- [ ] **Step 3:** Perabot dimuat lewat `loadModel` saat pemain berada dalam 250 m; bila gagal dipakai meja dan bangku balok bertekstur. Etalase kaca berisi lauk dan spanduk menu dibuat lewat kode. Kamera memendek di dalam ruangan memakai `solids`.
- [ ] **Step 4:** Tanah menanjak landai di teras Tanjakan: fungsi `floorHeight(p: P2): number` (0 di luar, naik sampai 0,5 m di teras dan lantai), dipakai pemain, motor, dan kamera.
- [ ] **Step 5:** Jl. Sukabirus dalam 250 m dari kedua warung: tiang beton tiap ±35 m, kabel melengkung semrawut, motor parkir, warung kelontong polos di sebelah Warteg Danis.
- [ ] **Step 6:** E2e: teleport ke depan tiap warung, jalan masuk dengan W, `__test.player()` berada di dalam; jalankan sekali lagi dengan permintaan `/assets/perabot/**` digagalkan, hasil sama dan halaman tidak berhenti.
- [ ] **Step 7:** Semua tes LULUS, potret luar dan dalam. Commit `feat: Tanjakan, Warteg Danis, dan Jl. Sukabirus`.

### Task 7: Kelancaran dan penyerahan

**Files:** Modify `src/bench.ts`, `docs/bench.md`, `README.md`, `tools/play.ts`; Test `tests/e2e/smoke.spec.ts`

- [ ] **Step 1:** Titik uji menjadi enam: Tokong Nanas, Danau Galau, TULT, asrama, Rektorat, Tanjakan. Bench melaporkan 1% terendah per titik, dengan pemain dan motor ikut tampil.
- [ ] **Step 2:** Tes e2e: jumlah byte yang diterima sampai tombol "Mulai" aktif di bawah 60 MB (`performance.getEntriesByType('resource')`, `transferSize`).
- [ ] **Step 3:** Jalankan `node tools/bench.ts` sendirian untuk ketiga tingkat. Bila sedang di bawah 30 fps pada satu titik, kurangi jarak gambar detail, lalu bayangan, lalu kepadatan tanaman; ukur ulang tiap perubahan. Catat di `docs/bench.md`.
- [ ] **Step 4:** Perpanjang `tools/play.ts`: naik motor dari Danau Galau lewat jalan ke Tanjakan tanpa teleport, lalu masuk. Perbaiki rintangan yang ditemukan.
- [ ] **Step 5:** Semua tes, `npm run build`, dan perbarui README (E naik motor, M peta). Commit `docs: tahap 2`.
- [ ] **Step 6:** Serahkan ke pemilik beserta angka fps dan potret. **Berhenti sampai ia setuju**, baru tulis plan tahap 3.
