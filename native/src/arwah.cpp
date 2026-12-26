#include "arwah.h"
#include "kit.h"
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/gltf_document.hpp>
#include <godot_cpp/classes/gltf_state.hpp>
#include <godot_cpp/classes/physics_direct_space_state3d.hpp>
#include <godot_cpp/classes/physics_ray_query_parameters3d.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/world3d.hpp>

static Node3D *muat(const String &f) { if (!FileAccess::file_exists(f)) return nullptr; Ref<GLTFDocument> d; d.instantiate(); Ref<GLTFState> s; s.instantiate(); if (d->append_from_file(f, s) != OK) return nullptr; return Object::cast_to<Node3D>(d->generate_scene(s)); }
static void tiap_jala(Node *n, const std::function<void(MeshInstance3D *)> &f) { if (auto *m = Object::cast_to<MeshInstance3D>(n)) f(m); for (int i = 0; i < n->get_child_count(); i++) tiap_jala(n->get_child(i), f); }
static Skeleton3D *kerangka(Node *n) { if (auto *a = Object::cast_to<Skeleton3D>(n)) return a; for (int i = 0; i < n->get_child_count(); i++) if (auto *a = kerangka(n->get_child(i))) return a; return nullptr; }

Arwah::Arwah(Node3D *n, Rupa r) : rupa(r) {
	akar = memnew(Node3D); n->add_child(akar);
	if (r == Rupa::POCONG) {
		titik_muka = V3(0, 1.635f, .1f); isi = muat("res://aset/hantu/pocong.glb");
		if (isi) { isi->set_rotation(V3(0, -PI / 2, 0)); akar->add_child(isi); Ref<StandardMaterial3D> kain, muka, tali; kain.instantiate(); kain->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur("res://aset/hantu/kafan.png")); kain->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); kain->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur("res://aset/hantu/kafan_n.png")); kain->set_albedo(Color(.92f, .9f, .86f)); kain->set_roughness(.95f); kain->set_specular(.12f); kain->set_cull_mode(BaseMaterial3D::CULL_DISABLED);
			muka.instantiate(); muka->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur("res://aset/hantu/muka_pocong.png")); muka->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); muka->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur("res://aset/orang/bapak_b/kepala_n.jpg")); muka->set_normal_scale(2); muka->set_roughness(.5f); muka->set_specular(.35f);
			tali.instantiate(); tali->set_albedo(Color(.33f, .28f, .2f)); tali->set_roughness(1); tiap_jala(isi, [&](MeshInstance3D *m) { String q = String(m->get_name()).to_lower(); for (int i = 0; i < m->get_mesh()->get_surface_count(); i++) m->set_surface_override_material(i, q.contains("muka") ? muka : q.contains("tali") ? tali : kain); }); }
	} else {
		titik_muka = V3(0, 1.5f, .1f); isi = muat("res://aset/hantu/gadis.glb");
		if (isi) { akar->add_child(isi); tiap_jala(isi, [](MeshInstance3D *m) { for (int i = 0; i < m->get_mesh()->get_surface_count(); i++) if (Ref<StandardMaterial3D> b = m->get_active_material(i); b.is_valid()) { b->set_metallic(0); b->set_roughness(.8f); b->set_specular(.35f); b->set_cull_mode(BaseMaterial3D::CULL_DISABLED); } }); rangka = kerangka(isi);
			if (rangka) { auto c = [&](const char *q) { return rangka->find_bone(q); }; t_kepala = c("Kepala"); t_rahang = c("Rahang"); t_leher = c("Leher"); t_badan = c("Badan"); t_lengan[0] = c("Lengan_L"); t_lengan[1] = c("Lengan_R"); t_siku[0] = c("Siku_L"); t_siku[1] = c("Siku_R"); for (int i = 0; i < 12; i++) { Helai h; h.a = rangka->find_bone("Rambut" + String::num_int64(i) + "a"); h.b = rangka->find_bone("Rambut" + String::num_int64(i) + "b"); if (h.a >= 0 && h.b >= 0) untai.push_back(h); } } }
		else { // pengganti sampai modelnya ada: tokoh pustaka berkulit pucat dengan rambut menutup muka
badan = new Orang(akar, "seruni", .98f); badan->gerak("f_idle_breathe_01", .4f); if (!badan->buatan) {
			auto b = [](const char *w, const char *nn, Color c) { Ref<StandardMaterial3D> m; m.instantiate(); const String d = "res://aset/orang/mbak_b/"; m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur(d + String(w))); if (nn) { m->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); m->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur(d + String(nn))); } m->set_albedo(c); m->set_roughness(.85f); m->set_specular(.2f); return m; }; Ref<StandardMaterial3D> rb; rb.instantiate(); rb->set_albedo(Color(0, 0, 0, 0)); rb->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA_SCISSOR); badan->warnai(b("badan.jpg", "badan_n.jpg", Color(.62f, .64f, .66f)), b("kepala.jpg", "kepala_n.jpg", Color(.55f, .8f, .92f)), rb);
			rambut = memnew(Node3D); akar->add_child(rambut); rambut->set_as_top_level(true); { Kit q(rambut); Acak z(31); for (int i = 0; i < 520; i++) { float a = z.r(-PI, PI), m = std::abs(a) / PI, R = .108f + z.r(0, .03f), x = std::sin(a), y = std::cos(a), l = z.r(.55f, .98f), g = z.r(-.03f, .03f), g2 = z.r(-.03f, .03f), w = z.r(.0016f, .0046f); if (m < .1f && i % 3) continue; V3 k0(x * .035f + g2, .115f + z.r(0, .02f), y * .035f), k1(x * R * .82f, .085f + g2 * .5f, y * R * .85f), k2(x * R + g * .4f, -.02f, y * R * 1.05f), k3(x * R * 1.1f + g, -l * .5f, y * R * 1.05f + g2), k4(x * R * (.95f - m * .1f) + g * 1.6f, -l, y * R + g2 * 1.6f); q.pipa("kain", kali(W(0x121015, .1f), z.r(.35f, 1.4f)), { k0, k1, k2, k3, k4 }, w, 3, 8); } q.jadi(); } } }
	}
	OmniLight3D *l = memnew(OmniLight3D); l->set_color(Color(.72f, .84f, 1)); l->set_param(Light3D::PARAM_RANGE, 2.6f); l->set_param(Light3D::PARAM_ENERGY, .16f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); l->set_position(V3(.35f, 1.9f, 1.1f)); akar->add_child(l); // cukup terang untuk dikenali dalam gelap
	akar->set_visible(false); if (rambut) rambut->set_visible(false);
}
void Arwah::muncul(V3 p, float h) { pos = p; hadap = h; ada_ = true; menerkam = false; loncat = resah = tinggi = buka = rebah = raih = 0; paku = false; akar->set_visible(true); if (rambut) rambut->set_visible(true); for (Helai &u : untai) u.siap = false; maju(0, p + V3(std::sin(h), 1.5f, std::cos(h)) * 3); }
void Arwah::hilang() { ada_ = menerkam = false; akar->set_visible(false); if (rambut) rambut->set_visible(false); }
void Arwah::terkam(V3 m, V3 a) { a.y = 0; if (!ada_) muncul(m, 0); menerkam = true; rebah = raih = 0; paku = false; terkam_t = 0; mata_ = m; arah_ = a.normalized(); hadap = std::atan2(-a.x, -a.z); pos = m + arah_ * 1.3f; pos.y = m.y - 1.5f; }
bool Arwah::terlihat(const Transform3D &c, float sudut) const {
	if (!ada_) return false; V3 f = -c.basis.get_column(2); auto *r = akar->get_world_3d()->get_direct_space_state(); for (float y : { .4f, 1.0f, 1.6f }) { V3 q = pos + V3(0, y, 0), v = q - c.origin; if (std::acos(jepit(v.normalized().dot(f), -1, 1)) > sudut) continue; Ref<PhysicsRayQueryParameters3D> k = PhysicsRayQueryParameters3D::create(c.origin, q, LAPIS_KAMERA); if (r->intersect_ray(k).is_empty()) return true; } return false;
}
V3 Arwah::muka() const {
	if (rangka && t_kepala >= 0) { Transform3D g = rangka->get_bone_global_pose(t_kepala) * rangka->get_bone_global_rest(t_kepala).affine_inverse(); V3 o = t_rahang >= 0 ? rangka->get_bone_global_rest(t_rahang).origin + V3(0, .02f, .06f) : rangka->get_bone_global_rest(t_kepala).origin + V3(0, .06f, .08f); return rangka->get_global_transform().xform(g.xform(o)); }
	if (badan) return badan->tulang("Head") + badan->putaran("Head").xform(V3(0, .07f, .08f)); return akar->get_global_transform().xform(titik_muka);
}
void Arwah::maju(float dt, V3 mata) {
	mendarat = false; if (!ada_) return; mendarat = loncat > .5f && std::floor((t + dt) * 6.5f / PI) != std::floor(t * 6.5f / PI); t += dt; terkam_t += dt; float g = std::sin(t * 1.1f) * .022f, k = resah * std::sin(t * 41); V3 p = pos + V3(0, tinggi + std::abs(std::sin(t * 6.5f)) * .2f * loncat, 0); Basis b = Basis(V3(0, 1, 0), hadap) * Basis(V3(1, 0, 0), -rebah) * Basis::from_euler(V3(menerkam ? .12f : loncat * .1f * std::cos(t * 13), 0, g + k * .06f + (menerkam ? std::sin(t * 33) * .09f : 0)));
	akar->set_transform(Transform3D(b, p)); if (badan) { badan->toleh(mata, 1); badan->maju(dt); if (badan->buatan) { // mulut, kedua lengan, dan kepala yang patah ke samping
			buka = dekati(buka, menerkam ? 1.f : paku ? .55f + .3f * std::sin(t * 2.3f) : .06f + .08f * std::max(0.f, std::sin(t * 1.7f)), menerkam ? 20 : 3, dt); badan->bentuk("mulut", buka); badan->bentuk("kedip", 0); float a = menerkam ? jepit(terkam_t / .22f) : raih, ks = std::pow(std::max(0.f, std::sin(t * .83f) * std::sin(t * 2.31f)), 8.f) * std::sin(t * 47);
			if (a > .01f) { badan->lipat("L UpperArm", V3(-1.45f * a, .22f * a, 0)); badan->lipat("R UpperArm", V3(-1.45f * a, -.22f * a, 0)); } badan->lipat("Head", V3(0, ks * .25f, .16f + std::sin(t * .7f) * .08f + ks * .3f + (menerkam ? std::sin(t * 37) * .13f : 0) + k * .3f));
		} else if (menerkam) badan->lipat("MJaw", V3(.16f, 0, 0)); if (rambut) { Basis pr = badan->putaran("Head"); Quaternion tegak = Basis(V3(0, 1, 0), hadap).get_rotation_quaternion(); rambut->set_global_transform(Transform3D(Basis(pr.get_rotation_quaternion().slerp(tegak, .7f)), badan->tulang("Head") + pr.xform(V3(0, .115f, -.01f)))); } }
	if (rangka) {
		auto putar = [&](int i, V3 e) { if (i < 0) return; int in = rangka->get_bone_parent(i); Basis gi = in < 0 ? Basis() : rangka->get_bone_global_pose(in).basis.orthonormalized(), gb = rangka->get_bone_global_pose(i).basis.orthonormalized(); rangka->set_bone_pose_rotation(i, (gi.inverse() * Basis::from_euler(e) * gb).get_rotation_quaternion()); };
		rangka->reset_bone_poses(); buka = dekati(buka, menerkam ? 1 : .12f + .1f * std::sin(t * 1.7f), menerkam ? 18 : 3, dt); V3 d = rangka->get_global_transform().xform_inv(mata) - rangka->get_bone_global_pose(std::max(0, t_kepala)).origin; yl = dekati(yl, jepit(std::atan2(d.x, d.z), -1.3f, 1.3f), 5, dt); pl = dekati(pl, jepit(-std::atan2(d.y, std::hypot(d.x, d.z)), -.6f, .6f), 5, dt); float ks = std::pow(std::max(0.f, std::sin(t * .83f) * std::sin(t * 2.31f)), 8.f) * std::sin(t * 47);
		putar(t_badan, V3(.05f + (menerkam ? .3f : 0) + std::sin(t * 1.4f) * .02f, std::sin(t * .6f) * .06f, ks * .08f)); putar(t_leher, V3(pl * .4f, yl * .4f, .12f)); putar(t_kepala, V3(pl * .6f + .08f, yl * .6f + ks * .4f + k * .5f, .22f + std::sin(t * .7f) * .1f + ks * .5f + (menerkam ? std::sin(t * 37) * .16f : 0))); putar(t_rahang, V3(buka * .7f, 0, 0));
		for (int i : { 0, 1 }) { float s = i ? -1 : 1, a = menerkam ? 1.f : std::max(resah, raih); putar(t_lengan[i], V3(-a * 1.35f + std::sin(t * 1.3f + i) * .04f, 0, -s * a * .15f + ks * .1f)); putar(t_siku[i], V3(-.12f - a * .5f + std::sin(t * 1.9f + i * 2) * .06f, 0, 0)); } helai(dt);
	}
	if (rambut) rambut->set_visible(!paku || menerkam); if (paku && !menerkam) akar->set_position(akar->get_position() + (titik_paku - muka()));
	if (menerkam) { float j = campur(1.3f, .34f, 1 - std::pow(1 - jepit(terkam_t / .32f), 3)) + std::sin(t * 31) * .012f; akar->set_position(akar->get_position() + (mata_ + arah_ * j - muka())); if (rambut) rambut->set_global_position(badan->tulang("Head") + badan->putaran("Head").xform(V3(0, .115f, -.01f))); }
}
/** Rambut: butir yang jatuh dan ditarik kembali ke panjangnya. */
void Arwah::helai(float dt) {
	Transform3D G = rangka->get_global_transform(); float h = std::min(dt, .033f); for (Helai &u : untai) { for (int n = 0; n < 2; n++) {
		int b = n ? u.b : u.a; Transform3D gb = rangka->get_bone_global_pose(b); V3 pk = G.xform(gb.origin), a0 = G.basis.xform(gb.basis.get_column(1)).normalized(); const float L = .3f; if (!u.siap) u.ujung[n] = u.lalu[n] = pk + a0 * L; V3 v = (u.ujung[n] - u.lalu[n]) * (h > 0 ? std::exp(-3 * h) : 0); u.lalu[n] = u.ujung[n]; V3 d = (u.ujung[n] + v + V3(std::sin(t * 1.3f + pk.z * 7) * .5f, -6.5f, std::cos(t * 1.1f) * .5f) * h * h - pk).normalized(); float c = d.dot(a0); if (c < .6f) d = (d + a0 * (.6f - c) * 1.6f).normalized(); u.ujung[n] = pk + d * L;
		V3 ds = G.basis.inverse().xform(d).normalized(), as = gb.basis.get_column(1).normalized(); if (as.dot(ds) > .99995f) continue; Basis r(Quaternion(as, ds)); int in = rangka->get_bone_parent(b); rangka->set_bone_pose_rotation(b, (rangka->get_bone_global_pose(in).basis.orthonormalized().inverse() * r * gb.basis.orthonormalized()).get_rotation_quaternion()); } u.siap = true; }
}
