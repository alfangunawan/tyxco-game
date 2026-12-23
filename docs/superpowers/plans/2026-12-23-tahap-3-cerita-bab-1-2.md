# Tahap 3: Sistem Cerita dan Bab 1-2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemain menjalani semester 1 dan 2 dari kamar asrama sampai nama Tyxco lahir di Warteg Danis, dengan misi, pilihan, status, dan progres yang tersimpan.

**Architecture:** Cerita adalah data: tiap bab berisi misi, tiap misi berisi langkah, dan satu mesin murni (`Story`) memajukannya tanpa tahu apa pun soal Three.js. `src/play.ts` menghubungkan langkah itu ke dunia 3D: memindahkan pemain, menaruh teman, membuka percakapan, dan menjalankan mini-game. Interior adalah ruang terpisah di sekitar titik (0, 0); selagi pemain di dalam, seluruh dunia luar disembunyikan.

**Tech Stack:** Sama dengan tahap 2, tanpa pustaka baru: TypeScript 7.1, Vite 8.4, Vitest 5.1, three 0.187, n8ao 2.1, Playwright 1.66.

**Spec:** `docs/superpowers/specs/2026-12-23-perjalanan-mahasiswa-telu-design.md` (bagian 4 Interior, 5, 6, 8, 9, 11, dan 10 butir 3)

## Cakupan

Masuk: mesin misi, dialog bercabang dengan syarat dan akibat, empat status, simpan/muat, potret kenangan, keenam anggota Tyxco, makan di dua warung, kamar asrama, ruang kelas/lab, bab 1 dan 2 lengkap, dan dua mini-game.

Tidak masuk: bab 3-8, kos, ruang sidang, malam, dan hujan (tahap 4); ending, julukan, dan suara (tahap 5).

Sesudah bab 2, layar menampilkan "Bersambung ke semester 3" dan kampus bisa dijelajahi bebas. Motor terkunci selama bab 1-2 sesuai spec, lalu terbuka di jelajah bebas supaya tetap bisa dipakai.

## Cerita

Semuanya fiksi. Lama bermain sekitar 12 menit. Nama pemain mengikuti isian di awal.

**Bab 1, Semester 1: "Maba"** (misi "Hari pertama": 1-3; misi "Kelompok tujuh": 4-5)
1. *Hari pertama.* Kamar asrama, pagi. Pemain mengambil kartu nama PKKMB di meja, lalu keluar. Barisan maba sudah jalan duluan.
2. *Kejar barisan (mini-game).* Kejar barisan dari asrama dan tetap di dekatnya sampai Danau Galau, sekitar 75 detik. Tertinggal: datang telat dan disoraki Ario, cerita tetap lanjut.
3. *Ketemu Ario.* Percakapan yang sekarang sudah ada, dengan sambutan berbeda bila telat.
4. *Kelompok tujuh.* Di depan Tokong Nanas, Ario mengenalkan Danis (lapar), Zharif (sudah mencatat jadwal), Alifio (menggambar logo kelompok), dan Fadhlan (cuma mengangguk, lalu melempar satu kalimat yang bikin semua tertawa). **Keputusan:** jadi ketua kelompok (relasi naik, energi turun) atau bantu Zharif menyusun tugas (nilai naik).
5. *Sore di Danau Galau.* Berenam di tepi danau. Janji pertama: kalau lapar, cari Danis. Potret kenangan bab 1.

**Bab 2, Semester 2: "Tyxco"** (misi "Praktikum": 1-2; misi "Makan bareng": 3-4)
1. *Praktikum (mini-game).* Lab di Tokong Nanas, duduk di sebelah Zharif. Susun potongan kode untuk tiga soal dalam 150 detik.
2. *Besok kuis.* **Keputusan:** belajar dulu dengan Zharif (nilai naik) atau langsung makan dengan Danis (relasi dan energi naik). Dua-duanya berakhir di warteg.
3. *Berangkat.* Jalan kaki sendiri, atau ikut rombongan dengan transisi singkat.
4. *Tyxco lahir.* Berenam di Warteg Danis. Lelucon pertama: Danis disangka pemilik warteg. Grup chat mereka masih bernama "Kelompok 7 (fix) (fix banget)". Seharian Danis melontarkan satu candaan, "tyxco", dan yang lain ikut-ikutan menyebutnya sampai keceplosan memanggil satu sama lain begitu. Akhirnya kata itu dijadikan nama grup. Potret kenangan bab 2.

