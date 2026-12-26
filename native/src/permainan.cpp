#include "ruang.h"
#include "permainan.h"
#include "vario.h"
#include "bab2.h"
#include "bab1_cukur.h"
#include <godot_cpp/classes/control.hpp>
#include <godot_cpp/classes/label.hpp>
#include <godot_cpp/classes/color_rect.hpp>
#include <godot_cpp/classes/canvas_layer.hpp>
#include "periksa.h"
#include "tanda.h"
#include "uji.h"
#include <godot_cpp/classes/audio_server.hpp>
#include <godot_cpp/classes/config_file.hpp>
#include <godot_cpp/classes/directional_light3d.hpp>
#include <godot_cpp/classes/display_server.hpp>
#include <godot_cpp/classes/environment.hpp>
#include <godot_cpp/classes/gpu_particles3d.hpp>
#include <godot_cpp/classes/gradient.hpp>
#include <godot_cpp/classes/gradient_texture1_d.hpp>
#include <godot_cpp/classes/gradient_texture2d.hpp>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/input_event_key.hpp>
#include <godot_cpp/classes/input_event_mouse_button.hpp>
#include <godot_cpp/classes/input_event_mouse_motion.hpp>
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/classes/panorama_sky_material.hpp>
#include <godot_cpp/classes/particle_process_material.hpp>
#include <godot_cpp/classes/performance.hpp>
#include <godot_cpp/classes/quad_mesh.hpp>
#include <godot_cpp/classes/reflection_probe.hpp>
#include <godot_cpp/classes/rendering_server.hpp>
#include <godot_cpp/classes/scene_tree.hpp>
#include <godot_cpp/classes/sky.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/time.hpp>
#include <godot_cpp/classes/viewport_texture.hpp>
#include <godot_cpp/classes/window.hpp>
#include <godot_cpp/classes/world_environment.hpp>

enum Mode { JUDUL, MAIN, JEDA, TAMAT };
struct Permainan::Isi {
	Dunia dunia; Ref<Environment> env; DirectionalLight3D *bulan = nullptr; Kota *kota = nullptr; Pemain *pemain = nullptr; Antarmuka *ui = nullptr; Suara *suara = nullptr; Cerita *cerita = nullptr; Uji *uji = nullptr; GPUParticles3D *hujan = nullptr, *hujan_kos = nullptr; Node3D *gang = nullptr; std::vector<GPUParticles3D *> asap; std::vector<ReflectionProbe *> pantul;
	Mode mode = JUDUL; int pilih = 0, simpanan = 0, mutu = 2; int cerah = 2, keras = 10; Sosok *intai = nullptr; int ke_intai = 0; float t_intai = 0; float peka = 1, t = 0, guntur = 9, guruh = 0, keras_guruh = 0, kilat = 0; bool penuh = false; std::vector<std::string> isi_menu;
	int bingkai = 0; Control *tunggu = nullptr; Label *jam = nullptr; float tunggu_t = 0; std::string alat; String folder; std::vector<std::pair<V3, V3>> sudut; std::string adegan; std::vector<double> catat; double terakhir = 0; int gambar_uji = 0, bab = 1; float jeda_uji = 0; bool kendali2 = false; std::string simpan_cerita; int akhir = 0; float simpan_t = 0; bool dalam_lalu = false;
};
static const double laju_uji = getenv("LAJU") ? atof(getenv("LAJU")) : 5; // kecepatan waktu saat bot bermain
Permainan::Permainan() : i(new Isi) {}
Permainan::~Permainan() { delete i; }
void Permainan::_exit_tree() {
	if (!i->ui) return; Ref<ConfigFile> f; f.instantiate(); f->set_value("main", "tahap", i->simpanan); f->set_value("main", "mutu", i->mutu); f->set_value("main", "peka", i->peka); f->set_value("main", "cerah", i->cerah); f->set_value("main", "keras", i->keras); f->set_value("main", "tokoh", i->suara->tokoh_bersuara); f->set_value("main", "penuh", i->penuh); f->set_value("main", "rokok", i->cerita ? i->cerita->rokok : 0); f->set_value("main", "uang", i->cerita ? i->cerita->uang : 40000); f->set_value("main", "cerita", String::utf8(i->simpan_cerita.c_str())); f->set_value("main", "tamat", i->akhir); if (i->alat.empty()) f->save("user://simpanan.cfg");
	delete i->uji; delete i->cerita; delete i->kota; delete i->pemain; delete i->ui; delete i->suara; i->uji = nullptr; i->cerita = nullptr; i->kota = nullptr; i->pemain = nullptr; i->ui = nullptr; i->suara = nullptr; i->env = Ref<Environment>(); lepas_boneka(); lepas_tanda(); lepas_orang(); lepas_kit(); lepas_bahan();
}
Ref<Image> Permainan::gambar() { Ref<Image> g = DisplayServer::get_singleton()->get_name() == String("headless") ? Ref<Image>() : get_viewport()->get_texture()->get_image(); return g.is_valid() ? g : Image::create_empty(320, 180, false, Image::FORMAT_RGB8); }

void Permainan::cahaya() {
	Ref<Environment> e; e.instantiate(); i->env = e;
	Ref<Sky> s; s.instantiate(); Ref<PanoramaSkyMaterial> p; p.instantiate(); p->set_panorama(tekstur("res://aset/langit/malam.hdr")); p->set_energy_multiplier(.3f); s->set_material(p); s->set_radiance_size(Sky::RADIANCE_SIZE_256);
	e->set_background(Environment::BG_SKY); e->set_sky(s); e->set_ambient_source(Environment::AMBIENT_SOURCE_COLOR); e->set_ambient_light_color(Color(.42f, .5f, .8f)); e->set_ambient_light_energy(.36f); e->set_reflection_source(Environment::REFLECTION_SOURCE_SKY);
	e->set_tonemapper(Environment::TONE_MAPPER_ACES); e->set_tonemap_exposure(1.3f); e->set_tonemap_white(6);
	e->set_ssr_enabled(true); e->set_ssr_max_steps(48); e->set_ssao_enabled(true); e->set_ssao_radius(1.1f); e->set_ssao_intensity(2.2f); e->set_ssil_enabled(true); e->set_ssil_intensity(1.2f);
	e->set_glow_enabled(true); e->set_glow_intensity(.55f); e->set_glow_bloom(.05f); e->set_glow_blend_mode(Environment::GLOW_BLEND_MODE_SCREEN); e->set_glow_hdr_bleed_threshold(1.15f); e->set_glow_hdr_luminance_cap(3.5f);
	e->set_volumetric_fog_enabled(true); e->set_volumetric_fog_density(.014f); e->set_volumetric_fog_albedo(Color(.78f, .82f, .95f)); e->set_volumetric_fog_emission(Color(.05f, .07f, .12f)); e->set_volumetric_fog_emission_energy(.2f); e->set_volumetric_fog_length(56); e->set_volumetric_fog_anisotropy(.35f); e->set_volumetric_fog_ambient_inject(0); /* di atas nol muncul gumpalan putih di tepi probe */
	e->set_adjustment_enabled(true); e->set_adjustment_contrast(1.05f); e->set_adjustment_saturation(1.1f);
	WorldEnvironment *we = memnew(WorldEnvironment); we->set_environment(e); add_child(we);
	DirectionalLight3D *b = memnew(DirectionalLight3D); b->set_color(Color(.55f, .68f, 1)); b->set_param(Light3D::PARAM_ENERGY, .2f); b->set_param(Light3D::PARAM_SPECULAR, .3f); b->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); b->set_rotation(V3(-.95f, -2.2f, 0)); b->set_shadow(true); b->set_param(Light3D::PARAM_SHADOW_MAX_DISTANCE, 42); b->set_shadow_mode(DirectionalLight3D::SHADOW_PARALLEL_2_SPLITS); b->set_shadow_caster_mask(0xFFFFFFFFu & ~LAPIS_KECIL); add_child(b); i->bulan = b;
}
void Permainan::partikel() {
	auto kabut = [](Color c) { Ref<Gradient> g; g.instantiate(); g->set_color(0, c); Color z = c; z.a = 0; g->set_color(1, z); Ref<GradientTexture2D> t; t.instantiate(); t->set_gradient(g); t->set_fill(GradientTexture2D::FILL_RADIAL); t->set_fill_from(V2(.5f, .5f)); t->set_fill_to(V2(.96f, .5f)); return t; };
	Ref<GradientTexture2D> bulat = kabut(Color(1, 1, 1, 1));
	for (V3 o : i->dunia.asap) {
		GPUParticles3D *p = memnew(GPUParticles3D); p->set_amount(20); p->set_lifetime(3.4); p->set_pre_process_time(3); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_direction(V3(.12f, 1, .05f)); m->set_spread(9); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .45f); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .85f); m->set_gravity(V3(.08f, .06f, 0)); m->set_param_min(ParticleProcessMaterial::PARAM_SCALE, .5f); m->set_param_max(ParticleProcessMaterial::PARAM_SCALE, 1.4f); m->set_param_min(ParticleProcessMaterial::PARAM_ANGLE, 0); m->set_param_max(ParticleProcessMaterial::PARAM_ANGLE, 360);
		Ref<Gradient> g; g.instantiate(); g->set_color(0, Color(1, 1, 1, 0)); g->set_color(1, Color(1, 1, 1, 0)); g->add_point(.2f, Color(1, 1, 1, .16f)); Ref<GradientTexture1D> gt; gt.instantiate(); gt->set_gradient(g); m->set_color_ramp(gt); p->set_process_material(m);
		Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.6f, .6f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_PARTICLES); s->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true); s->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, bulat); s->set_albedo(Color(.8f, .78f, .75f, .55f)); s->set_specular(0); s->set_proximity_fade_enabled(true); s->set_proximity_fade_distance(.25f); q->set_material(s); p->set_draw_pass_mesh(0, q); p->set_position(o); p->set_visibility_range_end(34); p->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); i->gang->add_child(p); i->asap.push_back(p);
	}
	GPUParticles3D *h = memnew(GPUParticles3D); h->set_amount(3600); h->set_lifetime(.8); h->set_visibility_aabb(AABB(V3(-14, -14, -14), V3(28, 28, 28))); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_emission_shape(ParticleProcessMaterial::EMISSION_SHAPE_BOX); m->set_emission_box_extents(V3(12, 1.5f, 12)); m->set_direction(V3(.06f, -1, .02f)); m->set_spread(1.5f); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, 12); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, 14.5f); m->set_gravity(V3(0, -3, 0)); h->set_process_material(m);
	Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.007f, .38f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_FIXED_Y); s->set_albedo(Color(.75f, .85f, 1, .2f)); s->set_roughness(.2f); s->set_feature(BaseMaterial3D::FEATURE_EMISSION, true); s->set_emission(Color(.3f, .38f, .5f)); s->set_emission_energy_multiplier(.12f); s->set_distance_fade(BaseMaterial3D::DISTANCE_FADE_PIXEL_ALPHA); s->set_distance_fade_min_distance(.7f); s->set_distance_fade_max_distance(3.2f); q->set_material(s); h->set_draw_pass_mesh(0, q); h->set_emitting(false); h->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); add_child(h); i->hujan = h;
	// Hujan di lubang cahaya kos.
	GPUParticles3D *x = memnew(GPUParticles3D); x->set_amount(520); x->set_lifetime(.95); x->set_pre_process_time(1); x->set_visibility_aabb(AABB(V3(-5, -14, -4), V3(10, 18, 8))); Ref<ParticleProcessMaterial> y = m->duplicate(); y->set_emission_box_extents(V3(3.8f, .5f, 2.3f)); y->set_direction(V3(0, -1, 0)); x->set_process_material(y); x->set_draw_pass_mesh(0, q); x->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); x->set_position(V3(KX, 12.4f, 0)); x->set_visible(false); add_child(x); i->hujan_kos = x;
}
void Permainan::mutu(int k) {
	i->mutu = k; Viewport *v = get_viewport(); auto *rs = RenderingServer::get_singleton(); i->env->set_ssil_enabled(k >= 2); i->env->set_ssao_enabled(k >= 1); i->env->set_ssr_enabled(k >= 1); i->env->set_ssr_max_steps(k == 2 ? 48 : 28);
	v->set_scaling_3d_mode(Viewport::SCALING_3D_MODE_FSR2); v->set_scaling_3d_scale(k == 2 ? .77f : k == 1 ? .67f : .55f); v->set_use_taa(false); v->set_mesh_lod_threshold(k == 2 ? 2 : k == 1 ? 3 : 4); if (i->kota) i->kota->jauh_bayang = k == 2 ? 15 : k == 1 ? 10 : 5; v->set_positional_shadow_atlas_size(k == 0 ? 2048 : 4096); rs->environment_set_volumetric_fog_volume_size(k == 2 ? 80 : 56, k == 2 ? 80 : 48);
}

