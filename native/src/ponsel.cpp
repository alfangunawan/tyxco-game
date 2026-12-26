#include "ponsel.h"
#include <godot_cpp/classes/display_server.hpp>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/shader.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/viewport.hpp>

constexpr uint32_t LAPIS_TANGAN = 1 << 2; // sama dengan tangan.cpp

Ponsel::Ponsel(Pemain &q) : p(q) {
	n = memnew(Node3D); p.kamera->add_child(n); badan = muat_benda("hp"); if (badan) n->add_child(badan); n->set_visible(false);
	layar.instantiate(); layar->set_shader(ResourceLoader::get_singleton()->load("res://shader/layar_hp.gdshader")); bolong.instantiate(); bolong->set_shader(ResourceLoader::get_singleton()->load("res://shader/bingkai_hp.gdshader"));
	if (badan) tiap_mesh(badan, [this](MeshInstance3D *m) { m->set_layer_mask(LAPIS_TANGAN); m->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); String q = m->get_name(); if (q.begins_with("layar")) { m->set_material_override(layar); depan.push_back(m); } else if (q.begins_with("retak")) { depan.push_back(m); if (Ref<StandardMaterial3D> b = m->get_active_material(0); b.is_valid()) { Ref<StandardMaterial3D> r = b->duplicate(); r->set_specular(0); r->set_roughness(1); r->set_metallic(0); Color c = r->get_albedo(); c.a *= .38f; r->set_albedo(c); m->set_material_override(r); } } else { casing.push_back(m); Ref<StandardMaterial3D> b = m->get_active_material(0); if (b.is_valid()) { bolong->set_shader_parameter("warna", b->get_texture(BaseMaterial3D::TEXTURE_ALBEDO)); Color c = b->get_albedo(); bolong->set_shader_parameter("kali", c); } } });
	cahaya = memnew(OmniLight3D); cahaya->set_color(Color(.72f, .84f, 1)); cahaya->set_param(Light3D::PARAM_RANGE, 1.7f); cahaya->set_param(Light3D::PARAM_ENERGY, 0); cahaya->set_param(Light3D::PARAM_SPECULAR, 0); cahaya->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); cahaya->set_position(V3(0, .02f, .1f)); n->add_child(cahaya);
}
void Ponsel::rupa(bool ya) { if (rupa_potret == ya) return; rupa_potret = ya; for (auto *m : casing) m->set_material_override(ya ? Ref<Material>(bolong) : Ref<Material>()); for (auto *m : depan) m->set_visible(!ya); }
void Ponsel::buka(const Ref<Texture2D> &h, int arah) {
	if (terakhir.is_null()) terakhir = h; layar->set_shader_parameter("lama", terakhir); layar->set_shader_parameter("kini", h); asal = h; bingkai = 0; geser = terbuka ? float(arah) : 0; if (arah) jentik = 1; terbuka = true; rupa(false);
}
void Ponsel::putus() { terbuka = false; naik = potret = 0; kotak = Rect2(); n->set_visible(false); if (tangan_ku) { tangan_ku = false; p.ponsel = false; p.tangan->lubangi(KIRI, false); p.tangan->lepas(KIRI); p.lupa_genggam(); } }
void Ponsel::maju(float dt) {
	const bool foto = (p.memotret || p.di_depan) && !p.tangan_bebas, menu = terbuka && !p.tangan_bebas && !p.di_depan; if (!foto && !menu && !aktif()) return;
	if (p.tangan_bebas) { putus(); return; }
	t += dt; jentik = std::max(0.f, jentik - dt * 4.5f); potret = dekati(potret, foto ? 1 : 0, foto ? 7 : 11, dt); naik = dekati(naik, menu && !foto ? 1 : 0, menu ? 7 : 11, dt); geser = std::abs(geser) < .004f ? 0 : dekati(geser, 0, 15, dt); layar->set_shader_parameter("geser", geser);
	if (!foto && !menu && std::max(potret, naik) < .05f) { putus(); return; }
	if (!tangan_ku) { tangan_ku = true; p.ponsel = true; p.tangan->pegang(KIRI, nullptr); }
	// Lukisan halaman disalin sekali supaya punya mipmap dan bisa jadi halaman lama saat digeser.
	if (terbuka && ++bingkai == 5 && asal.is_valid() && DisplayServer::get_singleton()->get_name() != "headless") { Ref<Image> g = asal->get_image(); if (g.is_valid() && !g->is_empty()) { g->generate_mipmaps(); terakhir = ImageTexture::create_from_image(g); layar->set_shader_parameter("kini", terakhir); } }
	const bool datar = potret > naik; rupa(datar); const float tn = std::tan(float(p.kamera->get_fov()) * PI / 360), k = datar ? potret : naik, e = k * k * (3 - 2 * k); Vector2 uk = p.kamera->get_viewport()->get_visible_rect().size; const float nis = uk.y > 0 ? uk.x / uk.y : 1.778f;
	V3 o; Basis q; float s = 1; const V3 goyang = p.ayun_tangan * .6f + V3(std::sin(t * 1.1f) * .0011f, std::sin(t * 1.6f + 1) * .0016f, 0);
	if (datar) { // mendatar di depan mata: layarnya menjadi jendela bidik
		s = 1.5f; const float D = std::max(.17f, .15f * s / (2 * .80f * tn * nis)); o = V3(-.10f, -.27f, -D - .03f).lerp(V3(0, 0, -D + .012f * std::sin(jentik * PI)), e); q = Basis::from_euler(V3(-.7f * (1 - e), .3f * (1 - e), PI / 2 * campur(.15f, 1, e) + std::sin(t * .8f) * .003f));
	} else { const float D = std::max(.17f, .16f / (2 * .85f * tn)); o = V3(-.12f, -.30f, -D - .04f).lerp(V3(-.028f, -.002f, -D), e); q = Basis::from_euler(V3(-.12f - (1 - e) * .8f + std::sin(t * 1.2f) * .008f, .05f + std::sin(t * .7f) * .012f + (1 - e) * .4f, -.02f + (1 - e) * .35f + geser * .035f)); }
	o += goyang * (datar ? .35f : 1.f); n->set_transform(Transform3D(q.scaled_local(V3(s, s, s)), o)); n->set_visible(true); cahaya->set_param(Light3D::PARAM_ENERGY, dekati(cahaya->get_param(Light3D::PARAM_ENERGY), datar ? .05f : .26f * naik, 8, dt));
	// Tangan kiri: ibu jari di muka, empat jari menopang di belakang.
	V3 g = datar ? V3(-.018f, .0795f, -.004f) : V3(-.0365f, -.040f + .010f * jentik, -.004f); Sikap h; h.g = "kertas"; if (datar) { h.jari = V3(.42f, .80f, -.42f).normalized(); h.telapak = V3(.42f, .22f, .88f).normalized(); } else { h.jari = V3(.34f + jentik * .10f, .84f, -.42f).normalized(); h.telapak = V3(.42f, .22f, .88f).normalized(); }
	p.tangan->titik_ke(KIRI, o + q.xform(g * s) - p.ayun_tangan, h, 24);
	p.tangan->lubangi(KIRI, datar, datar ? n->get_transform().affine_inverse() : Transform3D());
	kotak = Rect2(); if (datar) { const Transform3D kam = p.kamera->get_global_transform() * n->get_transform(); V2 a(9, 9), b(-9, -9); for (float x : { -.034f, .034f }) for (float y : { -.075f, .075f }) { V2 u = p.kamera->unproject_position(kam.xform(V3(x, y, .0043f))); if (uk.x > 0) u = V2(u.x / uk.x, u.y / uk.y); a = V2(std::min(a.x, u.x), std::min(a.y, u.y)); b = V2(std::max(b.x, u.x), std::max(b.y, u.y)); } kotak = Rect2(a, b - a); }
}
