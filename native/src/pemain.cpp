#include "pemain.h"
#include "gang.h"
#include <godot_cpp/classes/capsule_shape3d.hpp>
#include <godot_cpp/classes/collision_shape3d.hpp>
#include "kit.h"
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/gltf_document.hpp>
#include <godot_cpp/classes/gltf_state.hpp>
#include <godot_cpp/classes/kinematic_collision3d.hpp>
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>

constexpr uint32_t LAPIS_TUBUH = 1 << 1, LAPIS_TANGAN = 1 << 2; // lapis gambar: tubuh sendiri tidak boleh menghalangi senter sendiri
static void setiap(Node *n, const std::function<void(MeshInstance3D *)> &f) { if (auto *m = Object::cast_to<MeshInstance3D>(n)) f(m); for (int i = 0; i < n->get_child_count(); i++) setiap(n->get_child(i), f); }
/** Lengan kanan dari tools/blender/tangan.py: pergelangan di titik nol, lengan ke +z, jari ke -z. */
static Node3D *muat_tangan(const char *nama) {
	Node3D *n = memnew(Node3D); const String f = String("res://aset/tangan/") + nama + ".glb"; if (!FileAccess::file_exists(f)) return n; Ref<GLTFDocument> d; d.instantiate(); Ref<GLTFState> s; s.instantiate(); if (d->append_from_file(f, s) != OK) return n; Node *g = d->generate_scene(s); n->add_child(g);
	Ref<StandardMaterial3D> m; m.instantiate(); const String o = "res://aset/orang/mahasiswi_hoodie/"; m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur(o + String("badan.jpg"))); m->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); m->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur(o + String("badan_n.jpg"))); m->set_albedo(Color(.95f, .9f, .86f)); m->set_roughness(.8f); m->set_specular(.3f); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED);
	setiap(g, [&](MeshInstance3D *x) { for (int i = 0; i < x->get_mesh()->get_surface_count(); i++) x->set_surface_override_material(i, m); }); return n;
}

static bool a_diam(const Masukan &m) { return m.arah.length() < .05f; }

