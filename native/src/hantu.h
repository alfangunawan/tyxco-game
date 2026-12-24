#pragma once
#include "kos.h"
#include "pemain.h"
#include "suara.h"
#include <godot_cpp/classes/animation_player.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

enum class Laku { TIADA, SISIR, PERIKSA, CARI, KEJAR, PINGSAN, SKRIP };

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
	/** Untuk foto terakhir: rupa diganti sekejap. */
	void sebagai_raka(bool ya, V3 menghadap);
	/** Berapa kali pemain sudah tertangkap (0-4), dan sisa detik dia menjauh setelah gagal mencari. */
	float ampun = 0, longgar = 0;
	Laku laku = Laku::TIADA; V3 pos; float hadap = 0, sadar = 0, hilang_jejak = 9, jarak = 99, laju_kejar = 3.5f, curiga_napas = 0; bool melihat = false, buta = false, buatan = false; std::function<void()> tangkap, ketahuan;
private:
	void muat_glb(); void rute(V3 ke); bool langkah(float dt, float laju); void gerak(float dt, float laju); void acak_tujuan(V3 raka); Pintu *halangan(V3 ke);
	Node3D *induk, *akar, *glb = nullptr, *rambut = nullptr; Kos &k; Suara &s; Orang *badan = nullptr, *raka = nullptr; AnimationPlayer *pemutar = nullptr; Skeleton3D *rangka = nullptr; V3 depan{ 0, 0, 1 }, samping{ 1, 0, 0 }; float laju_jalan = 1.1f, laju_lari = 3.4f; int t_kepala = -1, t_dada = -1; std::string k_jalan, k_lari, k_diam; std::vector<int> jalan; size_t ke = 0; V3 tujuan, jejak; float t = 0, tunggu = 0, ulang = 0, tapak = 0, tahan = 0, suara_t = 4, laju_skrip = 1.2f, laju_kini = 0, sentak = 0, tersangkut = 0; int sisa_cari = 0, gebrak = 0; std::function<void()> tiba; Acak acak{ 40 };
};
