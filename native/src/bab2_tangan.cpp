// Pekerjaan tangan di bab 2: gembok angka di laci ibu kos dan sekring panel utama.
#include "bab2.h"
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/plane_mesh.hpp>
#include <godot_cpp/classes/resource_loader.hpp>

namespace {
constexpr float GIGI = 2 * PI / 10; constexpr const char *ANGKA = "1998";
/** Rangka menghadap `depan`: x ke kanan pemain, y ke atas, z ke pemain. */
Transform3D muka(V3 p, V3 depan) { V3 z = (depan - p); z.y = 0; z = z.normalized(); return Transform3D(Basis(V3(0, 1, 0).cross(z).normalized(), V3(0, 1, 0), z), p); }
Node3D *simpul(Node3D *i, V3 p = V3()) { Node3D *n = memnew(Node3D); i->add_child(n); n->set_position(p); return n; }
Node3D *sekring_baru() { Node3D *n = memnew(Node3D); Kit k(n); k.silinder("keramik", W(0xe8e2d2, .3f), V3(0, 0, .03f), V3(0, 0, -.012f), .021f, .021f, 20); k.cincin("keramik", W(0xd8d0bc, .3f), V3(0, 0, .02f), V3(0, 0, 1), .021f, .0025f, 20); k.silinder("krom", W(0xb58f45, .35f), V3(0, 0, -.012f), V3(0, 0, -.032f), .012f, .012f, 14); k.tulis("25 A", V3(0, 0, .0308f), .026f, .012f, W(0x5a1f1a), "papan"); k.jadi(); return n; }
} // namespace

