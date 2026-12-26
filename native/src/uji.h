#pragma once
#include "cerita.h"

/** Bot yang memainkan bab 1 (atau bab 2, bila tahap >= 10) dari awal sampai akhir, memakai kendali yang sama dengan pemain. */
class Uji {
public:
	Uji(Cerita &c, Pemain &p, Kota &k, int tahap = 0);
	Masukan maju(float dt, const std::function<Ref<Image>()> &tangkap);
	bool selesai = false, gagal = false, klik = false;
private:
	struct Langkah { V3 ke; std::string aksi; bool lari; };
	Cerita &c; Pemain &p; Kota &k; std::vector<Langkah> rute; size_t i = 0; float t = 0, total = 0, tekan = 0; int kena = 0; int tahap_lama = -1; bool sudah_aksi = false;
	void arahkan(V3 t); Masukan maju2(float dt, const std::function<Ref<Image>()> &tangkap); Masukan maju3(float dt, const std::function<Ref<Image>()> &tangkap); float diam_t = 0; int bab2 = 0, awal = 0; float diam = 0; V3 pos_lama; std::vector<int> jalan; float ulang = 0; bool coba_lempar = false, coba_kilat = false, coba_isap = false, coba_jawab = false; int kode_i = 0;
};