void Permainan::_ready() {
	if (Engine::get_singleton()->is_editor_hint()) return;
	PackedStringArray a = OS::get_singleton()->get_cmdline_user_args();
	if (a.size() > 1 && a[0] == "--bongkar") { for (int j = 1; j < a.size(); j++) { Ref<PackedScene> p = ResourceLoader::get_singleton()->load(a[j]); Node *n = p->instantiate(); bongkar(n, 0); memdelete(n); } get_tree()->quit(); return; }
	if (DisplayServer::get_singleton()->get_name() == String("headless")) OS::get_singleton()->set_low_processor_usage_mode_sleep_usec(1); // uji tanpa layar tidak perlu menunggu
	int tahap = 0; for (int n = 0; n < a.size(); n++) { if (a[n] == "--foto") { i->alat = "foto"; i->folder = a[n + 1]; } if (a[n] == "--uji") { i->alat = "uji"; if (n + 1 < a.size()) i->folder = a[n + 1]; } if (a[n] == "--ui") { i->alat = "ui"; i->folder = a[n + 1]; } if (a[n] == "--adegan") { i->alat = "adegan"; i->folder = a[n + 2]; i->adegan = a[n + 1].utf8().get_data(); } if (a[n] == "--kendali") i->alat = "kendali"; if (a[n] == "--otak") { i->alat = "otak"; tahap = 12; } if (a[n] == "--ukur") i->alat = "ukur"; if (a[n] == "--tangan") { i->alat = "tangan"; i->folder = a[n + 1]; } if (a[n] == "--tahap") tahap = a[n + 1].to_int(); }
	if (i->alat.empty() && DisplayServer::get_singleton()->get_name() != String("headless")) { layar_tunggu(); return; } // dibangun sesudah layar tunggunya tergambar
	bangun(tahap);
}
/** Menyusun gang dan shadernya memakan waktu. Selama itu jam di layar berhenti satu menit sebelum absen. */
void Permainan::layar_tunggu() {
	Ref<ConfigFile> f; f.instantiate(); if (f->load("user://simpanan.cfg") == OK && bool(f->get_value("main", "penuh", false))) DisplayServer::get_singleton()->window_set_mode(DisplayServer::WINDOW_MODE_FULLSCREEN);
	CanvasLayer *l = memnew(CanvasLayer); l->set_layer(90); add_child(l); Control *w = memnew(Control); w->set_anchors_preset(Control::PRESET_FULL_RECT); l->add_child(w); ColorRect *h = memnew(ColorRect); h->set_color(Color(.004f, .005f, .008f)); h->set_anchors_preset(Control::PRESET_FULL_RECT); w->add_child(h); i->tunggu = w;
	auto tulis = [&](const char *t, float y, int u, Color c) { Label *b = memnew(Label); b->set_text(String::utf8(t)); b->add_theme_font_override("font", huruf("judul")); b->add_theme_font_size_override("font_size", u); b->add_theme_color_override("font_color", c); b->set_horizontal_alignment(HORIZONTAL_ALIGNMENT_CENTER); b->set_anchor(SIDE_RIGHT, 1); b->set_anchor(SIDE_TOP, y); b->set_anchor(SIDE_BOTTOM, y); w->add_child(b); return b; };
	i->jam = tulis("23.16", .40f, 96, Color(.72f, .70f, .64f)); tulis("Menyiapkan gang. Pertama kali bisa sampai satu menit.", .56f, 24, Color(.42f, .42f, .42f)); tulis("Pakai headphone. Matikan lampu.", .60f, 24, Color(.30f, .30f, .30f));
}
void Permainan::bangun(int tahap) {
	PackedStringArray a = OS::get_singleton()->get_cmdline_user_args(); cahaya(); i->gang = memnew(Node3D); add_child(i->gang); bangun_gang(i->gang, i->dunia); partikel();
	for (float x : { -36.f, -12.f, 5.f, 24.f, 50.f }) { ReflectionProbe *r = memnew(ReflectionProbe); bool lap = x == 5; r->set_position(V3(x, tinggi(x, 0) + 2.2f, lap ? -15.f : 0.f)); r->set_size(lap ? V3(26, 14, 26) : V3(28, 14, 12)); r->set_max_distance(60); r->set_enable_box_projection(true); r->set_update_mode(ReflectionProbe::UPDATE_ONCE); r->set_blend_distance(3); i->gang->add_child(r); i->pantul.push_back(r); }
	i->suara = new Suara(this); i->pemain = new Pemain(this); i->kota = new Kota(i->gang, i->dunia, i->suara); i->ui = new Antarmuka(this); i->cerita = new Cerita(this, i->dunia, *i->kota, *i->pemain, *i->ui, *i->suara); i->cerita->ambil_gambar = [this]() { return gambar(); };
	i->kota->celetuk = [this](const std::string &t, V3) { if (i->mode == MAIN && !i->cerita->sibuk()) i->ui->celetuk(t); };
	i->pemain->langkah = [this](float k) { static int n = 0; n++; V3 p = i->pemain->pos(); bool tanah = p.z > 6; i->suara->di((tanah ? "rumput" : "keras") + std::to_string(1 + (n * 5) % 6), p, k * (i->cerita->hujan > .5f ? .8f : .6f), 9, .94f + (n % 5) * .03f); Cerita &c = *i->cerita; if (c.bab()) c.bab()->langkah(k); else if (c.di_kos) c.b2->bunyi_langkah(k); else c.bunyi_kaki(k); };
	i->cerita->selesai = [this]() {
		// Kartu bab: nomor, judul, lalu bab berikutnya dimulai dengan keadaan yang sama.
		static const char *NO[] = { "", "BAB DUA", "BAB TIGA", "BAB EMPAT", "BAB LIMA" }; static const char *JD[] = { "", "Kamar 13", "Empat Pintu", "Pulang", "Lantai 13" }; Cerita &c = *i->cerita; int n = c.tahap < 10 ? 1 : c.tahap < 30 ? 2 : c.tahap < 40 ? 3 : c.tahap < 50 ? 4 : 5;
		if (n < 5) { static const int T[] = { 0, 10, 30, 40, 50 }; int t = T[n]; i->ui->kartu(NO[n], JD[n], ""); i->suara->putar("bum", .8f); c.nanti(4.2f, [this, t]() { i->ui->kartu("", "", ""); Cerita &c = *i->cerita; int r = c.rokok, u = c.uang; c.mulai(t); c.rokok = r; c.uang = u; }); return; }
		i->mode = TAMAT; i->simpanan = 50; i->akhir |= c.akhir; };
	i->suara->sumber("sate", V3(-4.4f, 1, -8.2f), .7f, 9); i->suara->sumber("warung", V3(-15, 1.8f, -6.5f), .5f, 11); i->suara->sumber("warung", V3(52, 5, -10), .5f, 12); i->suara->sumber("ramai", V3(5, 1.6f, -13), .9f, 20); i->suara->sumber("trafo", V3(16.5f, 1.4f, -23.6f), .5f, 7); i->suara->sumber("ramai", V3(-24, 1.6f, -5), .5f, 12);
	Ref<ConfigFile> f; f.instantiate(); if (f->load("user://simpanan.cfg") == OK) { i->simpanan = f->get_value("main", "tahap", 0); i->simpan_cerita = String(f->get_value("main", "cerita", "")).utf8().get_data(); i->akhir = f->get_value("main", "tamat", 0); i->cerita->rokok = f->get_value("main", "rokok", 0); i->cerita->uang = f->get_value("main", "uang", 40000); i->mutu = f->get_value("main", "mutu", 2); i->peka = f->get_value("main", "peka", 1.0); i->cerah = std::max(0, std::min(4, int(f->get_value("main", "cerah", 2)))); i->keras = std::max(0, std::min(10, int(f->get_value("main", "keras", 10)))); i->suara->tokoh_bersuara = f->get_value("main", "tokoh", true); AudioServer::get_singleton()->set_bus_volume_db(0, i->keras ? 20 * std::log10(i->keras / 10.f) : -80); i->penuh = f->get_value("main", "penuh", false); }
	{ String q = OS::get_singleton()->get_environment("MUTU"); mutu(i->alat.empty() ? i->mutu : q.is_empty() ? 2 : q.to_int()); } i->pemain->pindah(V3(-26, 0, 1), PI / 2);
	if (i->alat == "kendali") { i->simpanan = 0; i->penuh = false; i->suara->bisu(true); }
	if (i->alat.empty() || i->alat == "kendali") { if (i->penuh) DisplayServer::get_singleton()->window_set_mode(DisplayServer::WINDOW_MODE_FULLSCREEN); i->ui->mau_hitam = 0; if (i->alat == "kendali" && tahap >= 10) { i->mode = MAIN; i->cerita->mulai(tahap); i->kendali2 = true; return; } menu(); return; }
	DisplayServer::get_singleton()->window_set_vsync_mode(DisplayServer::VSYNC_DISABLED); i->mode = MAIN; i->suara->bisu(!OS::get_singleton()->has_environment("BUNYI"));
	if (i->alat == "uji") { Engine::get_singleton()->set_time_scale(laju_uji); Engine::get_singleton()->set_max_physics_steps_per_frame(12); i->cerita->bot = true; if (tahap >= 10) i->cerita->siap_bab(tahap / 10); i->cerita->mulai(tahap ? tahap : 0); i->uji = new Uji(*i->cerita, *i->pemain, *i->kota, tahap); }
	else { i->ui->hitam = i->ui->mau_hitam = 0; if (tahap) { i->cerita->mulai(tahap); i->ui->hitam = 0; } else { i->cerita->tahap = 1; i->ui->tujuan(""); } i->ui->tersembunyi = true; if (tahap < 10 || tahap == 16) i->pemain->pindah(V3(-49, 0, 0), PI / 2);
		if (tahap >= 10) { auto K = [](float x, int f, float z) { return V3(KX + x, f * TL, z); }; i->sudut = { { K(0, 0, 7.2f), K(0, 0, 0) + V3(0, 1.4f, 0) }, { K(-4.9f, 0, 3), K(2, 0, -2) + V3(0, 1.6f, 0) }, { K(-4.9f, 1, -3.4f), K(4, 1, -3.4f) + V3(0, 1.3f, 0) }, { K(3.6f, 1, 3.4f), K(-3, 1, -3) + V3(0, .8f, 0) }, { K(-4.9f, 2, -3.3f), K(3, 2, -4) + V3(0, 1.3f, 0) }, { K(.7f, 2, -5.1f), K(1.4f, 2, -8) + V3(0, 1.1f, 0) }, { K(1.3f, 2, -6.2f), K(.5f, 2, -8.1f) + V3(0, 1.2f, 0) }, { K(-5.2f, 0, -5.1f), K(-3.9f, 0, -8) + V3(0, 1, 0) }, { K(3.7f, 0, -5.0f), K(4.5f, 0, -8.2f) + V3(0, 1.4f, 0) }, { K(.7f, 1, -5.1f), K(1.5f, 1, -8) + V3(0, 1, 0) }, { K(4.9f, 1, 5.1f), K(3.8f, 1, 8) + V3(0, 1, 0) }, { K(-6.4f, 1, -1.2f), K(-9.6f, 1, 0) + V3(0, 2, 0) } }; } else
		i->sudut = { { V3(-26, 0, 1.0f), V3(-10, 1.3f, -2.6f) }, { V3(-6, 0, .8f), V3(5, 1.2f, -13) }, { V3(1.6f, 0, -3.6f), V3(6, 1.0f, -11) }, { V3(-10.0f, 0, .6f), V3(-10.6f, 1.4f, -8) }, { V3(47, 0, 1.0f), V3(53, 5.0f, -7) }, { V3(55, 0, .4f), V3(-40, 4, 0) }, { V3(-32.9f, 0, 9.2f), V3(-32.5f, 1.1f, 16) }, { V3(4.6f, 0, -21), V3(5.2f, 1.9f, -28) }, { V3(-12, 0, -5.6f), V3(-10, 1.2f, -9.4f) }, { V3(-1.6f, 0, -10), V3(-5, 1.2f, -8.6f) }, { V3(-34.6f, 0, -1.6f), V3(-34.3f, 1.2f, -6) }, { V3(12, 0, -9), V3(15.5f, 1.2f, -13) } };
		for (int n = 0; n < a.size(); n++) if (a[n] == "--titik") { PackedStringArray b = a[n + 1].split(","); i->sudut = { { V3(b[0].to_float(), b.size() > 5 ? b[5].to_float() : 0, b[1].to_float()), V3(b[2].to_float(), b[3].to_float(), b[4].to_float()) } }; } }
}

