// Kamar, pintu, lampu, sosok, dan tugas tangan yang dipakai bab 3 sampai 5.
#include "ruang.h"
#include <godot_cpp/classes/box_shape3d.hpp>
#include <godot_cpp/classes/collision_shape3d.hpp>
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/gradient.hpp>
#include <godot_cpp/classes/gradient_texture1_d.hpp>
#include <godot_cpp/classes/gradient_texture2d.hpp>
#include <godot_cpp/classes/particle_process_material.hpp>
#include <godot_cpp/classes/quad_mesh.hpp>
#include <godot_cpp/classes/sphere_mesh.hpp>
#include <godot_cpp/classes/surface_tool.hpp>

void Daun::maju(float dt) {
	if (!n) return; kini += (mau - kini) * (1 - std::exp(-laju * dt)); if (std::abs(kini - mau) < .003f) kini = mau; n->set_transform(diam * Transform3D(Basis(V3(0, 1, 0), kini * 1.75f), V3())); if (palang) palang->set_position(V3(0, kini > .22f ? -60 : 0, 0));
}
Daun buat_daun(Node3D *akar, const std::string &id, Transform3D engsel, float w) {
	Daun d; bool ada; d.n = muat_benda(id, &ada); akar->add_child(d.n); d.diam = engsel; if (!ada) { Kit k(d.n); k.kotak("kayu", W(0x6a4a30, .4f), 0, w, .01f, 2.05f, -.02f, .02f); k.bola("krom", W(0xb9a46a), V3(w - .08f, 1.02f, .05f), V3(.03f, .03f, .03f), 8); k.jadi(); }
	d.palang = memnew(Node3D); akar->add_child(d.palang); { Kit k(d.palang); k.di = engsel; k.padat(0, w, 0, 2.1f, -.05f, .05f); } d.tengah = engsel.xform(V3(w * .8f, 1.05f, .06f)); d.maju(0); return d;
}
void LampuKamar::maju(float dt, float t) {
	float m = mau; if (rusak > 0) { float w = t + fase, k = std::sin(w * 11.3f) * std::sin(w * 17.1f) * std::sin(w * 3.7f); if (k > .6f - rusak * .55f) m *= 1 - rusak * .92f; } kini = dekati(kini, m, m < kini ? laju * 2.4f : laju, dt); if (kini < .004f) kini = 0; if (l) { l->set_param(Light3D::PARAM_ENERGY, terang * kini); l->set_visible(kini > 0); } if (kaca.is_valid()) kaca->set_emission_energy_multiplier(.04f + kini * 5);
}

