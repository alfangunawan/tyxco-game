#include "vario.h"
#include "bab2.h"
#include "gang.h"

Vario::Vario(Node3D *induk) {
	akar = memnew(Node3D); induk->add_child(akar); bool ada = false; Node3D *b = muat_benda("vario", &ada); akar->add_child(b);
	for (const char *x : { "badan", "setang", "roda_depan", "roda_belakang", "kaca_spion_kiri", "kaca_spion_kanan", "layar_panel", "kunci", "tombol_starter", "tuas_rem_kiri", "tuas_rem_kanan", "grip_kanan", "standar", "mata_pengendara", "tangan_kiri", "tangan_kanan", "lampu", "boncengan" }) { Node3D *q = ada ? cari_simpul(b, x) : nullptr; n[x] = q; if (q) diam[x] = q->get_transform(); }
	lampu = memnew(SpotLight3D); lampu->set_color(Color(1, .97f, .9f)); lampu->set_param(Light3D::PARAM_ENERGY, 7.5f); lampu->set_param(Light3D::PARAM_RANGE, 62); lampu->set_param(Light3D::PARAM_ATTENUATION, .62f); lampu->set_param(Light3D::PARAM_SPOT_ANGLE, 34); lampu->set_param(Light3D::PARAM_SPOT_ATTENUATION, .7f); lampu->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, .8f); lampu->set_shadow(true); lampu->set_transform(Transform3D(Basis::looking_at(V3(0, -.13f, 1)), akar->get_global_transform().xform_inv(titik("lampu")) + V3(0, 0, .12f))); akar->add_child(lampu); lampu->set_visible(false);
	V3 lp = akar->get_global_transform().xform_inv(titik("layar_panel")); cahaya_panel = memnew(OmniLight3D); cahaya_panel->set_color(Color(.55f, .8f, 1)); cahaya_panel->set_param(Light3D::PARAM_RANGE, .7f); cahaya_panel->set_param(Light3D::PARAM_ENERGY, .22f); cahaya_panel->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); cahaya_panel->set_position(lp + V3(0, .12f, -.1f)); akar->add_child(cahaya_panel); cahaya_panel->set_visible(false);
	Node3D *in = n["layar_panel"] ? Object::cast_to<Node3D>(n["layar_panel"]->get_parent()) : akar; Transform3D pr = in == akar ? Transform3D(Basis::from_euler(V3(-.95f, PI, 0)), lp + V3(0, .01f, 0)) : akar->get_global_transform().affine_inverse() * in->get_global_transform(); (void)pr;
	for (int i : { 0, 1 }) { Label3D *l = memnew(Label3D); l->set_draw_flag(Label3D::FLAG_SHADED, false); l->set_font_size(i ? 34 : 96); l->set_pixel_size(.00036f); l->set_modulate(Color(.75f, .92f, 1)); l->set_outline_size(0); l->set_render_priority(2); akar->add_child(l); l->set_transform(Transform3D(Basis::from_euler(V3(-.95f, PI, 0)), lp + V3(0, .006f - i * .016f, -.004f - i * .012f))); l->set_visible(false); tulisan[i] = l; }
}
Node3D *Vario::simpul(const std::string &x) const { auto i = n.find(x); return i == n.end() ? nullptr : i->second; }
Transform3D Vario::rangka(const std::string &x) const {
	if (Node3D *q = simpul(x)) return q->get_global_transform();
	static const std::map<std::string, V3> D = { { "mata_pengendara", V3(0, 1.28f, -.28f) }, { "tangan_kiri", V3(.32f, 1.0f, .2f) }, { "tangan_kanan", V3(-.32f, 1.0f, .2f) }, { "lampu", V3(0, .62f, .56f) }, { "boncengan", V3(0, .84f, -.62f) }, { "kunci", V3(-.09f, .86f, .3f) }, { "layar_panel", V3(0, 1.0f, .32f) }, { "tuas_rem_kiri", V3(.28f, 1.0f, .27f) }, { "tuas_rem_kanan", V3(-.28f, 1.0f, .27f) }, { "tombol_starter", V3(-.22f, 1.02f, .19f) }, { "grip_kanan", V3(-.33f, 1.0f, .2f) }, { "kaca_spion_kiri", V3(.3f, 1.24f, .26f) }, { "kaca_spion_kanan", V3(-.3f, 1.24f, .26f) }, { "setang", V3(0, .95f, .3f) } };
	auto i = D.find(x); return akar->get_global_transform() * Transform3D(Basis(), i == D.end() ? V3(0, .8f, 0) : i->second);
}
V3 Vario::titik(const std::string &x) const { return rangka(x).origin; }
void Vario::panel(const std::string &a, const std::string &b) { tulisan[0]->set_text(a.c_str()); tulisan[1]->set_text(b.c_str()); }
void Vario::maju(float dt) {
	t += dt; putar += laju * dt / .28f; auto P = [&](const char *x, Basis b) { if (Node3D *q = n[x]) q->set_transform(diam[x] * Transform3D(b, V3())); };
	P("kunci", Basis(V3(0, 1, 0), -kontak * 1.35f)); P("setang", Basis(V3(0, 1, 0), setang)); P("roda_depan", Basis(V3(1, 0, 0), putar)); P("roda_belakang", Basis(V3(1, 0, 0), putar)); P("tuas_rem_kiri", Basis(V3(0, 1, 0), rem * .28f)); P("tuas_rem_kanan", Basis(V3(0, 1, 0), -rem * .15f)); P("grip_kanan", Basis(V3(1, 0, 0), -gas * .9f)); P("standar", Basis(V3(1, 0, 0), (1 - standar) * 1.5f));
	if (Node3D *q = n["tombol_starter"]) { Transform3D d = diam["tombol_starter"]; q->set_transform(d.translated_local(V3(0, -starter * .003f, 0))); }
	bool k = kontak > .9f; float gt = nyala ? std::sin(t * 61) * .0012f : 0; akar->set_transform(letak(pos + V3(0, gt, 0), arah) * Transform3D(Basis(V3(0, 0, 1), -.09f * standar + miring), V3()));
	lampu->set_visible(k); lampu->set_param(Light3D::PARAM_ENERGY, nyala ? 9 : 4.5f - starter * 3.2f * (.5f + .5f * std::sin(t * 30))); cahaya_panel->set_visible(k); for (auto *l : tulisan) l->set_visible(k);
}

