# Tahap 5: Wisuda, Suara, dan Penghalusan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerita tamat di hari wisuda dengan rasa senang, dan seluruh game bersuara: tokoh berbicara, musik, dan suara sekitar.

**Architecture:** Hari wisuda adalah bab ke-9 di daftar yang sama, jadi simpanan tahap 4 yang sudah tamat otomatis membukanya. Naik panggung memakai antarmuka `MiniGame`; putaran kenangan dan kredit menjadi dua jenis langkah baru. Suara tokoh dan musik dibuat sekali di laptop oleh `tools/suara.ts` lewat Google AI Studio, lalu game hanya memutar berkas jadinya; baris tanpa berkas tetap tampil sebagai teks.

**Tech Stack:** Sama dengan tahap 4, tanpa pustaka baru: TypeScript 7.1, Vite 8.4, Vitest 5.1, three 0.187, Playwright 1.66, Web Audio bawaan browser. Di luar game: ffmpeg dan Gemini API (`gemini-3.8-flash-tts`, `lyria-3.5`).

**Spec:** `docs/superpowers/specs/2026-12-23-perjalanan-mahasiswa-telu-design.md` (bagian 4 Interior, 6, 7, 8, 9, 10 butir 5, dan 11)

## Cakupan

Masuk: bab "Hari Wisuda", aula Convention Hall, toga, empat julukan, foto di Danau Galau, putaran kenangan, makan terakhir, kredit, suara tokoh, musik, suara sekitar, pengaturan suara, dan penghalusan performa.

Ikut dibereskan dari catatan tahap sebelumnya: galat saat pindah tempat tidak lagi membuat game macet; pesan HP bisa dibuka sambil naik motor; rute Rektorat tidak menembus tiang; jelajah bebas tidak membeku sesaat di awal; setelah Esc di layar gelap muncul petunjuk klik; teman yang sedang di tempat lain tidak ikut makan di bab 7.

Tidak masuk: sinkron bibir, unggah ke internet, dan cerita setelah lulus.

Dua hal yang ditafsirkan dari spesifikasi: toga dipakai sejak berangkat dari kos, dan "toga dipasang" di panggung berarti rektor memindahkan kuncirnya. Spesifikasi menulis "tanpa pengisi suara"; itu diganti atas permintaan pemilik.

## Cerita

Semuanya fiksi, sekitar 8 menit. Kartu bab: "Hari Wisuda".

1. **Misi "Toga"** (kos, siang). Berenam berebut cermin. Danis bertanya di mana kantong toganya, untuk telur. Zharif sudah menghitung berapa langkah dari kursi ke panggung. **Keputusan:** siapa yang diceritakan lebih dulu kalau nanti ditanya kesannya kuliah, Tyxco atau diri sendiri di semester satu (diingat di `kesan`; mengubah ucapan di meja makan terakhir). Layar gelap, lalu berenam sudah bertoga di depan Convention Hall.
2. **Misi "Dipanggil"** (aula, siang). Duduk berenam di baris depan. Rektor menyambut dalam tiga kalimat. Nama kelima teman dipanggil satu per satu dan tiap orang disoraki. Lalu nama pemain: ia berjalan sendiri ke panggung, tepuk tangan makin keras selama ia mendekat, kuncirnya dipindahkan, dan layar panggung menampilkan namanya, IPK, dan julukannya. Danis berteriak paling kencang.
3. **Misi "Danau Galau"** (sore). Foto berenam di tepi danau tempat semuanya mulai, topi dilempar ke udara. Setelah itu putaran kenangan: delapan potret dari delapan bab, lalu foto barusan.
4. **Misi "Meja yang sama"** (Warteg Danis, sore). Makan terakhir sebagai mahasiswa. Obrolannya berbeda menurut julukan dan `kesan`. Danis membayar semuanya untuk pertama kali. Tidak ada perpisahan sedih: mereka sudah menentukan jadwal makan minggu depan. Lalu kredit.

Setelah kredit: kartu "Kampusnya masih di sini. Mampir kapan saja.", lalu jelajah bebas dengan pakaian biasa.

### Julukan

Diperiksa berurutan saat pemain naik panggung dan disimpan di ingatan `julukan`.

| Julukan | Syarat | Ucapan di panggung dan meja makan |
|---|---|---|
| Cumlaude | IPK 3,51 ke atas | Zharif bangga datanya tepat; Danis minta IPK-nya dibagi rata |
| Founder | `lomba` bernilai `menang` | Alifio sudah menyiapkan logo usaha bersama |
| Aktivis | `jalan` bernilai `panitia` dan relasi minimal 60 | Separuh aula ikut bersorak karena kenal |
| Pejuang | Selain itu | Mereka yang sidang lebih dulu menunda daftar wisuda supaya bisa bareng |