void Permainan::lampu(float dt) {
	Cerita &c = *i->cerita; auto *rs = RenderingServer::get_singleton(); rs->global_shader_parameter_set("gelap_x", c.gelap_x); rs->global_shader_parameter_set("hujan", c.hujan);
	for (Lampu &l : semua_lampu()) { bool hidup = l.simpul->get_position().x >= c.gelap_x; if (l.simpul->is_visible() != hidup) l.simpul->set_visible(hidup); if (hidup && l.kedip > 0) { float w = i->t + l.fase; float k = std::sin(w * 11.3f) * std::sin(w * 17.1f) * std::sin(w * 3.7f); l.simpul->set_param(Light3D::PARAM_ENERGY, l.terang * (k > .55f - l.kedip * .5f ? 1 - l.kedip : 1 - l.kedip * .12f * (1 + std::sin(w * 23)))); } }
	Bab *b = c.bab(); bool dalam = c.di_dalam(), kos = c.di_kos, luar = !kos && !(b && dalam); if (i->gang->is_visible() != luar) i->gang->set_visible(luar); if (i->hujan_kos->is_visible() != kos) i->hujan_kos->set_visible(kos);
	bool gelap = c.gelap_x > 60; i->kilat = std::max(0.f, i->kilat - dt * 3.2f); if ((c.hujan > .5f || kos) && (i->guntur -= dt) < 0) { i->guntur = UtilityFunctions::randf_range(9, 20); i->kilat = 1; i->guruh = UtilityFunctions::randf_range(.35, 1.7); i->keras_guruh = .66f - .16f * i->guruh; }
	if (i->guruh > 0 && (i->guruh -= dt) <= 0) i->suara->putar("guntur", i->keras_guruh * (b && dalam ? .5f : 1), UtilityFunctions::randf_range(.85, 1.1)); // makin jauh petirnya, makin lambat dan pelan
	float kl = i->kilat > .55f || (i->kilat > .2f && i->kilat < .38f) ? 1.6f : 0; Cahaya h; if (b && (dalam || b->cahaya_luar)) h = b->cahaya; else { h.bulan = kos ? .5f : gelap ? .42f : .2f; h.langit = kos ? .12f : 1; h.ambient = kos ? (c.b2->k->nyala ? .14f : .46f) : gelap ? .26f : .36f; if (kos || gelap) h.warna = Color(.47f, .54f, .69f); h.kabut = kos ? .021f : gelap ? .024f : .014f; h.guntur = kos ? 1.5f : 1; }
	bool pindah = dalam != i->dalam_lalu; i->dalam_lalu = dalam; auto D = [&](float x, float y, float l) { return pindah ? y : dekati(x, y, l, dt); }; i->bulan->set_param(Light3D::PARAM_ENERGY, h.bulan + kl * h.guntur); i->env->set_bg_energy_multiplier(h.langit); i->env->set_ambient_light_energy(D(i->env->get_ambient_light_energy(), h.ambient, 2)); i->env->set_ambient_light_color(h.warna); i->ui->terang = (i->cerah - 2) * .5f; i->env->set_volumetric_fog_density(D(i->env->get_volumetric_fog_density(), h.kabut, 1)); i->env->set_volumetric_fog_emission(h.kabut_warna); i->env->set_adjustment_saturation(D(i->env->get_adjustment_saturation(), h.saturasi, 1.5f));
	for (auto *r : i->pantul) if (r->is_visible() == gelap) r->set_visible(!gelap); // terekam saat lampu menyala
	bool hj = c.hujan > .5f && (luar || (b && b->hujan_dalam)); if (i->hujan->is_emitting() != hj) i->hujan->set_emitting(hj); if (i->hujan->is_visible() != (luar || hj)) i->hujan->set_visible(luar || hj); V3 k = get_viewport()->get_camera_3d()->get_global_position(); i->hujan->set_position(V3(k.x, k.y + 6, k.z)); for (auto *p : i->asap) if (p->is_emitting() == gelap) p->set_emitting(!gelap);
	float tg = c.tegang; i->ui->takut = dekati(i->ui->takut, std::max(tg * .8f, b ? c.takut * .7f : 0), 2, dt); Suara &s = *i->suara; bool main = i->mode == MAIN; float hidup = gelap || i->kota->beku > 0 ? 0 : 1; bool judul = i->mode == JUDUL || i->mode == TAMAT;
	s.lapis("jangkrik", !luar ? 0 : gelap ? .1f : .16f); s.lapis("angin", kos ? .12f : !luar ? .06f : gelap ? .5f : .22f); s.lapis("hujan", luar || hj ? c.hujan * .55f : 0); s.lapis("malam_kosong", judul ? .3f : !b && luar ? .26f : 0); s.lapis("dengung_gelap", main && gelap && luar ? .28f : 0); if (luar) s.lapis("neraka", main && gelap ? .2f : 0, .6f); else if (!kos) s.lapis("neraka", 0, .6f); s.lapis("tegang", main && !kos ? jepit(tg) * .5f : 0); if (!kos) s.lapis("jantung", main && tg > .45f ? tg * .8f : 0, 3);
	s.lapis("musik_judul", judul ? .55f : 0, .8f); if (!kos && !b) { bool aw = main && c.tahap < 4 && c.k.beku <= 0; s.lapis("musik_sahabat", aw && c.tahap == 0 ? .3f : 0, .7f); s.lapis("musik_sepi", aw && c.tahap >= 1 ? .2f : main && c.tahap == 4 && tg < .5f ? .14f : 0, .5f); s.lapis("musik_intai", main && c.tahap == 4 && tg >= .3f && tg < .95f ? .4f : 0, .8f); s.lapis("musik_kejar", main && c.tahap == 4 && tg >= .95f ? .6f : 0, 2.5f); s.ruangan(0, 0, dt); }
	if (b) b->suara(dt, main); else c.b2->suara(dt, main); s.maju(dt, luar ? hidup : 0);
}

