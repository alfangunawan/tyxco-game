#include "cermin.h"
#include <cstdlib>
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/quad_mesh.hpp>
#include <godot_cpp/classes/viewport_texture.hpp>

Cermin::Cermin(Node3D *n, Transform3D t, V2 u, int px, const Ref<Environment> &env) : ukuran(u) {
	simpul = memnew(Node3D); n->add_child(simpul); simpul->set_transform(t); v = memnew(SubViewport); v->set_size(Vector2i(px, std::max(16, int(px * u.y / u.x)))); v->set_update_mode(SubViewport::UPDATE_DISABLED); v->set_msaa_3d(Viewport::MSAA_2X); v->set_positional_shadow_atlas_size(1024); simpul->add_child(v);
	kamera = memnew(Camera3D); kamera->set_cull_mask(0xFFFFFu & ~(1u << 1) & ~(1u << 2)); v->add_child(kamera); if (env.is_valid()) { Ref<Environment> e = env->duplicate(); e->set_volumetric_fog_enabled(false); e->set_ssr_enabled(false); e->set_ssil_enabled(false); e->set_ssao_enabled(false); e->set_glow_enabled(false); e->set_adjustment_enabled(false); e->set_tonemapper(Environment::TONE_MAPPER_LINEAR); e->set_tonemap_exposure(1); kamera->set_environment(e); asal = env; punya = e; }
	bahan_.instantiate(); bahan_->set_shader(ResourceLoader::get_singleton()->load("res://shader/cermin.gdshader")); bahan_->set_shader_parameter("gambar", v->get_texture()); Ref<QuadMesh> q; q.instantiate(); q->set_size(u); q->set_material(bahan_); kaca = memnew(MeshInstance3D); kaca->set_mesh(q); kaca->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); simpul->add_child(kaca);
}
Cermin::~Cermin() {}
void Cermin::kotor(float b, float g) { bahan_->set_shader_parameter("buram", b); bahan_->set_shader_parameter("gelap", g); }
void Cermin::maju(const Transform3D &m, bool nyala, float jauh) {
	Transform3D t = simpul->get_global_transform().orthonormalized(); V3 e = t.affine_inverse().xform(m.origin), a = -m.basis.get_column(2); V3 ke = t.origin - m.origin; terlihat = nyala && simpul->is_visible_in_tree() && e.z > .03f && ke.length() < jauh && (ke.length() < 1.2f || ke.normalized().dot(a) > .25f);
	v->set_update_mode(terlihat ? SubViewport::UPDATE_ALWAYS : SubViewport::UPDATE_DISABLED); if (!terlihat) return;
	static const char *simpan = getenv("CERMIN"); if (simpan) { static int n = 0; if (++n % 40 == 0) v->get_texture()->get_image()->save_png(String(simpan) + "/cermin" + String::num_int64(n / 40).pad_zeros(3) + ".png"); }
	if (punya.is_valid()) { punya->set_bg_energy_multiplier(asal->get_bg_energy_multiplier()); punya->set_ambient_light_energy(asal->get_ambient_light_energy()); punya->set_ambient_light_color(asal->get_ambient_light_color()); punya->set_fog_enabled(asal->is_fog_enabled()); punya->set_fog_density(asal->get_fog_density()); punya->set_fog_light_color(asal->get_fog_light_color()); punya->set_fog_light_energy(asal->get_fog_light_energy()); } // cahaya tiap bab berganti
	Basis b; b.set_column(0, -t.basis.get_column(0)); b.set_column(1, t.basis.get_column(1)); b.set_column(2, -t.basis.get_column(2)); kamera->set_global_transform(Transform3D(b, t.xform(V3(e.x, e.y, -e.z)))); kamera->set_frustum(ukuran.y * lebar, V2(e.x, -e.y), std::max(.03f, e.z + .004f), 60);
}