Relasi cabang panitia berkisar 40 sampai 83 tanpa bonus makan, jadi batas 60 membedakan yang sering kumpul dari yang jarang.

## Suara

**Tokoh.** Setiap baris percakapan langsung dan pertanyaan kuis dibacakan. Pesan HP dan tombol pilihan tidak. Baris yang menyebut `{nama}` direkam dua kali: dengan "Alfan", dan tanpa nama untuk pemain yang memakai nama lain. Menekan E menghentikan suara dan melanjutkan.

| Tokoh | Suara Gemini | Gaya |
|---|---|---|
| Pemain | Achird | ramah, sedikit pelan |
| Ario | Puck | ramai, cepat |
| Danis | Zubenelgenubi | santai, agak malas |
| Zharif | Iapetus | jelas, teliti |
| Alifio | Sadachbia | ceria |
| Fadhlan | Enceladus | tenang, pelan |
| Bu Ratna | Vindemiatrix | lembut, tegas |
| Pak Hendra | Charon | tenang, menjelaskan |
| Pak Surya | Algenib | berat, ramah |
| Penjual, pembeli lain | Sulafat | hangat |
| Rektor | Gacrux | dewasa, resmi |
| Pembawa acara | Kore | lantang, resmi |

**Musik (instrumental, `lyria-3.5`):** `santai` (menu dan awal bab), `malam`, `wisuda` (naik panggung dan putaran kenangan), `kredit`. Selama jalan kaki lebih sering terdengar suara sekitar daripada musik.

**Sekitar:** burung siang dan sore, jangkrik malam, hujan (redam di dalam ruangan), orang makan di warung, keramaian aula, langkah kaki menurut permukaannya, mesin motor menurut lajunya, bunyi tombol, tepuk tangan, dan sorakan.

### Biaya Google

Harga dari halaman resmi, diperiksa 24 Desember 2026: suara $9 per sejuta token audio (25 token per detik) **sampai 31 Desember 2026, lalu $18**; musik $0,08 per lagu. Kurs perkiraan Rp18.400.

| Bagian | Perkiraan |
|---|---|
| ±19.000 huruf naskah yang ada, ±22 menit | Rp5.500 |
| Naskah wisuda, versi tanpa nama, dan contoh suara | Rp1.300 |
| Rekam ulang yang kurang pas (40%) | Rp2.700 |
| Empat lagu | Rp5.900 |
| **Jumlah** | **±Rp15.500** dari saldo Rp24.054 |

Alat berhenti sendiri pada perkiraan Rp20.000. Bila dibuat setelah 31 Desember, bagian suara menjadi dua kali lipat dan jumlahnya ±Rp25.000.

Yang dikirim ke Google hanya naskah fiksi, termasuk nama depan tokoh. Menurut halaman harga, isi permintaan di tingkat berbayar tidak dipakai untuk memperbaiki produk mereka.

## Global Constraints

- Tampilan realistis, tidak low-poly atau kartun.
- Atribusi "© OpenStreetMap contributors" selalu terlihat, juga di putaran kenangan dan kredit.
- Game tidak memanggil server OSM maupun Google ketika dimainkan.
- Kunci API hanya ada di `.env.local`, yang diabaikan git. Kunci diisi pemilik sendiri, tidak pernah dicetak, dicatat, dikirim ke selain `generativelanguage.googleapis.com`, atau ikut ke `dist`.
- MacBook Air M2, 1080p di Chrome, grafis sedang: target 60 fps, 1% terendah minimal 30 fps saat laptop dingin, juga di aula berisi 60 orang.
- Muatan awal maksimal 60 MB (sekarang 52,1 MB). Semua suara, tokoh baru, dan aula dimuat setelah game siap.
- Tanpa logo atau tulisan resmi kampus, juga di aula, toga, dan layar panggung.
- Teks berbahasa Indonesia santai, paling banyak 12 baris tiap percakapan. Nama "Alfan" tidak pernah ditulis di naskah. Arti nama Tyxco tidak dijelaskan dan tidak dipakai mengejek siapa pun.
- Semua pemain wisuda. Tidak ada layar "game over".
- Simpanan tahap 4 tetap terbaca; potret dan pilihan lama utuh.
- Tanpa suara, dengan suara gagal dimuat, atau tanpa berkas suara sama sekali, game tetap bisa ditamatkan.
- Dijalankan lokal, tidak diunggah.
- Aset pihak ketiga hanya yang ada di tabel berikut, setelah pemilik mengizinkan unduhan, dan dicatat di `CREDITS.md`.
- Satuan meter, x ke timur, z ke selatan, y ke atas.

### Aset yang perlu izin

