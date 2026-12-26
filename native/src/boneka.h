#pragma once
#include "umum.h"
#include <godot_cpp/classes/animation_player.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

void lepas_boneka();
/** Model bertulang dengan klipnya sendiri (monster, Daftar, para Alpa). Tulang bisa diputar di atas klip. */
class Boneka {
public:
	Boneka(Node3D *induk, const std::string &jalur, float skala = 1);
	bool nyata() const { return ada_; }                       // berkasnya ditemukan
	void main(const std::string &klip, float laju = 1, float lebur = .3f, bool ulang = true);
	bool selesai() const; float panjang(const std::string &klip) const; bool punya(const std::string &klip) const;
	void maju(float dt); float laju = 1;
	V3 tulang(const std::string &n) const; int cari(const std::string &n) const;
	/** Memutar tulang (sumbu dunia: x ngangguk, y toleh, z miring, terhadap arah hadap model) di atas klip. Panggil sesudah maju(). */
	void lipat(const std::string &n, V3 sudut);
	/** Mengarahkan kepala ke titik dunia, kuat 0..1. */
	void toleh(V3 ke, float kuat); void bentuk(const std::string &nama, float nilai);
	void tampil(bool y) { if (akar->is_visible() != y) akar->set_visible(y); }
	void lapisan(uint32_t l, bool bayangan = true); void bahan_semua(const Ref<Material> &m);
	Node3D *akar, *isi = nullptr; Skeleton3D *rangka = nullptr; AnimationPlayer *pemutar = nullptr; std::string klip;
private:
	bool ada_ = false; std::map<std::string, std::string> nama; std::string kepala; float ty = 0, tp = 0; std::vector<MeshInstance3D *> mesh;
};
