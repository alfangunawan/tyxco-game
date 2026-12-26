#pragma once
#include <godot_cpp/classes/omni_light3d.hpp>
#include "boneka.h"
#include "cerita.h"
#include "cermin.h"
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/gpu_particles3d.hpp>

/** Daun pintu berengsel di tepi kirinya; menghalangi langkah selama tertutup. */
struct Daun {
	Node3D *n = nullptr, *palang = nullptr; Transform3D diam; float kini = 0, mau = 0, laju = 3.4f; V3 tengah;
	void maju(float dt); bool tertutup() const { return kini < .05f; } void paksa(float k) { kini = mau = k; maju(0); }
};
/** Lampu kamar yang diredupkan, dikedipkan, dan dimatikan oleh cerita. */
struct LampuKamar {
	Light3D *l = nullptr; Ref<StandardMaterial3D> kaca; Color warna; float terang = 1, mau = 1, kini = 1, rusak = 0, laju = 9, fase = 0;
	void maju(float dt, float t);
};
struct GayaRuang {
	float w = 3.6f, d = 4.4f, h = 2.7f;                     // kamar: x -w/2..w/2, z -d..0
	float px = 0, lw = 1.5f, l = 4;                         // pintu di px; lorong di depannya selebar lw, sepanjang l
	const char *dinding = "plester_tua"; Color cat = W(0xd2c7aa, .5f); const char *lantai = "ubin"; Color c_lantai = W(0x9a8d76, .5f); Color c_plafon = W(0xb5aa92, .5f);
	const char *dinding_l = "plester_lumut"; Color cat_l = W(0xa39c84, .7f); bool terbuka = false /* lorong tanpa dinding samping dan atap: teras */; const char *pintu = "pintu_kayu"; bool ber_pintu = true, ber_keluar = true;
};
/**
 * Kamar yang berdiri sendiri jauh dari gang, dengan lorong di muka pintunya.
 * Pemain datang dari ujung lorong (z = l) dan menghadap -z.
 */
class Ruang {
public:
	Ruang(Cerita &c, V3 letaknya, const GayaRuang &g); ~Ruang();
	V3 di(V3 p) const { return pusat + p; } V3 lokal(V3 p) const { return p - pusat; }
	int bohlam(V3 p, Color c, float terang, float jangkau, bool bayangan = true, float bola = .045f);
	void maju(float dt); void tampil(bool y) { akar->set_visible(y); }
	/** Titik interaksi di koordinat kamar. */
	void titik(const std::string &id, V3 p, float r, const std::string &label, std::function<void()> f, std::function<bool()> aktif = nullptr, const std::string &gerak = "") { c.tambah(id, di(p), r, label, f, aktif, gerak); }
	Node3D *akar; Kit k; Cerita &c; GayaRuang g; V3 pusat; Daun pintu, keluar; std::vector<LampuKamar> lampu; float t = 0;
};
Daun buat_daun(Node3D *akar, const std::string &id, Transform3D engsel, float lebar);

/** Sosok berpose di atas `makhluk/alpa_a..d` atau `monster/alpa`: berpindah hanya dalam patahan, tidak pernah terlihat melangkah. */
class Sosok {
public:
	Sosok(Node3D *akar, const std::string &jalur, float skala = 1); ~Sosok() { delete b; }
	void taruh(V3 p, float h, const std::string &klip, bool tampil = true); void hilang() { ada = false; b->tampil(false); } void pose(const std::string &k, float lebur = .12f) { b->main(k, 1, lebur, true); }
	void maju(float dt, V3 mata, float tatap = 0); V3 muka() const { return b->tulang("Head") + V3(0, .08f, 0); }
	/** Menerkam ke depan kamera; dipakai bersama Cerita::sergap. */
	void terkam(V3 mata, V3 arah); bool ada = false; V3 pos; float hadap = 0; Boneka *b; bool menerkam = false;
};
/** Kepulan asap tipis yang arah condongnya diatur cerita. */
struct Asap { GPUParticles3D *p = nullptr; void buat(Node3D *akar, V3 di); void condong(V3 arah); void nyala(bool y) { if (p) p->set_emitting(y); } };

// --- Tugas tangan yang dipakai beberapa bab. ---
/** Memutar engkol dengan tetikus melingkar. `isi` dipanggil dengan besarnya putaran (radian) setiap bingkai. */
Tugas tugas_engkol(Cerita &c, Node3D *engkol, V3 poros, V3 sumbu, float jari, V3 mata, std::function<float(float)> isi);
/** Menahan sesuatu yang gemetar: titik sasaran bergerak, kursor harus mengikutinya sambil klik ditahan. `n` naik selama tepat. */
struct Goyah { V2 s; float lepas = 0, kuat = .5f, t = 0, sentak = 0; Acak a{ 7 }; void maju(float dt, float hebat); };
Ref<Texture2D> foto_cerita(const std::string &nama);
/** Mengganti gambar di layar benda `hp` dengan foto cerita (`hp_kunci`, `hp_panggil`, `hp_bicara`; lihat tools/layar_hp.py). */
void isi_layar_hp(Node3D *hp, const std::string &gambar);
/** Lembar foto atau kertas bertekstur, menghadap +z. */
MeshInstance3D *lembar_gambar(Node3D *induk, Transform3D t, V2 ukuran, const Ref<Texture2D> &g, Ref<StandardMaterial3D> *bahan_ = nullptr, bool menyala = false);
/** Kain lembut yang jatuh mengikuti `tinggi(x, z)`: selimut, taplak. x 0..w dan z 0..l dari sudutnya. */
MeshInstance3D *kain_lembut(Node3D *induk, Transform3D t, float w, float l, const std::string &m, Color c, std::function<float(float, float)> tinggi, int nx = 30, int nz = 48);
/** Lampu dan pantulan: sosok yang hanya terlihat di cermin, berdiri tepat di tempat pemain. */
struct Bayangan { Sosok *s = nullptr; OmniLight3D *l = nullptr; float terang = .3f; void buat(Node3D *akar); void maju(float dt, Pemain &p, float dasar, V3 cermin, const std::string &pose = "berdiri_tunggu"); void sinari(V3 cermin); void hapus() { delete s; s = nullptr; } };
Bab *buat_bab3(Cerita &c); Bab *buat_bab4(Cerita &c); Bab *buat_bab5(Cerita &c);