| Aset | Sumber | Lisensi | Unduhan | Di dalam game | Untuk |
|---|---|---|---|---|---|
| Karakter `Female_Adult_05` | Microsoft Rocketbox | MIT | 67,7 MB | ±3 MB | Wisudawati |
| Karakter `Female_Adult_06` | Microsoft Rocketbox | MIT | 55,1 MB | ±3 MB | Wisudawati berkerudung |
| Karakter `Female_Adult_08` | Microsoft Rocketbox | MIT | 67,7 MB | ±3 MB | Wisudawati |
| Karakter `Business_Male_02` | Microsoft Rocketbox | MIT | 67,6 MB | ±3 MB | Rektor (fiksi) |
| `Rain (loopable)`, Ylmir | OpenGameArt | CC0 | 2,7 MB | ±0,6 MB | Hujan |
| `Crickets Ambient Noise`, Wolfgang_ | OpenGameArt | CC0 | 0,2 MB | 0,2 MB | Malam |
| `Fantozzi's Footsteps` | OpenGameArt | CC0 | 0,5 MB | ±0,2 MB | Langkah kaki |
| `Interface Sounds`, Kenney | OpenGameArt | CC0 | 0,8 MB | ±0,1 MB | Tombol |
| `Birds in the City #1` (3575) | BigSoundBank | CC0 | 1,4 MB | ±0,8 MB | Siang dan sore |
| `Restaurant #2` (3376) | BigSoundBank | CC0 | 2,4 MB | ±0,8 MB | Warung |
| `Crowd of 50-60 People #1` (3515) | BigSoundBank | CC0 | 1,6 MB | ±0,8 MB | Aula |
| `Applause: 150 People` (0019) | BigSoundBank | CC0 | 0,9 MB | ±0,4 MB | Tepuk tangan |
| `Shouts and Applauses of Teens #1` (0236) | BigSoundBank | CC0 | 0,1 MB | 0,1 MB | Sorakan |
| `Motorcycle` (0281) | BigSoundBank | CC0 | 0,3 MB | ±0,1 MB | Mesin menyala dan langsam |
| `75 cm3 Motorcycle Acceleration` (0603) | BigSoundBank | CC0 | 0,2 MB | ±0,1 MB | Mesin melaju |

Total unduhan ±269 MB, hampir semuanya tekstur mentah empat karakter. Tambahan di dalam game ±16 MB, ditambah suara tokoh ±10 MB dan musik ±8 MB dari Google. Toga, topi, aula, kursi, dan panggung dibuat lewat kode.

## Review Focus

1. Simpanan tahap 4 yang sudah tamat dibuka lagi: layar awal menawarkan "Lanjut hari wisuda", bukan "Semester 9" atau jelajah bebas, dan delapan potretnya tampil (Task 1, 6).
2. Album yang tidak lengkap atau rusak, misalnya karena penyimpanan pernah penuh: putaran kenangan melewati yang hilang tanpa bingkai kosong dan tetap selesai (Task 6).
3. Suara tidak tersedia: browser menolak audio, berkas hilang, volume 0, atau nama pemain bukan Alfan. Cerita tetap maju dan tidak ada baris yang dibacakan dengan nama yang salah (Task 2, 3).
4. Menekan E cepat berulang kali, Esc, atau pindah aplikasi saat tokoh berbicara: hanya satu suara yang terdengar, dan semuanya diam selama jeda (Task 3).
5. Memuat ulang di tengah hari wisuda: toga, waktu, dan julukan sesuai misinya, dan pakaian kembali biasa setelah kredit (Task 1, 4, 5).

## Struktur Berkas

| Berkas | Tanggung jawab |
|---|---|
| `src/story/wisuda.ts` | Naskah dan misi hari wisuda |
| `src/story/julukan.ts` | Aturan julukan |
| `src/story/suara.ts` | Daftar semua baris bersuara, siapa pembacanya, dan nama berkasnya; dipakai game dan alat |
| `tools/suara.ts` | Membuat suara tokoh dan musik lewat Google, dengan batas biaya |
| `src/audio/mixer.ts` | AudioContext, tiga jalur volume, jeda, dan pemuatan berkas |
| `src/audio/ambience.ts` | Aturan murni: suara sekitar apa yang terdengar, sekeras apa |
| `src/audio/{voice,motion}.ts` | Suara tokoh; langkah kaki dan mesin motor |
| `src/core/volume.ts` | Pengaturan suara yang tersimpan |
| `src/player/toga.ts` | Jubah dan topi yang mengikuti kerangka karakter |
| `src/world/rooms/aula.ts` | Aula wisuda |
| `src/world/audience.ts` | Penonton duduk yang digambar sekaligus |
| `src/play/panggung.ts` | Urutan pemanggilan nama |
| `src/play/ending.ts` | Lempar topi, putaran kenangan, dan kredit |
| `src/ui/ending.ts` | Layar putaran kenangan dan kredit |