Ruang::Ruang(Cerita &cc, V3 q, const GayaRuang &gg) : akar(memnew(Node3D)), k(akar), c(cc), g(gg), pusat(q) {
	c.akar->add_child(akar); k.di = letak(q); const float w = g.w / 2, T = .14f, H = g.h, pw = .46f, ph = 2.1f; auto dd = [&](const char *m, Color cc2, float x0, float x1, float y0, float y1, float z0, float z1) { k.kotak(m, cc2, x0, x1, y0, y1, z0, z1, 0); k.padat(x0, x1, y0, y1, z0, z1); };
	// Kamar.
	k.kotak(g.lantai, g.c_lantai, -w - T, w + T, -.08f, 0, -g.d - T, 0, 0); k.lantai(-w - T, w + T, -g.d - T, .02f, 0, 0); k.kotak("semen", g.c_plafon, -w - T, w + T, H, H + .1f, -g.d - T, T, 0); k.padat(-w - T, w + T, -.4f, -.04f, -g.d - T, T); k.padat(-w - T, w + T, H, H + .2f, -g.d - T, T);
	dd(g.dinding, g.cat, -w - T, -w, 0, H, -g.d - T, T); dd(g.dinding, g.cat, w, w + T, 0, H, -g.d - T, T); dd(g.dinding, g.cat, -w, w, 0, H, -g.d - T, -g.d);
	dd(g.dinding, g.cat, -w, g.px - pw, 0, H, 0, T); dd(g.dinding, g.cat, g.px + pw, w, 0, H, 0, T); dd(g.dinding, g.cat, g.px - pw, g.px + pw, ph, H, 0, T);
	Color lis = W(0x2f2822, .5f); k.kotak("cat", lis, -w, w, 0, .1f, -g.d, -g.d + .015f, 0); for (float s : { -1.f, 1.f }) k.kotak("cat", lis, std::min(s * w, s * (w - .015f)), std::max(s * w, s * (w - .015f)), 0, .1f, -g.d, 0, 0); k.kotak("cat", lis, -w, g.px - pw, 0, .1f, -.015f, 0, 0); k.kotak("cat", lis, g.px + pw, w, 0, .1f, -.015f, 0, 0);
	Color ks = W(0x4a3424, .4f); for (float s : { -1.f, 1.f }) k.kotak("kayu", ks, g.px + s * pw - .035f, g.px + s * pw + .035f, 0, ph + .04f, -.03f, T + .03f, .004f); k.kotak("kayu", ks, g.px - pw - .035f, g.px + pw + .035f, ph - .03f, ph + .04f, -.03f, T + .03f, .004f);
	// Lorong.
	const float a = g.px - g.lw / 2, b = g.px + g.lw / 2, L = g.l; k.kotak(g.terbuka ? "semen" : g.lantai, g.terbuka ? W(0x8a857a, .6f) : g.c_lantai, a - T, b + T, -.08f, 0, 0, L + T, 0); k.lantai(a - T, b + T, 0, L + T, 0, 0); k.padat(a - T, b + T, -.4f, -.04f, 0, L + T);
	if (!g.terbuka) { dd(g.dinding_l, g.cat_l, a - T, a, 0, H, T, L + T); dd(g.dinding_l, g.cat_l, b, b + T, 0, H, T, L + T); k.kotak("semen", g.c_plafon, a - T, b + T, H, H + .1f, T, L + T, 0); dd(g.dinding_l, g.cat_l, a, g.px - pw, 0, H, L, L + T); dd(g.dinding_l, g.cat_l, g.px + pw, b, 0, H, L, L + T); dd(g.dinding_l, g.cat_l, g.px - pw, g.px + pw, ph, H, L, L + T);
		if (a < -w) dd(g.dinding_l, g.cat_l, a, -w, 0, H, 0, T); if (b > w) dd(g.dinding_l, g.cat_l, w, b, 0, H, 0, T);
		k.kotak("besi", W(0x050506), g.px - pw, g.px + pw, 0, ph, L + T, L + T + .02f, 0); k.padat(g.px - pw, g.px + pw, 0, ph, L + T * .5f, L + T + .2f); }
	if (g.ber_pintu) pintu = buat_daun(akar, g.pintu, letak(q + V3(g.px - .435f, 0, T * .5f)), .87f);
	if (g.ber_keluar && !g.terbuka) keluar = buat_daun(akar, "pintu_kayu", letak(q + V3(g.px + .435f, 0, L + T * .4f), PI), .87f);
}
Ruang::~Ruang() { akar->queue_free(); }
int Ruang::bohlam(V3 p, Color w, float terang, float jangkau, bool bayangan, float r) {
	LampuKamar x; x.warna = w; x.terang = terang; x.fase = float(lampu.size()) * 3.7f; x.l = k.lampu(p, w, terang, jangkau, bayangan); if (r > 0) { x.kaca.instantiate(); x.kaca->set_albedo(Color(.2f, .19f, .17f)); x.kaca->set_feature(BaseMaterial3D::FEATURE_EMISSION, true); x.kaca->set_emission(w); Ref<SphereMesh> s; s.instantiate(); s->set_radius(r); s->set_height(r * 2.5f); s->set_radial_segments(14); s->set_rings(8); s->set_material(x.kaca); MeshInstance3D *m = memnew(MeshInstance3D); m->set_mesh(s); m->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); m->set_position(k.dunia(p + V3(0, r * 1.2f, 0))); akar->add_child(m); k.silinder("karet", W(0x101010), p + V3(0, r * 2, 0), V3(p.x, g.h, p.z), .006f, -1, 6, false); k.silinder("plastik", W(0x18181a), p + V3(0, r * 2, 0), p + V3(0, r * 2 + .06f, 0), .02f, .016f, 10); }
	lampu.push_back(x); return int(lampu.size()) - 1;
}
void Ruang::maju(float dt) { t += dt; pintu.maju(dt); keluar.maju(dt); for (LampuKamar &x : lampu) x.maju(dt, t); }

Sosok::Sosok(Node3D *akar, const std::string &j, float sk) { b = new Boneka(akar, j, sk); if (!b->nyata()) { delete b; b = new Boneka(akar, "makhluk/alpa_b", sk); } b->tampil(false); }
void Sosok::taruh(V3 p, float h, const std::string &kl, bool y) { pos = p; hadap = h; ada = y; menerkam = false; b->main(kl, 1, .1f); b->akar->set_transform(letak(p, h)); b->tampil(y); b->maju(.001f); }
void Sosok::maju(float dt, V3 mata, float tatap) { if (!ada) return; b->akar->set_transform(letak(pos, hadap)); b->maju(dt); if (!menerkam && tatap > 0) b->toleh(mata, tatap); }
void Sosok::terkam(V3 m, V3 ar) { menerkam = true; ada = true; hadap = std::atan2(-ar.x, -ar.z); pos = m + ar * 1.28f - V3(0, 1.57f, 0); b->main("terkam", 1.25f, .03f, false); b->akar->set_transform(letak(pos, hadap)); b->tampil(true); b->maju(.001f); }