Pemain::Pemain(Node3D *n) {
	tubuh = memnew(CharacterBody3D); CollisionShape3D *c = memnew(CollisionShape3D); Ref<CapsuleShape3D> k; k.instantiate(); k->set_radius(.26f); k->set_height(1.5f); c->set_shape(k); c->set_position(V3(0, .95f, 0)); tubuh->add_child(c);
	tubuh->set_collision_layer(LAPIS_ORANG); tubuh->set_collision_mask(LAPIS_LANGKAH | LAPIS_KAMERA); tubuh->set_motion_mode(CharacterBody3D::MOTION_MODE_FLOATING); tubuh->set_wall_min_slide_angle(0); n->add_child(tubuh);
	badan = new Orang(n, "mahasiswi_hoodie"); badan->gerak("f_idle_breathe_01"); badan->maju(0); tubuh_tampak(false);
	kamera = memnew(Camera3D); kamera->set_near(.035f); kamera->set_far(420); n->add_child(kamera); kamera->make_current();
	senter = memnew(SpotLight3D); senter->set_color(Color(1, .93f, .8f)); senter->set_param(Light3D::PARAM_RANGE, 20); senter->set_param(Light3D::PARAM_SPOT_ANGLE, 26); senter->set_param(Light3D::PARAM_SPOT_ATTENUATION, 1.1f); senter->set_param(Light3D::PARAM_ATTENUATION, .9f); senter->set_param(Light3D::PARAM_ENERGY, 0); senter->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1.4f); senter->set_shadow(true); senter->set_visible(false); senter->set_shadow_caster_mask(~(LAPIS_TUBUH | LAPIS_TANGAN)); senter->set_cull_mask(~LAPIS_TANGAN); n->add_child(senter);
	tangan_senter = muat_tangan("senter"); kamera->add_child(tangan_senter); { Node3D *q = memnew(Node3D); Kit k(q); const V3 a(.075f, -.047f, -.078f), b(-.135f, -.047f, -.078f); V3 d = (b - a).normalized(); k.silinder("plastik", W(0x15171a), a, b, .0145f, -1, 18); for (int i = 0; i < 6; i++) k.silinder("karet", W(0x0b0c0d), a + d * (.012f + i * .012f), a + d * (.018f + i * .012f), .0156f, -1, 18); k.silinder("plastik", W(0x15171a), b, b + d * .035f, .0145f, .024f, 20); k.silinder("krom", W(0x9a9ea4), b + d * .035f, b + d * .043f, .0245f, -1, 20); k.bola("bintang", Color(1, .95f, .85f, 1), b + d * .0425f, V3(.003f, .018f, .018f), 14); k.jadi(false); tangan_senter->add_child(q); }
	tangan_rokok = muat_tangan("rokok"); kamera->add_child(tangan_rokok); { Node3D *q = memnew(Node3D); Kit k(q); const V3 a(-.01f, -.045f, -.105f), b = V3(-.012f, -.052f, -.158f); V3 d = (b - a).normalized(); k.silinder("kertas", W(0xc98a3a), a - d * .02f, a, .0043f, -1, 10); k.silinder("kertas", W(0xf2eee2), a, b, .0042f, -1, 10); k.bola("bintang", Color(1, .3f, .1f, 1), b, V3(.0042f, .0042f, .0042f), 8); k.jadi(false); tangan_rokok->add_child(q); }
	for (Node3D *q : { tangan_senter, tangan_rokok }) { setiap(q, [](MeshInstance3D *m) { m->set_layer_mask(LAPIS_TANGAN); m->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); }); q->set_visible(false); }
	OmniLight3D *o = memnew(OmniLight3D); o->set_color(Color(1, .93f, .84f)); o->set_param(Light3D::PARAM_ENERGY, .09f); o->set_param(Light3D::PARAM_RANGE, .9f); o->set_cull_mask(LAPIS_TANGAN); o->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); o->set_position(V3(-.1f, .25f, .1f)); kamera->add_child(o); // tangan tidak pernah hitam total
}
void Pemain::pindah(V3 p, float h) { posisi = lalu = p; y = y_lalu = p.x > 200 ? pijak(p.x, p.z, p.y) : pijak(p.x, p.z); sembunyi = dipaksa = false; tenaga = udara = 1; posisi.y = lalu.y = y; tubuh->set_global_position(posisi); hadap = hadap_lalu = h; yaw = h + PI; pitch = -.05f; kecepatan = V3(); yaw_lalu = yaw; pitch_lalu = pitch; seret = V2(); }
void Pemain::tubuh_tampak(bool ya) { setiap(badan->akar, [ya](MeshInstance3D *m) { m->set_layer_mask(ya ? 1 : LAPIS_TUBUH); m->set_cast_shadows_setting(ya ? GeometryInstance3D::SHADOW_CASTING_SETTING_ON : GeometryInstance3D::SHADOW_CASTING_SETTING_SHADOWS_ONLY); }); }
void Pemain::lihat(V2 g) { if (di_depan) { cermin.x = jepit(cermin.x + g.x, -.75f, .75f); cermin.y = jepit(cermin.y + g.y, -.4f, .4f); return; } if (dipaksa) return; yaw -= g.x; pitch = jepit(pitch - g.y, -1.3f, 1.2f); if (sembunyi) { yaw = yaw_sembunyi + jepit(std::remainder(yaw - yaw_sembunyi, 2 * PI), -.62f, .62f); pitch = jepit(pitch, -.3f, .3f); } }
void Pemain::masuk(V3 m, float w) { sembunyi = true; mata_sembunyi = m; yaw = yaw_sembunyi = w; pitch = 0; kecepatan = V3(); laju = 0; }
void Pemain::keluar(V3 p) { float w = yaw; float u = udara, e = tenaga; pindah(p, w + PI); yaw = w; udara = u; tenaga = e; }
void Pemain::paksa(V3 d, V3 k, float f) { dipaksa = true; dari_paksa = d; ke_paksa = k; fov_paksa = f; }
void Pemain::hadap_ke(V3 p, float l, float dt) { V3 d = p - posisi; hadap = sudut_dekat(hadap, std::atan2(d.x, d.z), l, dt); }
void Pemain::set_senter(bool ya) { nyala_senter = ya; }
void Pemain::set_hp(bool ya) { memotret = ya; }

