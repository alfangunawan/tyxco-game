#pragma once
#include "kos.h"
#include "pemain.h"
#include "suara.h"
#include <godot_cpp/classes/animation_player.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

enum class Laku { TIADA, SISIR, PERIKSA, CARI, KEJAR, PINGSAN, SKRIP, TERKAM };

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
	bool ada() const { return laku != Laku::TIADA; }
	V3 mata() const { return pos + V3(0, 1.82f, 0); }
	/** Muka di dunia, dibaca dari tulang kepala. */
	V3 muka() const;
	/** Menerkam: muka dibawa ke depan `mata`, mulut terbuka penuh. */
	void terkam(V3 mata, V3 arah);
	void mangap(float seberapa, float lama) { rahang_mau = seberapa; rahang_t = lama; }
	/** Berapa kali pemain sudah tertangkap (0-4), dan sisa detik dia menjauh setelah gagal mencari. */
	float ampun = 0, longgar = 0;
	Laku laku = Laku::TIADA; V3 pos; float hadap = 0, sadar = 0, hilang_jejak = 9, jarak = 99, laju_kejar = 3.5f, curiga_napas = 0; bool melihat = false, buta = false, buatan = false, jinak = false /* tidak menyerang saat tersentuh */; V3 lihat_ke; std::function<void()> tangkap, ketahuan;
private:
	void muat_glb(); void rute(V3 ke); bool langkah(float dt, float laju); void gerak(float dt, float laju); void acak_tujuan(V3 raka); Pintu *halangan(V3 ke);
	void hidupkan(float dt, float l); struct Untai { int a, b; V3 ujung[2], lalu[2]; bool siap = false; }; std::vector<Untai> untai; std::vector<int> jari, kaki; int t_rahang = -1, t_leher = -1, t_lengan[2] = { -1, -1 }, t_siku[2] = { -1, -1 }; bool berlari = false; float v_halus = 0, diam = 1, h_lihat = 0, miring = 0, rahang = 0, rahang_mau = 0, rahang_t = 0, kuat_lihat = 0, y_lihat = 0, p_lihat = 0, jangkau = 0, terkam_t = 0, kedut = 0, kedut_t = 2; V3 kedut_v, mata_mangsa, arah_mangsa;
	Node3D *induk, *akar, *glb = nullptr, *rambut = nullptr; MeshInstance3D *mulut = nullptr; Kos &k; Suara &s; Orang *badan = nullptr; AnimationPlayer *pemutar = nullptr; Skeleton3D *rangka = nullptr; V3 depan{ 0, 0, 1 }, samping{ 1, 0, 0 }; float laju_jalan = 1.1f, laju_lari = 3.4f; int t_kepala = -1, t_dada = -1; std::string k_jalan, k_lari, k_diam; std::vector<int> jalan; size_t ke = 0; V3 tujuan, jejak; float t = 0, tunggu = 0, ulang = 0, tapak = 0, tahan = 0, suara_t = 4, laju_skrip = 1.2f, laju_kini = 0, sentak = 0, tersangkut = 0; int sisa_cari = 0, gebrak = 0; std::function<void()> tiba; Acak acak{ 40 };
};
