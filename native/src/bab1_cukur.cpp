// Titipan Kang Asgar: mengusap embun, menengok kursi yang kosong, menarik sisir dari rambut basah, dan mengembalikannya.
#include "bab1_cukur.h"
#include "cerita.h"
#include "cermin.h"
#include "kit.h"
#include "orang.h"
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/immediate_mesh.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/world3d.hpp>

namespace {
constexpr int NX = 108, NY = 114; constexpr float LEBAR = .9f, TINGGI = .95f;

/** Lapisan embun: 1 = sudah terusap. Digambar jari, ditutup lagi oleh napas. */
struct Embun {
	std::vector<float> n = std::vector<float>(NX * NY, 0.f); Ref<Image> g; Ref<ImageTexture> t; bool baru = true;
	void bulat(V2 p, float r, float isi, float lembut_ = .45f) { // p meter dari tengah kaca, y ke atas
		float cx = (p.x / LEBAR + .5f) * NX, cy = (.5f - p.y / TINGGI) * NY, R = r / LEBAR * NX; int x0 = std::max(0, int(cx - R - 1)), x1 = std::min(NX - 1, int(cx + R + 1)), y0 = std::max(0, int(cy - R - 1)), y1 = std::min(NY - 1, int(cy + R + 1));
		for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float d = std::hypot(x + .5f - cx, y + .5f - cy) / R; if (d >= 1) continue; float k = halus(1, 1 - lembut_, d); float &q = n[y * NX + x]; q = isi > .5f ? std::max(q, k) : std::min(q, 1 - k); } baru = true;
	}
	void garis(V2 a, V2 b, float r, float isi, float l = .45f) { int k = std::max(1, int((b - a).length() / (r * .35f))); for (int i = 0; i <= k; i++) bulat(a.lerp(b, float(i) / k), r, isi, l); }
	float rata(V2 p, V2 u) const { float s = 0; int m = 0; for (int y = 0; y < NY; y++) for (int x = 0; x < NX; x++) { float px = ((x + .5f) / NX - .5f) * LEBAR, py = (.5f - (y + .5f) / NY) * TINGGI; if (std::abs(px - p.x) < u.x && std::abs(py - p.y) < u.y) { s += n[y * NX + x]; m++; } } return m ? s / m : 0; }
	void susut(float k) { for (float &q : n) q *= k; baru = true; }
	void kirim(const Ref<ShaderMaterial> &b) { if (!baru) return; baru = false; PackedByteArray a; a.resize(NX * NY); uint8_t *w = a.ptrw(); for (int i = 0; i < NX * NY; i++) w[i] = uint8_t(jepit(n[i]) * 255); g = Image::create_from_data(NX, NY, false, Image::FORMAT_L8, a); if (t.is_null()) { t = ImageTexture::create_from_image(g); b->set_shader_parameter("sapuan", t); } else t->update(g); }
};
/** Huruf sebagai goresan jari, kotak 0..1. */
const std::map<char, std::vector<std::vector<V2>>> HURUF = {
	{ 's', { { V2(.85f, .82f), V2(.5f, 1), V2(.15f, .8f), V2(.3f, .56f), V2(.7f, .44f), V2(.85f, .2f), V2(.5f, 0), V2(.12f, .16f) } } }, { 'i', { { V2(.5f, .8f), V2(.46f, .4f), V2(.5f, 0) }, { V2(.5f, 1.14f), V2(.52f, 1.12f) } } },
	{ 'r', { { V2(.2f, .85f), V2(.22f, .4f), V2(.2f, 0) }, { V2(.22f, .55f), V2(.45f, .85f), V2(.8f, .78f) } } }, { 'k', { { V2(.2f, 1.25f), V2(.22f, .5f), V2(.2f, 0) }, { V2(.75f, .8f), V2(.24f, .38f), V2(.8f, 0) } } }, { 'u', { { V2(.15f, .85f), V2(.17f, .25f), V2(.42f, 0), V2(.75f, .2f), V2(.8f, .85f) }, { V2(.8f, .4f), V2(.86f, 0) } } } };

