#pragma once
#include "orang.h"
#include <godot_cpp/classes/camera3d.hpp>
#include <godot_cpp/classes/character_body3d.hpp>
#include <godot_cpp/classes/spot_light3d.hpp>

/** Mata pemain berada di kepala tubuh yang tidak pernah terlihat; hanya tangan dan bayangannya. */
/** Masukan satu langkah; diisi papan ketik atau bot. */
struct Masukan { V2 arah; bool lari = false, pelan = false, napas = false; };

class Pemain {
public:
	explicit Pemain(Node3D *induk);
	void pindah(V3 p, float hadap);
	void fisika(float dt, const Masukan &m);
	void tampil(float dt, float pecahan);
	void lihat(V2 geser);          // gerak tetikus, radian
	void hadap_ke(V3 titik, float laju, float dt);
	void tatap(V3 titik) { yaw_sasaran = titik; menatap = true; }
	void lepas_tatap() { menatap = false; }
	void set_senter(bool ya);
	void set_hp(bool ya);          // memotret: kamera mendekat, HP terangkat
	V3 pos() const { return posisi; }
	void serap() { V3 g = tubuh->get_global_position(); posisi.x = g.x; posisi.z = g.z; } // ikut dorongan dari luar
	V3 depan() const { return V3(-std::sin(yaw), 0, -std::cos(yaw)); }
	/** Bersembunyi: kamera di `mata` menghadap `yaw`, badan hilang. */
	void masuk(V3 mata, float yaw); void keluar(V3 p);
	/** Kamera dipaksa menatap `ke` dari `dari` (tertangkap). */
	void paksa(V3 dari, V3 ke, float fov); void lepas_paksa() { dipaksa = false; }
	/** Tubuh terlihat utuh (kamera depan HP) atau hanya bayangannya. */
	void tubuh_tampak(bool ya);
	/** Kamera depan HP: badan dilihat dari depan, kepalanya mengikuti tetikus. */
	void kamera_depan(bool ya) { di_depan = ya; cermin = V2(); tubuh_tampak(ya); } bool di_depan = false; float mulut_buka = 0; V2 cermin;
	V3 mata() const { return posisi + V3(0, tinggi_mata, 0); }
	V3 ujung_rokok() const { return tangan_rokok->get_global_transform().xform(V3(-.012f, -.052f, -.158f)); }
	/** Untuk bot: apa yang sedang ditabrak. */
	std::string benturan() const;
	std::function<void(float)> langkah; // dipanggil saat kaki menapak

	Camera3D *kamera; Orang *badan; CharacterBody3D *tubuh; SpotLight3D *senter;
	bool terkunci = false, nyala_senter = false, memotret = false;
	float yaw = 0, pitch = -.06f, laju = 0, hadap = 0, guncang = 0, tenaga = 1, udara = 1; // tenaga lari, udara saat menahan napas
	bool sembunyi = false, tahan_napas = false, mengendap = false, sempit = false, lelah = false, kebal_lelah = false, merokok = false, gemetar = false, ada_rokok = false; Node3D *tangan_senter, *tangan_rokok;
private:
	V3 lalu, posisi, kecepatan; float hadap_lalu = 0, fov = 66, t = 0, tapak = 0, y = 0, y_lalu = 0, tinggi_mata = 1.56f, goyang = 0, n_senter = 0, n_rokok = 0, n_isap = 0; bool menatap = false; V3 yaw_sasaran; V2 seret; float yaw_lalu = 0, pitch_lalu = 0, yaw_sembunyi = 0, fov_paksa = 60; V3 mata_sembunyi, dari_paksa, ke_paksa; bool dipaksa = false;
};