Asal-usul nama Tyxco mengikuti cerita pemilik: berawal dari candaan Danis yang terus disebut-sebut. Kata itu aslinya sebutan yang sedikit rasis untuk orang pribumi, dan circle ini memakainya untuk diri mereka sendiri. Di game artinya tidak dijelaskan; cukup satu kalimat, "Artinya nggak usah dijelasin ke orang luar." Kata itu hanya dipakai sebagai nama circle, tidak pernah untuk mengejek tokoh lain, dan tidak ada tokoh dari etnis tertentu yang dijadikan bahan lelucon.

### Wajah Tyxco

| Tokoh | Model Rocketbox | Penampilan |
|---|---|---|
| Danis | `Male_Adult_01` | Polo garis, celana pendek |
| Zharif | `Male_Adult_08` | Kemeja biru muda, lengan digulung |
| Alifio | `Male_Adult_04` | Rambut kribo, jaket hitam |
| Fadhlan | `Male_Adult_20` | Hoodie cokelat |

Bila pemain mengganti nama, wajahnya tetap sama dan nama Alfan tidak muncul di mana pun.

## Global Constraints

- Tampilan realistis, tidak low-poly atau kartun.
- Atribusi "© OpenStreetMap contributors" selalu terlihat, juga di dalam ruangan.
- Game tidak memanggil server OSM ketika dimainkan. Rute dihitung dari `map.json`.
- MacBook Air M2, 1080p di Chrome, grafis sedang: target 60 fps, 1% terendah minimal 30 fps, juga saat enam orang duduk di warteg dan saat barisan berjalan.
- Muatan awal maksimal 60 MB. Teman, ruangan, dan perabot baru dimuat setelah "Mulai", di balik kartu bab.
- Tanpa logo resmi kampus, merek waralaba, atau nama usaha asli warung.
- Teks berbahasa Indonesia santai, tanpa pengisi suara. Tidak ada layar "game over".
- Mini-game yang gagal tetap melanjutkan cerita dan boleh diulang. Uang tidak pernah menghalangi misi.
- Dijalankan lokal, tidak diunggah. Tidak ada data pemain yang dikirim ke mana pun.
- Aset pihak ketiga hanya yang ada di tabel berikut, setelah pemilik mengizinkan unduhan, dan dicatat di `CREDITS.md`.
- Satuan meter, x ke timur, z ke selatan, y ke atas; titik asal lintang -6.9750, bujur 107.6310.

### Aset yang perlu izin

| Aset | Sumber | Lisensi | Unduhan | Di dalam game | Untuk |
|---|---|---|---|---|---|
| Karakter `Male_Adult_01` | Microsoft Rocketbox | MIT | 67,6 MB | ±3 MB | Danis |
| Karakter `Male_Adult_08` | Microsoft Rocketbox | MIT | 67,6 MB | ±3 MB | Zharif |
| Karakter `Male_Adult_04` | Microsoft Rocketbox | MIT | 67,7 MB | ±3 MB | Alifio |
| Karakter `Male_Adult_20` | Microsoft Rocketbox | MIT | 50,9 MB | ±2 MB | Fadhlan |
| Animasi `m_gestic_laugh_low` | Microsoft Rocketbox | MIT | 2,4 MB | 2,4 MB | Tertawa |
| Model `SchoolDesk_01` 1k | Poly Haven | CC0 | 0,4 MB | 0,4 MB | Meja kelas |
| Model `SchoolChair_01` 1k | Poly Haven | CC0 | 0,5 MB | 0,5 MB | Kursi kelas |
| Model `plastic_monobloc_chair_01` 1k | Poly Haven | CC0 | 2,0 MB | 2,0 MB | Kursi kamar |
| Tekstur `cotton_jersey` 1k | Poly Haven | CC0 | 2,2 MB | 2,2 MB | Seprai, bantal, tirai |
| Tekstur `ash_veneer` 1k | Poly Haven | CC0 | 1,8 MB | 1,8 MB | Lemari dan meja belajar |