---

### Task 1: Bab wisuda dan julukan

**Files:** Create `src/story/{wisuda,julukan}.ts`; Modify `src/story/{story,chapters,makan}.ts`, `src/play.ts`, `src/map/places.ts`, `src/play/places.ts`, `src/ui/{menu,hud}.ts`, `tests/playthrough.ts`; Test `tests/julukan.test.ts`, `tests/bab.test.ts`, `tests/story.test.ts`

**Interfaces (Produces):**
- `Julukan = 'Cumlaude' | 'Founder' | 'Aktivis' | 'Pejuang'`; `julukan(status: Status, memory: Record<string, string>): Julukan`
- `Chapter.label?: string`, dipakai menggantikan "Semester N" di kartu bab, tujuan, dan layar awal; `WISUDA: Chapter` dengan `semester: 8`, `label: 'Hari wisuda'`, tanpa `start.semester`
- `Mission.toga?: boolean`
- `GameId` ditambah `'panggung'`; `Step` ditambah `{ kind: 'kenangan' }` dan `{ kind: 'kredit' }`
- `PlaceId` ditambah `'gedung'` (depan Convention Hall) dan `'aula'` (di dalamnya); `CastId` ditambah `'rektor'`
- Ingatan `kesan: 'tyxco' | 'maba'` dan `julukan`

Di task ini `panggung`, `kenangan`, dan `kredit` langsung selesai, supaya alurnya bisa diuji sebelum tampilannya ada. Obrolan makan setelah tamat sekarang masih memakai isi semester 8 yang membahas sidang; tambahkan `MAKAN[9]` tentang hidup sesudah lulus, dan pakai itu sejak `story.semesters >= 8`.

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
const s = (rata: number, relasi = 20): Status => ({ nilai: Array(8).fill(rata), energi: 50, uang: 0, relasi })
test.each([
  [s(3.51), { lomba: 'menang', jalan: 'panitia' }, 'Cumlaude'], [s(3.5), { lomba: 'menang', jalan: 'panitia' }, 'Founder'],
  [s(3.2, 60), { lomba: 'kalah', jalan: 'panitia' }, 'Aktivis'], [s(3.2, 59), { lomba: 'kalah', jalan: 'panitia' }, 'Pejuang'],
  [s(3.2, 90), { lomba: 'kalah', jalan: 'aslab' }, 'Pejuang'], [s(3.2), {}, 'Pejuang'],
])('julukan %#', (status, memory, expected) => { expect(julukan(status, memory)).toBe(expected) })
test('setiap kombinasi pilihan mencapai wisuda, tamat, dan mendapat julukan', () => {
  for (const r of playAll(CHAPTERS)) { expect(r.step).toBeNull(); expect(r.status.nilai).toHaveLength(8); expect(r.memory.julukan).toBe(julukan(r.status, r.memory)) }
}, 10_000)
test('simpanan tahap 4 yang tamat membuka hari wisuda', () => {
  const story = new Story(CHAPTERS, { ...fresh('Budi'), bab: 8, status: s(3.4), pilihan: { lomba: 'kalah' } })
  expect(story).toMatchObject({ chapter: WISUDA, place: 'kos', semesters: 8 })
})
test('toga dipakai sejak misi kedua', () => { expect(WISUDA.missions.map((m) => !!m.toga)).toEqual([false, true, true, true]) })
```

  Tes naskah yang ada (sah, paling banyak 12 baris, tanpa "Alfan") berlaku juga untuk `WISUDA`. IPK dibandingkan setelah dibulatkan dua angka, supaya sama dengan yang terlihat di layar.
- [ ] **Step 2:** Jalankan `npx vitest run tests/julukan.test.ts tests/bab.test.ts tests/story.test.ts`. Expected: gagal karena `julukan` dan `WISUDA` belum ada.
- [ ] **Step 3:** Implementasikan aturan dan tulis seluruh naskah hari wisuda, termasuk baris pembawa acara dan rektor.
- [ ] **Step 4:** Tes browser: layar awal dari simpanan tahap 4 menampilkan "Lanjut hari wisuda"; setelah tamat, kartu penutup baru muncul dan jelajah bebas tersimpan.
- [ ] **Step 5:** Jalankan `npx tsc --noEmit`, `npx vitest run`, dan `npx playwright test`. Expected: semua lulus. Commit `feat: bab wisuda dan julukan`.

### Task 2: Suara tokoh dan musik dari Google

**Files:** Create `src/story/suara.ts`, `tools/suara.ts`, `public/assets/suara/daftar.json`; Modify `src/story/dialogue.ts`, `CREDITS.md`; Test `tests/suara.test.ts`

**Interfaces (Produces):**
- `Pembaca = CastId | 'pemain' | 'penjual' | 'acara'`; `SUARA: Record<Pembaca, { voice: string; gaya: string }>` sesuai tabel
- `Ucapan = { id: string; pembaca: Pembaca; text: string }`; `semuaUcapan(): Ucapan[]` tanpa ganda, dari semua bab, obrolan makan, dan pertanyaan kuis
- `ucapan(line: { who: string; text: string; tanpa?: string }, nama: string): Ucapan | null`; menerima baris mentah yang masih berisi `{nama}`
- `Line.tanpa?: string`: ucapan pengganti bila nama tidak bisa dibuang begitu saja
- `Dialogue.raw: Line | null`: baris sekarang sebelum nama diisi
- `perkiraan(daftar: Ucapan[], tanggal: Date): number` dalam rupiah
- `daftar.json`: `Record<id, detik>`; berkasnya `suara/<id>.mp3` (mono 48 kbps) dan `musik/<nama>.mp3`

`id` adalah hash 53-bit (cyrb53, basis 36) dari suara, gaya, dan teksnya. Fungsinya sinkron dan sama di game maupun alat, sehingga mengubah satu baris hanya merekam ulang baris itu.

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
test('nama lain tidak pernah dibacakan sebagai Alfan', () => {
  const line = { who: 'Fadhlan', text: 'Selamat, {nama}. Bab satunya boleh berhenti dilihatin.' }
  expect(ucapan(line, 'Alfan')!.text).toBe('Selamat, Alfan. Bab satunya boleh berhenti dilihatin.')
  expect(ucapan(line, 'Budi')!.text).toBe('Selamat. Bab satunya boleh berhenti dilihatin.')
})
test('setiap ucapan bersih dan punya pembaca', () => {
  for (const u of semuaUcapan()) { expect(u.text).not.toMatch(/[{}]|^[\s,.!?]|\s[,.!?]|\(berbisik\)/); expect(SUARA[u.pembaca]).toBeDefined() }
})
test('pesan HP tidak dibacakan', () => { expect(semuaUcapan().map((u) => u.text)).not.toContain('Malam ini. Tanjakan. Nggak usah dibales, datang aja.') })
test('tarif naik dua kali lipat mulai 2027', () => {
  const l = semuaUcapan(); expect(perkiraan(l, new Date('2027-01-01')) / perkiraan(l, new Date('2026-12-30'))).toBeCloseTo(2, 1)
})
```

  Petunjuk seperti `(berbisik)` dikirim sebagai gaya, tidak dibacakan.
