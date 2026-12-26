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
	void ragam(int benih);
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
	/** Mulut bergerak selama `lama` detik (teks sedang tampil). `raut`: kedip, senyum, takut, sedih 0..1 bila modelnya punya. */
	void bicara(float lama) { t_bicara = lama; } void raut(const std::string &nama, float nilai); void bentuk(const std::string &n, float v); bool buatan = false;
	/** Rupa sakit; hanya tokoh yang punya berkas demam_*. */
	void demam(bool ya);
	bool wanita() const { return perempuan; }
	void tampil(bool ya) { if (akar->is_visible() != ya) akar->set_visible(ya); }
	/** Bayangan badan: 2 utuh, 1 memakai badan ringkas satu bagian, 0 tanpa. Tiap orang dilukis ulang di setiap lampu yang mengenainya, jadi yang agak jauh cukup ringkas. */
	void bayangan(int rupa);

	Node3D *akar = nullptr;
	Skeleton3D *rangka = nullptr;
	std::string klip, id;
private:
	AnimationPlayer *pemutar = nullptr;
	std::string awalan;
	std::vector<Node *> benda;
	int kepala = -1, leher = -1;
	V3 sasaran; float mau = 0, kini = 0, yaw = 0, pitch = 0;
	bool perempuan = false; int berbayang = 2; std::vector<MeshInstance3D *> ringkas; float t_bicara = 0, t_kedip = 2, umur = 0, mulut = 0, duduk = 0; std::vector<MeshInstance3D *> wajah; std::map<std::string, float> mau_raut, kini_raut;
};
void lepas_orang();
Node3D *benda_hp(bool menyala = true);
Node3D *benda_gelas(Color isi);
