#pragma once
#include <godot_cpp/classes/shader_material.hpp>
#include "cerita.h"
#include "hantu.h"
#include <godot_cpp/classes/omni_light3d.hpp>

/** Bab 2, KAMAR 13: kos tiga lantai, hantu, dan kejaran. Memakai dialog dan layar milik Cerita. */
class Bab2 {
public:
	Bab2(Cerita &c, Node3D *akar); ~Bab2() { delete h; delete lembar; delete k; }
	void mulai(int tahap); void bersih(); void maju(float dt); void tujuan();
	void suara(float dt, bool main);           // musik dan ambience menurut keadaan
	bool jepret(const Ref<Image> &g);          // benar bila foto sudah ditangani di sini
	std::string angka_laci() const; int roda_laci() const { return alat.pilih; }
	void keluar(); void lempar(); void bunyi_langkah(float keras);
	bool terjangkau(V3 p) const; bool foto_akhir() const { return c.tahap == 15 && !terpotret && h->ada() && bidik_dia(.42f, 11); }
	/** Dipanggil saat tombol foto ditekan. Hasilnya berapa bingkai ditunggu sebelum layar diambil. */
	/** Foto terakhir hanya sekali. */
	bool terpotret = false;
	int siap_foto() { if (!foto_akhir()) return 2; ganti = true; c.p.terkunci = true; return 2; }
	/** Untuk alat --adegan: memulai satu kejadian langsung. */
	void adegan(const std::string &n);
	Cerita &c; Kos *k; Hantu *h; Ref<ImageTexture> potret; bool ganti = false;
private:
	bool ya(const std::string &s) const { return c.sudah.count(s) > 0; } void tandai(const std::string &s) { c.sudah.insert(s); }
	V3 T(const std::string &s) const { auto i = k->titik.find(s); return i == k->titik.end() ? V3() : i->second; }
	void susun(); void bicara(std::vector<Ucap> u) { c.kata(u); } void pikir(std::vector<std::string> t); bool bidik_dia(float sudut, float jauh) const; void tertangkap(Arwah *w = nullptr); void ditolong(V3 dari, V3 ar); void kunjungan(); void kejaran(bool dijawab); void akhir(); void depan(); void gerak_depan(float dt); void habis(); void kenal_hadir(float d); void dijawab(const std::string &n); LembarAbsen *lembar = nullptr; bool depan_ada = false; int noleh = 0; float dekat_ = 0; void panel(); void laptop(); void lemari(); void barisan(bool ya); void rintangan(int n); void suasana(float dt); void sandal_terbang(float dt); void ambil_potret();
	/** Benda yang dikerjakan tangan: gembok angka di laci ibu kos dan panel listrik. */
	struct Alat { Node3D *laci = nullptr, *geser = nullptr, *kunci = nullptr, *gembok = nullptr, *sengkang = nullptr, *roda[4] = {}, *panel = nullptr, *sekring[2] = {}, *tuas = nullptr; OmniLight3D *senter = nullptr, *senter2 = nullptr, *senter3 = nullptr; Ref<ShaderMaterial> air; Transform3D bak; float riak[4][4] = {}, waktu = 0; int riak_i = 0; float mau[4] = {}, kini[4] = {}; int pilih = 0; } alat;
	void susun_tangan(); void segarkan_tangan(); void laci(); void pasang_sekring(std::function<void()> f); void rogoh(std::function<void()> f); void riak_air(V2 p, float kuat); void gerak_air(float dt);
	Node3D *akar, *sandal_n = nullptr, *halang[3] = {}; std::vector<Orang *> baris; OmniLight3D *lampu_kilat; float tetes_t = 3, depan_t = 0, dia_z = 0, dia_mau = 0; bool dia_bicara = false, sergapan = false; float t = 0, acak_t = 9, panggil_t = 40, jawab_t = 0, sunyi = 0, napas_salah = 0, tekan = 0, napas_t = 0; int dobrak = 0, kunjung = 0, sembunyi_i = -1; V3 sandal_p, sandal_v; float sandal_y = 0, geser_l = -1 /* detik sejak lemari 13 didorong */; float lempar_t = 0; bool sandal_pegang = false, sandal_pantul = false, tangan_kosong = false; int tangan_lempar = 1; void ketuk_13(); bool sandal_ada = false, dikejar = false; Acak acak{ 77 }; std::string teks;
};
