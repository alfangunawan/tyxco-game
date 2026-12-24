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
const std::set<std::string> WANITA = { "anak_jilbab", "mahasiswi_hoodie", "ibu_gamis", "ibu_kantor", "mbak_a", "mbak_b", "mbak_c" };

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

void lepas_orang() { pustaka.clear(); badan.clear(); kulit.clear(); }

Orang::Orang(Node3D *induk, const std::string &i, float skala, Color kain) : id(i) {
	perempuan = WANITA.count(id);
	Ref<PackedScene> &p = badan[id]; if (p.is_null()) p = ResourceLoader::get_singleton()->load(String("res://aset/orang/") + id.c_str() + "/model.fbx");
	akar = memnew(Node3D); induk->add_child(akar); Node3D *isi = Object::cast_to<Node3D>(p->instantiate()); isi->set_scale(V3(skala, skala, skala)); akar->add_child(isi);
	for (int k = 0; k < isi->get_child_count(); k++) { Node *n = isi->get_child(k); if (auto *s = Object::cast_to<Skeleton3D>(n)) rangka = s; if (auto *a = Object::cast_to<AnimationPlayer>(n)) pemutar = a; }
	String b0 = rangka->get_bone_name(0); awalan = b0.utf8().get_data(); kepala = rangka->find_bone(b0 + " Head"); leher = rangka->find_bone(b0 + " Neck");
	rangka->set_motion_scale(rangka->get_bone_global_rest(0).origin.y / .9018f);
	for (int k = 0; k < rangka->get_child_count(); k++) if (auto *m = Object::cast_to<MeshInstance3D>(rangka->get_child(k))) {
		Ref<Mesh> mm = m->get_mesh(); for (int s = 0; s < mm->get_surface_count(); s++) { String n = mm->surface_get_material(s)->get_name().to_lower(); m->set_surface_override_material(s, kulit_untuk(id, n.contains("opacity") ? "rambut" : n.contains("head") ? "kepala" : n.contains("body") ? "badan" : "alat", kain)); }
		m->set_custom_aabb(AABB(V3(-.9f, -.3f, -.9f), V3(1.8f, 2.4f, 1.8f)));
	}
	Ref<AnimationLibrary> &l = pustaka[awalan]; if (l.is_null()) l.instantiate();
	pemutar->add_animation_library("g", l); pemutar->set_callback_mode_process(AnimationMixer::ANIMATION_CALLBACK_MODE_PROCESS_MANUAL);
}
void Orang::gerak(const std::string &k, float laju, float lebur, float fase) {
	pemutar->set_speed_scale(laju); if (k == klip) return;
	Ref<AnimationLibrary> l = pustaka[awalan]; if (!l->has_animation(k.c_str())) { Ref<Animation> a = salin(awalan, k, rangka); if (a.is_null()) return; l->add_animation(k.c_str(), a); }
	pemutar->play(String("g/") + k.c_str(), klip.empty() ? 0 : lebur); if (fase >= 0) pemutar->seek(fase * pemutar->get_current_animation_length(), true); klip = k;
}
void Orang::maju(float dt) {
	pemutar->advance(dt * laju_klip); if (kini < .004f && mau <= 0) return;
	kini = dekati(kini, mau, 3.5f, dt);
	Transform3D g = rangka->get_global_transform(), h = rangka->get_bone_global_pose(kepala); V3 d = g.xform_inv(sasaran) - h.origin;
	float y = jepit(std::atan2(d.x, d.z), -1.15f, 1.15f), x = jepit(std::atan2(-(d.y - .12f), std::hypot(d.x, d.z)), -.5f, .5f); yaw = dekati(yaw, y, 5, dt); pitch = dekati(pitch, x, 5, dt);
	for (int b : { leher, kepala }) { Basis r = Basis(V3(0, 1, 0), yaw * kini * .5f) * Basis(V3(1, 0, 0), pitch * kini * .5f); Transform3D gb = rangka->get_bone_global_pose(b), gp = rangka->get_bone_global_pose(rangka->get_bone_parent(b)); rangka->set_bone_pose_rotation(b, (gp.basis.inverse() * r * gb.basis).get_rotation_quaternion()); }
}
V3 Orang::tulang(const std::string &n) const { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); return rangka->get_global_transform().xform(rangka->get_bone_global_pose(b).origin); }
Basis Orang::putaran(const std::string &n) const { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b < 0) return Basis(); return (rangka->get_global_transform().basis * rangka->get_bone_global_pose(b).basis * rangka->get_bone_global_rest(b).basis.inverse()).orthonormalized(); }
void Orang::lipat(const std::string &n, V3 s) { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b < 0) return; if (n.find("Jaw") != std::string::npos) rangka->set_bone_pose_rotation(b, rangka->get_bone_rest(b).basis.get_rotation_quaternion()); /* klip tidak menggerakkan rahang, tanpa ini putarannya menumpuk */ Transform3D gb = rangka->get_bone_global_pose(b), gp = rangka->get_bone_global_pose(rangka->get_bone_parent(b)); rangka->set_bone_pose_rotation(b, (gp.basis.inverse() * Basis::from_euler(s) * gb.basis).get_rotation_quaternion()); }
void Orang::panjang(const std::string &n, float k) { int b = rangka->find_bone(String(awalan.c_str()) + " " + n.c_str()); if (b >= 0) rangka->set_bone_pose_position(b, rangka->get_bone_rest(b).origin * k); }
void Orang::warnai(const Ref<Material> &b, const Ref<Material> &k, const Ref<Material> &r) { for (int i = 0; i < rangka->get_child_count(); i++) if (auto *m = Object::cast_to<MeshInstance3D>(rangka->get_child(i))) { Ref<Mesh> mm = m->get_mesh(); for (int s = 0; s < mm->get_surface_count(); s++) { String n = mm->surface_get_material(s)->get_name().to_lower(); m->set_surface_override_material(s, n.contains("opacity") ? r : n.contains("head") ? k : b); } } }
void Orang::pegang(Node3D *b, bool kanan, Transform3D t) { BoneAttachment3D *a = memnew(BoneAttachment3D); rangka->add_child(a); a->set_bone_name(String(awalan.c_str()) + (kanan ? " R Hand" : " L Hand")); a->add_child(b); b->set_transform(t); benda.push_back(a); }
void Orang::lepas() { for (Node *n : benda) n->queue_free(); benda.clear(); }

Node3D *benda_hp(bool menyala) {
	Node3D *n = memnew(Node3D); Kit k(n); k.kotak("plastik", W(0x101114), -.036f, .036f, -.075f, .075f, -.004f, .004f, .003f);
	k.kotak(menyala ? "lampu" : "kaca_gelap", menyala ? Color(.55f, .75f, 1, .13f) : W(0x050608), -.032f, .032f, -.068f, .068f, .0041f, .0046f, 0); k.jadi(false); return n;
}
Node3D *benda_gelas(Color isi) { Node3D *n = memnew(Node3D); Kit k(n); k.silinder("makanan", isi, V3(0, -.05f, 0), V3(0, .04f, 0), .029f, .034f, 12); k.silinder("kaca", W(0xffffff), V3(0, -.055f, 0), V3(0, .065f, 0), .032f, .039f, 12); k.jadi(false); return n; }