void Bab2::susun_tangan() {
	Node3D *n = simpul(akar); n->set_global_transform(muka(T("laci"), T("laci_depan"))); alat.laci = n;
	{ Kit q(n); q.kotak("besi", W(0x3c4640, .5f), -.158f, .158f, -.112f, .078f, -.012f, -.004f, .002f); q.jadi(); }
	alat.geser = simpul(n); { Kit q(alat.geser); q.kotak("besi", W(0x66705f, .45f), -.146f, .146f, -.1f, .026f, -.004f, .006f, .003f); q.kotak("besi", W(0x59624f, .5f), -.14f, .14f, -.098f, -.093f, -.2f, 0, 0); for (float x : { -.14f, .136f }) q.kotak("besi", W(0x59624f, .5f), x, x + .004f, -.098f, -.03f, -.2f, 0, 0); q.kotak("besi", W(0x8b8d88, .3f), -.013f, .013f, -.03f, .02f, .006f, .009f, .001f); q.kotak("kertas", W(0xe4dcc2), -.13f, -.055f, -.03f, .002f, .006f, .0068f, 0); q.tulis("KUNCI", V3(-.0925f, -.014f, .0072f), .062f, .018f, W(0x3a2a20), "tebal"); q.jadi(); }
	alat.kunci = muat_benda("kunci_kos"); alat.geser->add_child(alat.kunci); alat.kunci->set_transform(Transform3D(Basis(V3(0, 1, 0), .7f), V3(.01f, -.088f, -.07f)));
	// Gembok kuningan empat roda, tergantung pada mata besi di badan kotak.
	{ Kit q(n); q.kotak("besi", W(0x8b8d88, .3f), -.011f, .011f, .034f, .056f, -.004f, .004f, .001f); q.cincin("krom", W(0x9a9c98, .35f), V3(0, .04f, .012f), V3(1, 0, 0), .0095f, .0026f, 18); q.jadi(); }
	alat.gembok = simpul(n, V3(0, .034f, .022f)); { Kit q(alat.gembok); const Color B = W(0xc49a4c, .55f); q.kotak("besi", B, -.05f, .05f, -.07f, -.0545f, -.014f, .014f, .003f); q.kotak("besi", B, -.05f, .05f, -.0375f, -.024f, -.014f, .014f, .003f); q.kotak("besi", B, -.05f, -.0425f, -.0545f, -.0375f, -.014f, .014f, 0); q.kotak("besi", B, .0425f, .05f, -.0545f, -.0375f, -.014f, .014f, 0); for (float x : { -.021f, 0.f, .021f }) q.kotak("besi", kali(B, .7f), x - .0016f, x + .0016f, -.0545f, -.0375f, -.014f, .0135f, 0); q.kotak("besi", kali(B, .6f), -.0425f, .0425f, -.0545f, -.0375f, -.014f, -.006f, 0); q.tulis("TJAP  DOEA  ANGSA", V3(0, -.0305f, .0144f), .05f, .006f, W(0x3a2c14), "papan"); q.jadi(); }
	alat.sengkang = simpul(alat.gembok, V3(-.024f, 0, 0)); { Kit q(alat.sengkang); Titik t{ V3(0, -.03f, 0), V3(0, -.004f, 0) }; for (int i = 1; i < 8; i++) { float s = i * PI / 8; t.push_back(V3(.024f - std::cos(s) * .024f, -.004f + std::sin(s) * .022f, 0)); } t.push_back(V3(.048f, -.004f, 0)); t.push_back(V3(.048f, -.026f, 0)); q.pipa("krom", W(0xb9bbb6, .25f), t, .0042f, 10, 30); q.jadi(); }
	for (int i = 0; i < 4; i++) { Node3D *r = alat.roda[i] = simpul(alat.gembok, V3(-.0315f + i * .021f, -.046f, 0)); Kit q(r); q.silinder("plastik", W(0x1b1a18, .45f), V3(-.0085f, 0, 0), V3(.0085f, 0, 0), .0162f, .0162f, 20); for (int d = 0; d < 10; d++) { q.di = Transform3D(Basis(V3(1, 0, 0), d * GIGI), V3()); q.tulis(std::to_string(d), V3(0, 0, .01665f), .012f, .0098f, W(0xf0e6c8), "tebal"); q.kotak("plastik", W(0x0c0c0b, .6f), -.0086f, .0086f, .0046f, .0058f, .0152f, .0166f, 0); } q.di = Transform3D(); q.jadi(); }
	alat.senter = memnew(OmniLight3D); n->add_child(alat.senter); alat.senter->set_position(V3(.09f, .15f, .3f)); alat.senter->set_color(Color(1, .93f, .8f)); alat.senter->set_param(Light3D::PARAM_RANGE, 1.6f); alat.senter->set_param(Light3D::PARAM_ENERGY, 0); alat.senter->set_param(Light3D::PARAM_SPECULAR, .35f);

	Node3D *m = simpul(akar); m->set_global_transform(muka(T("panel"), T("panel_depan"))); alat.panel = m;
	{ Kit q(m); for (int j = 1; j < 3; j++) { V3 p(-.21f + j * .2f, .21f, -.004f); q.cincin("krom", W(0xa88442, .4f), p, V3(0, 0, 1), .024f, .004f, 24); q.silinder("karet", W(0x050505), p + V3(0, 0, -.004f), p + V3(0, 0, .002f), .022f, .022f, 20); } q.kotak("plastik", W(0x17191b, .4f), -.05f, .05f, -.06f, .09f, -.05f, -.03f, .004f); q.tulis("NYALA", V3(0, .076f, -.029f), .05f, .016f, W(0xd8d2c0), "papan"); q.tulis("PADAM", V3(0, -.048f, -.029f), .05f, .016f, W(0xc8402a), "papan"); for (float x : { -.028f, .022f }) q.kotak("besi", W(0x777b78, .4f), x, x + .006f, -.012f, .04f, -.03f, -.006f, .001f); q.jadi(); }
	for (int j = 0; j < 2; j++) { Node3D *s = alat.sekring[j] = sekring_baru(); m->add_child(s); s->set_position(V3(-.01f + j * .2f, .21f, .012f)); }
	alat.tuas = simpul(m, V3(0, .014f, -.016f)); { Kit q(alat.tuas); q.kotak("krom", W(0x8d908c, .35f), -.02f, .02f, -.006f, .006f, 0, .06f, .002f); q.silinder("karet", W(0x9a1d16, .5f), V3(0, 0, .05f), V3(0, 0, .13f), .012f, .014f, 14); q.jadi(); }
	alat.senter2 = memnew(OmniLight3D); m->add_child(alat.senter2); alat.senter2->set_position(V3(.12f, .34f, .42f)); alat.senter2->set_color(Color(1, .93f, .8f)); alat.senter2->set_param(Light3D::PARAM_RANGE, 1.8f); alat.senter2->set_param(Light3D::PARAM_ENERGY, 0); alat.senter2->set_param(Light3D::PARAM_SPECULAR, .3f);
	alat.bak = muka(T("bak_air"), T("bak_depan")); alat.air.instantiate(); alat.air->set_shader(ResourceLoader::get_singleton()->load("res://shader/air_bak.gdshader")); { Ref<PlaneMesh> pm; pm.instantiate(); pm->set_size(V2(.79f, .82f)); MeshInstance3D *a = memnew(MeshInstance3D); a->set_mesh(pm); a->set_material_override(alat.air); a->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); akar->add_child(a); a->set_global_transform(alat.bak); }
	alat.senter3 = memnew(OmniLight3D); akar->add_child(alat.senter3); alat.senter3->set_global_position(alat.bak.xform(V3(-.1f, .42f, .12f))); alat.senter3->set_color(Color(.86f, .95f, 1)); alat.senter3->set_param(Light3D::PARAM_RANGE, 1.5f); alat.senter3->set_param(Light3D::PARAM_ENERGY, 0); alat.senter3->set_param(Light3D::PARAM_SPECULAR, .5f);
	segarkan_tangan();
}

