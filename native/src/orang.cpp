#include <godot_cpp/classes/surface_tool.hpp>
#include <godot_cpp/classes/array_mesh.hpp>
#include <godot_cpp/classes/skin.hpp>
#include "orang.h"
#include "kit.h"
#include <godot_cpp/classes/animation.hpp>
#include <godot_cpp/classes/animation_library.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <set>

namespace {
std::map<std::string, Ref<AnimationLibrary>> pustaka;
std::map<std::string, Ref<PackedScene>> badan;
std::map<std::string, Ref<Material>> kulit;
const std::set<std::string> WANITA = { "anak_jilbab", "mahasiswi_hoodie", "ibu_gamis", "ibu_kantor", "mbak_a", "mbak_b", "mbak_c", "naya", "bu_danis", "bu_euis", "seruni", "warga_kemeja", "warga_jilbab", "warga_ibu" };

Ref<Texture2D> ada(const String &p) { return ResourceLoader::get_singleton()->exists(p) ? tekstur(p) : Ref<Texture2D>(); }

Ref<Material> kulit_untuk(const std::string &id, const std::string &bagian, Color kain) {
	std::string kunci = id + bagian + (bagian == "badan" ? std::string(kain.to_html().utf8().get_data()) : std::string());
	auto it = kulit.find(kunci); if (it != kulit.end()) return it->second;
	Ref<StandardMaterial3D> m; m.instantiate(); String d = String("res://aset/orang/") + id.c_str() + "/";
	if (bagian == "rambut") {
		m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, ada(d + "rambut.png")); m->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA_SCISSOR); m->set_alpha_scissor_threshold(.38f); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); m->set_roughness(.85f); m->set_specular(.12f);
	} else {
		String b = bagian.c_str(); Ref<Texture2D> w = ada(d + b + ".jpg"); if (w.is_null()) w = ada(d + "badan.jpg");
		m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, w); Ref<Texture2D> n = ada(d + b + "_n.jpg");
		if (n.is_valid()) { m->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); m->set_texture(BaseMaterial3D::TEXTURE_NORMAL, n); }
		m->set_roughness(bagian == "kepala" ? .56f : .82f); m->set_specular(bagian == "kepala" ? .42f : .3f);
		if (bagian == "kepala") { m->set_feature(BaseMaterial3D::FEATURE_SUBSURFACE_SCATTERING, true); m->set_subsurface_scattering_strength(.12f); }
		if (bagian == "badan") m->set_albedo(kain); if (bagian == "kepala") m->set_albedo(Color(.95f, .88f, .81f));
		// Pinggiran tipis supaya sosok terbaca di gelap.
		m->set_feature(BaseMaterial3D::FEATURE_RIM, true); m->set_rim(.18f); m->set_rim_tint(.6f);
	}
	Ref<Material> h = m; kulit[kunci] = h; return h;
}

