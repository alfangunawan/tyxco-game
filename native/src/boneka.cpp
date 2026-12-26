#include "boneka.h"
#include <godot_cpp/classes/orm_material3d.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include "kit.h"
#include <godot_cpp/classes/animation.hpp>
#include <godot_cpp/classes/capsule_mesh.hpp>

static std::map<std::string, Ref<Material>> &simpanan_bahan() { static std::map<std::string, Ref<Material>> m; return m; }
/** Bahan si pengejar menurut nama bahan di GLB (G_badan, G_kulit, ...). Teksturnya dipakai bersama. */
static Ref<Material> bahan_alpa(const String &n) {
	auto &sisa = simpanan_bahan(); std::string k = n.utf8().get_data(); auto it = sisa.find(k); if (it != sisa.end()) return it->second; auto *rl = ResourceLoader::get_singleton(); auto tek = [&](const char *a) { String p = String("res://aset/monster/alpa_") + n + a + ".png"; return rl->exists(p) ? Ref<Texture2D>(rl->load(p)) : Ref<Texture2D>(); }; Ref<Material> h;
	if (n == String("rambut") || n == String("kabel")) { String p = String("res://shader/alpa_") + n + ".gdshader"; if (rl->exists(p)) { Ref<ShaderMaterial> m; m.instantiate(); m->set_shader(rl->load(p)); if (n == String("rambut")) m->set_shader_parameter("helai", rl->load("res://aset/monster/alpa_helai.png")); h = m; } }
	else if (Ref<Texture2D> w = tek("_warna"); w.is_valid()) { Ref<ORMMaterial3D> m; m.instantiate(); m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, w); m->set_texture(BaseMaterial3D::TEXTURE_ORM, tek("_orm")); m->set_metallic(1); m->set_roughness(1); m->set_feature(BaseMaterial3D::FEATURE_AMBIENT_OCCLUSION, true); if (n != String("mata")) { m->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); m->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tek("_normal")); }
		if (n == String("badan") || n == String("kulit")) { m->set_feature(BaseMaterial3D::FEATURE_SUBSURFACE_SCATTERING, true); m->set_subsurface_scattering_strength(n == String("badan") ? .18f : .22f); m->set_flag(BaseMaterial3D::FLAG_SUBSURFACE_MODE_SKIN, true); m->set_specular(.26f); } if (n == String("kain")) { m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); m->set_albedo(Color(.1f, .1f, .1f).linear_to_srgb()); } if (n == String("mata")) { m->set_feature(BaseMaterial3D::FEATURE_CLEARCOAT, true); m->set_clearcoat(1); m->set_clearcoat_roughness(.04f); m->set_albedo(Color(.62f, .6f, .56f)); } h = m; }
	sisa[k] = h; return h;
}
/** Bahan si pemanggil: shader kertas sobek (atau daging) dengan tekstur bawaan GLB-nya. */
static Ref<Material> bahan_daftar(const Ref<Material> &x) {
	auto &sisa = simpanan_bahan(); std::string k = String(x->get_name()).utf8().get_data(); auto it = sisa.find(k); if (it != sisa.end()) return it->second; Ref<BaseMaterial3D> a = x; if (a.is_null()) return Ref<Material>();
	const bool kertas = k == "daftar_kertas"; String p = kertas ? "res://shader/daftar_kertas.gdshader" : "res://shader/daftar_bagian.gdshader"; auto *rl = ResourceLoader::get_singleton(); if (!rl->exists(p)) return Ref<Material>(); Ref<ShaderMaterial> m; m.instantiate(); m->set_shader(rl->load(p)); const char *n[2][3] = { { "warna", "peta_normal", "orm" }, { "lembar", "lembar_normal", "lembar_orm" } };
	Ref<Texture2D> orm = a->get_texture(BaseMaterial3D::TEXTURE_ROUGHNESS); if (orm.is_null()) orm = a->get_texture(BaseMaterial3D::TEXTURE_ORM); m->set_shader_parameter(n[kertas][0], a->get_texture(BaseMaterial3D::TEXTURE_ALBEDO)); m->set_shader_parameter(n[kertas][1], a->get_texture(BaseMaterial3D::TEXTURE_NORMAL)); m->set_shader_parameter(n[kertas][2], orm); if (k == "daftar_mulut") m->set_shader_parameter("daging", 1.f); sisa[k] = m; return m;
}
void lepas_boneka() { simpanan_bahan().clear(); }

