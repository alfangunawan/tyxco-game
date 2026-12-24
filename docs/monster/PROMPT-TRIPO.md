# Prompt monster untuk Tripo AI

## Prompt (tempel apa adanya)
```
Full body tall emaciated humanoid horror creature, photorealistic, 2.2 meters tall, unnaturally long thin arms with hands reaching below the knees, long bony fingers, narrow shoulders, stretched neck, long black wet hair hanging over the whole face hiding the features, only a dark open mouth slightly visible, grey pale waterlogged skin with dark veins, body wrapped in torn soaked black fabric strips clinging to the torso and hanging in rags from the waist, black electrical cables tangled around the chest and one arm, bare muddy feet, symmetrical neutral A-pose, arms away from body, legs apart, standing straight, single character, clean silhouette, realistic PBR materials, wet skin, survival horror game character
```

## Negative prompt
```
cartoon, stylized, anime, chibi, cute, low poly look, extra limbs, extra fingers, fused legs, fused arms, floating parts, weapon, base, pedestal, ground, background, text, logo, blood splatter, nudity, armor, wings, horns, crossed arms, sitting, crouching
```

## Setelan
| Setelan | Nilai |
|---|---|
| Pose | A-pose (kalau tidak ada pilihannya, prompt di atas sudah memintanya) |
| Tekstur | PBR nyala, kualitas tertinggi, 2K cukup |
| Jumlah poligon | 30.000 sampai 50.000 segitiga. Jangan Smart Low Poly |
| Rig | Auto Rig, jenis humanoid/biped |
| Animasi | Jalan (walk) dan lari (run). Diam (idle) kalau ada |
| Ekspor | GLB, dengan tekstur dan animasi ikut |

## Pasang ke game
1. Simpan sebagai `game/aset/monster/monster.glb`.
2. Jalankan `Main.bat`. Game membaca berkas itu langsung, tidak perlu diimpor.

GLB dari Tripo Studio biasanya terkompresi (Meshopt) dan tidak terbaca Godot. Buka dulu:
```
node tools/buka_glb.mjs unduhan.glb game/aset/monster/monster.glb
```
Arah hadap dan kecepatan langkah dibaca otomatis dari animasinya.

Paket gratis hanya bisa mengekspor model HD v2.5. Model yang terpasang dibuat dengan versi itu; `pratinjau-tripo.jpg` adalah percobaan v3.1 yang tidak bisa diekspor.

Kalau animasi terpisah menjadi beberapa file, simpan semuanya di folder itu dengan nama `monster.glb`, `jalan.glb`, `lari.glb`, `diam.glb`.
Tanpa animasi pun tetap jalan, geraknya dibuat oleh kode (terseret dan tersentak).
Tinggi disamakan otomatis menjadi 2,15 m, jadi skala dari Tripo bebas.

## Kalau hasilnya kurang pas
- Tangan menempel ke badan: tambah `arms spread 45 degrees away from torso`.
- Muka terlalu jelas: tambah `face completely covered by hair`.
- Terlihat seperti patung: tambah `soft wet skin, subsurface, realistic human anatomy`.