struct Cukur {
	V3 M; Embun e; Cermin *kaca = nullptr; Orang *dia = nullptr; Node3D *sisir_lantai = nullptr, *rambut = nullptr, *sisir_rak = nullptr, *sisir_dia = nullptr, *ikat = nullptr; OmniLight3D *lampu = nullptr; Ref<ImmediateMesh> tali; MeshInstance3D *tali_n = nullptr; bool aktif = false; float t = 0;
	V3 di(float x, float y, float z) const { return M + V3(x, y, z); } V3 lantai(float x, float z) const { return V3(M.x + x, M.y - 1.41f, M.z + z); }
	void diri(V3 p, float h, const char *klip) { dia->tampil(true); dia->akar->set_transform(letak(p, h)); dia->gerak(klip, .5f, .01f, .2f); lampu->set_visible(true); }
	/** Letak bayangan sebuah titik di balik kaca: ke situlah ia menatap supaya matanya bertemu mata pemain. */
	V3 balik(V3 p) const { return V3(p.x, p.y, 2 * M.z - p.z); }
	void hilang() { if (dia) dia->tampil(false); if (lampu) lampu->set_visible(false); }
} *K = nullptr;

void pantulan_saja(Node3D *n) { tiap_mesh(n, [](MeshInstance3D *m) { m->set_layer_mask(LAPIS_PANTUL); m->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); }); }
void siap(Cerita &c) {
	if (K->kaca) return; K->kaca = new Cermin(c.akar, letak(K->M, 0), V2(LEBAR, TINGGI), 620, c.akar->get_world_3d()->get_environment()); K->kaca->kotor(.35f, .1f); K->kaca->bahan_->set_shader_parameter("embun", .97f); K->e.kirim(K->kaca->bahan_);
}
/** Telapak menempel di kaca, jari ke atas. */
void telapak(Cerita &c, V2 p, float tekan, float laju) {
	Basis kam = c.p.kamera->get_global_transform().basis.inverse(); V3 jr = V3(-.32f, .94f, -.06f).normalized(); Sikap k; k.jari = kam.xform(jr).normalized(); k.telapak = kam.xform(V3(0, .05f, -1)).normalized(); k.g = "telapak"; k.p = c.p.tangan->ke_kamera(K->di(p.x, p.y, .024f + .07f * (1 - tekan)) - jr * .105f); c.p.tangan->sikap(KANAN, k, laju);
}

