#pragma once
#include "kertas.h"
#include "ponsel.h"
#include "antarmuka.h"
#include "arwah.h"
#include "daftar.h"
#include "pelaku.h"
#include "pemain.h"
#include "tanda.h"
#include "warga.h"
#include <deque>
#include <memory>
#include <set>

struct Ucap { std::string siapa, teks; std::function<void()> lalu; };
struct Interaksi { std::string id; V3 pos; float jangkau; std::string label; std::function<void()> aksi; std::function<bool()> aktif; std::string gerak = ""; /* kosong: ditebak dari kata pertama label; "-": tanpa tangan */
	V3 genggam; /* titik yang dipegang tangan kalau bukan `pos`, misalnya gagang pintu */ V3 tangan() const { return genggam == V3() ? pos : genggam; } V3 lihat() const { return pos.lerp(tangan(), .3f); } };
/** Gerak tangan untuk satu benda: `gerak`-nya sendiri, atau ditebak dari kata pertama labelnya. Kosong berarti tanpa tangan. */
std::string gerak_untuk(const Interaksi &i);
struct Janggal { std::string id; V3 pos; float jauh, sudut; std::string judul, isi, pikir; std::function<bool()> aktif; };

/** Teman satu kelompok. `hadir` persentase kehadirannya; angka ini nyawa pemain dan nyawa mereka. */
struct Teman { std::string nama; int hadir; bool temani = false, ganti = false, tunjuk = false, hilang = false; };

/** Pekerjaan tangan yang dimainkan langsung: tetikus menggerakkan tangan, klik menggenggam. */
struct Tugas {
	std::string id, petunjuk; float n = 0; bool bergaris = true;        // n mencapai 1 = selesai
	std::function<void(Tugas &, float)> maju; std::function<void()> selesai, batal; std::function<void(Tugas &, float)> bot;
	V2 geser, kursor; V2 arah; bool tekan = false, tekan_lalu = false, aksi = false, ulang = false; float t = 0;     // masukan: geseran sejak bingkai lalu, kedudukan, WASD, tombol kiri, E, tombol kanan
	bool baru_tekan() const { return tekan && !tekan_lalu; } bool baru_lepas() const { return !tekan && tekan_lalu; }
};

/** Suasana cahaya sebuah tempat. */
struct Cahaya { float ambient = .3f, kabut = .014f, langit = .12f, bulan = .3f; Color kabut_warna = Color(.05f, .07f, .12f); float saturasi = 1.1f, guntur = 1; Color warna = Color(.42f, .5f, .8f); };