void Asap::buat(Node3D *akar, V3 di) {
	p = memnew(GPUParticles3D); p->set_amount(34); p->set_lifetime(3.2); p->set_use_local_coordinates(false); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_direction(V3(0, 1, 0)); m->set_spread(5); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .16f); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .26f); m->set_gravity(V3(0, .05f, 0)); m->set_param_min(ParticleProcessMaterial::PARAM_SCALE, .5f); m->set_param_max(ParticleProcessMaterial::PARAM_SCALE, 1.5f);
	Ref<Gradient> g; g.instantiate(); g->set_color(0, Color(1, 1, 1, .34f)); g->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture1D> gt; gt.instantiate(); gt->set_gradient(g); m->set_color_ramp(gt); p->set_process_material(m); p->set_draw_pass_mesh(0, [] { Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.09f, .09f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_PARTICLES); s->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true); s->set_albedo(Color(.72f, .74f, .8f, .5f)); Ref<Gradient> h; h.instantiate(); h->set_color(0, Color(1, 1, 1, 1)); h->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture2D> t; t.instantiate(); t->set_gradient(h); t->set_fill(GradientTexture2D::FILL_RADIAL); t->set_fill_from(V2(.5f, .5f)); t->set_fill_to(V2(.96f, .5f)); s->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, t); s->set_specular(0); q->set_material(s); return q; }()); p->set_position(di); p->set_emitting(false); akar->add_child(p);
}
void Asap::condong(V3 a) { if (!p) return; Ref<ParticleProcessMaterial> m = p->get_process_material(); if (m.is_valid()) m->set_gravity(V3(a.x, .05f, a.z)); }

Tugas tugas_engkol(Cerita &c, Node3D *engkol, V3 poros, V3 sumbu, float jari, V3 mata, std::function<float(float)> isi) {
	Tugas q; q.id = "engkol"; q.petunjuk = "Tahan klik kiri, putar tetikus melingkar      E  lepas"; struct K { float s = 0, laju = 0, klik = 0; Transform3D diam; }; auto k = std::make_shared<K>(); if (engkol) k->diam = engkol->get_transform(); Cerita *p = &c; sumbu = sumbu.normalized(); V3 kn = sumbu.cross(V3(0, 1, 0)); kn = kn.length() < .1f ? V3(1, 0, 0) : kn.normalized(); V3 at = kn.cross(sumbu); kn = -kn; // bidang engkol dilihat pemain: kanan dan atas
	c.p.fokus(mata, poros, 46, 3.6f, .05f);
	q.maju = [=](Tugas &t, float dt) {
		V2 g = t.geser; float d = 0; if (t.tekan && t.t > .35f) d = (std::cos(k->s) * g.x + std::sin(k->s) * g.y) * 7.5f; d = jepit(d, -16 * dt, 16 * dt); k->laju = dekati(k->laju, d / std::max(dt, .001f), 14, dt); k->s += k->laju * dt; // geseran sepanjang garis singgung
		if (engkol) engkol->set_transform(k->diam * Transform3D(Basis(V3(0, 0, 1), -k->s), V3())); t.n = isi(std::abs(k->laju) * dt); k->klik += std::abs(k->laju) * dt; if (k->klik > 1.05f) { k->klik = 0; p->s.di("kaset_gulung", poros, .55f, 6, float(UtilityFunctions::randf_range(.92, 1.1))); }
		V3 h = poros + kn * (std::sin(k->s) * jari) + at * (std::cos(k->s) * jari) + sumbu * .03f; Sikap s; s.p = p->p.tangan->ke_kamera(h + sumbu * .05f - at * .035f); s.jari = V3(-.25f, .25f, -1); s.telapak = V3(-.55f, -.75f, -.1f); s.g = "cubit"; p->p.tangan->sikap(KANAN, s, 22); Sikap l; l.p = p->p.tangan->ke_kamera(poros - kn * .19f + sumbu * .02f - at * .02f); l.jari = V3(.2f, .3f, -1); l.telapak = V3(1, -.1f, 0); l.g = "pegangan_pintu"; p->p.tangan->sikap(KIRI, l, 7);
		if (t.aksi && t.t > .5f) p->akhiri_tugas(false); };
	q.bot = [=](Tugas &t, float dt) { t.tekan = true; t.geser = V2(std::cos(k->s), std::sin(k->s)) * dt * 1.5f; }; return q;
}
void Goyah::maju(float dt, float hebat) { t += dt; sentak = std::max(0.f, sentak - dt * 1.6f); s = V2(std::sin(t * 1.7f) * .5f + std::sin(t * 4.3f + 1) * .3f, std::sin(t * 2.3f + 2) * .4f + std::sin(t * 5.1f) * .25f) * hebat + V2(std::sin(t * 23), std::cos(t * 19)) * sentak * .3f; }