/** Usap, lihat, tengok, lihat lagi. */
void usap(Cerita &c) {
	if (c.p.membawa) { c.a.celetuk("Piring orang jangan dibawa ke situ."); return; } siap(c); struct U { V2 p{ .22f, -.16f }, lalu; bool nempel = false; int fase = 0; float w = 0, kabut = .97f, tulis = 0, bunyi = 0; int huruf = -1; }; auto u = std::make_shared<U>(); u->lalu = u->p; K->aktif = true; const V3 P = K->di(-.30f, .07f, .74f); c.p.fokus(P, K->di(-.06f, -.05f, 0), 55, 3, .08f);
	K->diri(K->lantai(0, 1.22f) + V3(0, .02f, 0), PI, "f_sit_chair_idle_neutral_01"); K->dia->laju_klip = .12f; K->dia->toleh(K->di(0, -.9f, .3f), 1);
	Tugas q; q.id = "usap"; q.bergaris = false; q.petunjuk = "Tahan klik kiri, gerakkan tetikus      usap embunnya";
	q.maju = [&c, u, P](Tugas &t, float dt) {
		u->w += dt; Embun &e = K->e; float tk = 0;
		if (u->fase == 0) {
			u->p += V2(t.geser.x, -t.geser.y) * .62f; u->p = V2(jepit(u->p.x, -.42f, .42f), jepit(u->p.y, -.44f, .42f)); bool n = t.tekan && t.t > .7f; if (n) { if (u->nempel) { e.garis(u->lalu, u->p, .078f, 1, .4f); if ((u->p - u->lalu).length() > .004f && (u->bunyi -= dt) < 0) { u->bunyi = .34f; c.s.di("usap_kaca", K->M, .55f, 7, c.nasib.r(.92f, 1.08f)); } } else e.bulat(u->p, .078f, 1, .4f); } u->nempel = n; u->lalu = u->p; tk = n;
			telapak(c, u->p, tk, 20); if (e.rata(V2(-.19f, -.08f), V2(.09f, .17f)) > .7f) { u->fase = 1; u->w = 0; c.s.putar("sting_sadar", .4f); c.a.celetuk("Ada yang duduk di kursi itu."); c.takut = std::max(c.takut, .45f); c.p.fokus(P + V3(.02f, .01f, -.08f), K->di(.0f, -.30f, -1.22f), 31, 1.1f, .05f); }
		} else if (u->fase == 1) { telapak(c, u->p, .2f, 6); if (u->w > .5f) c.p.tangan->lepas(KANAN); if (u->w < 2.4f) for (int i = 0; i < 3; i++) e.bulat(V2(-.19f + .05f * (i - 1), -.10f), .06f + u->w * .06f, 1, .7f); if (u->w > 1.8f && u->w - dt <= 1.8f) { t.petunjuk = "Klik kanan      tengok ke kursinya"; K->dia->toleh(K->balik(c.p.kamera->get_global_position()), 1); c.s.di("tulang", K->M, .3f, 5, .9f); } if ((t.ulang && u->w > 1.8f) || u->w > 9) { u->fase = 2; u->w = 0; t.petunjuk = ""; c.p.tangan->lepas(KANAN); c.p.fokus(P + V3(0, .02f, .02f), K->lantai(.02f, 1.24f) + V3(0, .55f, 0), 58, 3.4f, .1f); K->rambut->set_visible(true); K->sisir_lantai->set_visible(true); } }
		else if (u->fase == 2) { // kursinya kosong. Sementara itu, ia pindah.
			if (u->w > .9f && u->w - dt <= .9f) c.a.celetuk("Kosong."); if (u->w > 2.1f && u->w - dt <= 2.1f) { c.a.celetuk("Lantainya penuh rambut. Basah."); c.s.di("tetes", K->lantai(-.5f, 1), .8f, 6); c.p.fokus(P + V3(.12f, .06f, .12f), K->lantai(-.50f, .98f), 50, 2.6f, .08f); }
			if (u->w > 3.0f && u->w - dt <= 3.0f) c.s.di("napas_dia", K->di(0, 0, .1f), .7f, 5, 1.15f);
			if (u->w > 3.9f) { u->fase = 3; u->w = 0; K->diri(K->lantai(-.10f, .24f), PI, "f_idle_breathe_01"); K->dia->laju_klip = .4f; K->dia->toleh(K->di(-.12f, .02f, -.7f), 1); c.p.fokus(K->di(-.12f, .06f, .56f), K->di(-.09f, .03f, 0), 46, 4.2f, .05f); }
		} else if (u->fase == 3) {
			if (u->w > .34f && u->w - dt <= .34f) { c.s.putar("sting_1", .75f); c.p.guncang = std::max(c.p.guncang, .35f); c.takut = 1; for (int i = 0; i < 5; i++) e.bulat(V2(-.10f + .03f * std::sin(i * 2.f), .02f + .06f * (i - 2) * .5f), .15f, 1, .3f); } // yang tadi di kursi sekarang tepat di balik kaca
			if (u->w > 2.0f) { if (u->w - dt <= 2.0f) c.s.di("dia_tarik_napas", K->M, .35f, 5, 1.35f); float r = .03f + (u->w - 2.0f) * .30f; e.bulat(V2(-.10f, -.02f), r, 0, .7f); } if (u->w > 3.5f) { u->fase = 4; u->w = 0; e.susut(0); c.a.celetuk("Napasnya. Dari dalam."); }
		} else if (u->fase == 4) { // jari di balik kaca menulis
			static const std::string S = "sisirku"; float x0 = -.36f; const float LH = .066f, TH = .085f; float l = u->tulis; u->tulis += dt * 2.1f; for (int i = 0; i < int(S.size()); i++) { float a = jepit(l - i), b = jepit(u->tulis - i); if (b <= a) continue; const auto &g = HURUF.at(S[i]); float pj = 0; for (auto &v : g) for (size_t j = 1; j < v.size(); j++) pj += (v[j] - v[j - 1]).length(); float s = 0; if (i != u->huruf) { u->huruf = i; c.s.di("gores_kaca", K->M, .5f, 6, c.nasib.r(.9f, 1.1f)); } for (auto &v : g) for (size_t j = 1; j < v.size(); j++) { float d = (v[j] - v[j - 1]).length(), f0 = jepit((a * pj - s) / d), f1 = jepit((b * pj - s) / d); s += d; if (f1 <= f0) continue; auto w = [&](V2 h) { return V2(x0 + i * LH * 1.12f + h.x * LH * .8f, -.02f + h.y * TH + std::sin(i * 2.3f) * .006f); }; e.garis(w(v[j - 1].lerp(v[j], f0)), w(v[j - 1].lerp(v[j], f1)), .0095f, 1, .5f); } }
			if (u->tulis > S.size() + 3.4f && u->tulis - dt * 2.1f <= S.size() + 3.4f) { c.a.rusak = .5f; c.s.putar("lampu_mati", .7f); c.a.hitam = 1; c.a.mau_hitam = 0; c.a.laju_hitam = 5; K->hilang(); c.p.pindah(V3(26.75f, 0, -4.7f), -2.42f); } if (u->tulis > S.size() + 4.6f) { c.a.rusak = 0; t.n = 1; }
		}
	};
	q.bot = [u](Tugas &t, float dt) { if (u->fase == 0) { t.tekan = true; V2 z(-.19f + .12f * std::sin(t.t * 5), -.08f + .2f * std::sin(t.t * 1.3f)); V2 d = z - u->p; t.geser = V2(d.x, -d.y) * std::min(1.f, dt * 9) / .62f; } if (u->fase == 1) t.ulang = u->w > 3.6f; };
	q.batal = [&c]() { K->hilang(); K->aktif = false; c.a.rusak = 0; };
	q.selesai = [&c]() { K->hilang(); K->aktif = false; c.a.rusak = 0; c.a.laju_hitam = .55f; c.tandai("cermin_usap"); Warga *w = c.k.cari("jual", "cukur"); V3 m = w ? w->pos + V3(0, 1.55f, 0) : K->M; if (w) w->bicara = 12;
		c.kata({ { "Kang Asgar", "Kubilang jangan diusap.", nullptr }, { "Aku", "Kang. Tadi ada yang duduk di situ.", nullptr }, { "Kang Asgar", "Langganan. Tiap malam minta dirapikan. Rambutnya nggak habis-habis.", nullptr }, { "Kang Asgar", "Yang dia cari sisirnya. Jatuh di kaki kursi. Aku nggak pernah berani ngambil.", [&c]() { c.a.kabar("Titipan", "Sisir di kaki kursi cukur."); c.tujuan(); } } }, &m); };
	c.beri_tugas(std::move(q));
}