Total unduhan ±263 MB, hampir semuanya tekstur mentah karakter yang diperkecil sebelum masuk game. Tambahan di dalam game ±20 MB. Ranjang susun, lemari, komputer, papan tulis, dan proyektor dimodelkan lewat kode tanpa merek.

## Review Focus

1. Halaman dimuat ulang di tengah misi: misi diulang dari awalnya, dan status tidak bertambah dua kali (Task 1).
2. Simpanan rusak, versi lama, atau penyimpanan browser penuh/ditolak: game tetap bisa dimainkan, bukan layar kosong (Task 1).
3. Menekan Esc, membuka peta, atau pindah tab saat mini-game: waktunya berhenti (Task 5 dan 6).
4. "Kembali ke jalan terdekat" saat berada di dalam ruangan: pemain kembali ke pintu ruangan itu, bukan terlempar ke jalan dengan dunia luar tersembunyi (Task 4).
5. Model teman atau perabot gagal dimuat: penggantinya tampil dan misi tetap bisa diselesaikan (Task 3 dan 4).

## Struktur Berkas

| Berkas | Tanggung jawab |
|---|---|
| `src/story/status.ts` | Empat status dan akibat (murni) |
| `src/story/dialogue.ts` | Percakapan; ditambah syarat, akibat, dan pilihan yang diingat |
| `src/story/story.ts` | Mesin bab, misi, dan langkah (murni) |
| `src/story/save.ts` | Simpan, muat, hapus, dan potret kenangan |
| `src/story/{bab1,bab2,makan}.ts` | Naskah; `ario.ts` dilebur ke `bab1.ts` |
| `src/map/route.ts` | Rute lewat jalan, diangkat dari `tools/play.ts` |
| `src/player/cast.ts` | Memuat, menempatkan, dan menggerakkan teman |
| `src/world/rooms.ts` | Kamar asrama dan kelas/lab |
| `src/games/barisan.ts`, `src/games/praktikum.ts` | Aturan mini-game (murni) |
| `src/ui/{hud,menu,praktikum}.ts` | Tujuan, status, kartu bab, layar praktikum |
| `src/play.ts` | Pemain, motor, interaksi, dan pelaksana langkah; dipindah dari `src/main.ts` |
| `src/main.ts` | Memuat dunia, lalu menyerahkan ke `play.ts` |

---

### Task 1: Status, mesin cerita, dan simpanan

**Files:** Create `src/story/{status,story,save}.ts`; Modify `src/story/dialogue.ts`; Test `tests/status.test.ts`, `tests/story.test.ts`, `tests/save.test.ts`, `tests/dialogue.test.ts`

