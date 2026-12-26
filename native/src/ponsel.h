#pragma once
#include "pemain.h"
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/shader_material.hpp>

/** HP yang benar-benar dipegang: halamannya tampil di layarnya, dan saat memotret dunia terlihat lewat layarnya. */
class Ponsel {
public:
	explicit Ponsel(Pemain &p);
	/** Mengangkat HP dan menampilkan halaman; `arah` 1 atau -1 menggeser dari halaman sebelumnya. */
	void buka(const Ref<Texture2D> &halaman, int arah);
	void tutup() { terbuka = false; }
	void maju(float dt);
	void putus();
	void ketuk() { jentik = 1; }
	/** Letak layar di gambar saat memotret, 0..1, dan seberapa jauh HP-nya sudah terangkat. */
	Rect2 lubang() const { return kotak; }
	float memotret() const { return potret; }
	bool aktif() const { return terbuka || naik > .02f || potret > .02f; }
private:
	void rupa(bool potret); void salin(const Ref<Texture2D> &t);
	Pemain &p; Node3D *n, *badan = nullptr; std::vector<MeshInstance3D *> casing, depan; Ref<ShaderMaterial> layar, bolong; std::vector<Ref<Material>> asli; Ref<Texture2D> asal, terakhir; OmniLight3D *cahaya; Rect2 kotak;
	bool terbuka = false, tangan_ku = false, rupa_potret = false; float naik = 0, potret = 0, geser = 0, jentik = 0, t = 0; int bingkai = 0;
};
