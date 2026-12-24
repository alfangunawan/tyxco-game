#include "suara.h"
#include <godot_cpp/classes/audio_effect_hard_limiter.hpp>
#include <godot_cpp/classes/audio_server.hpp>
#include <godot_cpp/classes/audio_stream_ogg_vorbis.hpp>
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/os.hpp>

static float db(float x) { return x < .0005f ? -80.f : 20 * std::log10(x); }
Suara::Suara(Node *n) : induk(n) {
	auto *as = AudioServer::get_singleton(); if (as->get_bus_index("Dunia") < 0) { as->add_bus(); int d = as->get_bus_count() - 1; as->set_bus_name(d, "Dunia"); as->set_bus_send(d, "Master"); } int d = as->get_bus_index("Dunia"); gema.instantiate(); gema->set_room_size(.72f); gema->set_damping(.45f); gema->set_wet(0); gema->set_dry(1); redam.instantiate(); redam->set_cutoff(20000); as->add_bus_effect(d, gema); as->add_bus_effect(d, redam);
	Ref<AudioEffectHardLimiter> l; l.instantiate(); l->set_ceiling_db(-.6f); as->add_bus_effect(0, l);
	for (int i = 0; i < 8; i++) { auto *p = memnew(AudioStreamPlayer); n->add_child(p); datar.push_back(p); }
	mulut = memnew(AudioStreamPlayer); mulut->set_bus("Dunia"); n->add_child(mulut);
	for (int i = 0; i < 20; i++) { auto *p = memnew(AudioStreamPlayer3D); p->set_bus("Dunia"); n->add_child(p); ruang.push_back(p); }
}
Ref<AudioStream> Suara::muat(const std::string &nama, bool ulang) {
	std::string k = nama + (ulang ? "*" : ""); auto it = isi.find(k); if (it != isi.end()) return it->second;
	Ref<AudioStream> s = ResourceLoader::get_singleton()->load(String("res://aset/bunyi/") + nama.c_str() + ".ogg");
	if (s.is_null()) { UtilityFunctions::push_error(String("bunyi tidak ada: ") + nama.c_str()); return s; }
	if (ulang) { s = s->duplicate(); if (auto *o = Object::cast_to<AudioStreamOggVorbis>(s.ptr())) o->set_loop(true); }
	isi[k] = s; return s;
}
const std::string &Suara::pilih(const std::string &nama) {
	auto it = ragam.find(nama); if (it == ragam.end()) { Ragam q; for (int i = 1; ResourceLoader::get_singleton()->exists(String("res://aset/bunyi/") + nama.c_str() + "_" + String::num_int64(i) + ".ogg"); i++) q.n.push_back(nama + "_" + std::to_string(i)); if (q.n.empty()) q.n.push_back(nama); it = ragam.emplace(nama, q).first; }
	Ragam &q = it->second; const int j = int(q.n.size()); int i = j > 1 ? int(UtilityFunctions::randi() % (q.akhir < 0 ? j : j - 1)) : 0; if (j > 1 && q.akhir >= 0 && i >= q.akhir) i++; q.akhir = i; return q.n[i];
}
float Suara::dialog(const std::string &siapa, const std::string &teks) {
	uint32_t h = 2166136261u; for (unsigned char c : siapa + "|" + teks) h = (h ^ c) * 16777619u; char q[16]; std::snprintf(q, sizeof q, "%08x", h); String f = String("res://aset/dialog/") + q + ".ogg"; mulut->stop(); static bool catat = OS::get_singleton()->has_environment("CATAT"); bool ada = FileAccess::file_exists(f); if (catat) UtilityFunctions::print(ada ? "[dialog] ada " : "[dialog] belum ", q, " ", U(siapa), "|", U(teks)); if (!ada) return 0;
	Ref<AudioStreamOggVorbis> s = AudioStreamOggVorbis::load_from_file(f); if (s.is_null()) return 0; mulut->set_stream(s); mulut->set_volume_db(0); mulut->play(); return float(s->get_length());
}
void Suara::putar(const std::string &n, float keras, float nada) { auto *p = datar[a++ % datar.size()]; p->set_stream(muat(pilih(n), false)); p->set_volume_db(db(keras)); p->set_pitch_scale(nada); p->play(); }
void Suara::di(const std::string &n, V3 o, float keras, float jangkau, float nada) { auto *p = ruang[b++ % ruang.size()]; p->set_stream(muat(pilih(n), false)); p->set_position(o); p->set_unit_size(jangkau * .22f); p->set_max_distance(jangkau * 2.2f); p->set_volume_db(db(keras)); p->set_pitch_scale(nada); p->play(); }
void Suara::lapis(const std::string &n, float keras, float laju) {
	auto it = lapisan.find(n);
	if (it == lapisan.end()) { if (keras <= 0) return; auto *p = memnew(AudioStreamPlayer); if (n.rfind("musik", 0) && n != "jantung" && n != "napas" && n != "terengah") p->set_bus("Dunia"); induk->add_child(p); p->set_stream(muat(n, true)); p->set_volume_db(-80); p->play(); it = lapisan.emplace(n, Lapis{ p, 0, 0, 1 }).first; }
	it->second.mau = keras; it->second.laju = laju;
}
void Suara::sumber(const std::string &n, V3 o, float keras, float jangkau) { auto *p = memnew(AudioStreamPlayer3D); induk->add_child(p); p->set_stream(muat(n, true)); p->set_position(o); p->set_unit_size(jangkau * .25f); p->set_max_distance(jangkau * 2); p->play(UtilityFunctions::randf() * 3); tetap.push_back({ p, keras }); }
void Suara::maju(float dt, float hidup) {
	for (auto &[n, l] : lapisan) { l.kini = dekati(l.kini, l.mau, l.laju, dt); l.p->set_volume_db(db(l.kini)); }
	for (auto &s : tetap) s.p->set_volume_db(db(s.keras * hidup));
}
void Suara::ruangan(float g, float r, float dt) { g_kini = dekati(g_kini, g, 3, dt); r_kini = dekati(r_kini, r, 7, dt); gema->set_wet(g_kini * .38f); redam->set_cutoff(20000 * std::pow(.032f, r_kini)); }
void Suara::bisu(bool ya) { AudioServer::get_singleton()->set_bus_mute(0, ya); }
