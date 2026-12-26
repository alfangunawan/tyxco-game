#pragma once
#include <godot_cpp/classes/sub_viewport.hpp>
#include <godot_cpp/classes/viewport_texture.hpp>
#include "bahan.h"
#include <godot_cpp/classes/canvas_layer.hpp>
#include <godot_cpp/classes/color_rect.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/label.hpp>
#include <godot_cpp/classes/panel.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/texture_rect.hpp>

struct Pesan { std::string teks; bool aku; std::string jam = "23.17"; };
struct Hadir { std::string nama; int persen; std::string ket; bool pudar = false; };
struct Bukti { std::string id, judul, isi; Ref<ImageTexture> foto; };

/** Semua yang digambar di atas dunia. Ukuran acuan 1920 x 1080. */
class Antarmuka {
public:
	explicit Antarmuka(Node *induk);
	void subtitel(const std::string &siapa, const std::string &teks);
	void sembunyi_subtitel() { mau_sub = 0; }
	void celetuk(const std::string &teks);
	void ajakan(const std::string &tombol, const std::string &teks);
	void tujuan(const std::string &teks);
	void kabar(const std::string &judul, const std::string &isi);
	void pilihan(const std::vector<std::string> &p, int k);
	/** Daftar menu di kiri; `atas` = judul besar. Kosong berarti tutup. */
	void menu(const std::string &atas, const std::string &bawah, const std::vector<std::string> &isi, int k);
	int tetikus_di(V2 p) const;   // baris menu atau pilihan di bawah tetikus, -1 bila tidak ada
	void hp(bool buka, int halaman, const std::string &tujuan, const std::vector<Pesan> &chat, const std::vector<Bukti> &bukti, const std::vector<Hadir> &hadir);
	void bidik(bool ya, const std::string &sasaran);
	/** Letak layar HP di gambar saat memotret (0..1) dan seberapa jauh ia terangkat; `penuh` untuk kamera depan. */
	void jendela(Rect2 r, float n, bool penuh);
	Ref<Texture2D> layar_hp() const { return vp_hp->get_texture(); }
	void kartu(const std::string &atas, const std::string &judul, const std::string &bawah);
	/** Dokumen layar penuh: 1 kertas, 2 laptop, 3 foto, 4 papan duka. 0 menutup. */
	void dokumen(int gaya, const std::string &judul = "", const std::string &isi = "", const std::string &kaki = "", const Ref<Texture2D> &foto = Ref<Texture2D>());
	/** Lukisan dokumen yang terakhir dibuka, untuk ditempel ke kertas atau layar laptop di dunia. */
	Ref<Texture2D> lukisan() const; V2 ukuran_dok;
	/** Barang bawaan di kiri bawah dan garis tenaga, napas, lampu kilat (0..1). */
	void bawaan(const std::string &teks, float tenaga, float udara, float kilat);
	/** Petunjuk tugas tangan yang sedang dikerjakan, dengan garis kemajuan `n` (negatif = tanpa garis). Kosong menutup. */
	float atas_tugas = 0; // > 0: petunjuk tugas dipasang setinggi ini, misalnya di atas spidometer
	void tugas(const std::string &petunjuk, float n = -1);
	/** Nama yang dipanggil: tulisan besar yang memudar di tengah layar. */
	void gema(const std::string &teks, float lama = 2.6f, bool merah = false);
	/** Daftar kredit yang bergulir seperti lembar absen; kosong menutup. `baris7` baris terakhirnya. */
	void kredit(const std::string &baris7); bool kredit_usai = false;
	void maju(float dt);
	float hitam = 1, mau_hitam = 1, laju_hitam = 1.2f, putih = 0, takut = 0, celah = 0, buka_celah = 0 /* 0..1, daun lemari di depan mata terbuka */, rusak = 0;
	bool tersembunyi = false; float terang = 0; /* -1..1, pilihan pemain */
private:
	Label *label(Node *n, const std::string &gaya, int ukuran, Color c, Rect2 r, int rata = 0, bool bungkus = false);
	Panel *panel(Node *n, Rect2 r, Color c, int sudut = 6, Color tepi = Color(0, 0, 0, 0));
	CanvasLayer *lapis; Control *akar; Ref<ShaderMaterial> akhir;
	Panel *p_sub, *p_ajak, *p_kabar, *p_hp; Label *l_sub, *l_siapa, *l_cel, *l_tombol, *l_ajak, *l_tuju, *l_kabar, *l_kabar2, *l_titik;
	SubViewport *vp_hp; Control *kanvas_hp;
	Control *g_menu, *g_hp, *g_bidik, *g_kartu; Label *l_klik, *l_sasar, *k_atas, *k_judul, *k_bawah; std::vector<Label *> baris; Label *m_atas, *m_bawah; ColorRect *garis, *redup; Panel *p_pil;
	float y_tugas = 876, t_cel = 0, t_tuju = 0, t_kabar = 0, a_sub = 0, mau_sub = 0, mau_ajak = 0, a_ajak = 0, mau_kartu = 0, a_kartu = 0, a_menu = 0, mau_menu = 0; std::string sidik_hp; float geser_hp = 1, a_bidik = 1; bool hp_buka = false;
	Panel *p_tugas; Label *l_tugas, *l_gema; ColorRect *g_tugas[2]; float a_tugas = 0, mau_tugas = 0, n_tugas = -1, k_tugas = 0, t_gema = 9, lama_gema = 2; std::string s_tugas;
	Control *g_kredit = nullptr; Label *l_kredit = nullptr; float y_kredit = 0;
	Control *g_dok, *kanvas; SubViewport *vp; Label *l_bawa; ColorRect *pita[3], *alas[3]; float a_dok = 0, mau_dok = 0, a_pita[3] = {}, n_pita[3] = { 1, 1, 1 }, a_bawa = 0; std::string s_bawa;
};