/** Setelan yang tidak terbawa di dalam GLB: tembus cahaya kulit, kilap, dan rambut dua sisi. */
void atur_bahan(Ref<Mesh> m, const std::string &id) {
	static const std::set<std::string> TERANG = { "naya", "fadhlan", "danis" };
	for (int s = 0; s < m->get_surface_count(); s++) {
		Ref<StandardMaterial3D> b = m->surface_get_material(s); if (b.is_null() || b->has_meta("teratur")) continue; b->set_meta("teratur", true); String n = b->get_name(); bool kepala = n.ends_with("_kepala");
		if (kepala || n.ends_with("_kulit")) { b->set_feature(BaseMaterial3D::FEATURE_SUBSURFACE_SCATTERING, true); b->set_subsurface_scattering_strength(kepala ? .16f : .1f); b->set_flag(BaseMaterial3D::FLAG_SUBSURFACE_MODE_SKIN, true); b->set_specular(.42f); b->set_ao_light_affect(.35f); b->set_albedo(TERANG.count(id) ? Color(.86f, .77f, .68f) : Color(.96f, .91f, .86f)); }
		else if (n.ends_with("_mata")) { b->set_specular(.6f); b->set_ao_light_affect(.5f); }
		else if (n.ends_with("_rambut")) { b->set_specular(.32f); b->set_feature(BaseMaterial3D::FEATURE_RIM, true); b->set_rim(.55f); b->set_rim_tint(.35f); { Color a = b->get_albedo(); b->set_albedo(Color(a.r * 1.35f + .012f, a.g * 1.35f + .012f, a.b * 1.38f + .014f, a.a)); } b->set_ao_light_affect(.6f); b->set_cull_mode(BaseMaterial3D::CULL_DISABLED); b->set_texture_filter(BaseMaterial3D::TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC); }
		else if (n.ends_with("_bulu")) { b->set_specular(.1f); b->set_render_priority(1); }
		else { b->set_specular(.28f); b->set_ao_light_affect(.4f); }
	}
}
/** Sudut siku tambahan (derajat, kiri lalu kanan) supaya telapak bertumpu di paha saat duduk. */
const std::map<std::string, std::pair<float, float>> SIKU = { { "ario", { 13, 29 } }, { "zharif", { 10, 26 } }, { "fadhlan", { 13, 27 } }, { "alifio", { 9, 24 } }, { "alfan", { 10, 25 } }, { "naya", { 18, 14 } }, { "mas_jono", { 6, 21 } }, { "bu_danis", { 13, 11 } }, { "pak_udin", { 6, 21 } }, { "danis", { 7, 24 } } };

/** Menyalin klip ke rangka `awalan`, tanpa perpindahan akar. */
Ref<Animation> salin(const std::string &awalan, const std::string &klip, Skeleton3D *r) {
	Ref<PackedScene> p = ResourceLoader::get_singleton()->load(String("res://aset/gerak/") + klip.c_str() + ".fbx");
	if (p.is_null()) { UtilityFunctions::push_error(String("gerak tidak ada: ") + klip.c_str()); return Ref<Animation>(); }
	Node *n = p->instantiate(); Ref<Animation> asal;
	for (int i = 0; i < n->get_child_count(); i++) if (AnimationPlayer *a = Object::cast_to<AnimationPlayer>(n->get_child(i))) asal = a->get_animation(a->get_animation_list()[0]);
	Ref<Animation> h; h.instantiate(); h->set_length(asal->get_length()); h->set_loop_mode(Animation::LOOP_LINEAR);
	for (int i = 0; i < asal->get_track_count(); i++) {
		String jalur = String(asal->track_get_path(i)); if (!jalur.begins_with("Skeleton3D:")) continue;
		String tulang = jalur.substr(11); if (tulang.contains("Nub") || tulang.contains("Footsteps")) continue;
		int jenis = asal->track_get_type(i); String baru = String(awalan.c_str()) + tulang.substr(5); int b = r->find_bone(baru); if (b < 0) continue;
		if (!(jenis == Animation::TYPE_ROTATION_3D || (jenis == Animation::TYPE_POSITION_3D && b == 0))) continue;
		static const char *WAJAH[] = { "Mouth", "Lip", "Caninus", "Masseter", "Cheek", "Eyebrow", "Tongue", "Nose" }; bool wajah = false; for (const char *w : WAJAH) wajah |= tulang.contains(w); if (wajah) continue;
		asal->copy_track(i, h); int k = h->get_track_count() - 1; h->track_set_path(k, String("Skeleton3D:") + baru);
		if (jenis == Animation::TYPE_POSITION_3D) {
			int m = h->track_get_key_count(k); V3 a = h->track_get_key_value(k, 0), z = h->track_get_key_value(k, m - 1); float t0 = h->track_get_key_time(k, 0), t1 = h->track_get_key_time(k, m - 1);
			for (int j = 0; j < m; j++) { V3 v = h->track_get_key_value(k, j); float t = t1 > t0 ? (h->track_get_key_time(k, j) - t0) / (t1 - t0) : 0; V3 geser = a.lerp(z, t); h->track_set_key_value(k, j, V3(v.x - geser.x, v.y, v.z - geser.z)); }
		}
	}
	memdelete(n); return h;
}
} // namespace

