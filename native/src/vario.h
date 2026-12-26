#pragma once
#include "kit.h"
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/spot_light3d.hpp>

class Cerita;
/** Vario 150 hitam Zharif: kunci, rem, gas, setang, dan roda bergerak sendiri-sendiri. Muka motor ke +z. */
class Vario {
public:
	explicit Vario(Node3D *induk);
	void taruh(V3 p, float hadap) { pos = p; arah = hadap; akar->set_transform(letak(p, hadap)); }
	void maju(float dt); void tampil(bool y) { akar->set_visible(y); }
	/** Titik bernama di dunia: mata_pengendara, tangan_kiri, tangan_kanan, lampu, boncengan, kunci, layar_panel, tuas_rem_kiri, ... */
	V3 titik(const std::string &n) const; Transform3D rangka(const std::string &n) const; Node3D *simpul(const std::string &n) const;
	void panel(const std::string &atas, const std::string &bawah);
	Node3D *akar; V3 pos; float arah = 0, kontak = 0 /* anak kunci 0..1 */, rem = 0, gas = 0, setang = 0, starter = 0, laju = 0, miring = 0, standar = 1; bool nyala = false; SpotLight3D *lampu;
private:
	std::map<std::string, Node3D *> n; std::map<std::string, Transform3D> diam; Label3D *tulisan[2] = {}; OmniLight3D *cahaya_panel; float t = 0, putar = 0;
};
/** Tugas menyalakan motor dari joknya: putar kunci, tahan rem, tekan starter sambil sedikit gas. */
/** Kedua tangan mengikuti setangnya; panggil setiap bingkai. */
void pegang_setang(Cerita &c, Vario &v, bool kiri, bool kanan);
void nyalakan_vario(Cerita &c, Vario &v, std::function<void(int)> gagal, std::function<void()> f);