void pegang_setang(Cerita &c, Vario &v, bool ki, bool ka) {
	V3 dp(std::sin(v.arah), 0, std::cos(v.arah)), at(0, 1, 0), maju = v.titik("mata_pengendara") - c.p.kamera->get_global_position(); if (v.laju > .5f && maju.length() < 12) dp = dp + maju / .075f; // kamera baru menyusul di akhir bingkai ini
	if (ki) { Sikap s; s.p = c.p.tangan->ke_kamera(v.titik("tangan_kiri") + at * .035f - dp * .075f); s.jari = V3(.1f, -.12f, -1); s.telapak = V3(.15f, -1, -.1f); s.g = "setang"; c.p.tangan->sikap(KIRI, s, 16); }
	if (ka) { Sikap s; s.p = c.p.tangan->ke_kamera(v.titik("tangan_kanan") + at * .035f - dp * .075f); s.jari = V3(-.1f, -.12f - v.gas * .5f, -1); s.telapak = V3(-.15f, -1, -.1f + v.gas * .4f); s.g = "setang"; c.p.tangan->sikap(KANAN, s, 16); }
}
void nyalakan_vario(Cerita &c, Vario &v, std::function<void(int)> gagal, std::function<void()> f) {
	struct K { int fase = 0, coba = 0; float tarik = 0, tekan = 0; }; auto k = std::make_shared<K>(); Cerita *p = &c; Vario *m = &v; v.kontak = v.rem = v.gas = 0; v.nyala = false; v.panel("0", "17.204 km"); V3 dp(std::sin(v.arah), 0, std::cos(v.arah));
	c.p.fokus(v.titik("mata_pengendara"), v.titik("layar_panel") + dp * .45f - V3(0, .02f, 0), 64, 2.4f, .22f); Tugas t; t.id = "vario"; t.petunjuk = "Tahan klik kiri, putar tetikus ke kanan: kunci kontak";
	auto genggam = [p, m](bool ki, bool ka) { pegang_setang(*p, *m, ki, ka); };
	t.maju = [=](Tugas &q, float dt) {
		V2 g = q.geser;
		if (k->fase == 0) { genggam(true, false); Sikap s; s.p = p->p.tangan->ke_kamera(m->titik("kunci") + V3(0, .075f, 0) - dp * .1f); s.jari = V3(.05f, -.55f, -.8f); s.telapak = V3(-1 + m->kontak * .9f, -.2f - m->kontak * .7f, 0); s.g = "kunci"; p->p.tangan->sikap(KANAN, s, 10);
			if (q.tekan && q.t > .7f) m->kontak = jepit(m->kontak + g.x * 1.7f); else m->kontak = m->kontak > .5f ? m->kontak : dekati(m->kontak, 0, 6, dt); q.n = m->kontak * .3f; if (m->kontak >= 1) { k->fase = 1; p->s.putar("vario_kunci", .9f); p->nanti(.15f, [p]() { p->s.putar("vario_panel", .5f); }); q.petunjuk = "Tahan klik kiri: rem      Tahan E: starter"; } return; }
		genggam(true, true); m->rem = dekati(m->rem, q.tekan ? 1 : 0, 14, dt); if (q.baru_tekan()) p->s.putar("vario_rem", .4f); m->gas = jepit(m->gas + (q.tekan ? g.y * 1.6f : 0) - dt * .1f); if (k->tekan > 0) k->tekan -= dt;
		if (q.aksi && k->tekan <= 0) { if (m->rem < .6f) { p->a.celetuk("Remnya dulu."); p->s.putar("klik", .3f); } else { k->coba++; k->tekan = 1.7f; bool jadi = k->coba >= 2 && m->gas > .12f && m->gas < .75f; p->s.putar("vario_starter", .9f, jadi ? 1.f : .86f); m->starter = 1; int n = m->gas >= .75f ? 2 : m->gas <= .12f ? 1 : 0; p->nanti(jadi ? .75f : 1.1f, [=]() { m->starter = 0; if (jadi) { m->nyala = true; p->s.putar("vario_nyala", .9f); p->p.guncang = .25f; k->fase = 2; k->tarik = 0; } else if (gagal) gagal(k->coba == 1 ? 0 : n); }); if (k->coba == 1) q.petunjuk = "Tahan klik kiri (rem), tarik tetikus ke bawah sedikit (gas), lalu E (starter)"; } }
		if (k->fase == 2) { k->tarik += dt; q.n = std::min(.999f, .7f + k->tarik * .2f); if (k->tarik > 1.5f) q.n = 1; } else q.n = .3f + .1f * std::min(3, k->coba) + .2f * m->rem * std::min(1.f, m->gas * 4);
	};
	t.bot = [=](Tugas &q, float dt) { if (q.t < 1) return; q.tekan = true; if (k->fase == 0) q.geser = V2(dt * .9f, 0); else if (k->fase == 1) { q.geser = V2(0, m->gas < .3f ? dt * .8f : 0); q.aksi = m->rem > .8f && (k->coba < 1 || m->gas > .2f); } };
	t.selesai = [=]() { m->rem = m->gas = 0; if (f) f(); }; c.beri_tugas(std::move(t));
}