- [ ] **Step 2:** Implementasikan daftar dan alatnya. Tanpa `--buat`, `node tools/suara.ts` hanya mencetak jumlah baris, menit, dan perkiraan rupiah. Dengan `--buat`: baca kunci lewat `process.loadEnvFile('.env.local')`, lewati yang sudah ada di `data/suara`, tiga permintaan sekaligus, ulangi paling banyak tiga kali untuk galat 429 dan 5xx, berhenti pada `--batas` (bawaan Rp20.000, dihitung dari durasi yang sungguh diterima dan disimpan di `data/suara/biaya.json`), lalu ubah ke mp3 dengan ffmpeg. Galat dicetak tanpa header permintaan. Cek lagi bentuk permintaan di dokumentasi resmi sebelum menulisnya.
- [ ] **Step 3:** Buat satu contoh kalimat untuk tiap pembaca. Periksa bahwa durasinya wajar (8-22 huruf per detik), tidak terpotong, dan puncaknya di bawah 0 dB. Expected: 12 contoh, biaya di bawah Rp500.
- [ ] **Step 4:** Buat semua ucapan dan empat lagu. Expected: setiap `id` di `semuaUcapan()` ada di `daftar.json`; yang durasinya tidak wajar direkam ulang sekali; biaya tercatat di bawah Rp20.000. Lagu dipotong agar bisa diulang tanpa jeda dan disamakan ke -20 LUFS, suara tokoh ke -16 LUFS.
- [ ] **Step 5:** Pastikan kunci tidak bocor: `git grep -n "AIza"` dan pencarian isi `GEMINI_API_KEY` di `dist`, `public`, dan `data` tidak menemukan apa pun. Pencarian mencetak jumlahnya saja.
- [ ] **Step 6:** Catat di `CREDITS.md`: "Suara tokoh dan musik dibuat dengan AI (Google Gemini TTS dan Lyria)". Jalankan seluruh tes unit. Expected: lulus. Commit `feat: suara tokoh dan musik`.

