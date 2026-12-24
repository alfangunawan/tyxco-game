#pragma once
#include "bahan.h"
#include <godot_cpp/classes/canvas_layer.hpp>
#include <godot_cpp/classes/color_rect.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/label.hpp>
#include <godot_cpp/classes/panel.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/texture_rect.hpp>

struct Pesan { std::string teks; bool aku; std::string jam = "23.17"; };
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
	void hp(bool buka, int halaman, const std::string &tujuan, const std::vector<Pesan> &chat, const std::vector<Bukti> &bukti);
	void bidik(bool ya, const std::string &sasaran);
	void kartu(const std::string &atas, const std::string &judul, const std::string &bawah);
	/** Dokumen layar penuh: 1 kertas, 2 laptop, 3 foto, 4 papan duka. 0 menutup. */
	void dokumen(int gaya, const std::string &judul = "", const std::string &isi = "", const std::string &kaki = "", const Ref<Texture2D> &foto = Ref<Texture2D>());
	/** Gembok angka; kosong menutup. */
	void kode(const std::string &angka, int k = 0, const std::string &pesan = "");
	/** Barang bawaan di kiri bawah dan garis tenaga, napas, lampu kilat (0..1). */
	void bawaan(const std::string &teks, float tenaga, float udara, float kilat);
	void maju(float dt);
	float hitam = 1, mau_hitam = 1, laju_hitam = 1.2f, putih = 0, takut = 0, celah = 0, rusak = 0;
	bool tersembunyi = false;
private:
	Label *label(Node *n, const std::string &gaya, int ukuran, Color c, Rect2 r, int rata = 0, bool bungkus = false);
	Panel *panel(Node *n, Rect2 r, Color c, int sudut = 6, Color tepi = Color(0, 0, 0, 0));
	CanvasLayer *lapis; Control *akar; Ref<ShaderMaterial> akhir;
	Panel *p_sub, *p_ajak, *p_kabar, *p_hp; Label *l_sub, *l_siapa, *l_cel, *l_tombol, *l_ajak, *l_tuju, *l_kabar, *l_kabar2, *l_titik;
	Control *g_menu, *g_hp, *g_bidik, *g_kartu; Label *l_sasar, *k_atas, *k_judul, *k_bawah; std::vector<Label *> baris; Label *m_atas, *m_bawah; ColorRect *garis, *redup; Panel *p_pil;
	float t_cel = 0, t_tuju = 0, t_kabar = 0, a_sub = 0, mau_sub = 0, mau_ajak = 0, a_ajak = 0, mau_kartu = 0, a_kartu = 0, a_menu = 0, mau_menu = 0; std::string sidik_hp; float geser_hp = 1; bool hp_buka = false;
	Control *g_dok, *g_kode; Label *l_bawa; ColorRect *pita[3], *alas[3]; float a_dok = 0, mau_dok = 0, a_pita[3] = {}, n_pita[3] = { 1, 1, 1 }, a_bawa = 0; std::string s_bawa;
};