**Interfaces (Produces):**
- `Status = { nilai: number[]; energi: number; uang: number; relasi: number }`, dengan energi dan relasi 0-100 dan uang dalam ribuan rupiah. `START: Status = { nilai: [], energi: 80, uang: 500, relasi: 20 }`
- `Effect = { semester?: number; nilai?: number; energi?: number; uang?: number; relasi?: number }`: `semester` membuka semester baru dengan nilai dasar itu, `nilai` menambah semester yang berjalan. `apply(s: Status, e: Effect): Status`; `ipk(s: Status, selesai = s.nilai.length): number | null` menghitung hanya semester yang sudah selesai
- `Line` ditambah `when?: Condition`; `Choice` ditambah `effect?: Effect` dan `remember?: [key: string, value: string]`; `Condition = { key: string; is: string } | { relasi: number }`. Baris yang syaratnya tidak terpenuhi dilewati ke `next`.
- `PlaceId = 'kamar' | 'asrama' | 'danau' | 'nanas' | 'kelas' | 'warteg' | 'tanjakan'`; `CastId = 'ario' | 'danis' | 'zharif' | 'alifio' | 'fadhlan'`
- `Step = { kind: 'pergi'; to: PlaceId; text: string; ride?: string } | { kind: 'ambil'; at: PlaceId; text: string } | { kind: 'ngobrol'; who: CastId; at: PlaceId; with: CastId[]; text: string; script: Script } | { kind: 'main'; game: 'barisan' | 'praktikum'; text: string } | { kind: 'pindah'; to: PlaceId; time: TimeOfDay } | { kind: 'potret' }`. `ride` adalah teks tombol untuk ikut rombongan lewat transisi singkat. Percakapan di `warteg` dan `tanjakan` berlangsung sambil duduk.
- `Chapter = { title: string; semester: number; missions: { name: string; steps: Step[]; effect?: Effect }[] }`
- `class Story { constructor(chapters: Chapter[], save: Save); step: Step | null; chapter: Chapter | null; objective: string; status: Status; memory: Record<string, string>; finish(result?: Effect): void; toSave(): Save; onMission?: () => void }`
- `Save = { versi: 1; nama: string; bab: number; misi: number; status: Status; pilihan: Record<string, string> }`; `load(store: Storage): Save | 'rusak' | null`; `store(save: Save, s: Storage): boolean`; `erase(s: Storage): void`; `addPhoto(bab: number, jpeg: string, s: Storage): boolean`; `photos(s: Storage): Record<number, string>`

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
test('akibat dijepit di batasnya dan uang tidak pernah minus', () => {
  expect(apply({ ...START, energi: 95, uang: 10 }, { energi: 40, uang: -15 })).toMatchObject({ energi: 100, uang: 0 })
})
test('IPK rata-rata tiap semester, paling tinggi 4, kosong sebelum ada nilai', () => {
  expect(ipk(START)).toBeNull()
  expect(ipk({ ...START, nilai: [3.5, 3.0] })).toBeCloseTo(3.25)
  expect(ipk({ ...START, nilai: [3.5, 3.0] }, 1)).toBeCloseTo(3.5)
  expect(apply(apply(START, { semester: 3.2 }), { nilai: 0.9 }).nilai).toEqual([4])
})
test('muat ulang di tengah misi mengulang misi itu tanpa menggandakan status', () => {
  const a = new Story(CHAPTERS, fresh('Budi'))
  a.finish(); a.finish({ relasi: 10 })            // misi 1 selesai, tersimpan
  const saved = a.toSave()
  a.finish({ relasi: 10 })                        // di tengah misi 2
  expect(a.toSave()).toEqual(saved)
  expect(new Story(CHAPTERS, saved).status.relasi).toBe(saved.status.relasi)
})
test.each(['{', '{"versi":0}', '{"versi":1,"bab":-3}', '{"versi":1,"bab":0,"misi":99}', 'null'])('simpanan %s dilaporkan rusak', (text) => {
  expect(load(memoryStorage({ simpanan: text }))).toBe('rusak')
})
test('penyimpanan yang menolak tidak melempar galat', () => {
  expect(store(fresh('Budi'), throwingStorage())).toBe(false)
  expect(addPhoto(1, 'data:,', throwingStorage())).toBe(false)
})
test('baris bersyarat dilewati, akibat pilihan dikirim sekali', () => {
  const script: Script = {
    mulai: { who: 'Ario', text: 'Akrab.', when: { relasi: 50 }, next: 'tanya' },
    tanya: { who: 'Ario', text: 'Ikut?', choices: [{ text: 'Ikut', next: 'akhir', effect: { relasi: 5 }, remember: ['ikut', 'ya'] }] },
    akhir: { who: 'Ario', text: 'Sip.' },
  }
  const got: Effect[] = [], d = new Dialogue(script, 'mulai', { nama: 'Budi' }, { relasi: 20, memory: {} })
  d.onEffect = (e) => got.push(e)
  expect(d.current?.text).toBe('Ikut?')
  d.choose(0); d.choose(0)
  expect(got).toEqual([{ relasi: 5 }])
})
```

- [ ] **Step 2:** Jalankan `npx vitest run tests/status.test.ts tests/story.test.ts tests/save.test.ts tests/dialogue.test.ts`. Expected: gagal karena modul belum ada.
- [ ] **Step 3:** Implementasikan. Status hanya disimpan ketika sebuah misi selesai; di jelajah bebas sesudah bab terakhir, setiap perubahan langsung disimpan. `Dialogue` menerima konteks `{ relasi, memory }` dan menggantikan `onEvent` dengan `onEffect` dan `onRemember`; perubahan waktu menjadi langkah `pindah`. `CHAPTERS` di tes adalah dua misi pendek buatan, bukan naskah asli. `validate` juga memeriksa tujuan baris bersyarat.
- [ ] **Step 4:** Jalankan perintah yang sama. Expected: lulus.
- [ ] **Step 5:** Commit `feat: mesin cerita, status, dan simpanan`.

### Task 2: Pindahkan permainan ke play.ts, rute, dan antarmuka status

**Files:** Create `src/play.ts`, `src/map/route.ts`; Modify `src/main.ts`, `src/ui/{hud,menu,minimap}.ts`, `src/ui/style.css`, `src/player/movement.ts`, `tools/play.ts`; Test `tests/route.test.ts`, `tests/player.test.ts`, `tests/e2e/cerita.spec.ts`

**Interfaces:**
- Consumes: `Status`, `ipk`, `load`, `erase` (Task 1)
- Produces: `createRouter(map: MapData): (from: P2, to: P2) => P2[]`; `routeLength(path: P2[]): number`
- `Hud.showObjective(semester: number, text: string | null)`, `Hud.showStatus(s: Status | null)`, `Hud.chapterCard(title: string, subtitle: string, until: Promise<unknown>): Promise<void>`
- `Minimap.showGoal(goal: P2 | null, path: P2[])`: penanda tujuan dan garis rute di minimap dan peta besar
- `StartScreen` menerima `Save | 'rusak' | null`: tombol "Lanjut Semester N" dan "Mulai baru"; bila rusak, kalimat "Simpanan lama tidak terbaca. Mulai baru, ya."
- `PauseMenu`: tombol "Hapus progres", yang meminta satu klik konfirmasi lagi
- `step(…, tired?: boolean)`: saat energi 0, lari berubah menjadi jalan. Berlari memakai 1 energi tiap 50 m; berjalan dan naik motor tidak

- [ ] **Step 1:** Pindahkan kode pemain, motor, dan interaksi dari `main.ts` ke `play.ts` tanpa mengubah perilaku. Jalankan seluruh tes. Expected: 79 unit dan 12 e2e tetap lulus. Commit `refactor: pisahkan permainan dari pemuatan dunia`.
- [ ] **Step 2:** Tulis tes yang gagal.

```ts
test.each([['asrama ke danau', [-282, -425], [38, -186], 560], ['nanas ke tanjakan', [-105, -226], [-62, 512], 1350], ['nanas ke warteg', [-105, -226], [-205, 520], 1500]])(
  'rute %s wajar dan tidak menembus gedung', (_, from, to, most) => {
    const path = route(from, to)
    expect(routeLength(path)).toBeLessThan(most)
    for (const p of every2Meters(path)) expect(buildings.blocked(p, 0.4)).toBe(false)
  })