/** Rambut yang menegang antara lantai dan sisir. */
void helai_tegang(Cerita &c, V3 a, V3 b, float tegang, int sisa) {
	K->tali->clear_surfaces(); if (sisa <= 0) return; K->tali->surface_begin(Mesh::PRIMITIVE_TRIANGLES); V3 mata = c.p.kamera->get_global_position(); Acak r{ 77 };
	for (int i = 0; i < 64; i++) { V3 p0 = a + V3(r.r(-.10f, .10f), .004f, r.r(-.08f, .08f)), p1 = b + V3(r.r(-.045f, .045f), r.r(-.012f, .004f), r.r(-.006f, .006f)); float kd = r.r(.02f, .10f) * (1 - tegang), fz = r.r(0, 6); if (i >= sisa) continue; V3 l = p0; const int N = 9; for (int j = 1; j <= N; j++) { float f = float(j) / N; V3 q = p0.lerp(p1, f) + V3(std::sin(f * 7 + fz) * .012f * (1 - tegang), -std::sin(f * PI) * kd, std::cos(f * 5 + fz) * .010f * (1 - tegang)); if (q.y < a.y + .003f) q.y = a.y + .003f; V3 s = (q - l).cross(mata - q).normalized() * .0009f; for (V3 v : { l - s, l + s, q + s, l - s, q + s, q - s }) K->tali->surface_add_vertex(v); l = q; } }
	K->tali->surface_end();
}
/** Pelan-pelan: ditarik cepat, yang di ujung sana ikut menarik. */
void ambil(Cerita &c) {
	if (c.p.membawa) { c.a.celetuk("Tanganku penuh."); return; } struct A { float n = 0, tahan = 0, bunyi = 0, laju = 0; int putus = 0; bool balas = false, jadi = false; float w = 0; }; auto u = std::make_shared<A>(); const V3 L = K->lantai(-.54f, .98f); V3 dr = c.p.mata() - L; dr.y = 0; dr = dr.length() > .1f ? dr.normalized() : V3(-1, 0, 0); c.p.fokus(L + dr * .34f + V3(0, .66f, 0), L + V3(0, .06f, 0), 54, 2.6f, .06f);
	Tugas q; q.id = "tarik_sisir"; q.petunjuk = "Tahan klik kiri, tetikus ke atas pelan-pelan      tarik sisirnya"; Node3D *s = K->sisir_lantai; const Transform3D awal = s->get_transform();
	q.maju = [&c, u, L, s, awal, dr](Tugas &t, float dt) {
		Tangan &tg = *c.p.tangan; if (u->jadi) { u->w += dt; Sikap a; float f = halus(0, .7f, u->w); a.jari = V3(-.42f, .5f, -.76f).normalized(); a.telapak = V3(-.6f, -.1f, .8f).normalized(); a.g = "jepit"; tg.titik_ke(KANAN, V3(.10f, -.20f, -.34f).lerp(V3(.03f, -.02f, -.30f), f), a, 8); if (u->w > 2.6f) t.n = 1; return; }
		bool n = t.tekan && t.t > .7f; float g = n ? std::max(0.f, -t.geser.y) / std::max(dt, .001f) : 0; u->laju = dekati(u->laju, g, 9, dt); if (u->tahan > 0) { u->tahan -= dt; u->n = std::max(0.f, u->n - dt * .9f); }
		else if (u->laju > 1.5f && u->n > .08f) { u->tahan = .55f; u->balas = true; c.p.guncang = std::max(c.p.guncang, .25f); c.s.di("kain_geser", L, .8f, 6, .7f); c.s.di("napas_dia", L, .6f, 5, 1.2f); c.a.celetuk("Ada yang ikut narik."); c.takut = std::max(c.takut, .7f); }
		else if (n) { u->n = jepit(u->n + std::min(u->laju, 1.2f) * dt * .34f); if (u->laju > .1f && (u->bunyi -= dt) < 0) { u->bunyi = .45f; c.s.di("kain_geser", L, .3f, 5, 1.3f); } } else u->n = std::max(0.f, u->n - dt * .05f);
		int p = int(std::max(0.f, u->n - .45f) / .55f * 64); if (p > u->putus) { if (p / 9 > u->putus / 9) c.s.di("gitar_senar_putus", L, .10f, 5, c.nasib.r(1.7f, 2.3f)); u->putus = p; } float y = .02f + .30f * u->n + (u->tahan > 0 ? std::sin(t.t * 60) * .004f : 0); V3 B = L + V3(0, y, 0); Basis kam = c.p.kamera->get_global_transform().basis; Transform3D ts(Basis(V3(0, 1, 0), std::atan2(dr.x, dr.z)) * Basis(V3(1, 0, 0), -.15f - .3f * u->n), B); s->set_global_transform(u->n < .02f ? awal : ts);
		helai_tegang(c, L, B - V3(0, .02f, 0), jepit(u->n * 1.6f), 64 - u->putus); K->rambut->set_scale(V3(1 - .12f * u->n, 1 + 2.2f * u->n * (1 - jepit((u->n - .6f) * 2)), 1 - .12f * u->n));
		Sikap a; a.jari = kam.xform_inv((V3(0, -.85f, 0) - dr * .5f).normalized()); a.telapak = kam.xform_inv((-dr * .8f + V3(0, .3f, 0)).normalized()); a.g = n || u->n > .02f ? "jepit" : "santai"; tg.titik_ke(KANAN, tg.ke_kamera(B + V3(.03f, .016f + (n ? 0 : .05f * (u->n < .02f)), 0)), a, 16);
		if (u->n >= .995f) { u->jadi = true; u->w = 0; t.petunjuk = ""; K->tali->clear_surfaces(); s->set_visible(false); K->rambut->set_scale(V3(1, 1, 1)); tg.pegang(KANAN, "sisir", Transform3D(Basis(V3(0, 0, 1), .3f) * Basis(V3(0, 1, 0), -.4f), V3(0, -.002f, 0))); c.s.di("tetes", L, .7f, 5); c.a.celetuk("Dapat. Giginya patah tiga."); }
		t.n = std::min(.99f, u->n);
	};
	q.bot = [u](Tugas &t, float dt) { t.tekan = true; t.geser = V2(0, -dt * .95f); }; q.batal = [&c, s, awal]() { s->set_transform(awal); s->set_visible(!c.ya("sisir")); K->tali->clear_surfaces(); K->rambut->set_scale(V3(1, 1, 1)); c.p.tangan->pegang(KANAN, nullptr); };
	q.selesai = [&c]() { c.tandai("sisir"); c.p.tangan->pegang(KANAN, nullptr); c.p.tangan->lepas(KANAN); c.tujuan(); }; c.beri_tugas(std::move(q));
}