/** Selama judul dibiarkan terbuka, ada yang berdiri di ujung gang. Setiap lampu berkedip, ia lebih dekat. Tidak ada warga yang menoleh. */
void Permainan::intai(float dt) {
	if (i->mode != JUDUL) { if (i->intai && i->intai->ada) i->intai->hilang(); i->ke_intai = 0; i->t_intai = 0; return; }
	i->t_intai += dt; static const float KAPAN[] = { 24, 20, 17, 14, 9 }, JARAK[] = { 34, 21, 12.5f, 6.2f }; Camera3D *k = i->pemain->kamera; V3 m = k->get_global_position();
	if (i->t_intai > KAPAN[i->ke_intai]) {
		i->t_intai = 0; if (!i->intai) i->intai = new Sosok(i->gang, "monster/alpa"); i->ui->hitam = 1; i->ui->mau_hitam = 0; i->ui->laju_hitam = i->ke_intai == 4 ? 1.1f : 5; i->suara->putar("lampu_mati", i->ke_intai == 4 ? .8f : .3f);
		if (i->ke_intai == 4) { i->intai->hilang(); i->ke_intai = 0; i->t_intai = -40; i->suara->putar("dia_tarik_napas", .8f); } else { V3 p(m.x + JARAK[i->ke_intai], 0, i->ke_intai == 3 ? -.9f : -1.2f); p.y = pijak(p.x, p.z); i->intai->taruh(p, std::atan2(m.x - p.x, m.z - p.z), "berdiri_tunggu"); if (!i->adegan.empty()) UtilityFunctions::print("[intai] ", i->ke_intai, " di ", p, " kamera ", m); i->ke_intai++; }
	}
	if (i->intai) i->intai->maju(dt, m, 1);
}
void Permainan::menu() {
	static const char *M[] = { "Hemat", "Seimbang", "Tinggi" }; std::string g = std::string("Grafis: ") + M[i->mutu], w = i->penuh ? "Layar: penuh" : "Layar: jendela"; char pk[40]; snprintf(pk, sizeof pk, "Kepekaan tetikus: %.1f", i->peka); static const char *C[] = { "paling gelap", "gelap", "sedang", "terang", "paling terang" }; std::string ce = std::string("Kecerahan: ") + C[i->cerah], vo = "Volume: " + std::to_string(i->keras * 10) + "%"; auto sisip = [&]() { if (i->suara->ada_tokoh()) i->isi_menu.insert(i->isi_menu.end() - 2, i->suara->tokoh_bersuara ? "Suara tokoh: nyala" : "Suara tokoh: mati"); };
	if (i->mode == JUDUL) { i->isi_menu = { "Mulai" }; if (i->simpanan > 1) i->isi_menu.push_back("Lanjutkan"); static const char *BB[] = { "Pilih bab: 1  Hadir", "Pilih bab: 2  Kamar 13", "Pilih bab: 3  Empat Pintu", "Pilih bab: 4  Pulang", "Pilih bab: 5  Lantai 13" }; i->isi_menu.push_back(BB[i->bab - 1]); i->isi_menu.insert(i->isi_menu.end(), { g, w, ce, vo, pk, "Keluar" }); sisip(); i->ui->menu("Titip Absen", std::string(i->akhir & 4 ? "Pukul 23.18. Semua sudah menjawab dengan namanya sendiri." : i->akhir & 2 ? "Pukul 23.18. Ada enam piring di meja Mas Jono." : i->akhir & 1 ? "Semua hadir. Di luar jendela ada yang membuka mulut." : "Empat puluh hari setelah ia hilang, namanya masih menjawab.") + "\nCerita, tokoh, dan kejadian di sini rekaan." + (i->akhir ? "\nAkhir yang pernah dicapai: " + std::string(i->akhir & 1 ? "A " : "") + (i->akhir & 2 ? "B " : "") + (i->akhir & 4 ? "C" : "") : ""), i->isi_menu, i->pilih); }
	else { i->isi_menu = { "Lanjut bermain", g, w, ce, vo, pk, "Ke judul" }; sisip(); i->ui->menu("Jeda", "", i->isi_menu, i->pilih); }
	Input::get_singleton()->set_mouse_mode(Input::MOUSE_MODE_VISIBLE);
}
void Permainan::pilih_menu() {
	std::string s = i->isi_menu[i->pilih]; i->suara->putar("klik", .5f); auto main = [&]() { i->mode = MAIN; i->ui->menu("", "", {}, 0); Input::get_singleton()->set_mouse_mode(Input::MOUSE_MODE_CAPTURED); };
	if (s == "Mulai") { main(); i->pilih = 0; i->cerita->mulai(0); } else if (s == "Lanjutkan") { main(); i->pilih = 0; int r = i->cerita->rokok, u = i->cerita->uang; i->cerita->muat(i->simpan_cerita); if (i->simpan_cerita.empty()) { i->cerita->rokok = r; i->cerita->uang = u; } i->cerita->mulai(i->simpanan); } else if (s.rfind("Pilih bab", 0) == 0) { static const int T[] = { 0, 10, 30, 40, 50 }; main(); i->pilih = 0; i->cerita->siap_bab(i->bab); i->cerita->mulai(T[i->bab - 1]); } else if (s == "Lanjut bermain") main();
	else if (s[0] == 'G') { mutu((i->mutu + 1) % 3); menu(); } else if (s.rfind("Layar", 0) == 0) { i->penuh = !i->penuh; DisplayServer::get_singleton()->window_set_mode(i->penuh ? DisplayServer::WINDOW_MODE_FULLSCREEN : DisplayServer::WINDOW_MODE_WINDOWED); menu(); } else if (s.rfind("Kecerahan", 0) == 0) { i->cerah = (i->cerah + 1) % 5; menu(); } else if (s.rfind("Volume", 0) == 0) { i->keras = i->keras >= 10 ? 0 : i->keras + 1; AudioServer::get_singleton()->set_bus_volume_db(0, i->keras ? 20 * std::log10(i->keras / 10.f) : -80); menu(); } else if (s.rfind("Suara tokoh", 0) == 0) { i->suara->tokoh_bersuara = !i->suara->tokoh_bersuara; i->suara->diam_dialog(); menu(); } else if (s.rfind("Kepekaan", 0) == 0) { i->peka = i->peka >= 1.95f ? .4f : i->peka + .2f; menu(); }
	else if (s == "Ke judul") { i->cerita->mulai(1); i->ui->hitam = 0; i->ui->mau_hitam = 0; i->cerita->tahap = 0; i->ui->tujuan(""); i->mode = JUDUL; i->pilih = 0; menu(); } else if (s == "Keluar") get_tree()->quit();
}

void Permainan::_unhandled_input(const Ref<InputEvent> &e) {
	if (!i->cerita || !(i->alat.empty() || i->alat == "kendali")) return; Cerita &c = *i->cerita;
	if (auto *m = Object::cast_to<InputEventMouseMotion>(e.ptr())) { if (i->mode == MAIN && c.tugas) c.tugas->geser += m->get_relative() * .0021f * i->peka; if (i->mode == MAIN && !c.buku) i->pemain->lihat(m->get_relative() * .0021f * i->peka * (c.hp ? .55f : 1)); else if (i->alat.empty() && (i->mode == JUDUL || i->mode == JEDA)) { int k = i->ui->tetikus_di(m->get_position()); if (k >= 0 && k < int(i->isi_menu.size()) && k != i->pilih) { i->pilih = k; menu(); } } return; }
	if (auto *b = Object::cast_to<InputEventMouseButton>(e.ptr())) { if (i->mode == MAIN && c.tugas) { if (b->get_button_index() == MOUSE_BUTTON_LEFT) c.tugas->tekan = b->is_pressed(); if (b->get_button_index() == MOUSE_BUTTON_RIGHT && b->is_pressed()) c.tugas->ulang = true; return; } if (!b->is_pressed() || b->get_button_index() != MOUSE_BUTTON_LEFT) { if (b->is_pressed() && i->mode == MAIN && b->get_button_index() == MOUSE_BUTTON_WHEEL_UP) c.pilih(-1); if (b->is_pressed() && i->mode == MAIN && b->get_button_index() == MOUSE_BUTTON_WHEEL_DOWN) c.pilih(1); if (b->is_pressed() && i->mode == MAIN && b->get_button_index() == MOUSE_BUTTON_RIGHT) c.lempar(); return; } if (i->mode == MAIN) { if (c.hp && i->jeda_uji <= 0) { i->ui->tersembunyi = true; i->jeda_uji = c.b2->siap_foto(); } else if (c.hp) {} else if (c.sibuk()) c.aksi(); } else if (i->mode == TAMAT) return; else if (i->ui->tetikus_di(b->get_position()) == i->pilih) pilih_menu(); return; }
	auto *t = Object::cast_to<InputEventKey>(e.ptr()); if (!t || !t->is_pressed() || t->is_echo()) return; Key k = t->get_physical_keycode(); bool ok = k == KEY_ENTER || k == KEY_KP_ENTER || k == KEY_SPACE, atas = k == KEY_W || k == KEY_UP, bawah = k == KEY_S || k == KEY_DOWN;
	if (k == KEY_F11) { i->penuh = !i->penuh; DisplayServer::get_singleton()->window_set_mode(i->penuh ? DisplayServer::WINDOW_MODE_FULLSCREEN : DisplayServer::WINDOW_MODE_WINDOWED); return; }
	if (i->mode == TAMAT) { if (ok) { i->ui->kartu("", "", ""); i->cerita->mulai(1); i->cerita->tahap = 0; i->ui->tujuan(""); i->ui->mau_hitam = 0; i->pemain->pindah(V3(-26, 0, 1), PI / 2); i->pemain->terkunci = false; i->mode = JUDUL; menu(); } return; }
	if (i->mode != MAIN) { int n = int(i->isi_menu.size()); bool bb = i->mode == JUDUL && i->isi_menu[i->pilih].rfind("Pilih bab", 0) == 0; if (bb && (k == KEY_A || k == KEY_D || k == KEY_LEFT || k == KEY_RIGHT)) { i->bab = (i->bab - 1 + (k == KEY_A || k == KEY_LEFT ? 4 : 1)) % 5 + 1; menu(); return; } if (atas) { i->pilih = (i->pilih + n - 1) % n; menu(); } if (bawah) { i->pilih = (i->pilih + 1) % n; menu(); } if (ok || k == KEY_E) pilih_menu(); else if (k == KEY_ESCAPE && i->mode == JEDA) { i->pilih = 0; pilih_menu(); } return; }
	if (c.tugas) { if (k == KEY_ESCAPE) { if (c.tugas->batal) c.akhiri_tugas(false); else { i->mode = JEDA; i->pilih = 0; menu(); } } else if (k == KEY_E || ok) c.aksi(); else if (k == KEY_H) c.jawab_hadir(); return; }
	if (k == KEY_ESCAPE) { if (c.buku) c.set_buku(false); else if (c.hp) c.set_hp(false); else { i->mode = JEDA; i->pilih = 0; menu(); } return; }
	if (c.buku) { if (k == KEY_A || k == KEY_LEFT) c.ganti_halaman(-1); if (k == KEY_D || k == KEY_RIGHT) c.ganti_halaman(1); if (k == KEY_TAB) c.set_buku(false); return; }
	if (k == KEY_TAB) c.set_buku(true); else if (k == KEY_E || (ok && (k != KEY_SPACE || (c.sibuk() && !c.p.sembunyi)))) c.aksi(); else if (k == KEY_G) c.isap(); else if (k == KEY_H) c.jawab_hadir(); else if (k == KEY_X) c.lempar(); else if (k == KEY_Q) c.set_hp(!c.hp); else if (k == KEY_F) { i->pemain->set_senter(!i->pemain->nyala_senter); i->suara->putar("senter", .5f); } else if (atas) c.pilih(-1); else if (bawah) c.pilih(1);
}

