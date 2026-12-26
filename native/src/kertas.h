#pragma once
#include "pemain.h"
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>

/** Bacaan yang benar-benar ada di tangan: surat, foto, dan buku diangkat dua tangan; halaman laptop tampil di layarnya sendiri. */
class Kertas {
public:
	explicit Kertas(Pemain &p);
	/** `gaya` seperti Antarmuka::dokumen, `gambar` hasil lukisannya, `uk` ukurannya. Gaya 2 memakai `layar` bila diisi. */
	void buka(int gaya, const Ref<Texture2D> &gambar, V2 uk);
	void tutup() { terbuka = false; }
	/** `sibuk`: ceritanya masih berlanjut, jadi mata tetap di layar laptop. */
	void maju(float dt, bool sibuk);
	void putus();            // tertangkap atau ganti tahap: semuanya dilepas saat itu juga
	void ketuk() { jentik = 1; }
	MeshInstance3D *layar = nullptr; // layar laptop di dunia, tepi +x lokalnya di kanan pembaca
	bool aktif() const { return terbuka || naik > .02f || di_layar; }
private:
	Pemain &p; Node3D *n; MeshInstance3D *lembar; Ref<StandardMaterial3D> b, bl; Ref<Texture2D> asal; bool terbuka = false, di_layar = false, pegang = false; float naik = 0, t = 0, w = .2f, h = .25f, jentik = 0, jeda = 0; int bingkai = 0; void susun(int gaya, V2 uk); void lepas();
};