test('energi habis: tombol lari hanya berjalan', () => { expect(runFor(3, { tired: true }).speed).toBeCloseTo(WALK_SPEED) })
```

  E2e: IPK, energi, uang, relasi, tujuan, dan atribusi terlihat bersamaan pada 1280×720 tanpa saling menimpa; simpanan rusak tetap bisa mulai baru.
- [ ] **Step 3:** Implementasikan. Rute ke warteg sekarang 2.414 m karena jalannya terputus di OSM, jadi ujung jalan yang berjarak paling jauh 25 m dan tidak terhalang gedung atau air ikut disambungkan. `tools/play.ts` memakai `createRouter`.
- [ ] **Step 4:** Jalankan `npm test` dan `npx playwright test` bersamaan. Expected: semua lulus.
- [ ] **Step 5:** Commit `feat: tujuan, status, rute, dan menu lanjut`.

### Task 3: Tyxco

**Files:** Create `src/player/cast.ts`; Modify `src/player/character.ts`, `src/play.ts`, `tools/fetch-assets.ts`, `CREDITS.md`; Test `tests/cast.test.ts`

**Interfaces:**
- Consumes: `CastId`, `PlaceId` (Task 1), `Warung.seats` (tahap 2)
- Produces: `Action` ditambah `'laugh'`; `Character.gesture(action: 'talk' | 'laugh' | null)`: hanya badan atas, sehingga bisa dipakai sambil duduk
- `class Cast { load(ids: CastId[]): Promise<void>; place(id: CastId, pos: P2, heading: number, pose: 'berdiri' | 'duduk', y?: number): void; hide(id: CastId): void; walk(id: CastId, path: P2[], speed: number): void; speaker: CastId | null; near(pos: P2, distance: number): CastId | null; update(dt: number, player: P2): void }`
- `crowd(count: number): Promise<Character[]>`: salinan ringan dari karakter yang sudah dimuat, untuk barisan
- `circle(center: P2, facing: number, n: number): { pos: P2; heading: number }[]`

- [ ] **Step 1:** Unduh aset yang disetujui lewat `tools/fetch-assets.ts`. Expected: setiap ukuran cocok dengan tabel; `opacity_color` diperkecil ke 1024 px.
- [ ] **Step 2:** Tulis tes yang gagal: `circle` memberi jarak antarorang minimal 0,7 m dan semua menghadap ke tengah; tempat yang terhalang gedung digeser ke titik bebas; enam tempat duduk tiap warung berjarak minimal 0,5 m; model yang gagal dimuat diganti kapsul dan `near` tetap menemukannya.
- [ ] **Step 3:** Implementasikan dan jalankan `npm test`. Expected: lulus.
- [ ] **Step 4:** Foto keenam orang berdiri di tepi danau, duduk di Tanjakan, dan duduk di Warteg Danis. Kaki menapak lantai, badan tidak menembus meja, dan warna kulit wajar di siang dan sore.
- [ ] **Step 5:** Commit `feat: enam anggota Tyxco`.

### Task 4: Kamar asrama dan kelas/lab

**Files:** Create `src/world/rooms.ts`; Modify `src/play.ts`, `src/player/camera.ts`, `src/map/places.ts`, `src/world/sky.ts`; Test `tests/rooms.test.ts`, `tests/e2e/ruang.spec.ts`

**Interfaces:**
- Consumes: `Kit`, `loadPbr`, `loadModel`, `PlaceId`
- Produces: `Interior = { group: THREE.Group; walls: P2[][]; solids: P2[][]; spawn: Mover; door: P2; spots: Record<string, { pos: P2; heading: number }>; height: number }`
- `createDormRoom(paint: RoomPaint): Interior` (4,2 × 6 m, tinggi 2,9 m), `createLab(paint: RoomPaint): Interior` (9 × 11 m, tinggi 3,4 m, 24 kursi)
- `DOORS: Record<'kamar' | 'kelas', P2>` di `places.ts`: pintu Asrama Putra Gedung 1 (`1293369773`) dan kanopi timur Tokong Nanas
- `enter(room: 'kamar' | 'kelas')` dan `leave()` di `play.ts`, keduanya lewat layar gelap

- [ ] **Step 1:** Tulis tes yang gagal: dari `spawn` pemain bisa mencapai `door` dan setiap `spots` (penelusuran petak 0,2 m dengan radius 0,35); setiap titik di luar dinding tidak terjangkau; segitiga tiap ruang di bawah 60.000; `DOORS` berada di luar gedung dan paling jauh 6 m dari dindingnya. E2e: masuk dan keluar kamar mengembalikan pemain ke pintu; "Kembali ke jalan terdekat" di dalam kamar menaruhnya di `spawn` kamar; memblokir semua berkas perabot tidak menghentikan masuk.
- [ ] **Step 2:** Implementasikan kamar: dua ranjang susun besi, dua meja belajar, lemari kayu, kursi plastik, tirai, stopkontak, dan barang pindahan (koper, kardus, galon). Matahari masuk lewat jendela.
- [ ] **Step 3:** Implementasikan lab: enam baris meja dengan monitor dan papan ketik, papan tulis, layar proyektor, AC, dan lampu plafon.
- [ ] **Step 4:** Jalankan `npm test` dan `npx playwright test tests/e2e/ruang.spec.ts` bersamaan. Expected: lulus. Foto kedua ruang dari dua sudut; kamera tidak menembus dinding, dan tidak ada bagian ruang yang gelap total.
- [ ] **Step 5:** Commit `feat: kamar asrama dan lab`.

### Task 5: Bab 1 dan kejar barisan

**Files:** Create `src/games/barisan.ts`, `src/story/bab1.ts`; Delete `src/story/ario.ts`; Modify `src/play.ts`, `tests/dialogue.test.ts`, `tests/e2e/ario.spec.ts`; Test `tests/barisan.test.ts`, `tests/e2e/cerita.spec.ts`

**Interfaces:**
- Consumes: `Story`, `createRouter`, `crowd`, `Cast`, `Interior`
- Produces: `Barisan = { travelled: number; behind: number; state: 'jalan' | 'sampai' | 'tertinggal' }`; `advance(b: Barisan, path: P2[], player: P2, dt: number): Barisan`; `BAB1: Chapter`

Aturan: barisan delapan orang berjalan 2,2 m/s di 165 m terakhir rute asrama-danau. Pemain mulai 25 m di belakang. Jarak lebih dari 18 m dari ekor barisan selama 12 detik berarti tertinggal; hitungannya baru mulai setelah pemain pernah mengejar atau 20 detik berlalu. Sampai: `nilai` semester 1 +0,2 dan relasi +5. Dasar nilai semester 1 adalah 3,2; pilihan menyusun tugas +0,25; pilihan ketua relasi +12 dan energi -10.

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
test('berlari mengejar lalu ikut sampai danau', () => { expect(simulate({ speed: RUN_SPEED }).state).toBe('sampai') })
test('diam di tempat berarti tertinggal, bukan macet', () => { expect(simulate({ speed: 0 }).state).toBe('tertinggal') })
test('waktu berhenti saat dijeda', () => { expect(advance(b, path, far, 0)).toEqual(b) })
test('naskah bab 1 sah dan tidak menyebut nama Alfan', () => {
  for (const s of scripts(BAB1)) { expect(validate(s, 'mulai')).toEqual([]); expect(JSON.stringify(s)).not.toContain('Alfan') }
})
test('semua kombinasi pilihan bab 1 mencapai akhir bab', () => { expect(playAll([BAB1]).every((r) => r.step === null)).toBe(true) })
```

