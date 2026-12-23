# Tahap 1: Danau Galau dan Tokong Nanas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Potongan game yang bisa dimainkan: berjalan di sekitar Danau Galau dan Tokong Nanas, bertemu Ario, melihat siang dan sore, dengan target fps terbukti memakai seluruh bangunan di peta.

**Architecture:** Skrip mengubah data OSM menjadi satu `map.json` dalam meter; game membacanya dan membangun dunia di Three.js. Logika murni (peta, tabrakan, dialog, kualitas) terpisah dari kode render supaya bisa diuji tanpa browser. Tabrakan cukup 2D melawan denah bangunan dan danau, jadi tidak perlu mesin fisika.

**Tech Stack:** TypeScript 7.1, Vite 8.4, Vitest 5.1, three 0.188 (WebGLRenderer), n8ao 2.1, @dgreenheck/ez-tree 1.1, earcut 3.3, Playwright 1.66 memakai Google Chrome yang sudah terpasang.

**Spec:** `docs/superpowers/specs/2026-12-23-perjalanan-mahasiswa-telu-design.md`

## Cakupan

Plan ini hanya tahap 1 dari bagian 10 desain. Tahap 2-5 mendapat plan sendiri setelah pemilik menyetujui hasil tahap 1, karena tampilan dan angka fps yang didapat di sini menentukan cara membangunnya. Motor, minimap, misi, status, simpan, interior, Tanjakan, dan Warteg Danis tidak dibuat di sini.

## Global Constraints

- Tampilan realistis, tidak low-poly atau kartun.
- Atribusi "© OpenStreetMap contributors" selalu terlihat.
- Game tidak memanggil server OSM ketika dimainkan.
- MacBook Air M2, 1080p di Chrome: target 60 fps, minimal 30 fps di area terpadat.
- Muatan awal maksimal 60 MB.
- Area: lintang -6.985 sampai -6.965, bujur 107.622 sampai 107.640.
- Tanpa logo resmi kampus. Merek waralaba di peta tidak ditampilkan.
- Teks berbahasa Indonesia santai. Dijalankan lokal, tidak diunggah.
- Aset pihak ketiga hanya yang ada di tabel Task 5, setelah pemilik mengizinkan unduhan, dan dicatat di `CREDITS.md`.
- Titik asal peta: lintang -6.9750, bujur 107.6310. Satuan meter, x ke timur, z ke selatan, y ke atas.

## Review Focus

1. Pindah tab sambil menahan W: karakter tidak boleh jalan terus saat kembali (Task 6).
2. Tab ditinggal lama lalu dibuka: karakter tidak boleh meloncat menembus gedung (Task 6).
3. Satu tekstur atau model gagal dimuat: dunia tetap tampil dan bisa dimainkan (Task 5).
4. Titik mulai atau posisi "kembali ke jalan" berada di dalam gedung atau danau: harus digeser ke tempat bebas (Task 6).
5. Data OSM cacat (cincin tidak tertutup, titik ganda, `height` berisi "12 m"): dilewati atau dibaca benar, build tidak gagal (Task 1).

## Struktur Berkas

| Berkas | Tanggung jawab |
|---|---|
| `tools/fetch-osm.ts` | Unduh OSM sekali ke `data/osm-raw.json` |
| `tools/build-map.ts` | OSM mentah ke `public/map.json` |
| `tools/fetch-assets.ts` | Unduh aset yang diizinkan, ubah TGA ke WebP |
| `src/map/types.ts`, `project.ts`, `parse.ts` | Bentuk data, proyeksi, pengolahan |
| `src/core/quality.ts`, `renderer.ts`, `assets.ts` | Tingkat grafis, render dan efek, pemuatan aset |
| `src/world/buildings.ts`, `ground.ts`, `lake.ts`, `plants.ts`, `sky.ts`, `tokongNanas.ts` | Satu bagian dunia per berkas |
| `src/player/collision.ts`, `movement.ts`, `input.ts`, `character.ts`, `camera.ts` | Gerak pemain |
| `src/story/dialogue.ts`, `ario.ts` | Mesin dialog dan naskah Ario |
| `src/ui/hud.ts`, `menu.ts`, `style.css` | Antarmuka |
| `src/bench.ts` | Pengukuran fps |
| `src/main.ts` | Merangkai semuanya |

---

