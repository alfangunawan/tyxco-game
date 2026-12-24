#include "suara.h"
#include <godot_cpp/classes/audio_server.hpp>
#include <godot_cpp/classes/audio_stream_ogg_vorbis.hpp>

static float db(float x) { return x < .0005f ? -80.f : 20 * std::log10(x); }
Suara::Suara(Node *n) : induk(n) {
	for (int i = 0; i < 8; i++) { auto *p = memnew(AudioStreamPlayer); n->add_child(p); datar.push_back(p); }
	for (int i = 0; i < 14; i++) { auto *p = memnew(AudioStreamPlayer3D); n->add_child(p); ruang.push_back(p); }
}
Ref<AudioStream> Suara::muat(const std::string &nama, bool ulang) {
	std::string k = nama + (ulang ? "*" : ""); auto it = isi.find(k); if (it != isi.end()) return it->second;
	Ref<AudioStream> s = ResourceLoader::get_singleton()->load(String("res://aset/bunyi/") + nama.c_str() + ".ogg");
	if (s.is_null()) { UtilityFunctions::push_error(String("bunyi tidak ada: ") + nama.c_str()); return s; }
	if (ulang) { s = s->duplicate(); if (auto *o = Object::cast_to<AudioStreamOggVorbis>(s.ptr())) o->set_loop(true); }
	isi[k] = s; return s;
}
void Suara::putar(const std::string &n, float keras, float nada) { auto *p = datar[a++ % datar.size()]; p->set_stream(muat(n, false)); p->set_volume_db(db(keras)); p->set_pitch_scale(nada); p->play(); }
void Suara::di(const std::string &n, V3 o, float keras, float jangkau, float nada) { auto *p = ruang[b++ % ruang.size()]; p->set_stream(muat(n, false)); p->set_position(o); p->set_unit_size(jangkau * .22f); p->set_max_distance(jangkau * 2.2f); p->set_volume_db(db(keras)); p->set_pitch_scale(nada); p->play(); }
void Suara::lapis(const std::string &n, float keras, float laju) {
	auto it = lapisan.find(n);
	if (it == lapisan.end()) { if (keras <= 0) return; auto *p = memnew(AudioStreamPlayer); induk->add_child(p); p->set_stream(muat(n, true)); p->set_volume_db(-80); p->play(); it = lapisan.emplace(n, Lapis{ p, 0, 0, 1 }).first; }
	it->second.mau = keras; it->second.laju = laju;
}
void Suara::sumber(const std::string &n, V3 o, float keras, float jangkau) { auto *p = memnew(AudioStreamPlayer3D); induk->add_child(p); p->set_stream(muat(n, true)); p->set_position(o); p->set_unit_size(jangkau * .25f); p->set_max_distance(jangkau * 2); p->play(UtilityFunctions::randf() * 3); tetap.push_back({ p, keras }); }
void Suara::maju(float dt, float hidup) {
	for (auto &[n, l] : lapisan) { l.kini = dekati(l.kini, l.mau, l.laju, dt); l.p->set_volume_db(db(l.kini)); }
	for (auto &s : tetap) s.p->set_volume_db(db(s.keras * hidup));
}
void Suara::bisu(bool ya) { AudioServer::get_singleton()->set_bus_mute(0, ya); }
