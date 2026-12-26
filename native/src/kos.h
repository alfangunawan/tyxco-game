#pragma once
#include "gang.h"
#include <godot_cpp/classes/standard_material3d.hpp>

/** Kos Putri Seruni: tiga lantai, lorong melingkar mengelilingi lubang cahaya. Berdiri jauh dari gang, di x = KX. */
constexpr float KX = 400, TL = 3.1f, RW = 2.95f, HW = RW / 2;

/** Kemajuan gerak yang diambil dari kerasnya rekaman (skrip/ketukan.py): bergerak saat bendanya berbunyi, tersendat saat diam. Sebelas titik, `u` 0..1. */
constexpr float IRAMA_DERIT[] = { 0, .08f, .18f, .30f, .34f, .47f, .59f, .76f, .90f, .98f, 1 }, IRAMA_DERIT_PANJANG[] = { 0, .07f, .13f, .20f, .33f, .44f, .56f, .64f, .79f, .93f, 1 }, IRAMA_LEMARI[] = { 0, .08f, .15f, .25f, .41f, .54f, .65f, .75f, .86f, .94f, 1 };
constexpr float LAMA_DERIT = 2.23f, LAMA_DERIT_PANJANG = 3.85f, LAMA_LEMARI = 4.12f;
inline float lengkung(const float *k, float u) { u = jepit(u) * 10; int i = std::min(9, int(u)); return campur(k[i], k[i + 1], u - i); }

struct Pintu {
	std::string id, nama; Node3D *engsel; StaticBody3D *badan; V3 pos; float buka = 0, mau = 0, laju = 3.2f; bool kunci = false, teralis = false; int luar = -1, dalam = -1, lantai = 0; float tahan = 0, gagang = .8f; /* jarak gagang dari engsel */
	float tunda = 0 /* gagang ditekan dulu, baru daunnya bergerak */, goyang = 0, kuat = 0 /* sisa getar dan besarnya, radian */, waktu = 0, lama = 1; const float *irama = nullptr; /* kurva derit yang sedang diikuti */
	std::function<void()> rapat; /* dipanggil sekali saat daunnya menyentuh kusen */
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
	void daya(bool nyala); void buka_13(); void susun_akhir(float lemari_geser);
	/** Membuka daun selama bunyi `derit` atau `derit_panjang` pada nada itu. */
	static void berderit(Pintu &p, bool panjang, float nada) { p.mau = 1; p.irama = panjang ? IRAMA_DERIT_PANJANG : IRAMA_DERIT; p.lama = (panjang ? LAMA_DERIT_PANJANG : LAMA_DERIT) / nada; p.waktu = 0; }
	/** Daunnya bergetar karena diketuk, ditabrak, atau digoyang gagangnya. `kuat` dalam radian. */
	static void getarkan(Pintu &p, float kuat, float lama) { p.kuat = kuat; p.goyang = lama; }
	float berkedip = 0; /* sisa detik lampu tabung berkedip sebelum menyala penuh */
	void paksa_lampu(int lantai, int nilai) { for (LampuKos &l : lampu) if (!l.lilin && (lantai < 0 || l.lantai == lantai)) l.paksa = nilai; }
	Node3D *akar, *gaib, *tutup13, *lemari13, *laptop; MeshInstance3D *layar13 = nullptr; std::vector<Pintu> pintu_; std::vector<Sembunyi> sembunyi; std::vector<LampuKos> lampu; std::map<std::string, V3> titik; std::vector<V3> simpul; std::vector<std::vector<int>> sisi; std::vector<int> mampet /* simpul yang tertutup barikade */; bool nyala = true, terbuka13 = false; float t = 0;
private:
	int tambah(V3 p); void hubung(int a, int b) { sisi[a].push_back(b); sisi[b].push_back(a); }
	void bola_lampu(Kit &k, V3 p, Color c, float terang, float jangkau, int lantai, int rupa, float kedip = 0);
	void kamar(Kit &k, int lantai, bool selatan, int i, const std::string &no, const std::string &id, uint32_t cat);
	void isi_kamar(Kit &k, int lantai, const std::string &id, int tengah); void perabot(Kit &k, const std::string &id, int tengah, uint32_t sprei, bool lemari = true); void tangga(Kit &k, bool timur); void lorong(Kit &k); void lobi(Kit &k); void rahasia(Kit &k);
	Node3D *buat_pintu(Kit &k, const std::string &id, const std::string &nama, V3 engsel, float lebar, Color c, const std::string &no, bool kunci, bool teralis);
	StaticBody3D *badan13 = nullptr; std::map<std::string, int> muka;
};
