#include "kertas.h"
#include <godot_cpp/classes/display_server.hpp>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/surface_tool.hpp>

constexpr uint32_t LAPIS_TANGAN = 1 << 2; // sama dengan tangan.cpp: hanya digambar kamera pemain, tidak kena bayangan tubuh sendiri

/** Kertas yang pernah dilipat empat: dua garis lipatan dan permukaan bergelombang halus. */
static Ref<Texture2D> lipatan() {
	static Ref<ImageTexture> t; if (t.is_valid()) return t; const int N = 256; Ref<Image> g = Image::create(N, N, false, Image::FORMAT_RGB8); Acak a{ 41 }; float f[12][3]; for (auto &q : f) { q[0] = a.r(-9, 9); q[1] = a.r(-9, 9); q[2] = a.f() * 6; }
	std::vector<float> h(N * N); for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float u = float(x) / N, v = float(y) / N, s = 0; for (auto &q : f) s += std::sin(u * q[0] * 2 + v * q[1] * 2 + q[2]) * .06f; float du = std::abs(u - .5f + .004f * std::sin(v * 17)), dv = std::abs(v - .5f + .004f * std::sin(u * 13)); s += .5f * std::exp(-du * 60) + .5f * std::exp(-dv * 60); s += (float((x * 7919 + y * 104729 + x * y * 31) % 97) / 97 - .5f) * .05f; h[y * N + x] = s; }
	for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float dx = h[y * N + std::min(N - 1, x + 1)] - h[y * N + std::max(0, x - 1)], dy = h[std::min(N - 1, y + 1) * N + x] - h[std::max(0, y - 1) * N + x]; V3 q = V3(-dx * 3.2f, dy * 3.2f, 1).normalized(); g->set_pixel(x, y, Color(q.x * .5f + .5f, q.y * .5f + .5f, q.z * .5f + .5f)); }
	g->generate_mipmaps(true); t = ImageTexture::create_from_image(g); return t;
}

