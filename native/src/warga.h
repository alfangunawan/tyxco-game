#pragma once
#include "gang.h"
#include "orang.h"
#include "suara.h"

struct Warga {
	Orang *o; std::string jenis, ket; V3 pos; float hadap; std::vector<std::string> klip; float ganti = 0; int nomor = 0;
	std::vector<V3> rute; int ke = 0; float laju = 0, geser = 0; float dingin = 0, sejak = 0; bool tokoh = false; float bicara = 0;
};
struct Pengendara { Node3D *akar; Orang *o; Light3D *lampu; float x, z, arah, laju, tunggu; };
struct Kucing { Node3D *akar, *kepala, *ekor, *kaki[4]; V3 pos; float hadap = 0, laju = 0, t = 0, diam = 0, manja = 0; V3 tujuan; };

class Kota {
public:
	Kota(Node3D *induk, const Dunia &d, Suara *s);
	/** `mata` posisi kamera, `raka` posisi pemain. */
	void maju(float dt, V3 mata, V3 depan, V3 raka, float laju_raka);
	/** Mendorong pemain keluar dari badan warga; mengembalikan geserannya. */
	V3 dorong(V3 p);
	void lenyap(bool ya);
	Warga *cari(const std::string &jenis, const std::string &ket);
	std::function<void(const std::string &, V3)> celetuk;
	std::vector<Warga> isi; Kucing kucing; bool kosong = false; float beku = 0; /* semua berhenti dan menatap pemain */ Orang *dika = nullptr, *udin = nullptr;
private:
	Warga &tambah(const std::string &id, V3 p, float hadap, const std::string &jenis, const std::string &ket, float skala = 1, Color kain = Color(1, 1, 1));
	void buat_kucing(Node3D *n);
	Node3D *induk; Suara *suara; std::vector<Pengendara> motor; Acak acak{ 2024 }; int bingkai = 0; float jeda_celetuk = 4;
};