Bila `.env.local` belum diisi saat task ini tiba, kerjakan Step 1-2, lanjutkan ke task lain, dan kembali ke Step 3 begitu kuncinya ada. Bila sampai Task 7 tetap belum ada, game diserahkan dengan suara sekitar saja dan itu disebut jelas.

### Task 3: Mesin suara di game

**Files:** Create `src/audio/{mixer,ambience,voice,motion}.ts`, `src/core/volume.ts`; Modify `src/play.ts`, `src/play/{kuis,testing}.ts`, `src/ui/{menu,hud}.ts`, `src/ui/style.css`, `src/main.ts`, `tools/fetch-assets.ts`, `CREDITS.md`; Test `tests/audio.test.ts`, `tests/e2e/suara.spec.ts`

**Interfaces:**
- Consumes: `ucapan`, `daftar.json` (Task 2)
- Produces: `Jalur = 'musik' | 'suara' | 'efek'`; `Volume = Record<Jalur, number>` 0-100, bawaan `{ musik: 45, suara: 100, efek: 70 }`; `savedVolume(): Volume`, `saveVolume(v: Volume): void` dengan kunci `suara`
- `Mixer = { start(): void; volume(v: Volume): void; pause(on: boolean): void; music(name: Lagu | null): void; once(name: Efek, gain?: number): void; loop(levels: Partial<Record<Latar, number>>): void }`
- `latar(k: { time: TimeOfDay; room: RoomId | null; shop: number; crowd: number }): Record<Latar, number>`; `shop` adalah jarak ke warung terdekat
- `langkah(jarak: number, lari: boolean): number`, jumlah langkah yang sudah terjadi; `permukaan(...)`: `'keras' | 'rumput'`
- `mesin(speed: number): { laju: number; keras: number }`
- `Voice = { say(line, nama: string): void; stop(): void }`

- [ ] **Step 1:** Unduh suara yang disetujui. Expected: setiap ukuran cocok dengan tabel dan setiap halaman sumber masih menyebut CC0.
- [ ] **Step 2:** Tulis tes yang gagal: malam memberi jangkrik tanpa burung; hujan di dalam ruangan paling keras sepertiga dari di luar; suara warung nol pada jarak 25 m; semua nilai antara 0 dan 1; laju mesin naik terus dari 0 sampai `MAX_SPEED`; jarak nol tidak membunyikan langkah; volume rusak di penyimpanan kembali ke bawaan.
- [ ] **Step 3:** Implementasikan. AudioContext dibuat saat tombol mulai ditekan. Musik mengecil 60% selama ada yang berbicara. Hanya satu ucapan berbunyi pada satu waktu. Baris berikutnya dimuat lebih dulu. Menu jeda mendapat tiga penggeser berlabel, bisa dipakai dengan keyboard, dan langsung terdengar.
- [ ] **Step 4:** Tes browser: ucapan yang diputar cocok dengan baris di layar; menekan E lima kali cepat menyisakan satu suara; Esc dan pindah aplikasi mendiamkan semuanya, lalu kembali; penggeser tersimpan setelah dimuat ulang; dengan `AudioContext` dihapus dan dengan semua berkas `suara/` gagal, bab 1 tetap selesai tanpa galat.
- [ ] **Step 5:** Jalankan seluruh tes. Expected: lulus dan muatan awal di bawah 60 MB. Commit `feat: suara sekitar, musik, dan pengaturan suara`.

### Task 4: Toga dan aula

**Files:** Create `src/player/toga.ts`, `src/world/rooms/aula.ts`, `src/world/audience.ts`; Modify `src/player/{character,cast}.ts`, `src/play/{places,staging}.ts`, `src/play.ts`, `tools/{fetch-assets,foto-ruang}.ts`, `CREDITS.md`; Test `tests/toga.test.ts`, `tests/rooms.test.ts`, `tests/route.test.ts`, `tests/e2e/ruang.spec.ts`

**Interfaces:**
- Consumes: `Mission.toga`, `'gedung'`, `'aula'` (Task 1)
- Produces: `Character.toga(on: boolean): void`; `Character.tassel(side: 'kiri' | 'kanan'): void`; `Character.cap: THREE.Object3D | null`
- `createHall(paint: RoomPaint): Interior` (24 x 32 m, tinggi 9 m; `spots`: `panggung`, `rektor`, `acara`, `tangga`; enam `seats` di baris depan; `slide` untuk dua layar panggung)
- `createAudience(characters: Character[], seats: Spot[]): THREE.Group`
- `DOORS.aula`: pintu timur laut Convention Hall; hanya terbuka bila `story.semesters >= 8`