Kertas::Kertas(Pemain &q) : p(q) {
	n = memnew(Node3D); p.kamera->add_child(n); lembar = memnew(MeshInstance3D); n->add_child(lembar); lembar->set_layer_mask(LAPIS_TANGAN); lembar->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); n->set_visible(false);
	b.instantiate(); b->set_albedo(Color(.56f, .55f, .53f)); b->set_roughness(.88f); b->set_specular(.25f); b->set_cull_mode(BaseMaterial3D::CULL_DISABLED); b->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); b->set_normal_scale(.55f); b->set_texture_filter(BaseMaterial3D::TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC); lembar->set_material_override(b);
	bl.instantiate(); bl->set_albedo(Color(.01f, .01f, .012f)); bl->set_roughness(.25f); bl->set_feature(BaseMaterial3D::FEATURE_EMISSION, true); bl->set_emission(Color(0, 0, 0)); bl->set_emission_operator(BaseMaterial3D::EMISSION_OP_ADD); bl->set_emission_energy_multiplier(.62f); bl->set_texture_filter(BaseMaterial3D::TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC);
}
void Kertas::susun(int g, V2 uk) {
	h = g == 3 ? .17f : g == 5 ? .275f : .25f; w = h * uk.x / uk.y; const int A = 14, B = 18; const float L = g == 3 ? .003f : .009f; Ref<SurfaceTool> s; s.instantiate(); s->begin(Mesh::PRIMITIVE_TRIANGLES); s->set_smooth_group(0);
	for (int j = 0; j <= B; j++) for (int i = 0; i <= A; i++) { float u = float(i) / A, v = float(j) / B, x = (u - .5f) * 2, y = (v - .5f) * 2; s->set_uv(V2(u, v)); s->add_vertex(V3(x * w / 2, -y * h / 2, L * (x * x - .6f) + L * .5f * std::sin(v * 5 + x) + L * .8f * std::max(0.f, y - .4f) * (1 - std::abs(x)))); }
	for (int j = 0; j < B; j++) for (int i = 0; i < A; i++) { int q = j * (A + 1) + i; for (int k : { q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1 }) s->add_index(k); } s->generate_normals(); s->generate_tangents(); lembar->set_mesh(s->commit());
}
void Kertas::buka(int g, const Ref<Texture2D> &gambar, V2 uk) {
	asal = gambar; bingkai = 0; t = 0; terbuka = true; jentik = 0;
	if (g == 2 && layar) { di_layar = true; jeda = 0; layar->set_material_override(bl); bl->set_texture(BaseMaterial3D::TEXTURE_EMISSION, gambar); Transform3D q = layar->get_global_transform(); q.basis = q.basis.orthonormalized(); V3 hadap = q.basis.xform(V3(0, .274f, .962f)), m = q.origin; p.fokus(m + hadap * .37f + V3(0, .012f, 0), m + V3(0, -.012f, 0), 34, 3.4f, .03f); }
	else { susun(g, uk); b->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, gambar); b->set_texture(BaseMaterial3D::TEXTURE_NORMAL, lipatan()); b->set_normal_scale(g == 3 ? .12f : .6f); b->set_roughness(g == 3 ? .34f : .88f); }
	if (!pegang) { pegang = true; p.tangan->henti(); p.beraksi = false; p.tangan_bebas = true; p.tangan->pegang(KIRI, nullptr); p.tangan->pegang(KANAN, nullptr); }
}
void Kertas::lepas() { if (!pegang) return; pegang = false; p.tangan_bebas = false; p.tangan->lepas(KIRI); p.tangan->lepas(KANAN); p.lupa_genggam(); }
void Kertas::putus() { terbuka = false; naik = 0; n->set_visible(false); if (di_layar) { di_layar = false; p.lepas_fokus(); bl->set_texture(BaseMaterial3D::TEXTURE_EMISSION, Ref<Texture2D>()); bl->set_emission(Color(0, 0, 0)); } lepas(); }
void Kertas::maju(float dt, bool sibuk) {
	if (!aktif()) return; t += dt; jentik = std::max(0.f, jentik - dt * 4);
	// Lukisan kanvas disalin sekali supaya punya mipmap; huruf kecil tidak berkedip saat kertasnya bergoyang.
	if (terbuka && ++bingkai == 4 && asal.is_valid() && DisplayServer::get_singleton()->get_name() != "headless") { Ref<Image> g = asal->get_image(); if (g.is_valid() && !g->is_empty()) { g->generate_mipmaps(); asal = ImageTexture::create_from_image(g); (di_layar ? bl : b)->set_texture(di_layar ? BaseMaterial3D::TEXTURE_EMISSION : BaseMaterial3D::TEXTURE_ALBEDO, asal); } }
	Tangan &tg = *p.tangan;
	if (di_layar) { // jari di papan sentuh, mata di layar sampai ceritanya selesai
		p.terkunci = true; p.tangan_bebas = true; if (!terbuka && !sibuk) { if ((jeda += dt) > .3f) { putus(); p.terkunci = false; return; } } else jeda = 0;
		Sikap k; k.p = V3(.075f, -.158f - .008f * std::sin(jentik * PI), -.245f); k.jari = V3(-.3f, .22f, -.92f).normalized(); k.telapak = V3(-.1f, -.97f, -.2f).normalized(); k.g = "telunjuk"; tg.sikap(KANAN, k, 9); k.p = V3(-.12f, -.172f, -.24f); k.jari = V3(.28f, .2f, -.93f).normalized(); k.telapak = V3(.1f, -.97f, -.2f).normalized(); k.g = "santai"; tg.sikap(KIRI, k, 9); return;
	}
	naik = dekati(naik, terbuka ? 1 : 0, terbuka ? 5.5f : 10, dt); if (!terbuka && naik < .04f) { putus(); return; } const float e = naik * naik * (3 - 2 * naik); if (terbuka) p.baca = std::max(p.baca, 1.6f);
	const float D = std::max(.215f, h / (2 * .80f * std::tan(float(p.kamera->get_fov()) * PI / 360))); V3 o = V3(.05f, -.42f, -D - .05f).lerp(V3(0, -.004f, -D), e) + V3(std::sin(t * .9f) * .0016f, std::sin(t * 1.25f + 1) * .0022f, std::sin(t * .7f) * .002f); Basis q = Basis::from_euler(V3(-.13f - (1 - e) * .9f + std::sin(t * 1.1f) * .008f, std::sin(t * .8f) * .012f, .018f + (1 - e) * .25f + std::sin(t * .67f) * .006f)); n->set_transform(Transform3D(q, o)); n->set_visible(true);
	for (int s : { KIRI, KANAN }) { float m = s ? 1 : -1; Sikap k; k.jari = V3(-m * .30f, .86f, -.42f).normalized(); k.telapak = V3(-m * .42f, .22f, .88f).normalized(); k.g = "kertas"; tg.titik_ke(s, o + q.xform(V3(m * (w / 2 - .004f), -h * .36f, -.006f)), k, 20); }
}