/** Menyamakan benda dengan tanda cerita, misalnya setelah memuat simpanan. */
void Bab2::segarkan_tangan() {
	bool b = ya("kunci_gudang"); alat.gembok->set_visible(!b); alat.kunci->set_visible(!b); alat.geser->set_position(V3(0, 0, b ? .15f : 0)); for (OmniLight3D *o : { alat.senter, alat.senter2, alat.senter3 }) o->set_param(Light3D::PARAM_ENERGY, 0); if (!b) { alat.gembok->set_transform(Transform3D(Basis(), V3(0, .034f, .022f))); alat.sengkang->set_transform(Transform3D(Basis(), V3(-.024f, 0, 0))); }
	for (int i = 0; i < 4; i++) { alat.mau[i] = std::round(alat.mau[i]); alat.kini[i] = alat.mau[i]; alat.roda[i]->set_rotation(V3(-alat.kini[i] * GIGI, 0, 0)); }
	bool n = c.tahap == 13 || k->nyala; for (Node3D *s : alat.sekring) s->set_visible(n); alat.tuas->set_rotation(V3(n ? -.95f : .95f, 0, 0));
}
std::string Bab2::angka_laci() const { std::string s; for (float m : alat.mau) s += char('0' + ((int(std::round(m)) % 10) + 10) % 10); return s; }

