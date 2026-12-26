#pragma once
#include "orang.h"
#include "suara.h"
#include <godot_cpp/classes/omni_light3d.hpp>

enum class Rupa { POCONG, GADIS };

/** Hantu yang tidak punya otak sendiri: siapa yang memunculkan, dia yang menggerakkan. */
class Arwah {
public:
	Arwah(Node3D *induk, Rupa r);
	void muncul(V3 p, float hadap); void hilang();
	bool ada() const { return ada_; }
	void menghadap(V3 q) { V3 d = q - pos; hadap = std::atan2(d.x, d.z); }
	void maju(float dt, V3 mata);
	V3 muka() const;
	/** Muka dibawa ke depan mata pemain, dalam sepertiga detik. */
	void terkam(V3 mata, V3 arah);
	/** Tampak di layar: di dalam sudut pandang dan tidak terhalang. */
	bool terlihat(const Transform3D &kamera, float sudut = .86f) const;
	bool mendarat = false; /* kakinya menyentuh tanah pada bingkai ini */
	V3 pos; float hadap = 0, loncat = 0 /* melompat-lompat, 0..1 */, resah = 0 /* menggeleng cepat */, tinggi = 0 /* melayang */, rebah = 0 /* menengadah seluruh badan, radian */, raih = 0 /* kedua lengan terulur */;
	/** Muka ditahan tepat di satu titik dunia, misalnya di bawah permukaan air. */
	bool paku = false; V3 titik_paku;
private:
	void helai(float dt); struct Helai { int a, b; V3 ujung[2], lalu[2]; bool siap = false; };
	Rupa rupa; Node3D *akar, *isi = nullptr, *rambut = nullptr; Orang *badan = nullptr; Skeleton3D *rangka = nullptr; int t_kepala = -1, t_rahang = -1, t_leher = -1, t_badan = -1, t_lengan[2] = { -1, -1 }, t_siku[2] = { -1, -1 }; std::vector<Helai> untai; bool ada_ = false, menerkam = false; float t = 0, terkam_t = 0, buka = 0, yl = 0, pl = 0; V3 mata_, arah_, titik_muka;
};