void Pemain::fisika(float dt, const Masukan &m) {
	lalu = posisi; y_lalu = y; hadap_lalu = hadap; bool diam = a_diam(m); mengendap = m.pelan && !m.lari && !diam; bool lari = m.lari && !memotret && !lelah && !diam && !terkunci && !sembunyi;
	tenaga = jepit(tenaga + (lari && !kebal_lelah ? -dt / 7.5f : dt / (diam ? 5.5f : 8.f))); if (tenaga <= 0) lelah = true; if (tenaga > .38f) lelah = false; tahan_napas = m.napas && udara > 0 && !lari; udara = jepit(udara + (tahan_napas ? -dt / 6.5f : dt / 4.f)); if (sembunyi) return;
	V3 mau; V2 a = m.arah; if (a.length() > 1) a = a.normalized();
	if (!terkunci && a.length() > .05f) { V3 d = depan(), s(-d.z, 0, d.x); float v = lari ? 4.25f : memotret ? 1.1f : mengendap ? .85f : lelah ? 1.55f : 1.85f; mau = (d * a.y + s * a.x) * v; }
	kecepatan = V3(dekati(kecepatan.x, mau.x, 9, dt), 0, dekati(kecepatan.z, mau.z, 9, dt));
	tubuh->set_global_position(posisi); tubuh->set_velocity(kecepatan); tubuh->move_and_slide(); posisi = tubuh->get_global_position(); V3 nyata = (posisi - lalu) / dt; nyata.y = 0;
	float dari = posisi.x > 200 ? y : 1e9f, g = pijak(posisi.x, posisi.z, dari); if (g - y > .75f) { posisi.x = lalu.x; posisi.z = lalu.z; g = pijak(posisi.x, posisi.z, dari); } y = dekati(y, g, g > y ? 16 : 11, dt); posisi.y = y;
	laju = dekati(laju, nyata.length(), 12, dt);
	if (memotret) hadap = sudut_dekat(hadap, yaw + PI, 12, dt); else if (mau.length() > .2f) hadap = sudut_dekat(hadap, std::atan2(kecepatan.x, kecepatan.z), 10, dt);
	if (laju > .5f) { float l = tapak; tapak += laju * dt / (laju > 3 ? 1.28f : .76f); if (int(l) != int(tapak) && langkah) langkah(laju > 3 ? 1.f : mengendap ? .16f : .55f); }
}
void Pemain::tampil(float dt, float f) {
	t += dt; V3 p = lalu.lerp(posisi, f); p.y = campur(y_lalu, y, f); float h = hadap_lalu + std::remainder(hadap - hadap_lalu, 2 * PI) * f;
	// Tubuh: hanya bayangan, sedikit di belakang mata.
	V3 mundur(std::sin(yaw), 0, std::cos(yaw)); badan->akar->set_transform(letak(p + mundur * .1f, laju > .3f ? h : yaw + PI)); if (laju > 2.7f) badan->gerak("m_run_neutral", laju / 3.06f, .25f); else if (laju > .25f) badan->gerak("f_walk_neutral", std::max(.55f, laju / 1.3f), .25f); else badan->gerak("f_idle_breathe_01", 1, .3f); badan->maju(dt); badan->tampil(di_depan || (!sembunyi && !dipaksa)); if (di_depan) { static V2 hl; static float bl = 0; hl = hl.lerp(cermin, 1 - std::exp(-9 * dt)); bl = dekati(bl, mulut_buka, 16, dt); badan->lipat("Neck", V3(hl.y * .4f, hl.x * .45f, 0)); badan->lipat("Head", V3(hl.y * .6f, hl.x * .55f, std::sin(t * .8f) * .03f)); badan->lipat("MJaw", V3(bl * .13f, 0, 0)); }
	if (menatap) { V3 d = yaw_sasaran - (p + V3(0, tinggi_mata, 0)); yaw = sudut_dekat(yaw, std::atan2(-d.x, -d.z), 3.2f, dt); pitch = dekati(pitch, jepit(std::atan2(d.y, std::hypot(d.x, d.z)), -1, 1), 3.2f, dt); }
	// Mata: tinggi menurut sikap, naik turun seirama langkah, napas saat diam.
	tinggi_mata = dekati(tinggi_mata, mengendap ? 1.06f : memotret ? 1.52f : 1.56f, 7, dt); float jl = jepit(laju / 1.85f), lr = jepit((laju - 2.2f) / 2); goyang = dekati(goyang, jl, 8, dt); float ay = -std::cos(tapak * 2 * PI) * campur(.016f, .038f, lr) * goyang, ax = std::sin(tapak * PI) * campur(.012f, .026f, lr) * goyang, na = std::sin(t * (tenaga < .4f ? 4.4f : 1.5f)) * (tenaga < .4f ? .009f : .0035f);
	Basis b = Basis(V3(0, 1, 0), yaw) * Basis(V3(1, 0, 0), pitch); V3 g(std::sin(t * 31), std::sin(t * 27 + 1), std::sin(t * 23 + 2)); guncang = dekati(guncang, 0, 2.5f, dt); float gm = gemetar ? .0022f : 0;
	V3 k = p + V3(0, tinggi_mata + ay + na, 0) + b.xform(V3(ax, 0, 0)) + g * guncang * .035f; Basis kb = b * Basis::from_euler(V3(g.y * (guncang * .02f + gm), g.x * (guncang * .02f + gm), -std::sin(tapak * PI) * campur(.004f, .011f, lr) * goyang + g.z * guncang * .02f));
	kamera->set_transform(Transform3D(kb, k)); fov = dekati(fov, memotret ? 42.f : laju > 3 ? 74.f : 67.f, 5, dt); kamera->set_fov(fov);
	if (sembunyi) { float nf = tahan_napas ? .002f : .008f; kamera->set_transform(Transform3D(b, mata_sembunyi + V3(std::sin(t * 33) * guncang * .02f, std::sin(t * 1.9f) * nf + std::sin(t * 29) * guncang * .02f, 0))); kamera->set_fov(66); }
	if (dipaksa) { Transform3D q; q.origin = dari_paksa + g * (.004f + guncang * .02f); q = q.looking_at(ke_paksa + g * (.004f + guncang * .03f), V3(0, 1, 0)); kamera->set_transform(q); kamera->set_fov(fov_paksa); }
	// Tangan tertinggal sedikit di belakang gerak kepala.
	V2 gs(std::remainder(yaw - yaw_lalu, 2 * PI), pitch - pitch_lalu); yaw_lalu = yaw; pitch_lalu = pitch; seret = seret * std::exp(-9 * dt) + gs; seret = V2(jepit(seret.x, -.35f, .35f), jepit(seret.y, -.3f, .3f)); bool bebas = !sembunyi && !dipaksa && !memotret;
	n_senter = dekati(n_senter, nyala_senter && bebas ? 1.f : 0.f, 9, dt); n_rokok = dekati(n_rokok, ada_rokok && bebas ? 1.f : 0.f, 6, dt); n_isap = dekati(n_isap, merokok ? 1.f : 0.f, 4, dt); V3 ayun(seret.x * .11f + ax * .8f, -seret.y * .09f - std::abs(ay) * .5f + na, 0);
	{ // sumbu tangan disusun dari arah sorot dan arah siku
		V3 so = V3(-.06f - seret.x * .5f, .06f - seret.y * .5f, -1).normalized(), si = V3(.8f, -.62f, 0); si = (si - so * si.dot(so)).normalized(); Basis bt; bt.set_column(0, -so); bt.set_column(1, si.cross(-so)); bt.set_column(2, si); V3 pusat(.19f, -.175f - (1 - n_senter) * .3f, -.36f);
		tangan_senter->set_visible(n_senter > .02f); tangan_senter->set_transform(Transform3D(bt, pusat + ayun - bt.xform(V3(-.03f, -.047f, -.078f)))); }
	tangan_rokok->set_visible(n_rokok > .02f); tangan_rokok->set_transform(Transform3D(Basis::from_euler(V3(.75f + n_isap * .35f - seret.y * .4f, campur(.25f, .75f, n_isap) + seret.x * .4f, .5f)).scaled(V3(-1, 1, 1)), V3(campur(-.2f, -.1f, n_isap), campur(-.24f, -.2f, n_isap) - (1 - n_rokok) * .3f, campur(-.36f, -.24f, n_isap)) + ayun * 1.1f));
	// Senter: keluar dari tangan, mengejar arah pandang.
	Basis kini = senter->get_transform().basis; senter->set_transform(Transform3D(Basis(kini.get_rotation_quaternion().slerp(kb.get_rotation_quaternion(), 1 - std::exp(-13 * dt))), k + kb.xform(V3(.17f, -.17f, -.3f)))); float e = dekati(senter->get_param(Light3D::PARAM_ENERGY), nyala_senter ? 5.0f : 0, 20, dt); senter->set_param(Light3D::PARAM_ENERGY, e * (std::sin(t * 3.1f) * std::sin(t * 7.7f) > .93f ? .6f : 1)); senter->set_visible(e > .05f && !sembunyi);
}

std::string Pemain::benturan() const { std::string h = "v" + std::to_string(kecepatan.length()).substr(0, 4); for (int i = 0; i < tubuh->get_slide_collision_count(); i++) { Ref<KinematicCollision3D> k = tubuh->get_slide_collision(i); Node3D *n = Object::cast_to<Node3D>(k->get_collider_shape()); V3 a = k->get_normal(), p = n ? n->get_global_position() : V3(); h += " [n " + std::to_string(int(a.x * 9)) + "," + std::to_string(int(a.y * 9)) + "," + std::to_string(int(a.z * 9)) + " pusat " + std::to_string(p.x - 400).substr(0, 5) + "," + std::to_string(p.y).substr(0, 5) + "," + std::to_string(p.z).substr(0, 5) + "]"; } return h; }
