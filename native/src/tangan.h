#pragma once
#include "kit.h"
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>

enum { KIRI = 0, KANAN = 1 };
/** Letak pergelangan di ruang kamera (x kanan, y atas, -z depan), arah jari, dan arah telapak menghadap. */
struct Sikap { V3 p; V3 jari{ 0, 0, -1 }, telapak{ 0, -1, 0 }; std::string g = "santai"; };
/** Satu kunci gerak. `ruang`: 'k' kamera, 's' relatif terhadap sasaran (z ke arah pemain). */
struct Kunci { float t; int s; char ruang; V3 p, jari, telapak; const char *g; };
struct BendaTangan { int s; const char *benda; float dari, sampai; Transform3D geser; };
struct Aksi { float lama = 1, kena = .5f; std::vector<Kunci> k; std::vector<std::pair<float, const char *>> bunyi; std::vector<BendaTangan> benda; float goyang = 0; };

/** Sepasang lengan orang pertama: IK dua ruas, pose genggam, dan urutan gerak untuk setiap tugas. */
class Tangan {
public:
	explicit Tangan(Node3D *kamera);
	/** `ayun` geseran karena langkah dan toleh; `lari` 0..1. */
	void maju(float dt, V3 ayun, float lari, bool bebas);
	/** Sikap tetap satu tangan selama tidak ada aksi; `lepas` menurunkannya. */
	void sikap(int s, const Sikap &p, float laju = 9) { mau[s] = p; ada[s] = true; laju_[s] = laju; }
	void lepas(int s) { ada[s] = false; }
	/** Seperti sikap, tetapi ujung `lokal` pada benda yang dipegang yang ditaruh di titik `dunia`. */
	void ujung_ke(int s, V3 dunia, V3 lokal, Sikap p, float laju = 14);
	/** Seperti sikap, tetapi titik genggamnya (di antara ibu jari dan telunjuk) yang ditaruh di `p` ruang kamera. */
	void titik_ke(int s, V3 p, Sikap q, float laju = 14) { q.p = p - (titik_g[s].origin - tangan_g[s].origin); sikap(s, q, laju); }
	bool terpasang(int s) const { return ada[s]; }
	/** Saat memotret: bagian tangan di balik layar HP tidak digambar. `ke_hp` dari ruang kamera ke ruang HP. */
	void lubangi(int s, bool ya, Transform3D ke_hp = Transform3D());
	/** Memainkan aksi bernama ke arah `sasaran` (dunia). `kena` dipanggil saat menyentuh, `usai` saat selesai. */
	bool main(const std::string &nama, V3 sasaran, std::function<void()> kena = nullptr, std::function<void()> usai = nullptr);
	void henti();
	bool sibuk() const { return aksi != nullptr; }
	/** Memegang benda (salinan dari aset/benda) terus-menerus. Kosong melepas. */
	Node3D *pegang(int s, const std::string &benda, Transform3D geser = Transform3D(), float skala = 1);
	/** Memegang simpul yang sudah jadi. */
	void pegang(int s, Node3D *n, Transform3D geser = Transform3D(), bool arah_kamera = false); // arah_kamera: putaran benda ikut kamera, bukan tangan
	Node3D *dipegang(int s) const { return tetap[s].n; }
	/** Dari titik dunia ke ruang kamera, dijepit sejauh lengan. */
	V3 ke_kamera(V3 dunia) const;
	/** Ujung telunjuk dan letak genggaman di dunia. */
	V3 ujung(int s) const; Transform3D genggaman(int s) const;
	static bool dikenal(const std::string &nama); static float lama(const std::string &nama);
	std::function<void(const char *)> bunyi;
	Node3D *akar, *kamera; bool tampak = true; std::string nama_aksi;
	Sikap kini[2];
private:
	struct Rangka { int bahu, lengan, siku, puntir, tangan, lipat = -1, jari[15]; Transform3D diam[5]; Quaternion jdiam[15]; } r[2];
	struct Genggam { Quaternion q[2][15]; Transform3D titik[2]; };
	struct Tempel { Node3D *n = nullptr; Transform3D geser; bool kam = false; };
	void buatan(); void muat_genggam(); const Genggam &pose(const std::string &n) const; void susun(int s, float dt); Quaternion arah(const Sikap &k) const; Sikap ambil(int s, float t) const; void gambar(int s);
	Skeleton3D *rangka = nullptr; std::map<std::string, Genggam> genggam; Sikap mau[2]; Quaternion q_kini[2], jari_kini[2][15]; Transform3D tangan_g[2], titik_g[2]; bool ada[2] = {}, mesh_ada[2] = { true, true }; float laju_[2] = { 9, 9 };
	const Aksi *aksi = nullptr; float t = 0, waktu = 0; bool sudah = false; size_t bunyi_i = 0; V3 sasaran; std::function<void()> f_kena, f_usai; Sikap awal[2]; bool ikut[2] = {}; Tempel tetap[2], sementara[2]; const BendaTangan *b_aktif[2] = {}; MeshInstance3D *kulit[2] = {}; std::vector<Ref<ShaderMaterial>> b_lubang[2]; bool lubang_[2] = {};
};