- [ ] **Step 2:** Implementasikan aturan, tampilan barisan, dan naskah menurut bagian Cerita. Setiap percakapan paling banyak 12 baris. Setelah gagal, tersedia "Coba lagi" dan "Lanjut aja".
- [ ] **Step 3:** E2e: main bab 1 dari kamar sampai potret kenangan dengan nama "Budi", menekan Esc di tengah barisan, dan memuat ulang halaman di tengah misi "Kelompok tujuh". Expected: misi itu dimulai lagi dari awalnya dan status sama persis dengan akhir misi pertama.
- [ ] **Step 4:** Jalankan seluruh tes. Expected: lulus. Commit `feat: bab 1 dan kejar barisan`.

### Task 6: Bab 2, praktikum, dan makan bareng

**Files:** Create `src/games/praktikum.ts`, `src/ui/praktikum.ts`, `src/story/{bab2,makan}.ts`; Modify `src/play.ts`, `src/ui/style.css`; Test `tests/praktikum.test.ts`, `tests/story.test.ts`, `tests/e2e/cerita.spec.ts`

**Interfaces:**
- Consumes: semua dari Task 1-5
- Produces: `Soal = { tujuan: string; potongan: string[]; urutan: number[][] }`; `SOAL: Soal[]` (tiga); `Praktikum = { soal: number; susunan: number[]; benar: number; sisa: number; selesai: boolean }`; `pilih`, `batal`, `periksa`, `detik` sebagai fungsi murni atas `Praktikum`; `BAB2: Chapter`; `MAKAN: Record<number, Record<'warteg' | 'tanjakan', Script>>`
- `eat(s: Status, first: boolean): Status`

