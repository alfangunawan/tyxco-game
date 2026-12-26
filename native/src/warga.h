#pragma once
#include <godot_cpp/classes/multi_mesh.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/multi_mesh_instance3d.hpp>
#include "gang.h"
#include "orang.h"
#include "suara.h"

struct Warga {
	Orang *o; std::string jenis, ket; V3 pos; float hadap; std::vector<std::string> klip; float ganti = 0; int nomor = 0;
	std::vector<V3> rute; int ke = 0; float laju = 0, geser = 0, sisih = 0; float dingin = 0, sejak = 0; bool tokoh = false; float bicara = 0;
 bool ngobrol = false; };
struct Pengendara { Node3D *akar; Orang *o; Light3D *lampu; float x, z, arah, laju, tunggu; };
/** Kucing gang. Geraknya di shader kucing.gdshaderinc: `desis` melengkungkan punggung dan menegakkan bulu, `makan` menunduk ke tangan pemain, `takut` lari menjauh. */
struct Kucing { Node3D *akar = nullptr; MultiMeshInstance3D *bulu = nullptr; std::vector<Ref<ShaderMaterial>> bahan; V3 pos, tujuan, bahaya; float hadap = 0, laju = 0, t = 0, diam = 0, manja = 0, desis = 0, makan = 0, waspada = 0, fase = 0, duduk = 0, n_desis = 0, n_makan = 0, tengok = 0, angguk = 0, miring = 0, kedip = 0, jeda_kedip = 3, lama_diam = 0, cahaya = .1f, undang = 0, elus = 0, ngeong = 0; /* sisa detik mengeong: dagunya terangkat */ };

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
	std::vector<Warga> isi; Kucing kucing; bool nyala = false; /* senter pemain menyala */ float jauh_bayang = 15; /* warga lebih jauh dari ini tidak menjatuhkan bayangan */ bool kosong = false; float beku = 0; /* semua berhenti dan menatap pemain */ Orang *dika = nullptr, *udin = nullptr;
private:
	Warga &tambah(const std::string &id, V3 p, float hadap, const std::string &jenis, const std::string &ket, float skala = 1, Color kain = Color(1, 1, 1));
	void buat_kucing(Node3D *n);
	Node3D *induk; Suara *suara; std::vector<Pengendara> motor; Acak acak{ 2024 }; int bingkai = 0; float jeda_celetuk = 4;
};
