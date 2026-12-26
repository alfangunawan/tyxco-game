#include "suara.h"
#include <godot_cpp/classes/audio_effect_hard_limiter.hpp>
#include <godot_cpp/classes/audio_server.hpp>
#include <godot_cpp/classes/audio_stream_ogg_vorbis.hpp>
#include <godot_cpp/classes/dir_access.hpp>
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/os.hpp>

static float db(float x) { return x < .0005f ? -80.f : 20 * std::log10(x); }
Suara::Suara(Node *n) : induk(n) {
	auto *as = AudioServer::get_singleton(); // Latar (musik dan Dunia) mengecil saat tokoh bicara; bunyi kejutan lewat Master, tidak ikut mengecil.
	static const char *J[][2] = { { "Latar", "Master" }, { "Dunia", "Latar" }, { "Mulut", "Master" } }; for (auto &j : J) if (as->get_bus_index(j[0]) < 0) { as->add_bus(); int i = as->get_bus_count() - 1; as->set_bus_name(i, j[0]); as->set_bus_send(i, j[1]); }
	int d = as->get_bus_index("Dunia"), m = as->get_bus_index("Mulut"); jalur_latar = as->get_bus_index("Latar"); as->set_bus_volume_db(m, 2.5f); gema.instantiate(); gema->set_room_size(.72f); gema->set_damping(.45f); gema->set_wet(0); gema->set_dry(1); redam.instantiate(); redam->set_cutoff(20000); gema_mulut.instantiate(); gema_mulut->set_room_size(.5f); gema_mulut->set_damping(.6f); gema_mulut->set_wet(0); gema_mulut->set_dry(1); as->add_bus_effect(d, gema); as->add_bus_effect(d, redam); as->add_bus_effect(m, gema_mulut); as->add_bus_effect(m, redam);
	Ref<AudioEffectHardLimiter> l; l.instantiate(); l->set_ceiling_db(-.6f); as->add_bus_effect(0, l);
	for (int i = 0; i < 8; i++) { auto *p = memnew(AudioStreamPlayer); n->add_child(p); datar.push_back(p); }
	mulut = memnew(AudioStreamPlayer); mulut->set_bus("Mulut"); n->add_child(mulut);
	for (int i = 0; i < 20; i++) { auto *p = memnew(AudioStreamPlayer3D); p->set_bus("Dunia"); p->set_max_db(0); n->add_child(p); ruang.push_back(p); }
}
Ref<AudioStream> Suara::muat(const std::string &nama, bool ulang) {
	std::string k = nama + (ulang ? "*" : ""); auto it = isi.find(k); if (it != isi.end()) return it->second;
	String jalur = String("res://aset/bunyi/") + nama.c_str() + ".ogg"; Ref<AudioStream> s; if (ResourceLoader::get_singleton()->exists(jalur)) s = ResourceLoader::get_singleton()->load(jalur);
	if (s.is_null()) { UtilityFunctions::print("[bunyi] tidak ada: ", nama.c_str()); isi[k] = s; return s; }
	if (ulang) { s = s->duplicate(); if (auto *o = Object::cast_to<AudioStreamOggVorbis>(s.ptr())) o->set_loop(true); }
	isi[k] = s; return s;
}
const std::string &Suara::pilih(const std::string &nama) {
	auto it = ragam.find(nama); if (it == ragam.end()) { Ragam q; for (int i = 1; ResourceLoader::get_singleton()->exists(String("res://aset/bunyi/") + nama.c_str() + "_" + String::num_int64(i) + ".ogg"); i++) q.n.push_back(nama + "_" + std::to_string(i)); if (q.n.empty()) q.n.push_back(nama); it = ragam.emplace(nama, q).first; }
	Ragam &q = it->second; const int j = int(q.n.size()); int i = j > 1 ? int(UtilityFunctions::randi() % (q.akhir < 0 ? j : j - 1)) : 0; if (j > 1 && q.akhir >= 0 && i >= q.akhir) i++; q.akhir = i; return q.n[i];
}
/** DIALOG mengganti foldernya, untuk menguji dengan suara tiruan. */
static const String &folder_tokoh() { static const String d = OS::get_singleton()->has_environment("DIALOG") ? OS::get_singleton()->get_environment("DIALOG") : String("res://aset/dialog"); return d; }
bool Suara::ada_tokoh() const { static const bool ada = [] { Ref<DirAccess> d = DirAccess::open(folder_tokoh()); return d.is_valid() && !d->get_files().is_empty(); }(); return ada; }
float Suara::dialog(const std::string &siapa, const std::string &teks) {
	static const bool catat = OS::get_singleton()->has_environment("CATAT"); if (catat && usai_bicara - jam > .15f) UtilityFunctions::print("[dialog] terpotong ", usai_bicara - jam, " s: ", kini_bicara, " oleh ", U(siapa), "|", U(teks));
	mulut->stop(); usai_bicara = 0; if (!tokoh_bersuara) return 0;
	uint32_t h = 2166136261u; for (unsigned char c : siapa + "|" + teks) h = (h ^ c) * 16777619u; char q[16]; std::snprintf(q, sizeof q, "%08x", h); String f = folder_tokoh() + String("/") + String(q) + String(".ogg"); auto *r = ResourceLoader::get_singleton();
	Ref<AudioStream> x; if (r->exists(f)) x = r->load(f); else if (FileAccess::file_exists(f)) x = AudioStreamOggVorbis::load_from_file(f); // yang baru direkam belum tentu sudah diimpor
	if (catat) UtilityFunctions::print(x.is_valid() ? "[dialog] ada " : "[dialog] belum ", q, " ", U(siapa), "|", U(teks));
	if (x.is_null()) return 0; mulut->set_stream(x); mulut->play(); usai_bicara = jam + float(x->get_length()); kini_bicara = U(siapa) + "|" + U(teks); return float(x->get_length());
}
/** Penyeimbang: beberapa rekaman jauh lebih keras atau lebih pelan daripada kawan-kawannya. */
static float imbang(const std::string &n) {
	static const std::map<std::string, float> M = { { "getar_hp", .36f }, { "gerbang_tolak", .4f }, { "tutup_telepon", .36f }, { "pengeras_ding", .5f }, { "pengeras_denging", .5f }, { "getar_dalam", .6f }, { "kaset_gulung", .6f }, { "bel_kelas", .7f }, { "klakson", .7f }, { "peluit", .7f }, { "lampu_mati", 2.2f }, { "sensor_klik", 1.9f }, { "kunci_putar", 1.7f }, { "gembok_buka", 1.6f }, { "foto_jepit", 1.7f }, { "tangga_besi", 1.8f }, { "langkah_beton", 1.7f }, { "langkah_besi", 1.3f }, { "obat_strip", 1.8f }, { "minum", 1.6f }, { "korek_kayu", 1.7f }, { "pintu_buka", 1.6f }, { "sandal", 1.7f }, { "loncat", 1.6f }, { "kunci_ambil", 1.6f }, { "senter", 1.3f }, { "jebol", 1.2f } };
	auto i = M.find(n); return i == M.end() ? 1.f : i->second;
}
void Suara::putar(const std::string &n, float keras, float nada) { Ref<AudioStream> q = muat(pilih(n), false); if (q.is_null()) return; auto *p = datar[a++ % datar.size()]; p->set_bus(n.rfind("vario_", 0) == 0 ? "Latar" : "Master"); p->set_stream(q); p->set_volume_db(db(keras * imbang(n))); p->set_pitch_scale(nada); p->play(); }
void Suara::di(const std::string &n, V3 o, float keras, float jangkau, float nada) { Ref<AudioStream> q = muat(pilih(n), false); if (q.is_null()) return; auto *p = ruang[b++ % ruang.size()]; p->set_stream(q); p->set_position(o); p->set_unit_size(jangkau * .22f); p->set_max_distance(jangkau * 2.2f); p->set_volume_db(db(keras * imbang(n))); p->set_pitch_scale(nada); p->play(); }
void Suara::lapis(const std::string &n, float keras, float laju) {
	auto it = lapisan.find(n);
	if (it == lapisan.end()) { if (keras <= 0) return; if (muat(n, true).is_null()) { return; } auto *p = memnew(AudioStreamPlayer); if (n.rfind("musik", 0) && n != "jantung" && n != "napas" && n != "terengah") p->set_bus("Dunia"); else p->set_bus("Latar"); induk->add_child(p); p->set_stream(muat(n, true)); p->set_volume_db(-80); p->play(); it = lapisan.emplace(n, Lapis{ p, 0, 0, 1 }).first; }
	it->second.mau = keras; it->second.laju = laju;
}
void Suara::sumber(const std::string &n, V3 o, float keras, float jangkau) { auto *p = memnew(AudioStreamPlayer3D); p->set_bus("Latar"); induk->add_child(p); p->set_stream(muat(n, true)); p->set_position(o); p->set_unit_size(jangkau * .25f); p->set_max_distance(jangkau * 2); p->play(UtilityFunctions::randf() * 3); tetap.push_back({ p, keras }); }
void Suara::sumber_tetap(const std::string &n, V3 o, float keras, float jangkau, float nada) {
	auto it = gerak_.find(n); if (it == gerak_.end()) { if (keras <= 0 || muat(n, true).is_null()) return; auto *p = memnew(AudioStreamPlayer3D); p->set_bus("Dunia"); p->set_max_db(-1); induk->add_child(p); p->set_stream(muat(n, true)); p->set_volume_db(-80); p->play(); it = gerak_.emplace(n, Gerak{ p, 0, 0 }).first; }
	it->second.mau = keras; it->second.p->set_position(o); it->second.p->set_unit_size(jangkau * .25f); it->second.p->set_max_distance(jangkau * 2); it->second.p->set_pitch_scale(nada);
}
void Suara::maju(float dt, float hidup) {
	jam += dt;
	for (auto &[n, g] : gerak_) { g.kini = dekati(g.kini, g.mau, 7, dt); g.p->set_volume_db(db(g.kini)); }
	for (auto &[n, l] : lapisan) { l.kini = dekati(l.kini, l.mau, l.laju, dt); l.p->set_volume_db(db(l.kini)); }
	for (auto &s : tetap) s.p->set_volume_db(db(s.keras * hidup));
	beri_jalan(dt);
}
/** Latar mengecil seperlunya selama tokoh bicara: adegan yang memang sepi tidak berubah, musik keras turun paling banyak 13 dB. */
void Suara::beri_jalan(float dt) {
	auto *as = AudioServer::get_singleton(); float x = std::max(as->get_bus_peak_volume_left_db(jalur_latar, 0), as->get_bus_peak_volume_right_db(jalur_latar, 0)) + turun; x = jepit(x, -60, 6); latar = dekati(latar, x, x > latar ? 6 : 1.2f, dt);
	const float mau = sisa_bicara() > -.25f ? jepit(latar + 17, 0, 13) : 0; turun = dekati(turun, mau, mau > turun ? 9 : 2, dt); as->set_bus_volume_db(jalur_latar, -turun);
}
void Suara::ruangan(float g, float r, float dt) { g_kini = dekati(g_kini, g, 3, dt); r_kini = dekati(r_kini, r, 7, dt); gema->set_wet(g_kini * .38f); gema_mulut->set_wet(g_kini * .1f); /* lebih dari ini kata-katanya kabur */ redam->set_cutoff(20000 * std::pow(.032f, r_kini)); }
void Suara::bisu(bool ya) { AudioServer::get_singleton()->set_bus_mute(0, ya); }
