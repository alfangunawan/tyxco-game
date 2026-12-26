#pragma once
#include "boneka.h"
#include "kos.h"
#include "pemain.h"
#include "suara.h"
#include <godot_cpp/classes/animation_player.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

enum class Laku { TIADA, SISIR, PERIKSA, CARI, KEJAR, PINGSAN, SKRIP, TERKAM, BUKA };

/** Dia. Melihat, mendengar, mencari, dan mengejar lewat simpul kos. */
class Hantu {
public:
	Hantu(Node3D *induk, Kos &k, Suara &s);
	void muncul(V3 p, float hadap, Laku l); void hilang();
	void maju(float dt, Pemain &p, float napas);
	/** Bunyi di `p` yang terdengar sejauh `jauh` meter. */
	void dengar(V3 p, float jauh);
	void pergi(V3 ke, float laju, std::function<void()> tiba = nullptr);
	void kejar(); void pingsan(float t);
	V3 arah_tuju() const { return tujuan; }
	bool ada() const { return laku != Laku::TIADA; }
	/** Sejauh mana tempat sembunyi ke-i sedang dibukanya, 0..1. */
	float membuka(int i) const { return laku == Laku::BUKA && bongkar == i && tunggu > 0 ? jepit(1 - tunggu / 1.2f) : 0; }
	V3 mata() const { return pos + V3(0, 1.82f, 0); }
	/** Muka di dunia, dibaca dari tulang kepala. */
	V3 muka() const;
	/** Menerkam: muka dibawa ke depan `mata`, mulut terbuka penuh. */
	void terkam(V3 mata, V3 arah);
	/** Pemain masuk ke, atau keluar dari, tempat sembunyi nomor `i` di Kos::sembunyi. */
	void masuk(int i); void keluar();
	/** Kena kilat kamera. Tiap kali makin sebentar, sampai `segar()` atau percobaan baru. */
	void silaukan(); void segar() { silau = 0; }
	bool kenal(int i) const { return i >= 0 && i < int(hafal.size()) && hafal[i] >= 2; }
	/** Mengapa pemain tertangkap terakhir kali. */
	enum class Sebab { SENTUH, NAPAS, LIHAT, INGAT } sebab = Sebab::SENTUH; int silau = 0;
	/** Berapa kali tiap tempat sembunyi pernah menyelamatkan pemain darinya. */
	std::vector<int> hafal;
	/** Tekanan pada pemain (0-1); setelah penuh ia menjauh selama `mundur` detik. */
	float tekanan = 0, mundur = 0;
	void mangap(float seberapa, float lama) { rahang_mau = seberapa; rahang_t = lama; }
	/** Berapa kali pemain sudah tertangkap (0-4), dan sisa detik dia menjauh setelah gagal mencari. */
	float ampun = 0, longgar = 0;
	Laku laku = Laku::TIADA; V3 pos; float hadap = 0, sadar = 0, hilang_jejak = 9, jarak = 99, laju_kejar = 3.5f, curiga_napas = 0; bool melihat = false, buta = false, jinak = false /* tidak menyerang saat tersentuh */; V3 lihat_ke; std::function<void()> tangkap, ketahuan;
	/** Memainkan satu klip di tempat (duduk, menunggu, menulis) sampai dilepas dengan nama kosong. */
	void berpose(const std::string &klip, bool ulang = true, float menoleh = 0); bool lihat_paksa = false; /* arah pandang diatur dari luar */ void pose_menoleh(float l) { pose_lihat = l; kuat_lihat = 1; } Boneka *b; bool gaya = true /* patroli sambil merangkak menyisir */;
	~Hantu() { delete b; }
private:
	void rute(V3 ke); bool langkah(float dt, float laju); void gerak(float dt, float laju); void acak_tujuan(V3 raka); void cari(float jeda); void buka(int i, Sebab q); void hampiri(float dt); void menjauh(V3 raka); void tangkap_(Sebab q) { sebab = q; if (tangkap) tangkap(); } Pintu *halangan(V3 ke);
	std::string pose; bool pose_ulang = true, berlari = false; float pose_lihat = 0, v_halus = 0, h_lihat = 0, rahang = 0, rahang_mau = 0, rahang_t = 0, kuat_lihat = 0, terkam_t = 0, kedut = 0, kedut_t = 2, di_kolong = 0, lihat_t = 0; int depan_i = -1; V3 kedut_v;
	Node3D *akar; Kos &k; Suara &s; std::vector<int> jalan; size_t ke = 0; V3 tujuan, jejak; float t = 0, tunggu = 0, ulang = 0, tapak = 0, tahan = 0, suara_t = 4, laju_skrip = 1.2f, laju_kini = 0, sentak = 0, tersangkut = 0; int sisa_cari = 0, gebrak = 0, di = -1 /* tempat pemain bersembunyi */, bongkar = -1 /* yang sedang dituju untuk dibuka */; bool dihampiri = false, kembali = false /* masa menjauh habis, dekati pemain lagi */; std::vector<int> dibuka; std::function<void()> tiba; Acak acak{ 40 };
};
