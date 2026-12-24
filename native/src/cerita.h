#pragma once
#include "antarmuka.h"
#include "arwah.h"
#include "pemain.h"
#include "warga.h"
#include <deque>
#include <set>

struct Ucap { std::string siapa, teks; std::function<void()> lalu; };
struct Interaksi { std::string id; V3 pos; float jangkau; std::string label; std::function<void()> aksi; std::function<bool()> aktif; };
struct Janggal { std::string id; V3 pos; float jauh, sudut; std::string judul, isi, pikir; std::function<bool()> aktif; };

/** Sosok berlampu putih yang menyisir gang saat listrik padam. */
struct Sosok {
	Arwah *o; Node3D *cahaya; SpotLight3D *l; Light3D *omni; V3 pos; float hadap = 0, t = 0, panggil = 3, curiga = 0; int ke = 0; bool ada = false; std::vector<V3> rute;
};

class Cerita {
public:
	Cerita(Node3D *akar, Dunia &d, Kota &k, Pemain &p, Antarmuka &a, Suara &s);
	void mulai(int tahap);
	void maju(float dt);
	void aksi();                 // E
	void pilih(int arah);        // naik turun pilihan
	void pilih_ke(int k);
	void foto(const Ref<Image> &g); // rana ditekan saat HP terangkat
	void set_hp(bool ya); void set_buku(bool ya); void ganti_halaman(int arah);
	bool sibuk() const { return !antre.empty() || !opsi.empty() || dok || !kode.empty(); }
	const Interaksi *dekat() const { return kini; }
	const Janggal *terbidik() const;
	int tahap = 0; bool buku = false, hp = false, tamat = false; float gelap_x = -9999, hujan = 0, tegang = 0; std::vector<Bukti> bukti; std::set<std::string> sudah; Sosok sosok; std::vector<Interaksi> titik; std::vector<Janggal> janggal; int opsi_k = 0; int tertangkap = 0;
	std::function<void()> selesai;
	// Dipakai bersama bab 2.
	bool dok = false, di_kos = false, pakai_mata = false; int rokok = 0, uang = 40000, sandal = 0; float takut = 0, tenang = 0, kilat = 0, bara = 0; std::string kode; int kode_k = 0; std::function<void()> sesudah_dok; class Bab2 *b2 = nullptr;
	~Cerita();
	void dokumen(int gaya, const std::string &judul, const std::string &isi, std::function<void()> lalu = nullptr, const Ref<Texture2D> &foto = Ref<Texture2D>(), const std::string &kaki = "");
	void isap(); void beli(bool di_kos); void nyala_rokok(float dt);
	void kata(std::vector<Ucap> u, V3 *arah = nullptr); void ucapkan(const Ucap &x);
	/** Muka hantu dibawa ke depan mata: kamera, cahaya, bunyi. Arah dipilih yang tidak terhalang tembok. */
	V3 sergap(V3 arah, const char *jerit = "jerit"); void padam_muka() { lampu_muka->set_visible(false); }
	/** Seluruh gang berhenti dan menatap. */
	void hening(float t);
	void gerak_pocong(float dt); void sekilas(float dt);
	Arwah *gadis = nullptr, *pocong = nullptr; OmniLight3D *lampu_muka = nullptr; std::function<void()> kena_pocong; void bayar_makan(int harga, const std::string &nama); float sk_kilas = 0, po_lihat = 0, po_langkah = 0, sk_t = 0; bool po_cincin = false, po_kaget = false; int sk_ke = 0;
	void lanjut(); void tujuan(); void nanti(float t, std::function<void()> f) { jadwal.push_back({ t, f }); }
	void padam(); void susun(); void gerak_sosok(float dt); void chat_masuk(const std::string &t); void tanya(std::vector<std::string> p, std::vector<std::function<void()>> f); void cek_tanya(); void tangkap();
	bool punya(const std::string &id) const { for (auto &b : bukti) if (b.id == id) return true; return false; }
	Node3D *akar; Dunia &d; Kota &k; Pemain &p; Antarmuka &a; Suara &s; std::deque<Ucap> antre; float sisa = 0, umur = 0, ukur = 0; bool manual = false, menatap = false; const Interaksi *kini = nullptr; std::vector<std::string> opsi; std::vector<std::function<void()>> opsi_f; Acak nasib{ 17 }; std::vector<std::pair<float, std::function<void()>>> jadwal; std::vector<Pesan> chat; int halaman = 0; V3 titik_aman; float arah_aman = 0; std::string teks_tujuan; Orang *lawan = nullptr; bool padam_jalan = false; int hitung = 0;
};