void Bab2::laci() {
	if (ya("kunci_gudang")) { pikir({ "Sudah kosong." }); return; }
	segarkan_tangan(); const Transform3D L = alat.laci->get_global_transform(); auto w = [L](V3 p) { return L.xform(p); }; c.p.fokus(w(V3(.012f, .085f, .31f)), w(V3(0, -.016f, .03f)), 36, 3.4f, .035f);
	struct K { float tarik = 0, lama = 1, buka = -1, ulang = 0, isyarat = 0; V2 lalu; int bunyi[4] = {}; bool genggam = false, atas = false, dinilai = false, bot = false; }; auto s = std::make_shared<K>(); for (int i = 0; i < 4; i++) s->bunyi[i] = int(std::round(alat.kini[i])); alat.pilih = 0;
	Tugas q; q.id = "laci"; q.bergaris = false; q.petunjuk = "A / D  pilih roda      W / S  putar      E  tarik"; if (!ya("gigit_hp")) { tandai("gigit_hp"); c.a.celetuk("HP kugigit. Dua-duanya butuh tangan."); } c.s.putar("klik", .4f, 1.4f);
	q.maju = [this, s, w](Tugas &t, float dt) {
		alat.senter->set_param(Light3D::PARAM_ENERGY, dekati(alat.senter->get_param(Light3D::PARAM_ENERGY), .42f, 6, dt)); V3 g(0, .034f, .022f); Basis bg; int &i = alat.pilih;
		if (s->buka < 0) {
			V2 a = t.arah; bool ax = std::abs(a.x) > .5f, ay = std::abs(a.y) > .5f; if ((s->ulang -= dt) < 0 && s->tarik <= 0) { if (ax && std::abs(s->lalu.x) < .5f) { i = std::clamp(i + (a.x > 0 ? 1 : -1), 0, 3); c.s.putar("kain_geser", .12f, 1.5f); } if (ay) { alat.mau[i] = std::round(alat.mau[i]) + (a.y > 0 ? 1 : -1); s->ulang = std::abs(s->lalu.y) < .5f ? .26f : .13f; } } if (!ay && s->ulang > .05f) s->ulang = 0; s->lalu = a;
			if (t.tekan) alat.mau[i] -= t.geser.y * 9; else { if (!ay) alat.mau[i] = dekati(alat.mau[i], std::round(alat.mau[i]), 14, dt); if (std::abs(t.kursor.x) > .16f) { i = std::clamp(i + (t.kursor.x > 0 ? 1 : -1), 0, 3); t.kursor.x = 0; } } if (t.tekan) t.kursor.x = 0;
			// Gigi yang benar jatuhnya lebih berat. Yang sabar bisa membukanya dengan telinga saja.
			for (int r = 0; r < 4; r++) { alat.kini[r] = dekati(alat.kini[r], alat.mau[r], 20, dt); int b = int(std::round(alat.kini[r])); if (b != s->bunyi[r]) { s->bunyi[r] = b; bool pas = ((b % 10) + 10) % 10 == ANGKA[r] - '0'; c.s.putar("klik", pas ? .62f : .34f, pas ? .74f : 1.25f + .05f * r); } }
			std::string x = angka_laci(); int benar = 0; for (int r = 0; r < 4; r++) benar += x[r] == ANGKA[r]; if (benar >= 3 && !s->atas) { s->atas = true; c.s.di("langkah_atas", T("laci") + V3(0, 2.7f, 0), 1, 14, .8f); }
			if (t.aksi && s->tarik <= 0) { s->tarik = s->lama = x == ANGKA ? .62f : 1.f; s->dinilai = false; }
			if (s->tarik > 0) { s->tarik -= dt; float u = 1 - s->tarik / s->lama; bool pas = s->lama < .9f; g.y -= .006f * std::sin(u * PI) + (pas ? .0025f * std::sin(u * 40) : .0045f * std::abs(std::sin((s->lama - s->tarik) * 23))) * (1 - u); if (u > (pas ? .3f : .02f) && !s->dinilai) { s->dinilai = true; if (x == ANGKA) { s->buka = 0; c.s.di("gembok_buka", T("laci"), 1, 8); t.petunjuk = ""; } else { c.s.di("gembok_gagal", T("laci"), .8f, 12); h->dengar(T("laci"), 6); c.a.celetuk(ya("kode_gagal") ? "Salah. Papan di lobi menyebut tahunnya." : "Salah. Bunyinya sampai lorong."); tandai("kode_gagal"); } } }
		} else { // Sengkang lepas, gembok diturunkan, laci ditarik, kuncinya diambil.
			float l = s->buka, b = s->buka += dt; auto R = [](float x, float a, float z) { float u = jepit((x - a) / (z - a)); return u * u * (3 - 2 * u); }; float lepas = R(b, 0, .28f), turun = R(b, .5f, 1.05f), tarik = R(b, 1.1f, 1.95f);
			alat.sengkang->set_transform(Transform3D(Basis(V3(0, 1, 0), R(b, .25f, .55f) * 1.1f), V3(-.024f, lepas * .016f, 0))); g += V3(-.15f, -.12f, .06f) * turun + V3(0, -.004f * lepas, .012f * R(b, .3f, .6f)); bg = Basis(V3(0, 0, 1), turun * .7f); if (b > .75f && l <= .75f) c.p.fokus(w(V3(.02f, .225f, .43f)), w(V3(0, -.05f, .07f)), 40, 3.2f, .035f); if (b > 1.05f && l <= 1.05f) { alat.gembok->set_visible(false); c.s.di("laci", T("laci"), .6f, 7); } alat.geser->set_position(V3(0, 0, .15f * tarik));
			if (b > 2.55f && l <= 2.55f) { alat.kunci->set_visible(false); c.p.tangan->pegang(KANAN, "kunci_kos"); s->genggam = true; c.s.di("kunci_ambil", T("laci"), .6f, 6); } if (b > 3.7f) { t.n = 1; return; }
		}
		if (alat.gembok->is_visible()) alat.gembok->set_transform(Transform3D(bg, g)); for (int r = 0; r < 4; r++) alat.roda[r]->set_rotation(V3(-alat.kini[r] * GIGI, 0, 0));
		Tangan &tg = *c.p.tangan; Sikap l; l.jari = V3(.5f, .62f, -.6f).normalized(); l.telapak = V3(.62f, .1f, -.78f).normalized(); l.g = "jepit"; if (s->buka < 1.05f) { l.p = tg.ke_kamera(w(g + bg.xform(V3(-.056f, -.07f, .012f)))) - l.jari * .1f + V3(-.018f, -.012f, 0); tg.sikap(KIRI, l, 16); } else tg.lepas(KIRI);
		Sikap k; if (s->buka < .9f) { float f = alat.kini[i] - std::round(alat.kini[i]); k.jari = V3(-.3f, .7f, -.65f).normalized(); k.telapak = V3(-.5f, -.62f, -.6f).normalized(); k.g = "telunjuk"; k.p = tg.ke_kamera(w(g + V3(-.0315f + i * .021f + .002f, -.056f + f * .016f, .02f))) - k.jari * .155f + V3(.034f, -.004f, .004f); }
		else if (!s->genggam) { float a = jepit((s->buka - .9f) / .3f), m = jepit((s->buka - 2.0f) / .5f); V3 gagang = V3(.012f, -.012f, .014f + .15f * jepit((s->buka - 1.1f) / .85f)), dl = V3(.012f, -.05f, .095f); k.jari = V3(-.4f, .35f - .85f * m, -.85f).normalized(); k.telapak = V3(-.62f, -.55f, -.5f + .5f * m).normalized(); k.g = "jepit"; k.p = tg.ke_kamera(w(gagang.lerp(dl, m))) - k.jari * (.1f + .02f * a); }
		else { float n = jepit((s->buka - 2.55f) / .5f); k.p = V3(.05f, -.12f, -.3f).lerp(V3(.045f, -.075f, -.27f), n); k.jari = V3(-.45f, .55f, -.7f).normalized(); k.telapak = V3(-.7f, -.2f, .6f).normalized(); k.g = "jepit"; } tg.sikap(KANAN, k, 15);
	};
	q.bot = [this, s](Tugas &t, float dt) { t.arah = V2(); if (t.t < 1 || s->buka >= 0 || s->tarik > 0) return; if ((s->bot = !s->bot)) return; std::string x = angka_laci(); for (int r = 0; r < 4; r++) if (x[r] != ANGKA[r]) { if (alat.pilih != r) t.arah.x = r > alat.pilih ? 1 : -1; else t.arah.y = ((ANGKA[r] - x[r] + 10) % 10) <= 5 ? 1 : -1; return; } t.aksi = true; };
	q.batal = [this]() { segarkan_tangan(); }; q.selesai = [this]() { tandai("kunci_gudang"); segarkan_tangan(); c.a.kabar("Kunci gudang", "Lantai satu, pintu ujung timur."); tujuan(); pikir({ "Kuncinya hangat. Seperti baru dipegang orang." }); };
	c.beri_tugas(std::move(q));
}

