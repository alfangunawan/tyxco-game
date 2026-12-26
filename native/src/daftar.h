#pragma once
#include "boneka.h"
#include "pemain.h"
#include "suara.h"
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/shader_material.hpp>

/** Si pemanggil. Buta: yang dicarinya jawaban, dan bunyi apa pun dianggap jawaban. */
class Daftar {
public:
	enum class Laku { TIADA, KELILING, DEKATI, MEMANGGIL, MENDENGAR, KEJAR, TERKAM, PERGI, SKRIP };
	Daftar(Node3D *induk, Suara &s);
	void muncul(V3 p, std::vector<V3> rute, Laku l = Laku::KELILING); void hilang(); bool ada() const { return laku != Laku::TIADA; }
	/** Bunyi di `p` yang terdengar sejauh `jauh` meter. */
	void dengar(V3 p, float jauh);
	void maju(float dt, Pemain &p, bool aman);          // aman: pemain di dalam ruangan atau sedang adegan
	void panggil(const std::string &nama); void pergi(float lama); void ke(V3 p, float laju, std::function<void()> tiba = nullptr);
	void terkam(V3 mata, V3 arah); V3 muka() const;
	/** Menjawab memakai nama yang sedang dipanggil: ia puas dan berlalu. */
	void puas();
	std::function<void()> tangkap; std::function<void(const std::string &)> saat_memanggil; std::vector<std::string> nama;
	float belas = 0; // 0..0,45: makin sering menangkap di tempat yang sama, makin tumpul telinga dan kakinya
	V3 pos; float hadap = 0, jarak = 99, dengar_t = 0, tahan = 0; Laku laku = Laku::TIADA; std::string dipanggil; int panggilan = 0; bool tuli = false, terbang = false /* letak dan lakunya diatur cerita */; Boneka *b;
private:
	void gerak(V3 ke, float laju, float dt); void rupa(float dt);
	Node3D *akar; OmniLight3D *cahaya, *l_wajah; Suara &s; std::vector<V3> rute; size_t i = 0; float t = 0, tunggu = 9, l_kini = 0, curiga = 0, desir = 0, l_skrip = 1; V3 sumber; std::function<void()> tiba; Acak acak{ 91 }; std::vector<MeshInstance3D *> kertas; V3 mata_, arah_; float t_terkam = 0;
};