Jubah disusun dari cincin yang mengukur badan karakter pada pose awal ditambah kelonggaran 3 cm, lalu diikat ke tulang yang sama: bahu dan dada ke tulang punggung, lengan lebar ke lengan, dan bagian bawah ke kedua paha, supaya ikut menekuk saat duduk dan naik motor. Warna hitam dengan lis merah tua, tanpa lambang. Topi segi lima khas wisuda Indonesia menempel di kepala.

Penonton: 60 orang dari sembilan bentuk badan, pose duduknya dibekukan menjadi `InstancedMesh`; delapan orang di dekat lorong tetap bergerak dan bertepuk tangan.

- [ ] **Step 1:** Unduh keempat karakter. Expected: ukuran cocok dengan tabel.
- [ ] **Step 2:** Tulis tes yang gagal: pada pose berdiri, duduk, jalan, dan naik motor, paling banyak 1% titik badan dan paha menembus jubah lebih dari 1 cm; `toga(false)` mengembalikan jumlah mesh semula; dari `spawn` semua `spots`, `seats`, dan `door` aula terjangkau; penonton paling banyak 30 panggilan gambar; pintu aula di luar gedung, paling jauh 8 m dari dindingnya, dan punya rute dari kos.
- [ ] **Step 3:** Implementasikan. Aula: panggung setinggi 0,8 m dengan tangga, karpet merah, tirai, mimbar, bunga, dua layar, kursi berbalut kain putih, dan lampu sorot. Pakaian berganti hanya di balik layar gelap.
- [ ] **Step 4:** Foto: berenam bertoga di depan gedung, duduk di aula, berjalan, dan dari sudut penonton ke panggung. Jubah tidak menembus badan atau kursi, topi pas di kepala semua tokoh termasuk yang berkerudung, dan wajah tetap terbaca.
- [ ] **Step 5:** Tambahkan titik `aula` ke bench dan jalankan sendirian. Expected: rata-rata minimal 55 fps dan 1% terendah minimal 30 fps; bila kurang, bekukan juga delapan penonton yang bergerak, lalu ukur lagi.
- [ ] **Step 6:** Jalankan seluruh tes. Expected: lulus. Commit `feat: toga dan aula wisuda`.

### Task 5: Naik panggung

**Files:** Create `src/play/panggung.ts`; Modify `src/play.ts`, `src/play/testing.ts`; Test `tests/e2e/wisuda.spec.ts`

**Interfaces:**
- Consumes: `julukan` (Task 1), `Mixer`, `Voice` (Task 3), `createHall`, `Character.tassel` (Task 4)
- Produces: `createPanggung(context: GameContext): MiniGame`, hasilnya `remember: { julukan }`

Urutan: kelima teman dipanggil, masing-masing ±4 detik dan bisa dilewati dengan E. Lalu nama pemain dipanggil dan kendali dikembalikan: ia berjalan ke `panggung` sendiri, tanpa batas waktu. Tepuk tangan mengeras menurut jaraknya. Di depan rektor, E memulai adegan kamera diam 6 detik: kuncir dipindah, layar panggung menampilkan nama, IPK dua angka, dan julukan, teman-teman bersorak.

- [ ] **Step 1:** Tulis tes browser yang gagal: hanya dengan keyboard dari kursi sampai turun panggung; empat simpanan berbeda menampilkan keempat julukan; Esc saat berjalan ke panggung menghentikan semuanya lalu bisa dilanjutkan; keluar lewat pintu sebelum naik panggung tidak mungkin; memuat ulang di misi ini mengulang dari kursi dalam keadaan bertoga; nama 20 huruf muat di layar panggung.
- [ ] **Step 2:** Implementasikan dan jalankan tesnya. Expected: lulus.
- [ ] **Step 3:** Foto pemain di panggung, layar dengan julukan, dan keenamnya setelah turun. Perbaiki sudut kamera bila wajah tertutup topi.
- [ ] **Step 4:** Jalankan seluruh tes. Expected: lulus. Commit `feat: nama dipanggil di panggung`.

### Task 6: Danau, putaran kenangan, makan terakhir, dan kredit

**Files:** Create `src/play/ending.ts`, `src/ui/ending.ts`; Modify `src/play.ts`, `src/ui/style.css`; Test `tests/ending.test.ts`, `tests/e2e/wisuda.spec.ts`

**Interfaces:**
- Consumes: `photos(storage)`, `Character.cap`, `Mixer`
- Produces: `kenangan(album: Record<number, string>, chapters: Chapter[]): { gambar: string; judul: string }[]`, terurut menurut bab, hanya yang berawalan `data:image/jpeg`
- `showMemories(slides, onDone): void`, `showCredits(lines: string[], onDone): void`
- Langkah `potret` di danau memakai `lempar: true`: enam topi terbang dan difoto saat paling tinggi

