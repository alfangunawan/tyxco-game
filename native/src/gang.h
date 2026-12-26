#pragma once
#include "kit.h"

/** Tempat yang diisi warga. `pos` di dunia, `hadap` sudut terhadap sumbu tegak (0 = +z). */
struct Tempat { std::string jenis; V3 pos; float hadap; std::string ket; };
struct Dunia {
	std::vector<Tempat> tempat;
	std::vector<V3> asap;    // sate dan kuah
	std::vector<V3> tetes;   // air menetes dari atap
	std::map<std::string, V3> titik; // titik cerita
	void tambah(Kit &k, const std::string &jenis, V3 p, float hadap, const std::string &ket = "") {
		V3 d = k.di.basis.xform(V3(std::sin(hadap), 0, std::cos(hadap)));
		tempat.push_back({ jenis, k.dunia(p), std::atan2(d.x, d.z), ket });
	}
};
/** Tinggi tanah, dan tinggi pijakan termasuk teras dan lantai bangunan. */
float tinggi(float x, float z);
float pijak(float x, float z, float dari = 1e9f); // `dari`: tinggi kaki sekarang, untuk bangunan bertingkat

void bangun_gang(Node3D *akar, Dunia &d);
void bangun_warteg(Kit &k, Dunia &d);
void bangun_tanjakan(Kit &k, Dunia &d);
void bangun_lapak(Kit &k, Dunia &d);
void bangun_kejauhan(Kit &k);
Node3D *motor_warga(int warna); // 0 merah, 1 hitam, 2 putih, 3 biru, 4 abu; tanpa induk
void etalase_lauk(Kit &k, float x0, float x1, float z);
void bumbu_meja(Kit &k, float x, float y, float z, float kerupuk = .3f); // `kerupuk`: geseran kaleng dari tengah meja; 0 = tanpa kaleng
const Color HANGAT = Color(1.f, .56f, .24f), PUTIH_HANGAT = Color(1.f, .76f, .5f), NEON = Color(.82f, .95f, 1.f);