Boneka::Boneka(Node3D *n, const std::string &j, float s) {
	akar = memnew(Node3D); n->add_child(akar); String p = String("res://aset/") + String(j.c_str()) + ".glb"; auto *rl = ResourceLoader::get_singleton();
	if (rl->exists(p)) { Ref<PackedScene> q = rl->load(p); if (q.is_valid()) { isi = Object::cast_to<Node3D>(q->instantiate()); ada_ = isi != nullptr; } }
	if (!isi) { isi = memnew(Node3D); MeshInstance3D *m = memnew(MeshInstance3D); Ref<CapsuleMesh> c; c.instantiate(); c->set_radius(.24f); c->set_height(1.8f); m->set_mesh(c); m->set_position(V3(0, .9f, 0)); isi->add_child(m); }
	akar->add_child(isi); isi->set_scale(isi->get_scale() * s); TypedArray<Node> a = isi->find_children("*", "Skeleton3D", true, false); if (a.size()) rangka = Object::cast_to<Skeleton3D>(a[0]); a = isi->find_children("*", "AnimationPlayer", true, false); if (a.size()) pemutar = Object::cast_to<AnimationPlayer>(a[0]);
	tiap_mesh(isi, [this](MeshInstance3D *m) { mesh.push_back(m); Ref<Mesh> g = m->get_mesh(); for (int i = 0; g.is_valid() && i < g->get_surface_count(); i++) { Ref<Material> x = g->surface_get_material(i); if (x.is_valid() && x->get_name().begins_with("G_")) { Ref<Material> y = bahan_alpa(x->get_name().substr(2)); if (y.is_valid()) m->set_surface_override_material(i, y); } else if (x.is_valid() && x->get_name().begins_with("daftar_")) { Ref<Material> y = bahan_daftar(x); if (y.is_valid()) m->set_surface_override_material(i, y); } } }); if (pemutar) { pemutar->set_callback_mode_process(AnimationMixer::ANIMATION_CALLBACK_MODE_PROCESS_MANUAL); for (const String &k : pemutar->get_animation_list()) { std::string x = k.utf8().get_data(), y = x; size_t g = y.find_last_of("|/"); if (g != std::string::npos) y = y.substr(g + 1); nama[y] = x; } }
	for (const char *k : { "Head", "kepala", "Bip01 Head", "head" }) if (rangka && rangka->find_bone(k) >= 0) { kepala = k; break; }
}
bool Boneka::punya(const std::string &k) const { return nama.count(k) > 0; }
float Boneka::panjang(const std::string &k) const { auto i = nama.find(k); return i == nama.end() || !pemutar ? 1 : pemutar->get_animation(i->second.c_str())->get_length(); }
void Boneka::main(const std::string &k, float l, float lebur, bool ulang) { laju = l; if (k == klip) return; auto i = nama.find(k); klip = k; if (i == nama.end() || !pemutar) return; Ref<Animation> a = pemutar->get_animation(i->second.c_str()); a->set_loop_mode(ulang ? Animation::LOOP_LINEAR : Animation::LOOP_NONE); pemutar->play(i->second.c_str(), lebur); }
bool Boneka::selesai() const { return !pemutar || !pemutar->is_playing(); }
void Boneka::maju(float dt) { if (pemutar && akar->is_visible()) pemutar->advance(dt * laju); }
int Boneka::cari(const std::string &n) const { return rangka ? rangka->find_bone(n.c_str()) : -1; }
V3 Boneka::tulang(const std::string &n) const { int b = cari(n.empty() ? kepala : n); return b < 0 ? akar->get_global_transform().xform(V3(0, 1.6f, 0)) : rangka->get_global_transform().xform(rangka->get_bone_global_pose(b).origin); }
void Boneka::lipat(const std::string &n, V3 s) {
	int b = cari(n.empty() ? kepala : n); if (b < 0 || s.length_squared() < 1e-7f) return; Basis g = rangka->get_global_transform().basis.orthonormalized(), m = akar->get_global_transform().basis.orthonormalized(); Basis r = g.inverse() * (m * Basis::from_euler(s) * m.inverse()) * g; Transform3D t = rangka->get_bone_global_pose(b); Transform3D i = rangka->get_bone_parent(b) < 0 ? Transform3D() : rangka->get_bone_global_pose(rangka->get_bone_parent(b));
	rangka->set_bone_pose_rotation(b, (i.basis.orthonormalized().inverse() * r * t.basis.orthonormalized()).get_rotation_quaternion());
}
void Boneka::toleh(V3 ke, float k) { V3 d = akar->get_global_transform().affine_inverse().xform(ke) - akar->get_global_transform().affine_inverse().xform(tulang("")); float y = jepit(std::atan2(d.x, d.z), -1.25f, 1.25f) * k, p = jepit(-std::atan2(d.y, std::hypot(d.x, d.z)), -.7f, .7f) * k; ty += (y - ty) * .12f; tp += (p - tp) * .12f; lipat("", V3(tp, ty, 0)); }
void Boneka::bentuk(const std::string &n, float v) { for (auto *m : mesh) { int i = m->find_blend_shape_by_name(n.c_str()); if (i >= 0) m->set_blend_shape_value(i, v); } }
void Boneka::lapisan(uint32_t l, bool b) { for (auto *m : mesh) { m->set_layer_mask(l); m->set_cast_shadows_setting(b ? GeometryInstance3D::SHADOW_CASTING_SETTING_ON : GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); } }
void Boneka::bahan_semua(const Ref<Material> &b) { for (auto *m : mesh) m->set_material_override(b); }