/** Dua sekring didorong ke rumahnya, lalu tuas besar dinaikkan. Listrik menyala lewat `f`. */
void Bab2::pasang_sekring(std::function<void()> f) {
	const Transform3D P = alat.panel->get_global_transform(); auto w = [P](V3 p) { return P.xform(p); }; for (Node3D *s : alat.sekring) s->set_visible(false); alat.tuas->set_rotation(V3(.95f, 0, 0));
	c.p.fokus(w(V3(.07f, .17f, .56f)), w(V3(.06f, .1f, 0)), 52, 3.2f, .05f); struct K { int l = 0; float dorong = 0, tuas = 0, jeda = 0, napas = 0, gores = 0; bool pegang = false; V2 p{ .16f, -.12f }; }; auto s = std::make_shared<K>();
	Tugas q; q.id = "sekring"; q.petunjuk = "Tetikus  arahkan sekring      tahan klik kiri  dorong";
	q.maju = [this, s, w](Tugas &t, float dt) {
		alat.senter2->set_param(Light3D::PARAM_ENERGY, dekati(alat.senter2->get_param(Light3D::PARAM_ENERGY), .38f, 6, dt)); Tangan &tg = *c.p.tangan; s->jeda -= dt; Sikap k; k.jari = V3(-.3f, .15f, -.95f).normalized(); k.telapak = V3(-.8f, -.55f, -.1f).normalized(); k.g = "jepit";
		Sikap l; l.p = tg.ke_kamera(w(V3(-.3f, .02f, .02f))); l.jari = V3(.1f, .7f, -.7f).normalized(); l.telapak = V3(.25f, 0, -1).normalized(); l.g = "telapak"; tg.sikap(KIRI, l, 7);
		if (s->l < 2) {
			V3 rumah(-.01f + s->l * .2f, .21f, 0); if (!s->pegang && s->jeda <= 0) { s->pegang = true; s->dorong = 0; s->p = V2(.17f, -.14f); tg.pegang(KANAN, sekring_baru(), Transform3D(), true); c.s.putar("kain_geser", .3f, 1.2f); }
			if (t.t > .7f) { float mt = t.tekan && s->dorong > .15f ? .15f : 1; s->p += V2(t.geser.x, -t.geser.y) * .42f * mt; } s->p = V2(jepit(s->p.x, -.3f, .34f), jepit(s->p.y, -.2f, .34f)); V2 e = V2(rumah.x, rumah.y) - s->p; bool pas = e.length() < .017f; if (e.length() < .04f && !t.tekan) s->p += e * std::min(1.f, dt * 3.5f);
			if (s->pegang && t.tekan) { if (pas || s->dorong > .15f) { s->p += e * std::min(1.f, dt * 12); s->dorong = std::min(1.f, s->dorong + dt * 1.15f); } else { s->dorong = std::max(0.f, s->dorong - dt * 3); if ((s->gores -= dt) < 0) { s->gores = .5f; c.s.di("piring_taruh", T("panel"), .5f, 9, 1.7f); h->dengar(T("panel"), 4); } } } else s->dorong = std::max(0.f, s->dorong - dt * 2);
			t.n = (s->l + s->dorong) / 3.f * .999f; V3 u = w(V3(s->p.x, s->p.y, .055f - .04f * s->dorong + (t.tekan ? 0 : .02f)));
			if (s->pegang) tg.ujung_ke(KANAN, u, V3(0, 0, -.03f), k, 22); else { k.p = V3(.2f, -.4f, -.3f); tg.sikap(KANAN, k, 8); }
			if (s->dorong >= 1) { alat.sekring[s->l]->set_visible(true); tg.pegang(KANAN, nullptr); s->pegang = false; s->jeda = .75f; s->l++; s->dorong = 0; c.s.di("sensor_klik", T("panel"), 1, 14, .7f); c.s.di("klik", T("panel"), 1, 10, .6f); c.p.guncang = std::max(c.p.guncang, .12f);
				if (s->l == 2) { s->napas = 1.1f; t.petunjuk = "Tahan klik kiri, dorong tuasnya ke atas"; c.lampu_muka->set_position(w(V3(0, .3f, .9f))); c.lampu_muka->set_visible(true); c.lampu_muka->set_param(Light3D::PARAM_ENERGY, 1.4f); c.s.di("statis_pendek", T("panel"), .8f, 12, .85f); c.nanti(.12f, [this]() { c.padam_muka(); }); } }
			return;
		}
		// Kilatan tadi cukup untuk membangunkan sesuatu di belakang.
		if (s->napas > 0 && (s->napas -= dt) <= 0) { Transform3D m = c.p.kamera->get_global_transform(); c.s.di("napas_dia", m.xform(V3(-.25f, .1f, .7f)), 1, 6); c.takut = std::max(c.takut, .8f); c.a.celetuk("Tengkukku basah."); }
		float mau = t.tekan ? jepit(s->tuas - t.geser.y * 1.5f) : std::max(0.f, s->tuas - dt * .5f); if (mau > s->tuas + dt * 1.6f) mau = s->tuas + dt * 1.6f; if (int(mau * 5) > int(s->tuas * 5)) c.s.di("tuas", T("panel"), .4f, 8, .92f + mau * .22f); s->tuas = mau; float a = .95f - 1.9f * s->tuas; alat.tuas->set_rotation(V3(a, 0, 0)); t.n = (2 + s->tuas) / 3.f * .999f;
		V3 g = w(V3(0, .014f, -.016f) + Basis(V3(1, 0, 0), a).xform(V3(0, 0, .095f))); k.jari = V3(-.25f, .05f + .3f * (s->tuas - .5f), -.95f).normalized(); k.telapak = V3(-.15f, -.98f, 0).normalized(); k.g = "gagang"; k.p = tg.ke_kamera(g) - k.jari * .075f + V3(.004f, .02f, 0); tg.sikap(KANAN, k, 14); if (s->tuas >= .985f) t.n = 1;
	};
	q.bot = [s](Tugas &t, float dt) { if (t.t < 1) return; if (s->l < 2) { V2 e = V2(-.01f + s->l * .2f, .21f) - s->p; t.tekan = s->pegang && (e.length() < .014f || s->dorong > .15f); if (!t.tekan) t.geser = V2(e.x, -e.y) / .42f * std::min(1.f, dt * 6); } else { t.tekan = true; t.geser = V2(0, -dt * .8f); } };
	q.batal = [this]() { segarkan_tangan(); pikir({ "Nanti dulu." }); }; q.selesai = [this, f]() { alat.senter2->set_param(Light3D::PARAM_ENERGY, 0); f(); }; c.beri_tugas(std::move(q));
}