Ref<Texture2D> foto_cerita(const std::string &n) { String j = String("res://aset/foto/") + n.c_str() + ".jpg"; if (!ResourceLoader::get_singleton()->exists(j)) return Ref<Texture2D>(); return tekstur(j); }
void isi_layar_hp(Node3D *hp, const std::string &g) {
	Ref<Texture2D> f = foto_cerita(g); if (!hp || f.is_null()) return; Ref<StandardMaterial3D> b; b.instantiate(); b->set_shading_mode(BaseMaterial3D::SHADING_MODE_UNSHADED); b->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, f); b->set_albedo(Color(.82f, .82f, .82f)); tiap_mesh(hp, [&](MeshInstance3D *m) { if (String(m->get_name()).begins_with("layar")) m->set_material_override(b); });
}
MeshInstance3D *lembar_gambar(Node3D *induk, Transform3D t, V2 u, const Ref<Texture2D> &g, Ref<StandardMaterial3D> *b, bool nyala) {
	Ref<QuadMesh> q; q.instantiate(); q->set_size(u); Ref<StandardMaterial3D> m; m.instantiate(); if (g.is_valid()) m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, g); else m->set_albedo(Color(.62f, .59f, .52f)); m->set_roughness(.42f); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); if (nyala) { m->set_feature(BaseMaterial3D::FEATURE_EMISSION, true); if (g.is_valid()) m->set_texture(BaseMaterial3D::TEXTURE_EMISSION, g); m->set_emission_energy_multiplier(.8f); } q->set_material(m); MeshInstance3D *n = memnew(MeshInstance3D); n->set_mesh(q); n->set_transform(t); induk->add_child(n); if (b) *b = m; return n;
}

MeshInstance3D *kain_lembut(Node3D *induk, Transform3D t, float w, float l, const std::string &m, Color c, std::function<float(float, float)> f, int nx, int nz) {
	Ref<SurfaceTool> s; s.instantiate(); s->begin(Mesh::PRIMITIVE_TRIANGLES); auto P = [&](int i, int j) { float x = w * i / nx, z = l * j / nz; s->set_color(c); s->set_uv(V2(x, z)); s->add_vertex(V3(x, f(x, z), z)); }; s->set_smooth_group(0);
	for (int j = 0; j <= nz; j++) for (int i = 0; i <= nx; i++) P(i, j); for (int j = 0; j < nz; j++) for (int i = 0; i < nx; i++) { int a = j * (nx + 1) + i; for (int k : { a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1 }) s->add_index(k); }
	s->generate_normals(); s->generate_tangents(); Ref<ArrayMesh> am = s->commit(); am->surface_set_material(0, bahan(m)); MeshInstance3D *n = memnew(MeshInstance3D); n->set_mesh(am); n->set_transform(t); induk->add_child(n); return n;
}
void Bayangan::buat(Node3D *akar) { s = new Sosok(akar, "monster/alpa"); s->b->lapisan(LAPIS_PANTUL, false); l = memnew(OmniLight3D); l->set_color(Color(.72f, .85f, 1)); l->set_param(Light3D::PARAM_RANGE, 1.6f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); l->set_cull_mask(LAPIS_PANTUL); l->set_param(Light3D::PARAM_ENERGY, 0); akar->add_child(l); }
/** Cahaya tipis yang hanya mengenai pantulannya, supaya wajahnya terbaca. */
void Bayangan::sinari(V3 cermin) { V3 m = s->muka(); l->set_global_position(m + (cermin - m).normalized() * .4f + V3(0, .12f, 0)); l->set_param(Light3D::PARAM_ENERGY, terang); l->set_visible(s->ada); }
/** Kepalanya mengikuti kepala pemain: menoleh ke tempat pemain menoleh. */
void Bayangan::maju(float dt, Pemain &p, float dasar, V3 cermin, const std::string &pose) { if (!s) return; V3 q = p.kamera->get_global_position(); V3 f = -p.kamera->get_global_transform().basis.get_column(2); q.y = dasar; if (!s->ada) s->taruh(q, 0, pose); s->pos = q - V3(f.x, 0, f.z) * .06f; s->hadap = std::atan2(f.x, f.z); s->pose(pose, .3f); s->maju(dt, cermin, 1); sinari(cermin); }