### Task 1: Data peta

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `index.html`, `tools/fetch-osm.ts`, `tools/build-map.ts`, `src/map/types.ts`, `src/map/project.ts`, `src/map/parse.ts`
- Test: `tests/map.test.ts`

**Interfaces (Produces):**

```ts
type P2 = [x: number, z: number]
interface Building { id: number; name?: string; kind: string; levels: number; height: number; ring: P2[] }
interface Road { id: number; kind: string; name?: string; width: number; line: P2[] }
interface Water { id: number; name?: string; ring: P2[] }
interface MapData { buildings: Building[]; roads: Road[]; water: Water[] }
project(lat: number, lon: number): P2
parseOsm(elements: unknown[]): MapData
```

- [ ] **Step 1:** `git init`, buat proyek Vite + TypeScript strict dengan `allowImportingTsExtensions`. Skrip npm: `dev`, `build`, `test` (`vitest run`), `map` (`node tools/build-map.ts`). `.gitignore`: `node_modules`, `dist`, `data`.
- [ ] **Step 2: Tulis tes yang gagal**

```ts
const sq = (d = 0.0001) => [[0,0],[0,d],[d,d],[d,0],[0,0]].map(([a,b]) => ({ lat: -6.975 + a, lon: 107.631 + b }))
const b = (tags: object, geometry = sq()) => ({ type: 'way', id: 1, tags: { building: 'yes', ...tags }, geometry })

test('titik asal jadi nol, utara jadi z negatif', () => {
  expect(project(-6.975, 107.631)[0]).toBeCloseTo(0)
  expect(project(-6.974, 107.631)[1]).toBeCloseTo(-110.6, 0)
  expect(project(-6.975, 107.632)[0]).toBeCloseTo(110.5, 0)
})
test('tinggi dari height, lalu levels x 3.5', () => {
  expect(parseOsm([b({ height: '12 m' })]).buildings[0].height).toBe(12)
  expect(parseOsm([b({ 'building:levels': '20' })]).buildings[0].height).toBe(70)
})
test('tinggi tak tercatat: 1 sampai 3 lantai menurut luas', () => {
  expect(parseOsm([b({}, sq(0.00005))]).buildings[0].levels).toBe(1)   // ±30 m2
  expect(parseOsm([b({}, sq(0.0001))]).buildings[0].levels).toBe(2)    // ±122 m2
  expect(parseOsm([b({}, sq(0.0002))]).buildings[0].levels).toBe(3)    // ±489 m2
})
test('geometri cacat dilewati, titik ganda dibuang', () => {
  expect(parseOsm([b({}, sq().slice(0, 2))]).buildings).toHaveLength(0)
  const g = sq(); g.splice(1, 0, g[0])
  expect(parseOsm([b({}, g)]).buildings[0].ring).toHaveLength(4)
})
test('relation multipolygon memakai cincin outer', () => {
  const r = { type: 'relation', id: 2, tags: { building: 'yes' }, members: [{ role: 'outer', geometry: sq() }] }
  expect(parseOsm([r]).buildings).toHaveLength(1)
})
test('lebar jalan', () => {
  const w = (highway: string) => parseOsm([{ type: 'way', id: 1, tags: { highway }, geometry: sq().slice(0, 2) }]).roads[0].width
  expect([w('primary'), w('residential'), w('footway')]).toEqual([12, 5, 2])
})
```

- [ ] **Step 3:** Jalankan `npm test`. Harus GAGAL karena modul belum ada.
- [ ] **Step 4:** Implementasikan `project` (110600 m per derajat lintang, 110496 per derajat bujur) dan `parseOsm`. Batas luas: <80 m² 1 lantai, <250 m² 2 lantai, selebihnya 3. `ring` tidak mengulang titik awal. Lebar lain: secondary/tertiary 8, service/living_street/unclassified 4, path/pedestrian/steps 2, motorway 14.
- [ ] **Step 5:** Buat `fetch-osm.ts` (Overpass, `out tags geom`, bangunan + `highway` + `natural=water` di area Global Constraints, User-Agent generik `osm-map-build/1.0`; tidak mengunduh bila berkas sudah ada) dan `build-map.ts` (koordinat dibulatkan 2 desimal).
- [ ] **Step 6:** Jalankan `npm test` (LULUS), lalu `node tools/fetch-osm.ts && npm run map`. Keluaran harus menyebut lebih dari 5.500 bangunan, serta menemukan "Gedung Tokong Nanas" (10 lantai) dan "Danau Galau (Situ Tekno)".
- [ ] **Step 7:** Commit `feat: olah data OSM jadi peta`.

