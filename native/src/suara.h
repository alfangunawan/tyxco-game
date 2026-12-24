#pragma once
#include "umum.h"
#include <godot_cpp/classes/audio_effect_low_pass_filter.hpp>
#include <godot_cpp/classes/audio_effect_reverb.hpp>
#include <godot_cpp/classes/audio_stream.hpp>
#include <godot_cpp/classes/audio_stream_player.hpp>
#include <godot_cpp/classes/audio_stream_player3d.hpp>

class Suara {
public:
	explicit Suara(Node *induk);
	void putar(const std::string &nama, float keras = 1, float nada = 1);
	void di(const std::string &nama, V3 p, float keras = 1, float jangkau = 14, float nada = 1);
	/** Lapisan yang berulang; berubah halus ke `keras`. */
	void lapis(const std::string &nama, float keras, float laju = 1.2f);
	/** Sumber tetap di dunia yang berulang, ikut mati saat listrik padam. */
	void sumber(const std::string &nama, V3 p, float keras, float jangkau);
	/** Suara tokoh untuk satu kalimat dari aset/dialog. Mengembalikan panjangnya, 0 bila belum dibuat. */
	float dialog(const std::string &siapa, const std::string &teks); void diam_dialog() { mulut->stop(); }
	bool bicara() const { return mulut->is_playing(); }
	void maju(float dt, float hidup);
	void bisu(bool ya);
	/** Gema ruangan 0..1, dan redam 0..1 (seperti mendengar dari dalam lemari). */
	void ruangan(float gema, float redam, float dt);
	void hentikan_ruang() { for (auto *p : ruang) p->stop(); }
private:
	Ref<AudioStream> muat(const std::string &nama, bool ulang);
	/** Bila ada nama_1, nama_2, ... pilih satu secara acak, tidak dua kali berturut-turut. */
	const std::string &pilih(const std::string &nama);
	struct Ragam { std::vector<std::string> n; int akhir = -1; }; std::map<std::string, Ragam> ragam;
	struct Lapis { AudioStreamPlayer *p; float kini, mau, laju; };
	struct Sumber { AudioStreamPlayer3D *p; float keras; };
	std::map<std::string, Ref<AudioStream>> isi;
	std::map<std::string, Lapis> lapisan;
	std::vector<Sumber> tetap;
	std::vector<AudioStreamPlayer *> datar; std::vector<AudioStreamPlayer3D *> ruang;
	AudioStreamPlayer *mulut; Node *induk; int a = 0, b = 0; Ref<AudioEffectReverb> gema; Ref<AudioEffectLowPassFilter> redam; float g_kini = 0, r_kini = 0;
};
