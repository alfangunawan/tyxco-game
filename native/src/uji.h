#pragma once
#include "cerita.h"

/** Bot yang memainkan bab 1 dari awal sampai akhir, memakai kendali yang sama dengan pemain. */
class Uji {
public:
	Uji(Cerita &c, Pemain &p, Kota &k);
	Masukan maju(float dt, const std::function<Ref<Image>()> &tangkap);
	bool selesai = false, gagal = false;
private:
	struct Langkah { V3 ke; std::string aksi; bool lari; };
	Cerita &c; Pemain &p; Kota &k; std::vector<Langkah> rute; size_t i = 0; float t = 0, total = 0, tekan = 0; int kena = 0; int tahap_lama = -1; bool sudah_aksi = false;
	void arahkan(V3 t);
};