### Task 2: Dunia kasar dan uji beban

**Files:**
- Create: `src/core/quality.ts`, `src/core/renderer.ts`, `src/world/buildings.ts`, `src/world/ground.ts`, `src/bench.ts`, `src/main.ts`, `src/ui/hud.ts`, `src/ui/style.css`, `tools/bench.ts`
- Test: `tests/quality.test.ts`, `tests/buildings.test.ts`, `tests/e2e/smoke.spec.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes: `MapData`, `Building`.
- Produces:

```ts
type Quality = 'rendah' | 'sedang' | 'tinggi'
interface QualitySettings { cascades: 1|2|3; shadowSize: number; ao: boolean; grass: number; reflection: number; maxPixelRatio: number }
settingsFor(q: Quality): QualitySettings
nextScale(scale: number, avgFrameMs: number): number
extrude(b: Building): THREE.BufferGeometry                       // atribut uv dalam meter
buildBuildings(list: Building[], skip: Set<number>): THREE.Group // satu mesh per petak 100 m
buildGround(map: MapData): THREE.Group
interface View { scene: THREE.Scene; camera: THREE.PerspectiveCamera; csm: CSM; render(dt: number): void; register(m: THREE.Material): void }
createView(canvas: HTMLCanvasElement, s: QualitySettings): View
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('resolusi turun saat berat, naik saat longgar, dan terbatas', () => {
  expect(nextScale(1, 40)).toBeLessThan(1)
  expect(nextScale(0.7, 10)).toBeGreaterThan(0.7)
  expect(nextScale(0.8, 18)).toBe(0.8)
  expect(nextScale(0.5, 99)).toBe(0.5)
  expect(nextScale(1, 5)).toBe(1)
})
const box: Building = { id: 1, kind: 'yes', levels: 2, height: 7, ring: [[0,0],[10,0],[10,10],[0,10]] }
test('ekstrusi setinggi bangunan, normal dinding menghadap luar untuk kedua arah cincin', () => {
  for (const ring of [box.ring, [...box.ring].reverse()]) {
    const g = extrude({ ...box, ring }); g.computeBoundingBox()
    expect(g.boundingBox!.max.y).toBeCloseTo(7)
    const p = g.getAttribute('position'), n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < 0.1)
      expect((p.getX(i) - 5) * n.getX(i) + (p.getZ(i) - 5) * n.getZ(i)).toBeGreaterThan(0)
  }
})
test('bangunan yang dilewati tidak digambar', () => {
  expect(buildBuildings([box], new Set([1])).children).toHaveLength(0)
})
```

- [ ] **Step 2:** `npm test` harus GAGAL.
- [ ] **Step 3:** Implementasikan. Resolusi: turun 0.1 di atas 25 ms, naik 0.05 di bawah 17,5 ms (layar M2 Air 60 Hz, jadi frame tidak pernah lebih cepat dari 16,7 ms), rentang 0.5-1. Tingkat: rendah `{1,1024,false,0,256,1}`, sedang `{2,2048,true,0.5,512,1.25}`, tinggi `{3,2048,true,1,1024,1.5}` (urutan sesuai interface). Bawaan: sedang.
- [ ] **Step 4:** `createView` memakai `WebGLRenderer`, `CSM` dari `three/addons/csm/CSM.js` (`maxFar` 250), tone mapping AgX, dan composer berisi N8AO, SMAA, OutputPass. Setiap material yang menerima bayangan melewati `register`, yang memanggil `csm.setupMaterial`. Jalan digambar sebagai pita dengan jarak tinggi 2 cm per jenis agar tidak berkedip.
- [ ] **Step 5:** Bila WebGL2 tidak tersedia, tampilkan "Browser ini belum bisa menjalankan game. Coba buka di Chrome terbaru." `hud.ts` selalu menampilkan "© OpenStreetMap contributors".
- [ ] **Step 6:** `bench.ts`: dengan `?bench=1`, kamera menempuh jalur tetap 30 detik setinggi mata, melewati Tokong Nanas, Danau Galau, asrama, dan Jl. Sukabirus, dengan resolusi otomatis mati. Hasil di `window.__bench = { avgFps, low1Fps }`. `tools/bench.ts` menjalankannya di Chrome berjendela 1920x1080 lewat Playwright (`channel: 'chrome'`, `headless: false`) dan mencetak hasil.
- [ ] **Step 7:** Tes e2e: halaman terbuka tanpa error konsol, atribusi terlihat; dan dengan `HTMLCanvasElement.prototype.getContext` dibuat mengembalikan `null`, pesan pada Step 5 terlihat.
- [ ] **Step 8:** Jalankan `npm test`, `npx playwright test`, `node tools/bench.ts`. Tes LULUS. `low1Fps` minimal 30. Bila kurang, perbaiki di sini sebelum lanjut dan catat angkanya di `docs/bench.md`.
- [ ] **Step 9:** Commit `feat: dunia kasar seluruh peta dengan uji beban`.

### Task 3: Langit, siang, dan sore

**Files:** Create `src/world/sky.ts`; Test `tests/sky.test.ts`

**Interfaces (Produces):**

```ts
type TimeOfDay = 'siang' | 'sore'
sunFor(t: TimeOfDay): { direction: THREE.Vector3; color: number; intensity: number; fog: number } // direction = arah datang sinar
createSky(view: View): { set(t: TimeOfDay, seconds?: number): Promise<void> }
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('siang matahari tinggi, sore rendah di barat', () => {
  const s = sunFor('siang').direction, o = sunFor('sore').direction
  expect(s.y).toBeLessThan(-0.8)
  expect(o.y).toBeGreaterThan(-0.35); expect(o.y).toBeLessThan(0)
  expect(o.x).toBeGreaterThan(0.8) // datang dari barat, bergerak ke timur
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. Sampai aset tersedia di Task 5, pakai `Sky` bawaan Three.js. `set` memudarkan layar ke hitam selama `seconds` (bawaan 1,5), menukar pencahayaan, lalu kembali. URL `?waktu=sore` memilih waktu awal.
- [ ] **Step 3:** `npm test` LULUS. Ambil tangkapan layar siang dan sore, periksa bayangan jatuh ke arah yang benar.
- [ ] **Step 4:** Commit `feat: pencahayaan siang dan sore`.

### Task 4: Danau Galau

**Files:** Create `src/world/lake.ts`; Test `tests/lake.test.ts`

**Interfaces:**
- Consumes: `Water` (peta), `QualitySettings.reflection`, `sunFor`.
- Produces: `createLake(w: Water, reflection: number): { group: THREE.Group; update(dt: number): void; setSun(t: TimeOfDay): void }`, `waveNormals(size: number): THREE.DataTexture`, `bankRing(ring: P2[], offset: number): P2[]`

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('normal ombak menyambung di tepi', () => {
  const d = waveNormals(64).image.data as Uint8Array
  for (let y = 0; y < 64; y++) expect(Math.abs(d[y*256] - d[y*256 + 252])).toBeLessThan(24)
})
test('tepi danau melebar keluar untuk kedua arah cincin', () => {
  const r: P2[] = [[0,0],[10,0],[10,10],[0,10]]
  for (const x of [r, [...r].reverse()]) expect(Math.max(...bankRing(x, 2).map(p => p[0]))).toBeCloseTo(12)
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan dengan `Water` dari `three/addons/objects/Water.js`: `distortionScale` 1.5, warna hijau gelap 0x1d2b22, permukaan 0,4 m di bawah tanah, tepi batu selebar 1,5 m. Tanah dilubangi sesuai bentuk danau.
- [ ] **Step 3:** `npm test` LULUS. Tangkapan layar dari tepi danau: gedung terpantul, tidak ada celah di tepi.
- [ ] **Step 4:** Commit `feat: Danau Galau dengan pantulan`.

### Task 5: Aset realistis

**Gerbang:** jangan jalankan unduhan sebelum pemilik menyetujui tabel ini.

| Aset | Sumber | Lisensi | Ukuran unduh |
|---|---|---|---|
| 2 karakter pria dewasa (model + 5 tekstur masing-masing) | github.com/microsoft/Microsoft-Rocketbox | MIT | ±135 MB |
| 5 animasi: `m_idle_breathe_01`, `m_walk_neutral`, `m_run_neutral`, `m_gestic_talk_neutral_01`, `m_wave_01` | sama | MIT | ±11 MB |
| Tekstur 1K (warna, normal, arm): `asphalt_02`, `grass_ground`, `concrete_pavers_02`, `concrete_wall_006`, `clay_plaster`, `clay_roof_tiles_02` | polyhaven.com | CC0 | ±28 MB |
| Langit HDR 2K: `kloofendal_48d_partly_cloudy_puresky`, `belfast_sunset_puresky` | polyhaven.com | CC0 | ±10 MB |
| Rumput `grass_medium_01` 1K | polyhaven.com | CC0 | ±3 MB |

Pohon berasal dari paket npm `@dgreenheck/ez-tree` (MIT), tanpa unduhan terpisah.

**Files:**
- Create: `tools/fetch-assets.ts`, `src/core/assets.ts`, `src/world/plants.ts`, `CREDITS.md`
- Modify: `src/world/buildings.ts`, `ground.ts`, `sky.ts`
- Test: `tests/assets.test.ts`, `tests/plants.test.ts`

**Interfaces (Produces):**

```ts
loadPbr(name: string, metersPerTile: number, fallbackColor: number): Promise<THREE.MeshStandardMaterial>
loadHdr(name: string): Promise<THREE.Texture | null>
scatter(area: P2[], count: number, blocked: (p: P2) => boolean, seed: number): P2[]
buildPlants(map: MapData, density: number, blocked: (p: P2) => boolean): Promise<THREE.Group>
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('tekstur gagal dimuat: coba sekali lagi, lalu warna pengganti', async () => {
  const load = vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockRejectedValue(new Error('x'))
  const m = await loadPbr('hilang', 4, 0x808080)
  expect(m.color.getHex()).toBe(0x808080); expect(m.map).toBeNull()
  expect(load.mock.calls.filter(c => String(c[0]).includes('diff'))).toHaveLength(2)
})
test('sebaran tanaman tetap sama dan menghindari area terlarang', () => {
  const area: P2[] = [[0,0],[100,0],[100,100],[0,100]], no = (p: P2) => p[0] < 50
  const a = scatter(area, 50, no, 7)
  expect(a).toEqual(scatter(area, 50, no, 7)); expect(a.length).toBeGreaterThan(0)
  expect(a.every(p => p[0] >= 50)).toBe(true)
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. `fetch-assets.ts` hanya mengunduh isi tabel ke `data/assets`, memeriksa ukuran, lalu mengubah gambar ke WebP di `public/assets` lewat ffmpeg (karakter maksimal 2048 px). Pilih dua karakter berpakaian kasual paling muda dari gambar pratinjau Rocketbox; keduanya harus berbeda.
- [ ] **Step 3:** Fasad otomatis: dinding memakai tekstur dalam skala meter, ditambah baris jendela 3D-semu per lantai lewat `onBeforeCompile` (petak jendela 2,4 x 1,5 m tiap 3,5 m, kaca lebih licin daripada dinding). Rumah memakai atap genteng miring; bangunan kampus atap datar berbibir. Variasi warna dinding ditentukan dari `id`.
- [ ] **Step 4:** Tanaman: tiga jenis pohon ez-tree sebagai `InstancedMesh` di sekitar danau dan jalur kampus; rumput hanya dalam 40 m dari kamera. `blocked` menolak bangunan, jalan, dan air.
- [ ] **Step 5:** `npm test` LULUS. `npm run build`, lalu `du -sh dist`: maksimal 60 MB.
- [ ] **Step 6:** `node tools/bench.ts`: `low1Fps` minimal 30 pada tingkat sedang. Catat di `docs/bench.md`.
- [ ] **Step 7:** Isi `CREDITS.md` (nama, sumber, lisensi). Commit `feat: material, langit, dan tanaman realistis`.

### Task 6: Pemain dan kamera

**Files:** Create `src/player/collision.ts`, `movement.ts`, `input.ts`, `character.ts`, `camera.ts`; Test `tests/player.test.ts`

**Interfaces (Produces):**

```ts
class Collider { constructor(rings: P2[][]); blocked(p: P2, r: number): boolean; move(from: P2, to: P2, r: number): P2; nearestFree(p: P2, r: number): P2 }
nearestRoadPoint(p: P2, roads: Road[]): P2
interface InputState { x: number; z: number; run: boolean }
class Input { constructor(target: EventTarget); state(): InputState; onInteract?: () => void }
interface Mover { pos: P2; heading: number; speed: number }
step(m: Mover, i: InputState, camYaw: number, dt: number, c: Collider): Mover
loadCharacter(name: string): Promise<{ object: THREE.Object3D; play(a: 'idle'|'walk'|'run'|'talk'|'wave'): void; update(dt: number): void }>
class FollowCamera { yaw: number; pitch: number; update(target: THREE.Vector3, dt: number, c: Collider): void }
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const c = new Collider([[[0,0],[10,0],[10,10],[0,10]]])
test('dinding menahan dan pemain meluncur menyusurinya', () => {
  const p = c.move([-1, 5], [1, 6], 0.35)
  expect(p[0]).toBeLessThanOrEqual(-0.34); expect(p[1]).toBeGreaterThan(5)
})
test('langkah besar tidak menembus gedung', () => {
  expect(c.move([-1, 5], [20, 5], 0.35)[0]).toBeLessThan(0)
})
test('posisi di dalam gedung digeser ke tempat bebas', () => {
  expect(c.blocked(c.nearestFree([5, 5], 0.35), 0.35)).toBe(false)
})
test('jeda panjang dibatasi 0,1 detik', () => {
  const open = new Collider([]), m = { pos: [0,0] as P2, heading: 0, speed: 1.6 }
  const n = step(m, { x: 0, z: -1, run: false }, 0, 30, open)
  expect(Math.hypot(...n.pos)).toBeLessThan(0.2)
})
test('lari lebih cepat, diagonal tidak lebih cepat dari lurus', () => {
  const open = new Collider([])
  const go = (i: InputState) => { let m: Mover = { pos: [0,0], heading: 0, speed: 0 }; for (let k = 0; k < 120; k++) m = step(m, i, 0, 1/60, open); return m.speed }
  expect(go({ x: 0, z: -1, run: false })).toBeCloseTo(1.6, 1)
  expect(go({ x: 1, z: -1, run: false })).toBeCloseTo(1.6, 1)
  expect(go({ x: 0, z: -1, run: true })).toBeCloseTo(4.5, 1)
})
test('kehilangan fokus melepas semua tombol', () => {
  const t = new EventTarget(), i = new Input(t)
  t.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyW' }))
  expect(i.state().z).toBe(-1)
  t.dispatchEvent(new Event('blur'))
  expect(i.state().z).toBe(0)
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. `Collider` memakai kisi 20 m; `move` memecah langkah menjadi maksimal 0,2 m. Danau dan semua bangunan menjadi cincin tabrakan.
- [ ] **Step 3:** `character.ts` memakai `FBXLoader`, skala 0.01, material dipasang manual dari WebP, dan membuang gerak maju pada tulang akar supaya animasi berjalan di tempat. Kecepatan animasi mengikuti `speed`. Perpindahan animasi 0,2 detik. Bila model gagal dimuat, pakai kapsul polos.
- [ ] **Step 4:** Kamera: jarak 3,2 m, tinggi bidikan 1,5 m, mouse dengan pointer lock, memendek saat terhalang gedung.
- [ ] **Step 5:** Pemain mulai di tepi Danau Galau lewat `nearestFree`. `npm test` LULUS. Mainkan di browser: jalan, lari, tabrak Tokong Nanas, tepi danau; kaki tidak tampak meluncur.
- [ ] **Step 6:** Commit `feat: karakter pemain dan kamera`.

### Task 7: Gedung Tokong Nanas

**Masukan pemilik:** 2-4 foto Tokong Nanas (depan, samping, dekat). Bila belum ada, cari foto publik sebagai acuan bentuk saja, jangan simpan di proyek, dan tandai hasilnya "perlu dicek pemilik".

**Files:** Create `src/world/tokongNanas.ts`; Modify `src/main.ts`; Test `tests/tokongNanas.test.ts`

**Interfaces:** Consumes `Building`, `loadPbr`, `View.register`. Produces `createTokongNanas(b: Building): Promise<THREE.Group>`; id bangunan OSM: 1293369802.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
const map: MapData = JSON.parse(readFileSync('public/map.json', 'utf8'))
test('mengikuti denah OSM dan 10 lantai', async () => {
  const b = map.buildings.find(x => x.id === 1293369802)!
  const s = new THREE.Box3().setFromObject(await createTokongNanas(b)).getSize(new THREE.Vector3())
  expect(s.y).toBeGreaterThanOrEqual(35); expect(s.y).toBeLessThan(45)
  expect(s.x).toBeGreaterThan(29); expect(s.x).toBeLessThan(36)
})
```

- [ ] **Step 2:** `npm test` GAGAL. Tulis dulu daftar ciri dari foto di komentar atas berkas (pola fasad, warna, pintu masuk, mahkota atap), lalu modelkan tiap ciri itu dengan geometri sungguhan, bukan gambar. Papan nama bertulisan "Gedung Tokong Nanas" tanpa logo.
- [ ] **Step 3:** Masukkan id ke `skip` di `buildBuildings`. `npm test` LULUS. Bandingkan tangkapan layar dengan foto dari sudut yang sama.
- [ ] **Step 4:** Commit `feat: model Gedung Tokong Nanas`.

### Task 8: Bertemu Ario

**Files:** Create `src/story/dialogue.ts`, `src/story/ario.ts`, `src/ui/menu.ts`; Modify `src/ui/hud.ts`, `src/main.ts`; Test `tests/dialogue.test.ts`, `tests/e2e/ario.spec.ts`

**Interfaces (Produces):**

```ts
interface Line { who: string; text: string; next?: string; choices?: { text: string; next: string }[]; event?: 'sore' }
type Script = Record<string, Line>
class Dialogue { constructor(s: Script, start: string, vars: { nama: string }); current: Line | null; advance(): void; choose(i: number): void; onEvent?: (e: 'sore') => void }
validate(s: Script, start: string): string[]  // daftar kesalahan
```

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test('naskah Ario utuh: tidak ada tujuan hilang atau baris tak terjangkau', () => {
  expect(validate(ario, 'mulai')).toEqual([])
})
test('nama pemain masuk ke teks dan pilihan bercabang', () => {
  const d = new Dialogue({ a: { who: 'Ario', text: 'Halo {nama}', choices: [{ text: 'x', next: 'b' }] }, b: { who: 'Ario', text: 'ok' } }, 'a', { nama: 'Alfan' })
  expect(d.current!.text).toBe('Halo Alfan')
  d.advance(); expect(d.current!.text).toBe('Halo Alfan') // harus memilih dulu
  d.choose(0); expect(d.current!.text).toBe('ok')
  d.advance(); expect(d.current).toBeNull()
})
```

- [ ] **Step 2:** `npm test` GAGAL, lalu implementasikan. Naskah sekitar 10 baris: Ario ramai dan suka mengajak; bertemu saat PKKMB di Danau Galau; satu pilihan pemain; berakhir dengan ajakan melihat Tokong Nanas dan event `sore`. Tyxco belum disebut karena namanya baru lahir di bab 2.
- [ ] **Step 3:** Layar awal meminta nama (bawaan "Alfan", maksimal 20 huruf, kosong kembali ke "Alfan") dan tombol "Mulai". Teks ditulis lewat `textContent`. Dalam jarak 2,5 m dari Ario muncul "E - Ngobrol". Selama dialog, pemain diam, Ario menghadap pemain dan memakai animasi `talk`.
- [ ] **Step 4:** Menu Esc: Lanjut, Grafis (Rendah, Sedang, Tinggi; memuat ulang halaman, pilihan disimpan di `localStorage`), dan "Kembali ke jalan terdekat" lewat `nearestRoadPoint` lalu `nearestFree`.
- [ ] **Step 5:** Tes e2e: isi nama "Budi", mulai, pindahkan pemain ke Ario lewat `window.__test.teleport` (hanya ada di mode dev), tekan E, lihat "Budi" di dialog, selesaikan dialog, `window.__test.time()` menjadi `'sore'`, tanpa error konsol.
- [ ] **Step 6:** `npm test` dan `npx playwright test` LULUS. Commit `feat: pertemuan dengan Ario`.

### Task 9: Penilaian pemilik

- [ ] **Step 1:** Jalankan semua tes, `npm run build`, `du -sh dist`, dan `node tools/bench.ts` untuk ketiga tingkat grafis. Catat angka di `docs/bench.md`.
- [ ] **Step 2:** Ambil tangkapan layar siang dan sore di Danau Galau dan Tokong Nanas; perbaiki cacat yang terlihat (celah, kedip, tekstur meregang, benda melayang).
- [ ] **Step 3:** Tulis `README.md`: cara menjalankan (`npm install`, `npm run dev`) dan kontrol. Commit `docs: cara menjalankan`.
- [ ] **Step 4:** Serahkan ke pemilik beserta angka fps dan tangkapan layar. **Berhenti sampai ia setuju**, baru tulis plan tahap 2.