// Menekan tombol dan tetikus lewat jalur masukan yang sama dengan pemain sungguhan.
int uji_otak(Cerita &c); // uji_otak.cpp
void Permainan::uji_kendali(float dt) {
	static int n = 0, gagal = 0; static float t = 0, tunggu = 1; static V3 p0; static float a0 = 0, jauh = 0; t += dt; if (t < tunggu) return; t = 0; tunggu = .35f;
	Cerita &c = *i->cerita; Pemain &p = *i->pemain; auto *in = Input::get_singleton();
	auto tombol = [&](Key k, bool turun) { Ref<InputEventKey> e; e.instantiate(); e->set_physical_keycode(k); e->set_keycode(k); e->set_pressed(turun); in->parse_input_event(e); }; auto tekan = [&](Key k) { tombol(k, true); tombol(k, false); };
	auto cek = [&](const char *s, bool ok) { UtilityFunctions::print("[kendali] ", ok ? "LULUS " : "GAGAL ", s); gagal += !ok; };
	auto klik = [&](bool turun) { Ref<InputEventMouseButton> e; e.instantiate(); e->set_button_index(MOUSE_BUTTON_LEFT); e->set_pressed(turun); in->parse_input_event(e); }; auto geser = [&](V2 g) { Ref<InputEventMouseMotion> e; e.instantiate(); e->set_relative(g); in->parse_input_event(e); };
	static float macet = 0; static int n_lalu = -1; macet = n == n_lalu ? macet + tunggu : 0; n_lalu = n; if (macet > 60) { if (c.tugas) UtilityFunctions::print("[kendali] tugas n ", c.tugas->n, " t ", c.tugas->t, " tekan ", c.tugas->tekan, " ", U(c.tugas->petunjuk), " gas ", c.motor().gas, " rem ", c.motor().rem, " kontak ", c.motor().kontak); UtilityFunctions::print("[kendali] macet di ", n, " tahap ", c.tahap, " tugas ", c.tugas ? c.tugas->id.c_str() : "-", " sibuk ", c.sibuk(), " terkunci ", p.terkunci, " beraksi ", p.beraksi, " dekat ", c.dekat() ? c.dekat()->id.c_str() : "-", " di ", p.pos()); cek("tidak macet", false); get_tree()->quit(1); return; }
	switch (n++) {
		case 0: cek("mulai di judul", i->mode == JUDUL); tekan(KEY_ENTER); break;
		case 1: cek("Enter memulai permainan", i->mode == MAIN); break;
		case 2: { static int g = 0; if (c.tugas && c.tugas->id == "ttd") { n = 2; tunggu = .06f; g++; if (g < 16) break; if (g == 16) klik(true); if (g < 60) { geser(V2(5, g % 6 < 3 ? 9 : -9)); break; } if (g == 60) { klik(false); cek("tetikus menulis tanda tangan", tandaku().titik() > 12); break; } tekan(KEY_E); break; } if (c.tahap < 1 || p.terkunci) { tekan(KEY_E); n = 2; tunggu = .4f; } break; }
		case 3: { static int g = 0; if (g == 0) { cek("tanda tangan selesai dengan E", g == 0 && c.tahap == 1); g = 1; c.a.sembunyi_subtitel(); p.pindah(V3(-37.4f, 0, 1.75f), PI); for (auto &x : c.titik) if (x.id == "zharif_motor") { V3 d = x.pos - p.kamera->get_global_position(); p.yaw = std::atan2(-d.x, -d.z); p.pitch = std::atan2(d.y, std::hypot(d.x, d.z)); } n = 3; tunggu = .4f; break; }
			static int v = 0; if (c.tugas && c.tugas->id == "vario") { n = 3; tunggu = .06f; v++; macet = v > 900 ? 999 : 0; if (v == 20) klik(true); if (v > 20 && v < 50) geser(V2(16, 0)); if (v >= 50 && v < 60) geser(V2(0, 11)); if (v >= 60 && v % 30 == 0) tekan(KEY_E); if (v > 60 && c.motor().gas < .3f) geser(V2(0, 9)); break; }
			if (!c.sudah.count("motor_nyala") || c.sibuk() || p.terkunci) { if (g++ > 400) { cek("motor menyala dengan tetikus dan E", false); klik(false); break; } n = 3; tekan(KEY_E); tunggu = .35f; break; } cek("motor menyala dengan tetikus dan E", true); klik(false); tunggu = .8f; break; }
		case 4: cek("pembuka selesai dengan E", c.tahap == 1); p.pindah(V3(-34, 0, .2f), PI / 2); p0 = p.pos(); tombol(KEY_W, true); tunggu = 1; break;
		case 5: jauh = (p.pos() - p0).length(); cek("W berjalan", jauh > .8f); p0 = p.pos(); tombol(KEY_SHIFT, true); tunggu = 1; break;
		case 6: UtilityFunctions::print("[kendali] jalan ", jauh, " lari ", (p.pos() - p0).length(), " dari ", p0, " ke ", p.pos()); cek("Shift lari lebih cepat", (p.pos() - p0).length() > jauh * 1.5f); tombol(KEY_W, false); tombol(KEY_SHIFT, false); a0 = p.yaw; tunggu = .8f; break;
		case 7: { p0 = p.pos(); Ref<InputEventMouseMotion> e; e.instantiate(); e->set_relative(V2(200, 0)); in->parse_input_event(e); break; }
		case 8: cek("berhenti saat W dilepas", (p.pos() - p0).length() < .1f); cek("tetikus memutar kamera", std::fabs(p.yaw - a0) > .2f); tekan(KEY_F); break;
		case 9: cek("F menyalakan senter", p.nyala_senter); tekan(KEY_F); tekan(KEY_TAB); break;
		case 10: cek("Tab membuka HP", c.buku); tekan(KEY_D); tekan(KEY_TAB); break;
		case 11: cek("Tab menutup HP", !c.buku); tekan(KEY_Q); break;
		case 12: { cek("Q mengangkat kamera", c.hp); Ref<InputEventMouseButton> e; e.instantiate(); e->set_button_index(MOUSE_BUTTON_LEFT); e->set_pressed(true); in->parse_input_event(e); tunggu = 1; break; }
		case 13: cek("klik memotret dan UI kembali", !i->ui->tersembunyi && c.sibuk()); tekan(KEY_Q); break;
		case 14: cek("Q menurunkan kamera", !c.hp); tekan(KEY_ESCAPE); break;
		case 15: cek("Esc menjeda", i->mode == JEDA); p0 = p.pos(); tombol(KEY_W, true); tombol(KEY_W, false); tekan(KEY_S); break;
		case 16: cek("menu jeda bisa digeser", i->pilih == 0 || i->pilih == 1); i->pilih = 0; tekan(KEY_ENTER); break;
		case 17: cek("Enter melanjutkan", i->mode == MAIN); tekan(KEY_ESCAPE); break;
		case 18: { int k = int(i->isi_menu.size()) - 1; for (int q = 0; q < k; q++) tekan(KEY_S); tekan(KEY_ENTER); break; }
		case 19: cek("kembali ke judul", i->mode == JUDUL); tekan(KEY_W); tekan(KEY_ENTER); tunggu = 2; break;
		default: cek("Keluar menutup permainan", false); get_tree()->quit(1); }
	if (n == 20) UtilityFunctions::print("[kendali] gagal: ", gagal);
}

