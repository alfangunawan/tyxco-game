#pragma once
#include "bahan.h"
#include <godot_cpp/classes/label3d.hpp>
#include <godot_cpp/classes/light3d.hpp>
#include <godot_cpp/classes/static_body3d.hpp>

/** Lampu yang ikut padam saat listrik mati. */
struct Lampu { Light3D *simpul; float terang; float kedip; float fase; };
std::vector<Lampu> &semua_lampu();
void lepas_kit();

struct Lantai { Transform3D balik; float dasar, x0, x1, z0, z1, y0, y1; };
std::vector<Lantai> &semua_lantai();

/** Irisan badan melengkung (motor, kucing). */
struct Iris { float at, c, rx, r; float x = 0; float pow = 2.4f; };

/**
 * Pembangun bentuk. Semua koordinat lokal terhadap `di`, dan digabung per bahan saat `jadi()`.
 * Muka bangunan menghadap +z lokal, x ke kanan bila dilihat dari depan.
 */
class Kit {
public:
	Transform3D di;
	/** `akar` menjadi induk semua simpul. */
	explicit Kit(Node3D *akar);

	void segi4(const std::string &m, Color c, V3 a, V3 b, V3 cc, V3 d, V2 uv = V2(1, 1));
	void segi3(const std::string &m, Color c, V3 a, V3 b, V3 cc);
	void kotak(const std::string &m, Color c, float x0, float x1, float y0, float y1, float z0, float z1, float serong = .012f);
	/** Kotak berpusat di p, diputar terhadap sumbu tegak. */
	void balok(const std::string &m, Color c, V3 p, V3 ukuran, float putar = 0, float serong = .012f);
	void silinder(const std::string &m, Color c, V3 a, V3 b, float r0, float r1 = -1, int sisi = 14, bool tutup = true);
	void pipa(const std::string &m, Color c, const Titik &t, float r, int sisi = 6, int bagi = 6);
	void bola(const std::string &m, Color c, V3 p, V3 r, int sisi = 12);
	void cincin(const std::string &m, Color c, V3 p, V3 sumbu, float r, float tebal, int sisi = 28, float lebar = 1);
	/** Lembar miring dari tepi belakang (z0,y0) ke tepi depan (z1,y1). */
	void lembar(const std::string &m, Color c, float x0, float x1, float z0, float y0, float z1, float y1, float tebal = .03f);
	/** Terpal melendut di antara empat titik; `lendut` meter. */
	void terpal(Color c, Color c2, V3 a, V3 b, V3 cc, V3 d, float lendut, int garis = 0);
	/** Dinding tabung sebagian: sudut 0 ke +z, bertambah ke +x. */
	void busur(const std::string &m, Color c, V3 p, float r, float y0, float y1, float dari = 0, float panjang = 2 * PI, int n = 48);
	void piring(const std::string &m, Color c, V3 p, float r0, float r1, float y, float dari = 0, float panjang = 2 * PI, bool bawah = false, int n = 48);
	void irisan(const std::string &m, Color c, char sumbu, const std::vector<Iris> &s, int sisi = 20);
	/** Jendela menyala menghadap +z. */
	void jendela(float x, float y, float z, float w, float h, Color cahaya, float nyala, bool kusen = true, Color warna_kusen = W(0x5b4a3a));
	/** Tulisan menghadap +z, mengisi paling besar w x h. */
	Label3D *tulis(const std::string &s, V3 p, float w, float h, Color tinta, const std::string &gaya = "papan", bool menyala = false, float putar = 0);

	/** Penghalang langkah. `kamera`: juga menahan kamera. */
	void padat(float x0, float x1, float y0, float y1, float z0, float z1, bool kamera = true);
	void padat_putar(V3 p, V3 ukuran, float putar, bool kamera = false);

	/** Pijakan: setinggi y0 di tepi z0 dan y1 di tepi z1. */
	void lantai(float x0, float x1, float z0, float z1, float y0, float y1);

	/** Model Poly Haven. `badan`: beri tabrakan seukuran kotaknya. */
	Node3D *model(const std::string &id, V3 p, float putar = 0, float skala = 1, bool badan = false, bool bayangan = true);
	/** Benda buatan sendiri dari aset/benda. Tidak pernah nullptr: bila berkasnya belum ada, simpul kosong. */
	Node3D *benda(const std::string &id, V3 p, float putar = 0, float skala = 1, bool badan = false, bool bayangan = true);
	Light3D *lampu(V3 p, Color c, float terang, float jangkau, bool bayangan = false, float kedip = 0);
	/** Lampu sorot ke arah `ke` (lokal). */
	Light3D *sorot(V3 p, V3 ke, Color c, float terang, float jangkau, float sudut, bool bayangan = true, float kedip = 0);
	/** Bohlam: bola menyala, dengan atau tanpa cahaya sungguhan. */
	void bohlam(V3 p, Color c, float r = .045f, float terang = 0, float jangkau = 5);

	/** Menggabung semua bentuk menjadi simpul. Kit bisa dipakai lagi sesudahnya. */
	Node3D *jadi(bool bayangan = true, float jauh = 0);
	V3 dunia(V3 p) const { return di.xform(p); }
	Node3D *akar;

private:
	struct Tumpuk { PackedVector3Array v, n; PackedColorArray c; PackedVector2Array uv, uv2; PackedInt32Array i; PackedFloat32Array t; };
	std::map<std::string, Tumpuk> isi;
	StaticBody3D *badan_ = nullptr, *rendah_ = nullptr;
	int titik(Tumpuk &t, V3 p, V3 n, Color c, V2 uv = V2(), V2 uv2 = V2(), V3 singgung = V3(1, 0, 0));
	void seg(Tumpuk &t, int a, int b, int c);
	void bentuk(V3 ukuran, Transform3D t, bool kamera);
};

/** Salinan aset/benda/<id>.glb. `ada` (boleh kosong) menerima apakah berkasnya ada. */
Node3D *muat_benda(const std::string &id, bool *ada = nullptr);
/** Simpul bernama di bawah `n`, atau nullptr. */
Node3D *cari_simpul(Node *n, const std::string &nama);
/** Mengunjungi semua mesh di bawah `n`. */
void tiap_mesh(Node *n, const std::function<void(MeshInstance3D *)> &f);
/** Kotak batas semua mesh, di ruang induk `n`. */
AABB kotak_batas(Node *n, Transform3D t);

/** Melingkupkan bingkai lokal sementara. */
struct Di {
	Kit &k; Transform3D lama;
	Di(Kit &kit, V3 p, float putar = 0) : k(kit), lama(kit.di) { k.di = lama * Transform3D(Basis(V3(0, 1, 0), putar), p); }
	~Di() { k.di = lama; }
};
constexpr uint32_t LAPIS_KECIL = 1u << 16; /* lapis gambar benda kecil dan warga: tampak dan bercahaya biasa, hanya tidak masuk bayangan bulan */
constexpr int LAPIS_KAMERA = 1, LAPIS_LANGKAH = 2, LAPIS_ORANG = 4;