void Bab2::riak_air(V2 p, float kuat) { float *r = alat.riak[alat.riak_i = (alat.riak_i + 1) % 4]; r[0] = p.x; r[1] = p.y; r[2] = 0; r[3] = kuat; }
void Bab2::gerak_air(float dt) {
	if (alat.air.is_null() || (c.p.pos() - alat.bak.origin).length() > 5) return; alat.waktu += dt; TypedArray<Vector4> a; for (auto &r : alat.riak) { r[2] += dt; a.push_back(Vector4(r[0], r[1], r[2], r[3])); } alat.air->set_shader_parameter("riak", a); alat.air->set_shader_parameter("waktu", alat.waktu);
}

/** Meraba dasar bak yang gelap. Yang ditemukan bukan sekring, melainkan tangan lain. */
void Bab2::rogoh(std::function<void()> f) {
	const Transform3D B = alat.bak; auto w = [B](V3 p) { return B.xform(p); }; c.p.fokus(w(V3(.0f, .30f, .17f)), w(V3(.0f, -.06f, -.12f)), 66, 2.8f, .05f);
	struct K { float dalam = 0, diam = 0, tarik = 0, riak = 0, bantu = 0, cekal = 0; int kena = 0; bool sudah[2] = {}, cekam = false; V2 p{ .1f, .12f }, titik[2] = { V2(-.13f, -.06f), V2(.2f, -.19f) }; }; auto s = std::make_shared<K>(); h->dengar(T("bak"), 4); sunyi = 6;
	Tugas q; q.id = "rogoh"; q.bergaris = false; q.petunjuk = "Tahan klik kiri  celupkan tangan      tetikus  meraba dasar";
	q.maju = [this, s, w, B](Tugas &t, float dt) {
		alat.senter3->set_param(Light3D::PARAM_ENERGY, dekati(alat.senter3->get_param(Light3D::PARAM_ENERGY), s->cekam ? .62f : .5f, 4, dt)); Tangan &tg = *c.p.tangan; float l = s->dalam; bool turun = s->cekam || (t.tekan && t.t > .8f); s->dalam = dekati(s->dalam, turun ? 1 : 0, turun ? 4.5f : 7, dt);
		if (l < .3f && s->dalam >= .3f) { c.s.di("air_celup", T("bak"), .8f, 8, .92f); riak_air(s->p, .5f); c.p.guncang = std::max(c.p.guncang, .1f); } if (l > .3f && s->dalam <= .3f) { c.s.di("air_peras", T("bak"), .5f, 7, 1.1f); riak_air(s->p, .35f); }
		if (!s->cekam) {
			V2 g(t.geser.x, t.geser.y); if (t.t > .8f) s->p += g * (.46f - .16f * s->dalam); s->p = V2(jepit(s->p.x, -.2f, .3f), jepit(s->p.y, -.23f, .15f)); s->riak -= dt; if (s->dalam > .3f && g.length() > .004f && s->riak < 0) { s->riak = .3f; riak_air(s->p, .22f); if (acak.f() < .4f) c.s.di("tetes", T("bak"), .4f, 6, .8f); }
			if (s->dalam > .85f) { s->bantu += dt; for (int i = 0; i < 2; i++) if (!s->sudah[i]) { V2 d = s->p - s->titik[i]; if (s->bantu > 7) s->titik[i] += d * std::min(1.f, dt * .8f); if (d.length() < .075f) { s->sudah[i] = true; s->kena++; s->bantu = 0; s->diam = 0; c.p.guncang = std::max(c.p.guncang, .14f); riak_air(s->p, .3f); if (i == 0) { c.s.di("piring_taruh", T("bak"), .35f, 6, .6f); c.a.celetuk("Lembek. Sabun, kayaknya."); } else { c.s.di("kain_geser", T("bak"), .6f, 6, .6f); c.a.celetuk("Rambut. Panjang. Masih ada pangkalnya."); } } }
				if (s->kena == 2 && (s->diam += dt) > 1.9f) { // Yang ketiga datang sendiri.
					s->cekam = true; s->cekal = 0; c.s.di("air_celup", T("bak"), .7f, 7, .6f); c.s.putar("sting_1", .5f); c.p.guncang = .5f; riak_air(s->p, .6f); c.a.celetuk("Ada jari yang masuk ke sela jariku."); t.petunjuk = "Tetikus ke bawah atau S  tarik tanganmu"; c.gadis->muncul(w(V3(0, -.6f, 0)), std::atan2(B.basis.get_column(2).x, B.basis.get_column(2).z)); c.gadis->rebah = 1.0f; c.gadis->raih = 1; c.gadis->paku = true; c.gadis->titik_paku = w(V3(-.10f, -.5f, -.12f)); c.takut = std::max(c.takut, .7f); } }
		} else {
			s->cekal += dt; float g = std::max(0.f, t.geser.y) * 2.1f + (t.arah.y < -.5f ? dt * .5f : 0); if (s->cekal < .9f) g = 0; float lm = s->tarik; s->tarik = jepit(s->tarik + std::min(g, dt * .62f) - (g <= 0 ? dt * .12f : 0)); if (int(lm * 4) < int(s->tarik * 4)) { c.p.guncang = std::max(c.p.guncang, .22f); riak_air(s->p, .45f); c.s.di("air_celup", T("bak"), .45f, 7, .75f + .1f * s->tarik); c.s.di("napas_dia", T("bak"), .3f + .5f * s->tarik, 5, 1.2f); }
			// Makin kuat ditarik, makin dekat muka itu ke permukaan.
			float n = halus(0, 1, s->tarik); c.gadis->titik_paku = w(V3(-.10f, campur(-.36f, -.03f, n), campur(-.12f, -.07f, n)) + V3(std::sin(t.t * 1.7f) * .006f, 0, std::cos(t.t * 1.3f) * .006f)); c.takut = std::max(c.takut, .7f + .3f * n); if (s->tarik >= 1) { t.n = 1; return; }
		}
		// Tangan: ujung jari menembus permukaan, pergelangan di atasnya.
		Basis kam = c.p.kamera->get_global_transform().basis.inverse(); auto ar = [&](V3 d) { return kam.xform(B.basis.xform(d)).normalized(); }; float gt = s->cekam ? .004f * (1 - s->tarik * .5f) : .0015f; V3 uj(s->p.x + std::sin(t.t * 23) * gt, .07f - .33f * s->dalam + (s->cekam ? .05f * s->tarik - .05f * std::exp(-s->cekal * 3) * std::sin(s->cekal * 20) : .012f * std::sin(t.t * 2.1f)), s->p.y + std::cos(t.t * 19) * gt);
		Sikap k; V3 jr = V3(-.12f, -.80f, -.58f).normalized(); k.jari = ar(jr); k.telapak = ar(V3(-.1f, -.6f, .8f)); k.g = s->cekam ? "gagang_besar" : s->dalam > .85f && std::sin(t.t * 3.2f) > .2f ? "santai" : "terbuka"; k.p = tg.ke_kamera(w(uj - jr * .17f)); tg.sikap(KANAN, k, s->cekam ? 24 : 13);
		Sikap q; q.p = tg.ke_kamera(w(V3(-.375f, .115f, .1f))); q.jari = ar(V3(.25f, -.35f, -.9f)); q.telapak = ar(V3(.05f, -1, .1f)); q.g = "telapak"; tg.sikap(KIRI, q, 8);
	};
	q.bot = [s](Tugas &t, float dt) { if (t.t < 1.2f) return; t.tekan = true; if (s->cekam) { t.geser = V2(0, dt * .3f); return; } if (s->dalam < .85f) return; for (int i : { 0, 1 }) if (!s->sudah[i]) { V2 d = s->titik[i] - s->p; t.geser = d.normalized() * std::min(d.length(), dt * .22f) / .3f; return; } };
	q.batal = [this]() { alat.senter3->set_param(Light3D::PARAM_ENERGY, 0); c.gadis->hilang(); };
	q.selesai = [this, f]() {
		alat.senter3->set_param(Light3D::PARAM_ENERGY, 0); V3 ar = c.sergap(T("bak") - c.p.pos(), "jerit_gadis"); c.gadis->terkam(c.p.mata(), ar); c.s.di("air_celup", T("bak"), 1, 10, .8f); riak_air(V2(), .8f); c.takut = 1; h->dengar(T("bak"), 12);
		c.nanti(1.0f, [this, f]() {
			c.a.hitam = 1; c.a.mau_hitam = 0; c.a.laju_hitam = 1.1f; c.gadis->hilang(); c.padam_muka(); c.p.lepas_paksa(); Tugas l; l.id = "sekring_basah"; l.bergaris = false; auto k = std::make_shared<bool>(false);
			l.maju = [this, f, k](Tugas &t, float) { c.p.baca = std::max(c.p.baca, 1.5f); float u = halus(.5f, 1.4f, t.t); Sikap a; a.p = V3(.12f, -.36f, -.26f).lerp(V3(.035f, -.115f, -.30f), u); a.jari = V3(-.42f, .5f, -.76f).normalized(); a.telapak = V3(-.6f, -.1f, .8f).normalized(); a.g = "jepit"; a.p += V3(std::sin(t.t * 27), std::cos(t.t * 23), 0) * .0012f; c.p.tangan->sikap(KANAN, a, 12); if (!*k && t.t > 1.1f) { *k = true; f(); c.s.di("tetes", c.p.mata(), .6f, 5); } if (t.t > 3.6f) t.n = 1; };
			l.selesai = [this]() { c.p.terkunci = false; bicara({ { "Aku", "...Dia naruh sekringnya di tanganku.", nullptr }, { "Aku", "Di sekringnya ada nama, spidol. Seruni. Sama kayak papan di depan.", nullptr } }); }; l.batal = [this, f, k]() { if (!*k) f(); };
			c.beri_tugas(std::move(l)); c.p.tangan->pegang(KANAN, sekring_baru(), Transform3D(Basis(V3(0, 1, 0), -.5f) * Basis(V3(1, 0, 0), -.35f), V3()), true);
		});
	};
	c.beri_tugas(std::move(q));
}