class Cerita; class Uji;
/** Satu bab yang berdiri sendiri: tempat, alur, dan bunyinya. */
class Bab {
public:
	explicit Bab(Cerita &cc); virtual ~Bab();
	virtual void mulai(int tahap) = 0; virtual void bersih() = 0; virtual void maju(float dt) = 0; virtual std::string tujuan() = 0;
	virtual void suara(float dt, bool main) {} virtual bool jepret(const Ref<Image> &) { return false; }
	virtual void keluar_sembunyi() {} virtual void lempar() {} virtual void adegan(const std::string &) {} virtual void langkah(float keras) {}
	/** Saran untuk bot penguji: ke mana, titik apa yang ditekan, dan caranya berjalan. */
	struct Saran { V3 ke; std::string titik; bool lari = false, jongkok = false, napas = false, diam = false, lihat = false, jalan_terus = false, panjat = false; V3 pandang; float batas = 90; };
	virtual Saran saran() { return {}; }
	Cerita &c; Cahaya cahaya; float sunyi = 0; bool cahaya_luar = false /* cahayanya dipakai juga di gang */, hujan_dalam = false;
protected:
	size_t n_titik, n_janggal, n_lampu, n_lantai; // ukuran daftar sebelum bab ini dibangun
	bool ya(const std::string &s) const; void tandai(const std::string &s); void bicara(std::vector<Ucap> u, V3 arah); void bicara(std::vector<Ucap> u); void pikir(std::vector<std::string> v, std::function<void()> f = nullptr);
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
	bool sibuk() const { return !antre.empty() || !opsi.empty() || dok || tugas; }
	const Interaksi *dekat() const { return kini; }
	const Janggal *terbidik() const;
	int tahap = 0; bool buku = false, hp = false, tamat = false; float gelap_x = -9999, hujan = 0, tegang = 0; std::vector<Bukti> bukti; std::set<std::string> sudah; std::vector<Interaksi> titik; std::vector<Janggal> janggal; int opsi_k = 0; int tertangkap = 0;
	std::function<void()> selesai; Daftar *daftar = nullptr; Node3D *latar = nullptr; // latar: gang
	// Dipakai bersama bab 2.
	bool dok = false, di_kos = false, pakai_mata = false; int rokok = 0, uang = 40000, sandal = 0; float takut = 0, tenang = 0, kilat = 0, bara = 0; std::function<void()> sesudah_dok; class Bab2 *b2 = nullptr;
	~Cerita();
	// Bab 3 sampai 5.
	Bab *bab3 = nullptr, *bab4 = nullptr, *bab5 = nullptr; Bab *bab() const { return tahap >= 50 ? bab5 : tahap >= 40 ? bab4 : tahap >= 30 ? bab3 : nullptr; }
	/** Di ruang yang jauh dari gang (kos, kamar, kampus, jalan malam). */
	bool di_dalam() const { return p.pos().x > 200; }
	// Teman dan kehadiran.
	std::vector<Teman> teman; int hadirku = 77; Teman &T(const std::string &n); bool semua_ditemani() const; void ubah_hadir(const std::string &n, int d); std::vector<Hadir> rekap() const;
	/** Tertangkap: layar gelap, namaku dipanggil, seorang teman menjawabnya, lalu `bangun`. */
	void titip_nyawa(std::function<void()> bangun, float jeda = 1.3f);
	/** Tokoh cerita, dibuat saat pertama dipanggil. */
	Pelaku &P(const std::string &id); std::map<std::string, std::unique_ptr<Pelaku>> tokoh; class Vario &motor();
	// Bab 1 (bab1.cpp).
	std::string tujuan_gang(); void mulai_gang(int tahap); void maju_gang(float dt); void pembuka(); void bubar(); void bantu_motor(); void siapkan_tanjakan(); void teropong(); void mulai_daftar(); void gerak_daftar(float dt); void bunyi_kaki(float keras); void bawa(const std::string &benda, const std::string &genggam = "piring"); std::string bawaan_, genggam_; float geram = 0;
	std::function<Ref<Image>()> ambil_gambar;
	/** H: menjawab panggilan memakai nama orang lain. */
	void jawab_hadir(); std::function<void()> tekan_hadir; std::function<bool(const std::string &)> saat_dijawab; float lambat = 1;
	// Tugas tangan.
	std::unique_ptr<Tugas> tugas; bool bot = false, lengah = false /* bot sengaja lalai sampai tertangkap sekali */; void beri_tugas(Tugas t); void akhiri_tugas(bool jadi);
	/** Tugas menandatangani kertas di `kertas` (lembar mendatar, atas menjauhi pemain). */
	void tanda_tangan(Transform3D kertas, Rect2 kotak, const std::string &petunjuk, Tanda *t, std::function<void()> gores, std::function<void()> f, int min_titik = 14);
	void jalan_tugas(float dt); void teman_awal(); void buat_bab(int tahap);
	void pikir(std::vector<std::string> v, std::function<void()> f = nullptr); void bicara(std::vector<Ucap> u) { kata(u); } bool ya(const std::string &x) const { return sudah.count(x) > 0; } void tandai(const std::string &x) { sudah.insert(x); }
	bool terlihat(V3 a, V3 b) const; void tambah(const std::string &id, V3 pos, float r, const std::string &label, std::function<void()> f, std::function<bool()> aktif = nullptr, const std::string &gerak = "");
	std::string simpan() const; void muat(const std::string &s);
	std::unique_ptr<Kertas> kertas; // bacaan di tangan atau di layar laptop
	std::unique_ptr<Ponsel> ponsel; // HP: halaman dan jendela bidiknya
	void dokumen(int gaya, const std::string &judul, const std::string &isi, std::function<void()> lalu = nullptr, const Ref<Texture2D> &foto = Ref<Texture2D>(), const std::string &kaki = "");
	/** X: melempar sandal, atau meniup peluit ronda. */
	void lempar(); void tiup_peluit(); int peluit = 3; int akhir = 0; void siap_bab(int bab);
	void isap(); void beli(bool di_kos); void nyala_rokok(float dt);
	void kata(std::vector<Ucap> u, V3 *arah = nullptr); void kata(std::vector<Ucap> u, V3 arah) { V3 q = arah; kata(u, &q); } void ucapkan(const Ucap &x);
	/** Muka hantu dibawa ke depan mata: kamera, cahaya, bunyi. Arah dipilih yang tidak terhalang tembok. */
	/** Cahaya halus untuk wajah yang sedang bicara, supaya raut mukanya terbaca di tempat gelap. */
	OmniLight3D *lampu_bicara = nullptr; Pelaku *bicara_ = nullptr; Color warna_bicara = Color(1, .86f, .7f); float kuat_bicara = 1; void sinari_bicara(float dt);
	V3 sergap(V3 arah, const char *jerit = "jerit"); void padam_muka() { lampu_muka->set_visible(false); }
	/** Seluruh gang berhenti dan menatap. */
	void hening(float t);
	void gerak_pocong(float dt); void sekilas(float dt);
	Arwah *gadis = nullptr, *pocong = nullptr; OmniLight3D *lampu_muka = nullptr; std::function<void()> kena_pocong; void bayar_makan(int harga, const std::string &nama); float hisap = -1 /* detik sejak rokok dibawa ke mulut */, sk_kilas = 0, po_lihat = 0, po_langkah = 0, sk_t = 0; bool po_cincin = false, po_kaget = false; int sk_ke = 0;
	void lanjut(); void mulai_ucap(); void tujuan(); void nanti(float t, std::function<void()> f) { jadwal.push_back({ t, f }); }
	void padam(); void susun(); void chat_masuk(const std::string &t); void tanya(std::vector<std::string> p, std::vector<std::function<void()>> f); void cek_tanya(); void tangkap();
	bool punya(const std::string &id) const { for (auto &b : bukti) if (b.id == id) return true; return false; }
	Node3D *akar; Dunia &d; Kota &k; Pemain &p; Antarmuka &a; Suara &s; std::deque<Ucap> antre; std::deque<std::function<void()>> susulan; void susul(std::function<void()> f); float tunda = 0, tunggu_susul = 0, sisa = 0, umur = 0, ukur = 0; bool manual = false, menatap = false; const Interaksi *kini = nullptr; std::vector<std::string> opsi; std::vector<std::function<void()>> opsi_f; Acak nasib{ 17 }; std::vector<std::pair<float, std::function<void()>>> jadwal; std::vector<Pesan> chat; int halaman = 0; int ditangkap_sini = 0; V3 titik_aman; float arah_aman = 0; std::string teks_tujuan; Orang *lawan = nullptr; bool padam_jalan = false; int hitung = 0;
};