/** Tombol bab 2, dengan makhluknya disingkirkan. */
void Permainan::uji_kendali2(float dt) {
	static int n = 0, gagal = 0, simpan = 0; static float t = 0, tunggu = 1, jauh = 0; static V3 p0; t += dt; Cerita &c = *i->cerita; Pemain &p = *i->pemain; Kos &k = *c.b2->k; if (c.b2->h->ada()) c.b2->h->hilang(); if (t < tunggu) return; t = 0; tunggu = .4f; auto *in = Input::get_singleton();
	auto tombol = [&](Key q, bool turun) { Ref<InputEventKey> e; e.instantiate(); e->set_physical_keycode(q); e->set_keycode(q); e->set_pressed(turun); in->parse_input_event(e); }; auto tekan = [&](Key q) { tombol(q, true); tombol(q, false); };
	auto cek = [&](const char *s, bool ok) { UtilityFunctions::print("[kendali] ", ok ? "LULUS " : "GAGAL ", s); gagal += !ok; if (!ok) UtilityFunctions::print("   sibuk ", c.sibuk(), " terkunci ", p.terkunci, " sembunyi ", p.sembunyi, " napas ", p.tahan_napas, " ", p.udara, " endap ", p.mengendap, " jarak ", (p.pos() - p0).length(), " dari ", jauh, " dekat ", c.dekat() ? c.dekat()->id.c_str() : "-", " di ", p.pos() - V3(KX, 0, 0)); };
	auto hadap = [&](const std::string &id) { for (auto &x : c.titik) if (x.id == id) { V3 d = x.pos - p.kamera->get_global_position(); p.yaw = std::atan2(-d.x, -d.z); p.pitch = std::atan2(d.y, std::hypot(d.x, d.z)); } };
	auto dekati_ = [&](const std::string &id, V3 titik) { p.pindah(k.simpul[k.dekat(titik)], 0); hadap(id); };
	const Sembunyi &s = k.sembunyi.front(); const std::string sid = "sembunyi:" + s.id;
	switch (n++) {
		case 0: if (p.terkunci || c.sibuk()) { tekan(KEY_E); n = 0; break; } p.pindah(V3(KX - 4.9f, TL * 2, -3.0f), 0); p0 = p.pos(); tombol(KEY_W, true); tunggu = 1; break;
		case 1: jauh = (p.pos() - p0).length(); cek("W berjalan di kos", jauh > .8f); tombol(KEY_CTRL, true); tunggu = .5f; break;
		case 2: p0 = p.pos(); tunggu = 1; break;
		case 3: cek("Ctrl mengendap", p.mengendap && (p.pos() - p0).length() < jauh * .7f && (p.pos() - p0).length() > .3f); tombol(KEY_CTRL, false); tombol(KEY_W, false); simpan = c.sandal; tekan(KEY_X); tunggu = 2.6f; /* jatuhnya bisa tiga lantai */ break;
		case 4: { cek("X melempar sandal", c.sandal == simpan - 1); simpan = c.sandal; Ref<InputEventMouseButton> e; e.instantiate(); e->set_button_index(MOUSE_BUTTON_RIGHT); e->set_pressed(true); in->parse_input_event(e); tunggu = 1.2f; break; }
		case 5: cek("klik kanan melempar sandal", c.sandal == simpan - 1); c.rokok = 2; c.bara = 0; tekan(KEY_G); tunggu = 4; break;
		case 6: cek("G mengisap garpit", c.rokok == 1 && c.bara > 0); dekati_(sid, k.simpul[s.simpul]); break;
		case 7: if (c.sibuk() || p.beraksi) { tekan(KEY_E); n = 7; tunggu = .8f; } hadap(sid); break;
		case 8: cek("tempat sembunyi terbidik", c.dekat() && c.dekat()->id == sid); tekan(KEY_E); tunggu = 1.2f; break;
		case 9: cek("E bersembunyi", p.sembunyi); tombol(KEY_SPACE, true); tunggu = 1; break;
		case 10: cek("Spasi menahan napas", p.tahan_napas && p.udara < .95f && p.sembunyi); tombol(KEY_SPACE, false); break;
		case 11: cek("Spasi dilepas, bernapas lagi", !p.tahan_napas); simpan = 0; tekan(KEY_E); tunggu = 1.2f; break;
		case 12: if (p.sembunyi && c.sibuk()) { tekan(KEY_E); n = 12; tunggu = .8f; break; } if (p.sembunyi && simpan++ < 9) { tekan(KEY_E); n = 12; tunggu = 1; break; } cek("E keluar", !p.sembunyi); p.pindah(V3(KX - 3.55f, 0, -5.28f), 0); hadap("laci"); break;
		case 13: hadap("laci"); break;
		case 14: tekan(KEY_E); break;
		case 15: cek("laci membuka gembok angka", c.tugas && c.tugas->id == "laci"); tekan(KEY_ESCAPE); break;
		case 16: cek("Esc melepas gembok angka", !c.tugas && i->mode == MAIN); hadap("laci"); tunggu = 1.5f; break;
		case 17: { static bool h = false; if (!h) { h = true; hadap("laci"); n = 17; tunggu = .3f; break; } tekan(KEY_E); break; }
		case 18: { static const char *A = "1998"; static bool turun = false; tunggu = .12f; if (c.sudah.count("kunci_gudang")) break; if (!c.tugas) { cek("gembok angka terbuka lagi", false); break; } n = 18; turun = !turun; std::string x = c.b2->angka_laci(); int r = c.b2->roda_laci(); if (!turun) { tombol(KEY_W, false); tombol(KEY_D, false); break; } if (x[r] != A[r]) tombol(KEY_W, true); else if (r < 3) tombol(KEY_D, true); else { tekan(KEY_E); tunggu = 1; } break; }
		case 19: cek("1998 membuka laci", c.sudah.count("kunci_gudang") > 0); UtilityFunctions::print("[kendali] gagal: ", gagal); get_tree()->quit(gagal ? 1 : 0); break;
		default: break;
	}
}

void Permainan::_physics_process(double dd) {
	if (!i->cerita || i->mode == JEDA) return; float dt = float(dd); Masukan m;
	if (i->uji) m = i->uji->maju(dt, [this]() { return gambar(); }); if (i->uji && i->uji->klik) { i->uji->klik = false; if (i->cerita->hp && i->jeda_uji <= 0) { i->ui->tersembunyi = true; i->jeda_uji = i->cerita->b2->siap_foto(); } }
	else if (i->mode == MAIN && (i->alat.empty() || i->alat == "kendali") && !i->cerita->buku) { Input *in = Input::get_singleton(); auto t = [&](Key a, Key b) { return float(in->is_physical_key_pressed(a) || in->is_physical_key_pressed(b)); }; m.arah = V2(t(KEY_D, KEY_RIGHT) - t(KEY_A, KEY_LEFT), t(KEY_W, KEY_UP) - t(KEY_S, KEY_DOWN)); m.lari = in->is_physical_key_pressed(KEY_SHIFT); m.pelan = in->is_physical_key_pressed(KEY_CTRL); m.napas = in->is_physical_key_pressed(KEY_SPACE) && (i->pemain->sembunyi || i->cerita->tugas || !i->cerita->sibuk()); if (i->cerita->tugas) i->cerita->tugas->arah = m.arah; }
	i->pemain->fisika(dt, m); V3 g = i->cerita->di_kos || i->cerita->di_dalam() ? V3() : i->kota->dorong(i->pemain->pos()); if (g.length() > .001f) i->pemain->tubuh->move_and_collide(g * .35f), i->pemain->serap();
}

