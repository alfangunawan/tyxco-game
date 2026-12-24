#pragma once
#include "bahan.h"
#include <godot_cpp/classes/animation_player.hpp>
#include <godot_cpp/classes/bone_attachment3d.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

/** Satu tokoh Rocketbox: badan, gerak, tolehan, dan benda di tangan. */
class Orang {
public:
	/** `kain` mewarnai ulang pakaian (putih = asli). */
	Orang(Node3D *induk, const std::string &id, float skala = 1, Color kain = Color(1, 1, 1));
	/** Memutar klip dari aset/gerak. `fase` 0..1 menentukan awal; -1 = dari awal. */
	void gerak(const std::string &klip, float laju = 1, float lebur = .35f, float fase = -1);
	/** Memajukan gerak. Dipanggil sekali per frame, atau lebih jarang untuk yang jauh. */
	void maju(float dt); float laju_klip = 1; // 0 = membeku, tolehan tetap jalan
	/** Menoleh ke titik dunia; kuat 0 berarti melepas. */
	void toleh(V3 ke, float kuat) { sasaran = ke; mau = kuat; }
	V3 tulang(const std::string &nama) const;
	/** Putaran tulang terhadap pose diam, di ruang dunia. */
	Basis putaran(const std::string &nama) const;
	/** Memutar tulang di atas gerak yang sedang berjalan (ruang rangka: +z depan). Panggil sesudah maju(). */
	void lipat(const std::string &nama, V3 sudut);
	/** Memanjangkan tulang terhadap induknya. */
	void panjang(const std::string &nama, float k);
	void warnai(const Ref<Material> &badan, const Ref<Material> &kepala, const Ref<Material> &rambut);
	/** Memasang simpul pada tulang tangan kanan atau kiri. */
	void pegang(Node3D *benda, bool kanan, Transform3D t);
	void lepas();
	bool wanita() const { return perempuan; }
	void tampil(bool ya) { if (akar->is_visible() != ya) akar->set_visible(ya); }

	Node3D *akar = nullptr;
	Skeleton3D *rangka = nullptr;
	std::string klip, id;
private:
	AnimationPlayer *pemutar = nullptr;
	std::string awalan;
	std::vector<Node *> benda;
	int kepala = -1, leher = -1;
	V3 sasaran; float mau = 0, kini = 0, yaw = 0, pitch = 0;
	bool perempuan = false;
};
void lepas_orang();
Node3D *benda_hp(bool menyala = true);
Node3D *benda_gelas(Color isi);