/** Sisir ditaruh di rak. Di dalam kaca, ada yang mengambilnya. */
void kembalikan(Cerita &c) {
	siap(c); struct B { float w = 0; int fase = 0; V3 pos; float h = 0; bool ambil = false; }; auto u = std::make_shared<B>(); K->aktif = true; const V3 P = K->di(-.34f, .06f, .76f); c.p.fokus(P, K->di(-.02f, -.12f, 0), 58, 3, .08f); c.p.tangan->pegang(KANAN, "sisir", Transform3D(Basis(V3(0, 0, 1), .3f) * Basis(V3(0, 1, 0), -.4f), V3(0, -.002f, 0))); const V3 R = K->di(.12f, -.455f, .17f); K->e.susut(0); // embunnya menutup lagi
	Tugas q; q.id = "taruh_sisir"; q.bergaris = false; q.petunjuk = "";
	q.maju = [&c, u, P, R](Tugas &t, float dt) {
		u->w += dt; Tangan &tg = *c.p.tangan; Basis kam = c.p.kamera->get_global_transform().basis; auto saat = [&](float x) { return u->w > x && u->w - dt <= x; };
		if (u->fase == 0) { float f = halus(.5f, 1.5f, u->w); Sikap a; a.jari = kam.xform_inv(V3(.05f, -.45f, -.85f).normalized()); a.telapak = kam.xform_inv(V3(-.2f, -.9f, .3f).normalized()); a.g = "jepit"; tg.titik_ke(KANAN, V3(.16f, -.26f, -.34f).lerp(tg.ke_kamera(R + V3(0, .03f, .02f)), f), a, 12); if (u->w > 1.65f) { u->fase = 1; u->w = 0; tg.pegang(KANAN, nullptr); tg.lepas(KANAN); K->sisir_rak->set_visible(true); c.s.di("piring_taruh", R, .3f, 5, 1.6f); c.p.fokus(P, K->di(.0f, -.04f, 0), 52, 2, .1f); u->pos = K->lantai(.30f, .98f); u->h = PI + .35f; K->diri(u->pos, u->h, "f_idle_breathe_01"); K->dia->laju_klip = .5f; } return; }
		// Embun terbuka sendiri, dari tengah ke tepi.
		if (u->w < 3.2f) { for (int i = 0; i < 7; i++) { float r = u->w * .19f, z = i * .9f + r * 3; K->e.bulat(V2(.02f + std::cos(z) * r * .6f, .0f + std::sin(z) * r * .6f), .05f + r * .5f, 1, .6f); } }
		if (saat(1.0f)) { K->sisir_rak->set_visible(false); K->sisir_dia->set_visible(true); K->dia->gerak("f_idle_touch_hair_01", .75f, .5f, .1f); K->dia->laju_klip = 1; c.a.celetuk("Sisirnya nggak ada di rak."); c.s.di("kain_geser", K->M, .25f, 5, 1.6f); } if (saat(2.6f) || saat(3.7f) || saat(4.8f)) c.s.di("kain_geser", K->M, .22f, 5, 1.7f);
		if (u->w > 5.0f) { K->dia->toleh(K->balik(c.p.kamera->get_global_position()), 1); K->dia->raut("senyum", .55f); K->dia->raut("sedih", .35f); } if (saat(4.6f)) c.p.fokus(P + V3(.10f, .02f, -.10f), K->di(.30f, .07f, -.98f), 30, 1.3f, .04f); if (saat(8.4f)) c.p.fokus(P, K->di(.0f, -.04f, 0), 52, 1.6f, .08f); if (saat(5.6f)) c.a.celetuk("Dia punya muka."); if (saat(7.6f)) c.a.celetuk("Dia mengangguk ke aku.");
		if (u->w > 8.4f && u->w < 12.5f) { if (saat(8.41f)) { K->dia->gerak("f_walk_slow_01", .9f, .5f); K->dia->toleh(V3(), 0); } u->h = sudut_dekat(u->h, .25f, 2.2f, dt); float f = jepit((u->w - 8.9f) * 1.5f); u->pos += V3(std::sin(u->h), 0, std::cos(u->h)) * .62f * f * dt; if (int(u->w * 1.7f) != int((u->w - dt) * 1.7f)) c.s.di("langkah_beton", u->pos, .12f, 6, 1.2f); }
		K->dia->akar->set_transform(letak(u->pos, u->h)); if (saat(11.6f)) { K->ikat->set_visible(true); c.s.di("tetes", R, .6f, 5); c.p.fokus(P + V3(.04f, .02f, .02f), R + V3(0, .02f, 0), 48, 2.4f, .06f); } if (saat(12.5f)) { K->hilang(); K->sisir_dia->set_visible(false); }
		if (u->w > 12.7f) { float f = halus(12.7f, 13.5f, u->w), b = halus(13.7f, 14.6f, u->w); Sikap a; a.jari = kam.xform_inv(V3(.05f, -.45f, -.85f).normalized()).lerp(V3(-.42f, .5f, -.76f), b).normalized(); a.telapak = kam.xform_inv(V3(-.2f, -.9f, .3f).normalized()).lerp(V3(-.6f, -.1f, .8f), b).normalized(); a.g = f > .8f ? "jepit" : "santai"; V3 o = V3(.2f, -.32f, -.3f).lerp(tg.ke_kamera(R + V3(0, .012f, 0)), f).lerp(V3(.03f, -.03f, -.30f), b); tg.titik_ke(KANAN, o, a, 13); if (!u->ambil && u->w > 13.6f) { u->ambil = true; K->ikat->set_visible(false); tg.pegang(KANAN, "ikat_rambut", Transform3D(Basis(V3(0, 0, 1), .5f), V3())); c.s.putar("berhasil", .3f); } }
		if (u->w > 16.8f) t.n = 1;
	};
	q.batal = [&c]() { K->hilang(); K->aktif = false; K->sisir_dia->set_visible(false); K->sisir_rak->set_visible(false); K->ikat->set_visible(false); c.p.tangan->pegang(KANAN, nullptr); };
	q.selesai = [&c]() { K->aktif = false; c.p.tangan->pegang(KANAN, nullptr); c.p.tangan->lepas(KANAN); c.tandai("ikat_rambut"); c.a.kabar("Titipan selesai", "Seikat rambut. Hangat."); Warga *w = c.k.cari("jual", "cukur"); V3 m = w ? w->pos + V3(0, 1.55f, 0) : K->M; if (w) w->bicara = 9; c.kata({ { "Kang Asgar", "...Dia bayar?", nullptr }, { "Aku", "Cuma ini, Kang.", nullptr }, { "Kang Asgar", "Dua puluh tahun, baru kamu yang dia bayar. Simpan. Orang kayak dia ingat siapa yang baik.", [&c]() { c.tujuan(); } } }, &m); };
	c.beri_tugas(std::move(q));
}
} // namespace

