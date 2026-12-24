#include "pemain.h"
#include "gang.h"
#include <godot_cpp/classes/capsule_shape3d.hpp>
#include <godot_cpp/classes/collision_shape3d.hpp>
#include <godot_cpp/classes/physics_direct_space_state3d.hpp>
#include <godot_cpp/classes/physics_shape_query_parameters3d.hpp>
#include <godot_cpp/classes/sphere_shape3d.hpp>
#include <godot_cpp/classes/kinematic_collision3d.hpp>
#include <godot_cpp/classes/world3d.hpp>

static bool a_diam(const Masukan &m) { return m.arah.length() < .05f; }

Pemain::Pemain(Node3D *n) {
	tubuh = memnew(CharacterBody3D); CollisionShape3D *c = memnew(CollisionShape3D); Ref<CapsuleShape3D> k; k.instantiate(); k->set_radius(.26f); k->set_height(1.5f); c->set_shape(k); c->set_position(V3(0, .95f, 0)); tubuh->add_child(c);
	tubuh->set_collision_layer(LAPIS_ORANG); tubuh->set_collision_mask(LAPIS_LANGKAH | LAPIS_KAMERA); tubuh->set_motion_mode(CharacterBody3D::MOTION_MODE_FLOATING); tubuh->set_wall_min_slide_angle(0); n->add_child(tubuh);
	badan = new Orang(n, "raka", 1, Color(.82f, .84f, .88f)); badan->gerak("m_idle_breathe_01"); badan->maju(0);
	kamera = memnew(Camera3D); kamera->set_near(.06f); kamera->set_far(420); n->add_child(kamera); kamera->make_current();
	senter = memnew(SpotLight3D); senter->set_color(Color(1, .93f, .8f)); senter->set_param(Light3D::PARAM_RANGE, 20); senter->set_param(Light3D::PARAM_SPOT_ANGLE, 26); senter->set_param(Light3D::PARAM_SPOT_ATTENUATION, 1.1f); senter->set_param(Light3D::PARAM_ATTENUATION, .9f); senter->set_param(Light3D::PARAM_ENERGY, 0); senter->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1.4f); senter->set_shadow(true); senter->set_visible(false); n->add_child(senter);
}
void Pemain::pindah(V3 p, float h) { posisi = lalu = p; y = y_lalu = p.x > 200 ? pijak(p.x, p.z, p.y) : pijak(p.x, p.z); sembunyi = dipaksa = false; tenaga = udara = 1; posisi.y = lalu.y = y; tubuh->set_global_position(posisi); hadap = hadap_lalu = h; yaw = h + PI; pitch = -.05f; kecepatan = V3(); jarak = 1.2f; }
void Pemain::lihat(V2 g) { if (dipaksa) return; yaw -= g.x; pitch = jepit(pitch - g.y, -1.05f, .75f); if (sembunyi) { yaw = yaw_sembunyi + jepit(std::remainder(yaw - yaw_sembunyi, 2 * PI), -.62f, .62f); pitch = jepit(pitch, -.3f, .3f); } }
void Pemain::masuk(V3 m, float w) { sembunyi = true; mata_sembunyi = m; yaw = yaw_sembunyi = w; pitch = 0; kecepatan = V3(); laju = 0; }
void Pemain::keluar(V3 p) { float w = yaw; float u = udara, e = tenaga; pindah(p, w + PI); yaw = w; udara = u; tenaga = e; jarak = .4f; }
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
	badan->akar->set_transform(letak(p, h));
	if (memotret && laju < .3f) badan->gerak("m_cell_phone_textmessage", 1, .3f); else if (laju > 2.7f) badan->gerak("m_run_neutral", laju / 3.06f, .25f); else if (laju > .25f) badan->gerak(mengendap ? "m_walk_slow_01" : "m_walk_neutral", std::max(.55f, laju / 1.4f), .25f); else badan->gerak(merokok ? "m_drink_drinking" : gemetar ? "m_idle_nervous_01" : "m_idle_breathe_01", 1, .3f);
	if (menatap) { V3 d = yaw_sasaran - p; float y2 = std::atan2(-d.x, -d.z); yaw = sudut_dekat(yaw, y2 + .34f, 2.2f, dt); pitch = dekati(pitch, -.05f, 2, dt); }
	badan->toleh(menatap ? yaw_sasaran : p + V3(-std::sin(yaw), 1.55f + std::tan(pitch), -std::cos(yaw)) * 1.0f * 4 - V3(0, 4.6f, 0), menatap ? .9f : .45f); badan->maju(dt);
	// Kamera di balik bahu kanan.
	dekat = dekati(dekat, memotret ? 1.f : menatap ? .35f : 0.f, 6, dt); hayun += laju * dt * 4.1f; float ay = std::sin(hayun * 2) * .012f * jepit(laju / 2), ax = std::cos(hayun) * .012f * jepit(laju / 2);
	Basis b = Basis(V3(0, 1, 0), yaw) * Basis(V3(1, 0, 0), pitch); V3 pusat = p + V3(0, 1.5f, 0) + b.xform(V3(0, 0, 0)); V3 bahu = b.xform(V3(campur(sempit ? .4f : .5f, .3f, dekat), .1f, 0));
	auto ruang = kamera->get_world_3d()->get_direct_space_state(); Ref<SphereShape3D> bola; bola.instantiate(); bola->set_radius(.17f); Ref<PhysicsShapeQueryParameters3D> q; q.instantiate(); q->set_shape(bola); q->set_collision_mask(LAPIS_KAMERA);
	auto sapu = [&](V3 dari, V3 geser) { q->set_transform(Transform3D(Basis(), dari)); q->set_motion(geser); PackedFloat32Array r = ruang->cast_motion(q); return r.size() ? r[0] : 1.f; };
	bahu *= sapu(pusat, bahu); float ingin = campur(sempit ? 1.75f : 2.45f, .25f, dekat) + (laju > 3 ? .25f : 0); V3 mundur = b.xform(V3(0, 0, 1)) * ingin; float bisa = ingin * sapu(pusat + bahu, mundur); jarak = bisa < jarak ? dekati(jarak, bisa, 22, dt) : dekati(jarak, bisa, 4, dt); jarak = std::min(jarak, bisa + .02f);
	V3 k = pusat + bahu + b.xform(V3(ax, ay, jarak)); k += V3(std::sin(t * 31), std::sin(t * 27 + 1), std::sin(t * 23 + 2)) * guncang * .05f; guncang = dekati(guncang, 0, 2.5f, dt);
	Basis kb = b * Basis(V3(0, 0, 1), std::sin(hayun) * .003f * jepit(laju / 2)); kamera->set_transform(Transform3D(kb, k)); fov = dekati(fov, memotret ? 40.f : laju > 3 ? 64.f : 58.f, 5, dt); kamera->set_fov(fov); badan->tampil(jarak > .62f && !(memotret && dekat > .6f) && !sembunyi && !dipaksa);
	if (sembunyi) { float nf = tahan_napas ? .002f : .008f; kamera->set_transform(Transform3D(b, mata_sembunyi + V3(std::sin(t * 33) * guncang * .02f, std::sin(t * 1.9f) * nf + std::sin(t * 29) * guncang * .02f, 0))); kamera->set_fov(66); }
	if (dipaksa) { V3 g(std::sin(t * 47), std::sin(t * 53 + 1), std::sin(t * 41 + 2)); Transform3D q; q.origin = dari_paksa + g * .012f; q = q.looking_at(ke_paksa + g * .02f, V3(0, 1, 0)); kamera->set_transform(q); kamera->set_fov(fov_paksa); }
	// Senter di dada, mengikuti arah pandang dengan sedikit tertinggal.
	Transform3D s(b, p + V3(0, 1.32f, 0) + b.xform(V3(.16f, 0, -.25f))); Transform3D kini = senter->get_transform(); senter->set_transform(Transform3D(Basis(kini.basis.get_rotation_quaternion().slerp(s.basis.get_rotation_quaternion(), 1 - std::exp(-14 * dt))), s.origin)); float e = dekati(senter->get_param(Light3D::PARAM_ENERGY), nyala_senter ? 5.5f : 0, 20, dt); senter->set_param(Light3D::PARAM_ENERGY, e * (std::sin(t * 3.1f) * std::sin(t * 7.7f) > .93f ? .6f : 1)); senter->set_visible(e > .05f && !sembunyi);
}

std::string Pemain::benturan() const { std::string h = "v" + std::to_string(kecepatan.length()).substr(0, 4); for (int i = 0; i < tubuh->get_slide_collision_count(); i++) { Ref<KinematicCollision3D> k = tubuh->get_slide_collision(i); Node3D *n = Object::cast_to<Node3D>(k->get_collider_shape()); V3 a = k->get_normal(), p = n ? n->get_global_position() : V3(); h += " [n " + std::to_string(int(a.x * 9)) + "," + std::to_string(int(a.y * 9)) + "," + std::to_string(int(a.z * 9)) + " pusat " + std::to_string(p.x - 400).substr(0, 5) + "," + std::to_string(p.y).substr(0, 5) + "," + std::to_string(p.z).substr(0, 5) + "]"; } return h; }