void Permainan::_process(double dd) {
	if (i->tunggu && getenv("POTRET_MULAI")) { static int n = 0; static float l = -1; if ((!i->cerita && i->bingkai == 3) || (i->cerita && i->tunggu_t > l + .45f)) { l = i->cerita ? i->tunggu_t : -1; gambar()->save_jpg(String(getenv("POTRET_MULAI")) + "/" + String::num_int64(n++) + ".jpg"); UtilityFunctions::print("[mulai] ", n, " pada ", Time::get_singleton()->get_ticks_msec(), " ms"); } }
	if (!i->cerita) { if (i->tunggu && ++i->bingkai == 4) { i->bingkai = 0; bangun(0); } return; } float dt = std::min(float(dd), .25f); i->t += dt; i->bingkai++;
	if (i->tunggu && i->bingkai > 8) { if (i->tunggu_t == 0) { i->jam->set_text("23.17"); i->suara->putar("detik_jam", .5f); } i->tunggu_t += dt; i->tunggu->set_modulate(Color(1, 1, 1, 1 - halus(.9f, 1.9f, i->tunggu_t))); if (i->tunggu_t > 2) { i->tunggu->get_parent()->queue_free(); i->tunggu = nullptr; } }
	if (i->mode != JEDA) {
		if (i->mode == MAIN) { i->cerita->maju(dt); int th = i->cerita->tahap; if ((th >= 2 && th <= 4) || (th >= 10 && th <= 15) || (th >= 30 && th < 60)) { bool baru = i->simpanan != th; i->simpanan = th; if ((i->simpan_t -= dt) < 0 || baru) { i->simpan_t = 5; i->simpan_cerita = i->cerita->simpan(); } } if (i->alat.empty() || i->uji) Engine::get_singleton()->set_time_scale((i->uji ? laju_uji : 1) * i->cerita->lambat); }
		i->pemain->tampil(dt, float(Engine::get_singleton()->get_physics_interpolation_fraction()));
		if (i->mode == MAIN && i->intai && i->intai->ada) intai(dt);
		if (i->mode == JUDUL || i->mode == TAMAT) { float x = -30 + std::sin(i->t * .035f) * 7; i->pemain->badan->tampil(false); i->pemain->kamera->look_at_from_position(V3(x, 1.75f, 1.0f), V3(x + 14, 1.75f, -2.2f + std::sin(i->t * .05f))); intai(dt); i->pemain->kamera->set_fov(50); }
		Camera3D *k = i->pemain->kamera; i->kota->nyala = i->pemain->nyala_senter; if (!i->cerita->di_kos && !i->cerita->di_dalam()) i->kota->maju(dt, k->get_global_position(), -k->get_global_transform().basis.get_column(2), i->mode == JUDUL ? V3(0, -50, 0) : i->pemain->pos(), i->pemain->laju);
	}
	lampu(dt); i->ui->maju(dt);
	if (i->jeda_uji > 0 && --i->jeda_uji <= 0) { i->cerita->foto(gambar()); i->ui->tersembunyi = false; }
	if (i->alat.empty() && i->mode == MAIN && !get_window()->has_focus()) { i->mode = JEDA; i->pilih = 0; menu(); }
	// Alat uji.
	if (i->alat == "kendali") { if (i->kendali2) uji_kendali2(dt); else uji_kendali(dt); }
	if (i->alat == "tangan" && i->bingkai > 30) { // lembar bukti gerak tangan: empat saat untuk tiap aksi
		static const std::vector<std::string> G = { "senter", "hp", "napas", "rokok", "lari", "tekan", "ambil", "ketuk", "buka", "tarik", "kunci", "geser", "dorong", "beri", "tunjuk", "usap", "baca", "elus", "makan", "minum", "lempar", "nyala", "isap", "putar_saklar", "tarik_tuas", "taruh", "sobek", "kejut", "gapai", "macet", "laci", "dobrak", "dorong_berat", "tiup" };
		static const float W4[] = { .2f, .45f, .65f, .85f }; static size_t n = 0; static int f = 0; static float w = 0; static Ref<Image> lembar; static int hal = 0; Pemain &p = *i->pemain; const V3 tuju(-29.4f, 1.35f, -4.55f); const int KL = 480, KT = 270, BR = 8; Tangan &tg = *p.tangan; static size_t akhir = G.size(); static bool awal = true; if (awal) { awal = false; String r = OS::get_singleton()->get_environment("GERAK"); if (!r.is_empty()) { n = r.get_slicec('-', 0).to_int(); akhir = std::min(G.size(), size_t(r.get_slicec('-', 1).to_int())); hal = int(n / BR); } }
		if (lembar.is_null()) { lembar = Image::create(KL * 4, KT * BR, false, Image::FORMAT_RGB8); w = 0; }
		if (w == 0) { p.pindah(V3(tuju.x, 0, tuju.z + .75f), PI); p.pitch = -.12f; p.set_senter(G[n] == "senter"); p.set_hp(false); p.ada_rokok = G[n] == "rokok"; p.tahan_napas = false; p.beraksi = false; i->cerita->jadwal.clear(); if (Tangan::dikenal(G[n])) tg.main(G[n], tuju); f = 0; }
		w += dt; if (G[n] == "hp") p.memotret = w > .3f; if (G[n] == "napas") p.tahan_napas = true; if (G[n] == "lari") p.laju = 4.2f; const float lama = Tangan::dikenal(G[n]) ? Tangan::lama(G[n]) : 1.0f;
		if (f < 4 && w >= lama * W4[f]) { Ref<Image> g = gambar(); g->convert(Image::FORMAT_RGB8); g->resize(KL, KT, Image::INTERPOLATE_BILINEAR); lembar->blit_rect(g, Rect2i(0, 0, KL, KT), Vector2i(f * KL, int(n % BR) * KT)); f++; }
		if (f >= 4 && w > lama + .25f) { UtilityFunctions::print("[tangan] ", int(n), " ", G[n].c_str()); n++; w = 0; if (n % BR == 0 || n == akhir) { lembar->save_png(i->folder + "/tangan" + String::num_int64(hal++) + ".png"); lembar.unref(); } if (n >= akhir) { get_tree()->quit(); i->alat = "selesai"; } } return; }
	if (i->alat == "otak") { for (Pintu &q : i->cerita->b2->k->pintu_) if (!q.teralis) q.kunci = false, q.mau = 1; if (i->t > 4) { get_tree()->quit(uji_otak(*i->cerita) ? 1 : 0); i->alat = "selesai"; } } // pintu dibuka dulu supaya fisika ikut
	if (i->alat == "foto" || i->alat == "ukur") {
		if (OS::get_singleton()->has_environment("STUDIO")) { PackedStringArray q = OS::get_singleton()->get_environment("STUDIO").split(","); Hantu &h = *i->cerita->b2->h; const V3 z(KX, 0, 6.0f); if (i->bingkai == 3) { h.muncul(z, 0, Laku::SKRIP); h.buta = true; h.pergi(z, 0); } if (q.size() > 3 && i->bingkai > 3) i->pemain->paksa(z + V3(q[0].to_float(), q[1].to_float(), q[2].to_float()), z + V3(0, q[3].to_float(), 0), 46); }
		if (i->bingkai == 2 && OS::get_singleton()->has_environment("TANPA")) { String q = OS::get_singleton()->get_environment("TANPA"); if (q.contains("k")) i->env->set_volumetric_fog_enabled(false); if (q.contains("f")) get_viewport()->set_scaling_3d_mode(Viewport::SCALING_3D_MODE_BILINEAR); if (q.contains("g")) i->env->set_glow_enabled(false); if (q.contains("r")) i->env->set_ssr_enabled(false); if (q.contains("a")) { i->env->set_ssao_enabled(false); i->env->set_ssil_enabled(false); } if (q.contains("h")) i->cerita->b2->h->hilang(); }
		const int LAMA = i->alat == "foto" ? 40 : 150; int n = (i->bingkai - 1) / LAMA, s = (i->bingkai - 1) % LAMA; if (n >= int(i->sudut.size())) { if (i->alat == "ukur") { std::sort(i->catat.begin(), i->catat.end()); double j = 0; for (double x : i->catat) j += x; UtilityFunctions::print("[ukur] rata ", i->catat.size() / j, " fps, 1% terburuk ", 1 / i->catat[size_t(i->catat.size() * .99)], " fps, VRAM ", Performance::get_singleton()->get_monitor(Performance::RENDER_VIDEO_MEM_USED) / 1048576.0, " MB"); } get_tree()->quit(); return; }
		if (s == 0 && i->alat == "ukur" && OS::get_singleton()->has_environment("VARIAN")) { // satu titik, tiap giliran satu hal dimatikan (menumpuk)
			if (n == 0) { auto t = i->sudut[0]; i->sudut.assign(10, t); }
			auto semua = [&](const char *jenis, auto f) { TypedArray<Node> q = get_tree()->get_root()->find_children("*", jenis, true, false); for (int e = 0; e < q.size(); e++) f(Object::cast_to<Node>(q[e])); };
			static const char *NAMA[] = { "pemanasan", "pemanasan", "utuh", "benda < .25 tanpa bayangan", "< .45", "< 1", "warga tanpa bayangan", "omni tanpa bayangan", "bulan tanpa bayangan", "warga hilang" }; UtilityFunctions::print("[ukur] giliran ", n, " ", NAMA[n]);
			auto kecil = [&](float batas) { semua("MeshInstance3D", [&](Node *x) { auto *g = Object::cast_to<MeshInstance3D>(x); if (g->get_layer_mask() == LAPIS_KECIL && !Object::cast_to<Skeleton3D>(x->get_parent()) && g->get_aabb().size.length() < batas) g->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); }); };
			if (n == 3) kecil(.25f); if (n == 4) kecil(.45f); if (n == 5) kecil(1); if (n == 6) for (auto &w : i->kota->isi) for (int e = 0; e < w.o->rangka->get_child_count(); e++) if (auto *g = Object::cast_to<GeometryInstance3D>(w.o->rangka->get_child(e))) { if (g->get_cast_shadows_setting() == GeometryInstance3D::SHADOW_CASTING_SETTING_SHADOWS_ONLY) g->set_transparency(1); g->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); } if (n == 7) semua("OmniLight3D", [](Node *x) { Object::cast_to<Light3D>(x)->set_shadow(false); }); if (n == 8) i->bulan->set_shadow(false); if (n == 9) i->kota->lenyap(true);
		}
		auto &x = i->sudut[n]; Pemain &p = *i->pemain; if (s == 0) { RenderingServer::get_singleton()->viewport_set_measure_render_time(get_viewport()->get_viewport_rid(), true); V3 d = x.second - x.first; p.pindah(x.first, std::atan2(d.x, d.z)); if (i->cerita->di_kos) { i->cerita->jadwal.clear(); p.terkunci = false; i->ui->hitam = i->ui->mau_hitam = 0; } p.pitch = std::atan2(x.second.y - 1.56f - p.pos().y, std::hypot(d.x, d.z)); if (OS::get_singleton()->has_environment("SENTER")) p.set_senter(true); if (OS::get_singleton()->has_environment("ROKOK")) { i->cerita->bara = 24; p.merokok = OS::get_singleton()->get_environment("ROKOK") == "2"; } }
		double kini = Time::get_singleton()->get_ticks_usec() / 1e6; if (i->alat == "ukur" && s > 40) { i->catat.push_back(kini - i->terakhir); if (s == LAMA - 1) { double j = 0; for (int q = 0; q < LAMA - 41; q++) j += i->catat[i->catat.size() - 1 - q]; RID vp = get_viewport()->get_viewport_rid(); auto *rs = RenderingServer::get_singleton(); auto *pf = Performance::get_singleton(); UtilityFunctions::print("[ukur] titik ", n, ": ", (LAMA - 41) / j, " fps, gpu ", rs->viewport_get_measured_render_time_gpu(vp), " ms, cpu gambar ", rs->viewport_get_measured_render_time_cpu(vp) + rs->get_frame_setup_time_cpu(), " ms, proses ", pf->get_monitor(Performance::TIME_PROCESS) * 1000, " ms, fisika ", pf->get_monitor(Performance::TIME_PHYSICS_PROCESS) * 1000, " ms, gambar ", pf->get_monitor(Performance::RENDER_TOTAL_DRAW_CALLS_IN_FRAME), ", segitiga ", pf->get_monitor(Performance::RENDER_TOTAL_PRIMITIVES_IN_FRAME)); } } i->terakhir = kini;
		if (i->alat == "foto" && s == LAMA - 1 && OS::get_singleton()->has_environment("LAMPU")) { Camera3D *k = p.kamera; for (Node *q : { (Node *)this }) { TypedArray<Node> t = q->find_children("*", "Light3D", true, false); for (int j = 0; j < t.size(); j++) { Light3D *l = Object::cast_to<Light3D>(t[j]); V3 g = l->get_global_position(); if (!l->is_visible_in_tree() || k->is_position_behind(g)) continue; V2 h = k->unproject_position(g); if (h.x < 0 || h.y < 0 || h.x > 1920 || h.y > 1080) continue; UtilityFunctions::print("[lampu] ", n, " layar ", h, " dunia ", g, " ", l->get_class(), " ", l->get_param(Light3D::PARAM_ENERGY)); } } }
		if (i->alat == "foto" && s == LAMA - 1 && OS::get_singleton()->has_environment("PERIKSA")) UtilityFunctions::print("[foto] ", n, " kamera ", p.kamera->get_global_transform(), " fov ", p.kamera->get_fov(), " hitam ", i->ui->hitam, " putih ", i->ui->putih, " celah ", i->ui->celah, " rusak ", i->ui->rusak, " tahap ", i->cerita->tahap, " hantu ", int(i->cerita->b2->h->laku), " ", i->cerita->b2->h->pos, " ", i->cerita->b2->h->hadap, " takut ", i->cerita->takut, " tegang ", i->cerita->tegang, " tenang ", i->cerita->tenang);
		if (i->alat == "foto" && s == LAMA - 1) gambar()->save_jpg(i->folder + "/" + String::num_int64(n) + ".jpg", .9);
	}
	if (i->alat == "adegan") { // foto berurutan dari satu kejadian
		static float t = 0, ambil = 0; static int n = 0; static const float jeda = getenv("JEDA") ? float(atof(getenv("JEDA"))) : 0; static const int banyak = getenv("BANYAK") ? atoi(getenv("BANYAK")) : 0; t += dt; if (i->bingkai == 100 && i->cerita->bab()) { i->cerita->bot = getenv("BOT") != nullptr; i->ui->hitam = i->ui->mau_hitam = 0; if (i->adegan.rfind("main", 0) != 0) i->cerita->bab()->adegan(i->adegan); t = 0; ambil = 0; } if (i->bingkai == 30) { i->mode = MAIN; if (i->cerita->bab()) {} else if (i->cerita->di_kos) { i->cerita->bot = getenv("BOT") != nullptr; i->cerita->b2->adegan(i->adegan); } else { Cerita &c = *i->cerita; i->ui->hitam = i->ui->mau_hitam = 0; if (i->adegan == "gadis") { c.jadwal.clear(); c.susulan.clear(); c.p.pindah(V3(26, 0, 0), -PI / 2); c.tahap = 4; c.mulai_daftar(); c.daftar->pos = V3(17, 0, .5f); c.daftar->hadap = PI / 2; } if (i->adegan == "judul") { i->ui->tersembunyi = false; i->mode = JUDUL; c.tahap = 0; menu(); } if (i->adegan == "pembuka") { c.bot = true; c.mulai(0); } if (i->adegan == "motor") { c.bot = true; c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.tahap = 1; c.p.pindah(V3(-37.4f, 0, 2), PI); c.bantu_motor(); c.antre.clear(); c.sudah.insert("x"); } if (i->adegan == "gang") { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.p.terkunci = false; c.tahap = 1; c.sudah.insert("asep"); c.p.pindah(V3(-32.8f, 0, 9), 0); } if (i->adegan == "oren" || i->adegan == "oren2" || i->adegan == "oren3") { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.p.terkunci = false; c.tahap = 1; c.p.pindah(V3(-12.4f, 0, -.9f), -2.4f); c.k.kucing.pos = V3(-13.6f, 0, -2.4f); c.bot = true; if (i->adegan == "oren") c.sudah.insert("tempe"); if (i->adegan == "oren3") { c.k.kucing.waspada = 60; c.k.kucing.bahaya = V3(0, 0, 0); c.p.pindah(V3(-13.0f, 0, -3.4f), .5f); c.p.fokus(V3(-12.7f, .5f, -3.1f), V3(-13.6f, .22f, -2.4f), 50, 9, 0); } if (i->adegan != "oren3") for (auto &x : c.titik) if (x.id == "kucing") x.aksi(); } if (i->adegan == "sekilas") { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.p.terkunci = false; c.tahap = 1; c.p.pindah(V3(-10, 0, 0), PI / 2); c.sk_t = .1f; } if (i->adegan.rfind("cukur", 0) == 0) { c.bot = true; cukur_uji(c, i->adegan[5] - '0'); } if (i->adegan == "hening") { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.p.terkunci = false; c.tahap = 1; c.p.pindah(V3(2, 0, -8), PI); c.hening(6); } } t = 0; }
		if (i->cerita->bot && i->cerita->dok && i->cerita->umur > 2.6f && i->adegan.rfind("main", 0) != 0) i->cerita->aksi();
		if (i->bingkai > (i->cerita->bab() ? 100 : 30) && t > ambil) { ambil += jeda > 0 ? jeda : i->cerita->bab() ? .6f : .3f; Pemain &p = *i->pemain; UtilityFunctions::print("[adegan] ", n, " fps ", Engine::get_singleton()->get_frames_per_second(), " gambar ", Performance::get_singleton()->get_monitor(Performance::RENDER_TOTAL_DRAW_CALLS_IN_FRAME), " vram ", int(Performance::get_singleton()->get_monitor(Performance::RENDER_VIDEO_MEM_USED) / 1048576.0), " t ", t, " hantu ", int(i->cerita->b2->h->laku), " jarak ", i->cerita->b2->h->jarak, " pocong ", i->cerita->pocong->ada(), " ", i->cerita->pocong->pos - p.pos(), " gadis ", i->cerita->gadis->ada(), " ", i->cerita->gadis->pos - p.pos(), " hitam ", i->ui->hitam, " tertangkap ", i->cerita->tertangkap); gambar()->save_jpg(i->folder + "/" + String::num_int64(n++).pad_zeros(2) + ".jpg", .85); } if ((banyak ? n >= banyak : t > 9) || (i->adegan == "depan" && false)) { if (banyak || i->adegan != "depan" || t > 48) get_tree()->quit(); }
	}
	if (i->alat == "ui") {
		const int LAMA = OS::get_singleton()->has_environment("LAMA") ? OS::get_singleton()->get_environment("LAMA").to_int() : 55; int n = (i->bingkai - 1) / LAMA, s = (i->bingkai - 1) % LAMA; Cerita &c = *i->cerita; Pemain &p = *i->pemain; Antarmuka &u = *i->ui;
		auto lihat = [&](V3 x, V3 y) { V3 d = y - x; p.pindah(x, std::atan2(d.x, d.z)); p.pitch = std::atan2(y.y - 1.6f, std::hypot(d.x, d.z)); };
		if (s == 0) { u.tersembunyi = false; switch (n) {
			case 0: i->mode = JUDUL; menu(); break;
			case 1: i->mode = MAIN; u.menu("", "", {}, 0); lihat(V3(-34.8f, 0, -3.2f), V3(-34.6f, 1.2f, -6)); u.tujuan("Tanya warga soal Naya\n-  Mang Asep, tukang fotokopi\n-  Bu Danis di Warteg Danis"); u.kabar("SIAKAD", "Naya Larasati: HADIR, 23.17"); break;
			case 2: u.subtitel("Mang Asep", "Rekap absennya masih ngegantung di sini. Nggak ada yang ngambil."); break;
			case 3: u.sembunyi_subtitel(); c.set_buku(true); break; case 4: c.ganti_halaman(1); break;
			case 5: c.set_buku(false); lihat(V3(-12.2f, .1f, -6.4f), i->dunia.titik["dua_piring"]); c.set_hp(true); break;
			case 6: c.foto(gambar()); break; case 7: c.set_hp(false); c.set_buku(true); c.ganti_halaman(1); break;
			case 8: c.set_buku(false); lihat(V3(8.2f, 0, -3.8f), V3(8.9f, 1, -5.2f)); u.sembunyi_subtitel(); u.pilihan({ "Siapa yang bilang begitu?", "Kamu sendirian, Dek?" }, 0); break;
			case 9: u.menu("", "", {}, 0); c.mulai(4); u.hitam = 0; lihat(V3(24, 0, -1), V3(0, 1.4f, .5f)); c.daftar->pos = V3(13, 0, -.6f); c.daftar->hadap = 1.2f; break;
			case 10: lihat(V3(22, 0, -1.4f), V3(8, 1.4f, 0)); c.daftar->pos = V3(17, 0, .2f); c.daftar->hadap = 1.57f; break;
			case 11: c.daftar->hilang(); lihat(V3(55, 0, .4f), V3(-40, 4, 0)); break;
			case 12: i->mode = JEDA; menu(); break; case 13: u.menu("", "", {}, 0); u.hitam = u.mau_hitam = 1; i->mode = MAIN; c.selesai(); break; default: get_tree()->quit(); return; } }
		if (s == LAMA - 1) gambar()->save_jpg(i->folder + "/" + String::num_int64(n) + ".jpg", .9);
	}
	if (i->uji && i->bingkai % 20 == 0 && i->ui->hitam < .05f) { static bool lapor = false; Ref<Image> g = gambar(); g->resize(8, 8, Image::INTERPOLATE_TRILINEAR); float n = 0; for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) n += g->get_pixel(x, y).get_luminance(); bool gelap = n / 64 < .0025f; if (gelap != lapor) { lapor = gelap; Camera3D *k = i->pemain->kamera; UtilityFunctions::print(gelap ? "[uji] LAYAR HITAM" : "[uji] layar kembali", " tahap ", i->cerita->tahap, " kamera ", k->get_global_transform(), " hantu ", int(i->cerita->b2->h->laku), " sembunyi ", i->pemain->sembunyi); } }
	// TUGAS=1: foto hanya diambil di tengah tugas, dua per tugas, dinamai menurut tugasnya; TUGAS=0.4 berarti tiap 0,4 detik, paling banyak sepuluh. Untuk memastikan tangan dan bendanya terlihat.
	if (static const float per_tugas = getenv("TUGAS") ? float(atof(getenv("TUGAS"))) : 0; i->uji && per_tugas > 0) { static std::string id; static int ke = 0, no = 0; static float lama = 0; Tugas *q = i->cerita->tugas.get(); std::string k = q ? q->id : i->pemain->beraksi ? "aksi" : ""; if (k != id) { id = k; ke = 0; lama = 0; no++; } lama += dt; if (!k.empty() && lama > (per_tugas < 1 ? (ke + 1) * per_tugas : k == "aksi" ? .55f : 1.3f + ke * 1.6f) && ke < (per_tugas < 1 ? 10 : k == "aksi" ? 1 : 2)) { ke++; gambar()->save_jpg(i->folder + "/" + String::num_int64(no).pad_zeros(3) + "_" + k.c_str() + String::num_int64(ke) + ".jpg", .85); } if (i->uji->selesai || i->uji->gagal) get_tree()->quit(i->uji->gagal ? 1 : 0); return; }
	if (i->uji) { static float ambil = 0; ambil -= dt; if (ambil < 0 && !i->folder.is_empty()) { static const float rapat = getenv("RAPAT") ? float(atof(getenv("RAPAT"))) : 0; ambil = rapat > 0 ? rapat : i->cerita->tahap >= 10 ? 2.6f : 9; gambar()->save_jpg(i->folder + "/uji" + String::num_int64(i->gambar_uji++).pad_zeros(2) + ".jpg", .85); } if (i->uji->selesai || i->uji->gagal) UtilityFunctions::print("[uji] warga ", int(i->kota->isi.size()), ", interaksi ", int(i->cerita->titik.size()), ", bukti ", int(i->cerita->janggal.size())); if (i->uji->selesai || i->uji->gagal) get_tree()->quit(i->uji->gagal ? 1 : 0); }
}