void cukur_susun(Cerita &c) {
	delete K; K = new Cukur(); auto i = c.d.titik.find("cermin_cukur"); K->M = i != c.d.titik.end() ? i->second : V3(26.7f, 1.6f, -7.66f); Node3D *n = c.akar;
	K->dia = new Orang(n, "seruni", .98f); pantulan_saja(K->dia->akar); auto redam = [](Node3D *x) { tiap_mesh(x, [](MeshInstance3D *m) { for (int i = 0; i < m->get_surface_override_material_count(); i++) { Ref<StandardMaterial3D> a = m->get_active_material(i); if (a.is_null()) continue; a = a->duplicate(); a->set_specular(.12f); a->set_roughness(1); m->set_surface_override_material(i, a); } }); }; K->sisir_dia = memnew(Node3D); K->sisir_dia->add_child(muat_benda("sisir")); K->dia->pegang(K->sisir_dia, true, Transform3D(Basis::from_euler(V3(0, 0, PI / 2)), V3(.09f, .03f, .02f))); pantulan_saja(K->sisir_dia); K->sisir_dia->set_visible(false); K->dia->tampil(false);
	K->lampu = memnew(OmniLight3D); K->lampu->set_color(Color(1, .94f, .84f)); K->lampu->set_param(Light3D::PARAM_RANGE, 2.6f); K->lampu->set_param(Light3D::PARAM_ENERGY, .42f); K->lampu->set_param(Light3D::PARAM_ATTENUATION, .7f); K->lampu->set_param(Light3D::PARAM_SPECULAR, .3f); K->lampu->set_position(K->di(-.30f, .16f, -.22f)); K->lampu->set_cull_mask(LAPIS_PANTUL); K->lampu->set_visible(false); n->add_child(K->lampu);
	auto taruh = [&](const char *b, V3 p, Basis r) { Node3D *x = memnew(Node3D); x->add_child(muat_benda(b)); n->add_child(x); x->set_transform(Transform3D(r, p)); x->set_visible(false); return x; };
	K->rambut = taruh("rambut_lantai", K->lantai(-.56f, 1.0f) + V3(0, .003f, 0), Basis()); K->sisir_lantai = taruh("sisir", K->lantai(-.54f, .98f) + V3(0, .016f, 0), Basis(V3(0, 1, 0), .5f) * Basis(V3(1, 0, 0), PI / 2 - .12f)); K->sisir_rak = taruh("sisir", K->di(.12f, -.468f, .17f), Basis(V3(0, 1, 0), .2f)); K->ikat = taruh("ikat_rambut", K->di(.12f, -.464f, .17f), Basis(V3(0, 1, 0), 1.2f));
	redam(K->ikat); redam(K->rambut); K->tali.instantiate(); K->tali_n = memnew(MeshInstance3D); K->tali_n->set_mesh(K->tali); K->tali_n->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); K->tali_n->set_custom_aabb(AABB(V3(-200, -50, -200), V3(400, 100, 400))); Ref<StandardMaterial3D> b; b.instantiate(); b->set_albedo(Color(.012f, .010f, .010f)); b->set_shading_mode(BaseMaterial3D::SHADING_MODE_UNSHADED); b->set_cull_mode(BaseMaterial3D::CULL_DISABLED); K->tali_n->set_material_override(b); n->add_child(K->tali_n);
	auto siang = [&c]() { return c.tahap >= 1 && c.tahap < 4 && !c.k.kosong; }; Cerita *z = &c;
	c.titik.push_back({ "cermin", K->di(-.1f, -.05f, .1f), 2.3f, "Usap cermin", [z]() { usap(*z); }, [z, siang]() { return siang() && !z->ya("cermin_usap"); }, "-" });
	c.titik.push_back({ "sisir_ambil", K->lantai(-.54f, .98f) + V3(0, .1f, 0), 2.2f, "Ambil sisir", [z]() { ambil(*z); }, [z, siang]() { return siang() && z->ya("cermin_usap") && !z->ya("sisir"); }, "-" });
	c.titik.push_back({ "sisir_taruh", K->di(-.1f, -.05f, .1f), 2.3f, "Taruh sisir di rak cermin", [z]() { kembalikan(*z); }, [z, siang]() { return siang() && z->ya("sisir") && !z->ya("ikat_rambut"); }, "-" });
	c.titik.push_back({ "cermin_lihat", K->di(-.1f, -.05f, .1f), 2.3f, "Lihat cermin", [z]() { V3 m = K->M; z->kata({ { "Aku", z->ya("ikat_rambut") ? "Cuma kaca. Dari sudut ini aku nggak kelihatan." : "Embunnya sudah nutup lagi.", nullptr } }, &m); }, [z, siang]() { return siang() && z->ya("cermin_usap") && (!z->ya("sisir") || z->ya("ikat_rambut")); } });
}
void cukur_ulang(Cerita &c) { if (!K) return; K->hilang(); K->aktif = false; K->tali->clear_surfaces(); for (Node3D *n : { K->sisir_rak, K->sisir_dia, K->ikat }) n->set_visible(false); bool u = c.ya("cermin_usap") && c.tahap < 10; K->rambut->set_visible(u); K->rambut->set_scale(V3(1, 1, 1)); K->sisir_lantai->set_visible(u && !c.ya("sisir")); }
void cukur_maju(Cerita &c, float dt) {
	if (!K) return; float j = (c.p.kamera->get_global_position() - K->M).length(); if (j > 14) return; if (!K->kaca) siap(c); K->t += dt; if (K->dia->akar->is_visible()) K->dia->maju(dt); if (!K->aktif && K->t > .25f) { K->t = 0; K->e.susut(.985f); } K->e.kirim(K->kaca->bahan_); K->kaca->maju(c.p.kamera->get_global_transform(), true, K->aktif ? 6 : 3.2f);
}
void cukur_uji(Cerita &c, int b) { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.tahap = 1; if (b > 1) c.sudah.insert("cermin_usap"); if (b > 2) c.sudah.insert("sisir"); cukur_ulang(c); c.p.terkunci = false; c.p.pindah(V3(26.2f, 0, -6.1f), PI); if (b == 1) usap(c); else if (b == 2) ambil(c); else kembalikan(c); }
bool ikatan_menolong(Cerita &c) { if (!c.ya("ikat_rambut") || c.ya("ikat_putus")) return false; c.tandai("ikat_putus"); return true; }
