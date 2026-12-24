#pragma once
#include "cerita.h"
#include "hantu.h"
#include <godot_cpp/classes/omni_light3d.hpp>

/** Bab 2, KAMAR 13: kos tiga lantai, hantu, dan kejaran. Memakai dialog dan layar milik Cerita. */
class Bab2 {
public:
	Bab2(Cerita &c, Node3D *akar); ~Bab2() { delete h; delete k; }
	void mulai(int tahap); void bersih(); void maju(float dt); void tujuan();
	void suara(float dt, bool main);           // musik dan ambience menurut keadaan
	bool jepret(const Ref<Image> &g);          // benar bila foto sudah ditangani di sini
	void coba_kode(); void tombol_kode(int geser, int ubah); void tutup_kode();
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
	void susun(); void bicara(std::vector<Ucap> u) { c.kata(u); } void pikir(std::vector<std::string> t); bool bidik_dia(float sudut, float jauh) const; void tertangkap(Arwah *w = nullptr); void kunjungan(); void kejaran(bool dijawab); void akhir(); void depan(); void gerak_depan(float dt); void habis(); void panel(); void laptop(); void lemari(); void barisan(bool ya); void rintangan(int n); void suasana(float dt); void sandal_terbang(float dt); void ambil_potret();
	Node3D *akar, *sandal_n = nullptr, *halang[3] = {}; std::vector<Orang *> baris; OmniLight3D *lampu_kilat; float tetes_t = 3, depan_t = 0, dia_z = 0, dia_mau = 0; bool dia_bicara = false, sergapan = false; float t = 0, acak_t = 9, panggil_t = 40, jawab_t = 0, sunyi = 0, napas_salah = 0, tekan = 0, napas_t = 0; int dobrak = 0, kunjung = 0, sembunyi_i = -1; V3 sandal_p, sandal_v; bool sandal_ada = false, dikejar = false; Acak acak{ 77 }; std::string teks;
};