Aturan: 150 detik untuk tiga soal: rata-rata nilai, nilai terbesar, dan cek login. Potongan dipilih dengan klik atau tombol angka; Backspace membatalkan. Jawaban salah menunjukkan baris pertama yang keliru dan boleh dicoba lagi. Nilai semester 2 adalah 3,0 + 0,25 per soal benar, ditambah 0,2 bila belajar dulu. Makan: uang -15, energi +40, relasi +5 hanya sekali tiap bab; bila uang kurang dari 15, Danis mentraktir. Awal bab 2: uang +500. Istirahat di ranjang kamar: energi penuh.

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
test('setiap urutan yang dianggap benar memakai semua potongan sekali', () => {
  for (const { potongan, urutan } of SOAL) for (const u of urutan) expect([...u].sort((a, b) => a - b)).toEqual(potongan.map((_, i) => i))
})
test('waktu habis menyelesaikan praktikum dengan jumlah benar apa adanya', () => { expect(detik(p, 999)).toMatchObject({ selesai: true, benar: 1 }) })
test('uang kosong tetap bisa makan', () => { expect(eat({ ...START, uang: 0 }, true)).toMatchObject({ uang: 0, energi: 100 }) })
test('makan berkali-kali tidak menumpuk relasi', () => { expect(eat(s, false).relasi).toBe(s.relasi) })
test('semua kombinasi pilihan dan hasil mini-game mencapai akhir bab 2', () => {
  const all = playAll([BAB1, BAB2])
  expect(all.length).toBeGreaterThanOrEqual(16)
  for (const r of all) { expect(r.step).toBeNull(); expect(r.status.nilai).toHaveLength(2) }
})
```

- [ ] **Step 2:** Implementasikan aturan, layar praktikum, makan, dan naskah. Pemain dan kelima temannya duduk di `seats`; yang bicara memakai `gesture('talk')`, dan lelucon memicu `gesture('laugh')`. Sesudah bab 2 muncul kartu "Bersambung ke semester 3", lalu jelajah bebas dengan motor.
- [ ] **Step 3:** E2e: main bab 2 dari lab sampai kartu "Bersambung"; Esc di tengah praktikum menghentikan waktu; seluruh praktikum bisa diselesaikan hanya dengan keyboard; motor tidak bisa dinaiki sebelum bab 2 selesai dan bisa sesudahnya. Tes motor tahap 2 dijalankan dalam jelajah bebas.
- [ ] **Step 4:** Jalankan seluruh tes. Expected: lulus. Commit `feat: bab 2, praktikum, dan makan bareng`.

### Task 7: Main penuh, kelancaran, dan serah terima

**Files:** Modify `tools/play.ts`, `src/bench.ts`, `README.md`, `docs/bench.md`, `CREDITS.md`

- [ ] **Step 1:** `tools/play.ts` memainkan bab 1 dan 2 lewat tombol, tanpa teleport kecuali memakai pilihan "ikut rombongan", dan memotret setiap misi. Expected: mencapai "Bersambung" tanpa galat konsol; catat lama bermainnya.
- [ ] **Step 2:** Tambahkan dua titik ke bench: `warteg-berenam` dan `barisan`. Jalankan sendirian. Expected: grafis sedang rata-rata minimal 55 fps dan 1% terendah minimal 30 fps di setiap titik; bila kurang, sederhanakan bayangan dan jumlah orang di barisan, lalu ukur lagi.
- [ ] **Step 3:** Jalankan `npx tsc --noEmit`, `npm test`, `npm run build`, dan `npx playwright test`. Expected: semua lulus dan muatan awal di bawah 60 MB.
- [ ] **Step 4:** Perbarui README, kredit, dan catatan bench. Commit `docs: tahap 3`.
- [ ] **Step 5:** Serahkan ke pemilik dengan foto dan angka fps. **Pekerjaan berhenti di sini sampai ia setuju.**