static void lepas_ringkas();
static std::map<std::pair<const void *, int>, Ref<Material>> bahan_ragam;
void lepas_orang() { lepas_ringkas(); pustaka.clear(); badan.clear(); kulit.clear(); }

Orang::Orang(Node3D *induk, const std::string &i, float skala, Color kain) : id(i) {
	static const std::map<std::string, const char *> GANTI = { { "ario", "gondrong" }, { "zharif", "jaket_merah" }, { "fadhlan", "kemeja_biru" }, { "alifio", "keriting" }, { "alfan", "kaus_garis" }, { "naya", "mahasiswi_hoodie" }, { "mas_jono", "bapak_c" }, { "bu_danis", "ibu_gamis" }, { "pak_udin", "hansip" }, { "danis", "bocah" }, { "seruni", "mbak_b" }, { "dika", "bocah" }, { "asep", "gondrong" }, { "konter", "jaket_biru" }, { "bu_euis", "ibu_gamis" }, { "warga_jaket", "jaket_merah" }, { "warga_kaus", "kaus_cokelat" }, { "warga_koko", "bapak_peci" }, { "warga_kemeja", "mbak_a" }, { "warga_jilbab", "anak_jilbab" }, { "warga_ibu", "ibu_gamis" }, { "warga_ojol", "jaket_biru" }, { "warga_bapak", "bapak_a" }, { "warga_parkir", "mang_topi" } }; // dipakai hanya bila model buatan sendiri belum ada
	auto *rl = ResourceLoader::get_singleton(); String jalur = String("res://aset/orang/") + id.c_str() + "/model.glb"; buatan = rl->exists(jalur); if (buatan && badan[id].is_null()) { badan[id] = rl->load(jalur); buatan = badan[id].is_valid(); } if (!buatan) { auto g = GANTI.find(id); if (g != GANTI.end()) id = g->second; jalur = String("res://aset/orang/") + id.c_str() + "/model.fbx"; } perempuan = WANITA.count(id);
	Ref<PackedScene> &p = badan[id]; if (p.is_null()) p = rl->load(jalur);
	akar = memnew(Node3D); induk->add_child(akar); Node3D *isi = Object::cast_to<Node3D>(p->instantiate()); isi->set_scale(V3(skala, skala, skala)); akar->add_child(isi);
	{ TypedArray<Node> q = isi->find_children("*", "Skeleton3D", true, false); if (q.size()) rangka = Object::cast_to<Skeleton3D>(q[0]); q = isi->find_children("*", "AnimationPlayer", true, false); if (q.size()) pemutar = Object::cast_to<AnimationPlayer>(q[0]); if (rangka->get_name() != StringName("Skeleton3D")) rangka->set_name("Skeleton3D"); if (!pemutar) { pemutar = memnew(AnimationPlayer); rangka->get_parent()->add_child(pemutar); } pemutar->set_root_node(pemutar->get_path_to(rangka->get_parent())); }
	String b0 = rangka->get_bone_name(0); awalan = b0.utf8().get_data(); kepala = rangka->find_bone(b0 + " Head"); leher = rangka->find_bone(b0 + " Neck");
	rangka->set_motion_scale(rangka->get_bone_global_rest(0).origin.y / .9018f);
	for (int k = 0; k < rangka->get_child_count(); k++) if (auto *m = Object::cast_to<MeshInstance3D>(rangka->get_child(k))) {
		wajah.push_back(m); if (buatan) { atur_bahan(m->get_mesh(), id); m->set_custom_aabb(AABB(V3(-1.1f, -.3f, -1.1f), V3(2.2f, 2.5f, 2.2f))); continue; }
		Ref<Mesh> mm = m->get_mesh(); for (int s = 0; s < mm->get_surface_count(); s++) { String n = mm->surface_get_material(s)->get_name().to_lower(); m->set_surface_override_material(s, kulit_untuk(id, n.contains("opacity") ? "rambut" : n.contains("head") ? "kepala" : n.contains("body") ? "badan" : "alat", kain)); }
		m->set_custom_aabb(AABB(V3(-.9f, -.3f, -.9f), V3(1.8f, 2.4f, 1.8f)));
	}
	Ref<AnimationLibrary> &l = pustaka[awalan]; if (l.is_null()) l.instantiate();
	pemutar->add_animation_library("g", l); pemutar->set_callback_mode_process(AnimationMixer::ANIMATION_CALLBACK_MODE_PROCESS_MANUAL);
}
/** Warga yang modelnya sama dibuat berbeda: warna baju, celana, kulit, dan sedikit uban. */
void Orang::ragam(int benih) {
	if (!buatan) return; auto &simpan = bahan_ragam; Acak g{ uint32_t(benih * 7919 + 13) };
	static const Color BAJU[] = { Color(1, 1, 1), Color(.62f, .74f, 1), Color(1, .66f, .55f), Color(.70f, .95f, .72f), Color(.46f, .46f, .50f), Color(1, .88f, .58f), Color(.86f, .60f, .74f), Color(.55f, .82f, .86f) }, CELANA[] = { Color(1, 1, 1), Color(.55f, .55f, .58f), Color(1, .84f, .62f), Color(.72f, .80f, .70f) }, KULIT[] = { Color(1, 1, 1), Color(.86f, .80f, .75f), Color(.93f, .89f, .85f), Color(1.05f, 1.02f, .99f) };
	int b = g.i(8), c = g.i(4), k = g.i(4), l = g.i(8), u = g.i(5);
	for (MeshInstance3D *m : wajah) for (int s = 0; s < m->get_mesh()->get_surface_count(); s++) {
		Ref<StandardMaterial3D> a = m->get_mesh()->surface_get_material(s); if (a.is_null()) continue; String n = a->get_name(); if (n.ends_with("_mata") || n.ends_with("_bulu") || n.ends_with("_benda") || n.ends_with("_peci")) continue;
		bool kulit_ = n.ends_with("_kepala") || n.ends_with("_kulit"), bawah = n.ends_with("_celana") || n.ends_with("_sarung") || n.ends_with("_rok"), rambut = n.ends_with("_rambut"), dalam = n.ends_with("_kaus") && id != "warga_kaus"; int v = kulit_ ? 100 + k : bawah ? 200 + c : rambut ? 300 + (u == 0) : dalam ? 400 + l : 500 + b; Color w = kulit_ ? KULIT[k] : bawah ? CELANA[c] : rambut ? (u == 0 ? Color(3.2f, 3.1f, 3.0f) : Color(1, 1, 1)) : BAJU[dalam ? l : b]; if (w == Color(1, 1, 1)) continue;
		Ref<Material> &r = simpan[{ a.ptr(), v }]; if (r.is_null()) { Ref<StandardMaterial3D> q = a->duplicate(); Color d = q->get_albedo(); q->set_albedo(Color(std::min(1.f, d.r * w.r), std::min(1.f, d.g * w.g), std::min(1.f, d.b * w.b), d.a)); r = q; } m->set_surface_override_material(s, r);
	}
}
void Orang::gerak(const std::string &k, float laju, float lebur, float fase) {
	pemutar->set_speed_scale(laju); if (k == klip) return;
	Ref<AnimationLibrary> l = pustaka[awalan]; if (!l->has_animation(k.c_str())) { Ref<Animation> a = salin(awalan, k, rangka); if (a.is_null()) return; l->add_animation(k.c_str(), a); }
	pemutar->play(String("g/") + k.c_str(), klip.empty() ? 0 : lebur); if (fase >= 0) pemutar->seek(fase * pemutar->get_current_animation_length(), true); klip = k;
}
void Orang::maju(float dt) {
	pemutar->advance(dt * laju_klip); umur += dt;
	if (buatan) { duduk = dekati(duduk, klip.find("sit_chair") != std::string::npos ? 1.f : 0.f, 6, dt); auto k = SIKU.find(id); if (duduk > .01f && k != SIKU.end()) { lipat("L Forearm", V3(-k->second.first * duduk * PI / 180, 0, 0)); lipat("R Forearm", V3(-k->second.second * duduk * PI / 180, 0, 0)); } }
	if (!wajah.empty()) { // kedip, mulut bicara, dan raut; model Rocketbox tidak punya
		t_bicara = std::max(0.f, t_bicara - dt); float mb = t_bicara > .12f ? jepit(.2f + .26f * std::sin(umur * 17) * std::sin(umur * 6.3f) + .14f * std::sin(umur * 29)) : 0; mulut = dekati(mulut, mb, 16, dt); if ((t_kedip -= dt) < -.16f) t_kedip = 2.2f + std::fmod(umur * 7.31f, 3.1f); float kd = t_kedip < 0 ? std::sin(jepit(-t_kedip / .16f) * PI) : 0;
		for (auto &x : mau_raut) kini_raut[x.first] = dekati(kini_raut[x.first], x.second, 3, dt); for (auto &x : kini_raut) if (x.first != "kedip" && x.first != "mulut") bentuk(x.first, x.second); bentuk("mulut", std::max(mulut, kini_raut.count("mulut") ? kini_raut["mulut"] : 0.f)); bentuk("kedip", std::max(kd, kini_raut.count("kedip") ? kini_raut["kedip"] : 0.f)); }
	if (kini < .004f && mau <= 0) return;
	kini = dekati(kini, mau, 3.5f, dt);
	Transform3D g = rangka->get_global_transform(), h = rangka->get_bone_global_pose(kepala); V3 d = g.xform_inv(sasaran) - h.origin;
	float y = jepit(std::atan2(d.x, d.z), -1.15f, 1.15f), x = jepit(std::atan2(-(d.y - .12f), std::hypot(d.x, d.z)), -.5f, .5f); yaw = dekati(yaw, y, 5, dt); pitch = dekati(pitch, x, 5, dt);
	for (int b : { leher, kepala }) { Basis r = Basis(V3(0, 1, 0), yaw * kini * .5f) * Basis(V3(1, 0, 0), pitch * kini * .5f); Transform3D gb = rangka->get_bone_global_pose(b), gp = rangka->get_bone_global_pose(rangka->get_bone_parent(b)); rangka->set_bone_pose_rotation(b, (gp.basis.inverse() * r * gb.basis).get_rotation_quaternion()); }
}
V3 Orang::tulang(const std::string &n) const { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b < 0) return rangka->get_global_position() + V3(0, 1, 0); return rangka->get_global_transform().xform(rangka->get_bone_global_pose(b).origin); }
Basis Orang::putaran(const std::string &n) const { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b < 0) return Basis(); return (rangka->get_global_transform().basis * rangka->get_bone_global_pose(b).basis * rangka->get_bone_global_rest(b).basis.inverse()).orthonormalized(); }
void Orang::lipat(const std::string &n, V3 s) { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b < 0) return; if (n.find("Jaw") != std::string::npos) rangka->set_bone_pose_rotation(b, rangka->get_bone_rest(b).basis.get_rotation_quaternion()); /* klip tidak menggerakkan rahang, tanpa ini putarannya menumpuk */ Transform3D gb = rangka->get_bone_global_pose(b), gp = rangka->get_bone_global_pose(rangka->get_bone_parent(b)); rangka->set_bone_pose_rotation(b, (gp.basis.inverse() * Basis::from_euler(s) * gb.basis).get_rotation_quaternion()); }
void Orang::panjang(const std::string &n, float k) { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b >= 0) rangka->set_bone_pose_position(b, rangka->get_bone_rest(b).origin * k); }
void Orang::warnai(const Ref<Material> &b, const Ref<Material> &k, const Ref<Material> &r) { for (int i = 0; i < rangka->get_child_count(); i++) if (auto *m = Object::cast_to<MeshInstance3D>(rangka->get_child(i))) { Ref<Mesh> mm = m->get_mesh(); for (int s = 0; s < mm->get_surface_count(); s++) { String n = mm->surface_get_material(s)->get_name().to_lower(); m->set_surface_override_material(s, n.contains("opacity") ? r : n.contains("head") ? k : b); } } }
void Orang::pegang(Node3D *b, bool kanan, Transform3D t) { BoneAttachment3D *a = memnew(BoneAttachment3D); rangka->add_child(a); a->set_bone_name(String(awalan.c_str()) + (kanan ? " R Hand" : " L Hand")); a->add_child(b); b->set_transform(t); benda.push_back(a); }
void Orang::demam(bool ya) {
	String d = String("res://aset/orang/") + id.c_str() + "/demam_"; if (!buatan || !ResourceLoader::get_singleton()->exists(d + "kepala.jpg")) return;
	for (auto *m : wajah) { Ref<Mesh> mm = m->get_mesh(); for (int s = 0; s < mm->get_surface_count(); s++) { Ref<StandardMaterial3D> b = mm->surface_get_material(s); if (b.is_null()) continue; String n = b->get_name(); bool k = n.ends_with("_kepala"); if (!k && !n.ends_with("_mata")) continue; if (!ya) { m->set_surface_override_material(s, Ref<Material>()); continue; }
		Ref<StandardMaterial3D> q = b->duplicate(); q->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur(d + (k ? "kepala.jpg" : "mata.jpg"))); if (k) { q->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur(d + "kepala_normal.png")); Ref<Texture2D> o = tekstur(d + "kepala_orm.jpg"); for (auto t : { BaseMaterial3D::TEXTURE_AMBIENT_OCCLUSION, BaseMaterial3D::TEXTURE_ROUGHNESS, BaseMaterial3D::TEXTURE_METALLIC }) if (b->get_texture(t).is_valid()) q->set_texture(t, o); } m->set_surface_override_material(s, q); } }
}
/** Badan satu permukaan dengan seperenam segitiga, hanya untuk bayangan; rambut dan bola mata dilewati. */
static std::map<const void *, Ref<Mesh>> bayang_ringkas;
static void lepas_ringkas() { bayang_ringkas.clear(); bahan_ragam.clear(); }
static Ref<Mesh> ringkaskan(const Ref<Mesh> &m) {
	Ref<Mesh> &h = bayang_ringkas[m.ptr()]; if (h.is_valid()) return h;
	PackedVector3Array v; PackedInt32Array tulang, urut; PackedFloat32Array bobot; int per = 0;
	for (int s = 0; s < m->get_surface_count(); s++) {
		Ref<Material> b = m->surface_get_material(s); String n = b.is_valid() ? b->get_name() : String(); if (n.ends_with("_rambut") || n.ends_with("_bulu") || n.ends_with("_mata")) continue;
		Array a = m->surface_get_arrays(s); if (a.size() < Mesh::ARRAY_MAX) continue; PackedVector3Array v1 = a[Mesh::ARRAY_VERTEX]; PackedInt32Array t1 = a[Mesh::ARRAY_BONES], u1 = a[Mesh::ARRAY_INDEX]; PackedFloat32Array b1 = a[Mesh::ARRAY_WEIGHTS]; if (v1.is_empty() || u1.is_empty() || t1.size() < v1.size() * 4) continue;
		int p1 = int(t1.size() / v1.size()); if (!per) per = p1; if (p1 != per) continue; int awal = int(v.size()); v.append_array(v1); tulang.append_array(t1); bobot.append_array(b1); for (int i = 0; i < u1.size(); i++) urut.push_back(u1[i] + awal);
	}
	Ref<ArrayMesh> r; r.instantiate(); if (v.is_empty()) { h = r; return h; }
	Array a; a.resize(Mesh::ARRAY_MAX); a[Mesh::ARRAY_VERTEX] = v; a[Mesh::ARRAY_BONES] = tulang; a[Mesh::ARRAY_WEIGHTS] = bobot; a[Mesh::ARRAY_INDEX] = urut;
	{ Ref<SurfaceTool> st; st.instantiate(); if (per == 8) st->set_skin_weight_count(SurfaceTool::SKIN_8_WEIGHTS); st->create_from_arrays(a); PackedInt32Array u = st->generate_lod(.03f, int(urut.size() / 6)); if (u.size() > 300) a[Mesh::ARRAY_INDEX] = u; }
	r->add_surface_from_arrays(Mesh::PRIMITIVE_TRIANGLES, a, TypedArray<Array>(), Dictionary(), per == 8 ? Mesh::ARRAY_FLAG_USE_8_BONE_WEIGHTS : 0); Ref<StandardMaterial3D> b; b.instantiate(); b->set_name("bayang"); b->set_cull_mode(BaseMaterial3D::CULL_DISABLED); r->surface_set_material(0, b); h = r; return h;
}
void Orang::bayangan(int rupa) {
	if (!buatan && rupa == 1) rupa = 2; if (rupa == berbayang) return; berbayang = rupa;
	if (rupa == 1 && ringkas.empty()) for (auto *m : wajah) { Ref<Mesh> r = ringkaskan(m->get_mesh()); if (!r->get_surface_count()) continue; MeshInstance3D *x = memnew(MeshInstance3D); x->set_mesh(r); x->set_skin(m->get_skin()); x->set_custom_aabb(m->get_custom_aabb()); x->set_layer_mask(m->get_layer_mask()); x->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_SHADOWS_ONLY); rangka->add_child(x); x->set_transform(m->get_transform()); x->set_skeleton_path(NodePath("..")); ringkas.push_back(x); }
	for (auto *m : wajah) m->set_cast_shadows_setting(rupa == 2 ? GeometryInstance3D::SHADOW_CASTING_SETTING_ON : GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); for (auto *x : ringkas) x->set_visible(rupa == 1);
}
void Orang::lepas() { for (Node *n : benda) n->queue_free(); benda.clear(); }

Node3D *benda_hp(bool menyala) {
	Node3D *n = memnew(Node3D); Kit k(n); k.kotak("plastik", W(0x101114), -.036f, .036f, -.075f, .075f, -.004f, .004f, .003f);
	k.kotak(menyala ? "lampu" : "kaca_gelap", menyala ? Color(.55f, .75f, 1, .13f) : W(0x050608), -.032f, .032f, -.068f, .068f, .0041f, .0046f, 0); k.jadi(false); return n;
}
Node3D *benda_gelas(Color isi) { Node3D *n = memnew(Node3D); Kit k(n); k.silinder("makanan", isi, V3(0, -.05f, 0), V3(0, .04f, 0), .029f, .034f, 12); k.silinder("kaca", W(0xffffff), V3(0, -.055f, 0), V3(0, .065f, 0), .032f, .039f, 12); k.jadi(false); return n; }

void Orang::bentuk(const std::string &n, float v) { for (auto *m : wajah) { int i = m->find_blend_shape_by_name(n.c_str()); if (i >= 0) m->set_blend_shape_value(i, v); } }
void Orang::raut(const std::string &n, float v) { mau_raut[n] = v; }
