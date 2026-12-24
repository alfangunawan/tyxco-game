#pragma once
#include "gang.h"
#include <godot_cpp/classes/standard_material3d.hpp>

/** Kos Putri Seruni: tiga lantai, lorong melingkar mengelilingi lubang cahaya. Berdiri jauh dari gang, di x = KX. */
constexpr float KX = 400, TL = 3.1f, RW = 2.95f, HW = RW / 2;

struct Pintu {
	std::string id, nama; Node3D *engsel; StaticBody3D *badan; V3 pos; float buka = 0, mau = 0, laju = 3.2f; bool kunci = false, teralis = false; int luar = -1, dalam = -1, lantai = 0; float tahan = 0;
};
struct Sembunyi { std::string id; V3 pos, mata; float yaw; bool ranjang; int simpul; };
struct LampuKos { Light3D *l; Ref<StandardMaterial3D> m; Color c; float terang; int lantai; V3 pos; float fase, kedip; bool lilin; float kini = 0; int paksa = -1; };

/** Bungkus GARPIT, merek rekaan. */
void bungkus_garpit(Kit &k, V3 p, float putar = 0, bool tegak = true);

class Kos {
public:
	explicit Kos(Node3D *induk);
	/** `takut` 0..1 membuat lampu ikut gelisah; `hp` memperlihatkan yang tidak tampak oleh mata. */
	void maju(float dt, V3 mata, bool hp, float gelisah);
	void tampil(bool ya) { if (akar->is_visible() != ya) akar->set_visible(ya); }
	/** Simpul dari `dari` ke `ke`, tidak termasuk titik awalnya. `lewat_kunci` mengabaikan kunci. */
	std::vector<int> jalur(V3 dari, V3 ke, bool lewat_kunci = false) const;
	/** Jarak jalan dari `dari` ke tiap simpul; `asal` (boleh kosong) menerima simpul sebelumnya. */
	std::vector<float> jauh(V3 dari, int ke = -1, bool lewat_kunci = false, std::vector<int> *asal = nullptr) const;
	int dekat(V3 p) const;
	bool lurus(V3 a, V3 b) const;   // bisa berjalan lurus tanpa menabrak
	bool lihat(V3 a, V3 b) const;   // tidak terhalang
	Pintu *pintu(const std::string &id); Pintu *pintu_di(int a, int b); const Pintu *pintu_di(int a, int b) const;
	void daya(bool nyala); void buka_13(); void susun_akhir(bool lemari_geser);
	void paksa_lampu(int lantai, int nilai) { for (LampuKos &l : lampu) if (!l.lilin && (lantai < 0 || l.lantai == lantai)) l.paksa = nilai; }
	Node3D *akar, *gaib, *tutup13, *lemari13, *laptop; std::vector<Pintu> pintu_; std::vector<Sembunyi> sembunyi; std::vector<LampuKos> lampu; std::map<std::string, V3> titik; std::vector<V3> simpul; std::vector<std::vector<int>> sisi; std::vector<int> mampet /* simpul yang tertutup barikade */; bool nyala = true, terbuka13 = false; float t = 0;
private:
	int tambah(V3 p); void hubung(int a, int b) { sisi[a].push_back(b); sisi[b].push_back(a); }
	void bola_lampu(Kit &k, V3 p, Color c, float terang, float jangkau, int lantai, int rupa, float kedip = 0);
	void kamar(Kit &k, int lantai, bool selatan, int i, const std::string &no, const std::string &id, uint32_t cat);
	void isi_kamar(Kit &k, int lantai, const std::string &id, int tengah); void perabot(Kit &k, const std::string &id, int tengah, uint32_t sprei, bool lemari = true); void tangga(Kit &k, bool timur); void lorong(Kit &k); void lobi(Kit &k); void rahasia(Kit &k);
	Node3D *buat_pintu(Kit &k, const std::string &id, const std::string &nama, V3 engsel, float lebar, Color c, const std::string &no, bool kunci, bool teralis);
	StaticBody3D *badan13 = nullptr; std::map<std::string, int> muka;
};