Putaran kenangan: 3,5 detik tiap potret dengan gerak halus dan judul babnya, foto hari ini terakhir dan paling lama. Kredit: nama keenam anggota Tyxco, julukan pemain, sumber peta, aset, dan suara, lalu "Terima kasih sudah kuliah bareng." Keduanya bisa dilewati dengan E, dan mengikuti pengaturan kurangi gerak di sistem.

- [ ] **Step 1:** Tulis tes yang gagal.

```ts
test('potret hilang atau rusak dilewati, urutannya tetap', () => {
  const album = { 0: JPEG, 2: 'rusak', 7: JPEG, 8: JPEG }
  expect(kenangan(album, CHAPTERS).map((s) => s.judul)).toEqual([CHAPTERS[0].title, CHAPTERS[7].title, WISUDA.title])
})
test('album kosong tetap selesai', () => { expect(kenangan({}, CHAPTERS)).toEqual([]) })
```

- [ ] **Step 2:** Implementasikan. Obrolan makan terakhir bercabang menurut `julukan` dan `kesan`; setiap cabang tetap paling banyak 12 baris yang tampil.
- [ ] **Step 3:** Tes browser: dari aula sampai jelajah bebas hanya dengan keyboard; delapan potret lama tidak berubah dan potret ke-9 tersimpan; album kosong tidak menampilkan layar kosong; atribusi peta terlihat di kedua layar; setelah kredit pakaian kembali biasa, juga setelah dimuat ulang.
- [ ] **Step 4:** Foto lemparan topi di danau, satu potret di putaran kenangan, meja makan, dan kredit. Jalankan seluruh tes. Expected: lulus. Commit `feat: ending dan kredit`.

### Task 7: Penghalusan

**Files:** Modify `src/play.ts`, `src/play/{session,staging}.ts`, `src/map/route.ts`, `src/story/makan.ts`, `src/ui/hud.ts`; Test `tests/route.test.ts`, `tests/bab.test.ts`, `tests/e2e/{cerita,menu}.spec.ts`

- [ ] **Step 1:** Tulis satu tes yang gagal untuk tiap perbaikan:
  - ruangan yang gagal dimuat membuka layar gelap lagi, menampilkan "Tempatnya gagal dimuat. Coba lagi.", dan tombol E mencobanya lagi
  - langkah `pesan` bisa dibuka saat motor berhenti
  - rute ke dan dari Rektorat berjarak minimal 0,5 m dari setiap tiangnya
  - Esc saat layar gelap: setelah terang, petunjuk klik muncul bila kursor belum terkunci
  - di bab 7, teman yang menurut cerita ada di danau tidak ikut makan
- [ ] **Step 2:** Implementasikan semuanya. Untuk jeda di awal jelajah bebas, hitung graf rute di balik layar awal. Expected: tidak ada frame lebih lama dari 200 ms dalam 5 detik pertama jelajah bebas.
- [ ] **Step 3:** Jalankan seluruh tes. Expected: lulus. Commit `fix: catatan tahap sebelumnya`.

### Task 8: Main penuh, kelancaran, dan serah terima

**Files:** Modify `tools/play.ts`, `tools/foto-cerita.ts`, `README.md`, `docs/bench.md`, `CREDITS.md`

- [ ] **Step 1:** Tambahkan alur `wisuda` ke `tools/play.ts`, dimainkan lewat tombol tanpa teleport. Jalankan bersama `bab1` sampai `bab8`, paling banyak tiga sekaligus. Expected: setiap alur mencapai akhirnya tanpa galat konsol dan tanpa berkas yang gagal dimuat.
- [ ] **Step 2:** Alur `sambung` dari simpanan tamat bab 2 sampai kredit. Expected: sembilan potret tersimpan, potret lama utuh, dan julukannya sesuai.
- [ ] **Step 3:** Jalankan bench semua titik sendirian setelah laptop didinginkan dua menit, dengan suara menyala. Expected: grafis sedang rata-rata minimal 55 fps dan 1% terendah minimal 30 fps di setiap titik. Yang di bawah itu diperbaiki di sini.
- [ ] **Step 4:** Jalankan `npx tsc --noEmit`, `npm test`, `npm run build`, dan `npx playwright test`. Expected: semua lulus dan muatan awal di bawah 60 MB.
- [ ] **Step 5:** Perbarui README, kredit, dan catatan bench, termasuk biaya Google yang terpakai. Commit `docs: tahap 5`.
- [ ] **Step 6:** Serahkan ke pemilik dengan foto, contoh suara tiap tokoh, dan angka fps. **Pekerjaan berhenti di sini sampai ia setuju.**
