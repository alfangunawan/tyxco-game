#pragma once
#include <godot_cpp/classes/texture_rect.hpp>
#include "kit.h"
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/sub_viewport.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>

/** Goresan pena yang sungguh digambar pemain. Koordinat 0..1 di dalam kotaknya (x kanan, y bawah). */
class Tanda {
public:
	std::vector<std::vector<V2>> garis; float nisbah = 3; // lebar dibagi tinggi kotaknya
	void mulai(V2 p) { garis.push_back({ p }); kotor = true; }
	void tarik(V2 p); void hapus() { garis.clear(); kotor = true; }
	int titik() const { int n = 0; for (auto &g : garis) n += int(g.size()); return n; }
	bool kosong() const { return titik() < 4; }
	/** Gambar tinta beralas bening, diperbarui bila berubah. */
	Ref<ImageTexture> gambar(); Ref<Image> citra() const { return img; }
	/** Goresan rekaan untuk nama lain, tetap untuk benih yang sama. `mirip` 0..1 mendekatkannya ke goresan ini. */
	static Tanda rekaan(uint32_t benih, float rapi = .7f); Tanda tiruan(uint32_t benih, float beda) const;
	/** Menggambar titik ke-`k` dari seluruh goresan (untuk tangan yang menulis ulang). `angkat` benar bila pena sedang diangkat. */
	V2 di(float k, bool *angkat = nullptr) const;
	void simpan(const String &jalur) const; bool muat(const String &jalur);
	Color tinta = Color(.05f, .07f, .22f, 1); int lebar = 512;
private:
	Ref<Image> img; Ref<ImageTexture> tex; bool kotor = true;
};
/** Tanda tangan pemain, tersimpan antar bab. */
Tanda &tandaku();
void lepas_tanda();

struct BarisAbsen { std::string no, nama; Tanda *ttd = nullptr; std::string ket; };
/** Lembar absen: gambarnya digambar sekali, tanda tangannya bisa diperbarui. */
class LembarAbsen {
public:
	LembarAbsen(Node *induk, const std::string &mata_kuliah, const std::string &pertemuan, const std::vector<BarisAbsen> &b, uint32_t warna = 0xe9e4d6);
	Ref<Texture2D> gambar() const; void segarkan();
	/** Kotak tanda tangan baris `i`, 0..1 terhadap lembar. */
	Rect2 kotak(int i) const; int jumlah() const { return int(baris.size()); }
	/** Simpul lembar mendatar 0.21 x 0.297 m, tepi atas ke -z. */
	MeshInstance3D *lembar(Node3D *induk, Transform3D t, float skala = 1);
private:
	SubViewport *v; std::vector<BarisAbsen> baris; std::vector<TextureRect *> ttd; Ref<StandardMaterial3D> bahan_;
};
constexpr float KX_LEMBAR = .21f, KZ_LEMBAR = .297f;
