#include "hantu.h"
#include <godot_cpp/classes/animation.hpp>
#include <godot_cpp/classes/animation_library.hpp>
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/gltf_document.hpp>
#include <godot_cpp/classes/gltf_state.hpp>
#include <godot_cpp/classes/skeleton3d.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>

#define GLB String("res://aset/monster/")
static Node *baca_glb(const String &f) { if (!FileAccess::file_exists(f)) return nullptr; Ref<GLTFDocument> d; d.instantiate(); Ref<GLTFState> s; s.instantiate(); if (d->append_from_file(f, s) != OK) { UtilityFunctions::push_error("GLB monster tidak terbaca: " + f); return nullptr; } return d->generate_scene(s); }
static AABB batas(Node *n, Transform3D t) {
	AABB h; bool ada = false; if (auto *d = Object::cast_to<Node3D>(n)) t = t * d->get_transform(); if (auto *m = Object::cast_to<MeshInstance3D>(n)) if (m->get_mesh().is_valid()) { h = t.xform(m->get_mesh()->get_aabb()); ada = true; }
	for (int i = 0; i < n->get_child_count(); i++) { AABB b = batas(n->get_child(i), t); if (b.size == V3()) continue; h = ada ? h.merge(b) : b; ada = true; } return h;
}
static AnimationPlayer *cari_pemutar(Node *n) { if (auto *a = Object::cast_to<AnimationPlayer>(n)) return a; for (int i = 0; i < n->get_child_count(); i++) if (auto *a = cari_pemutar(n->get_child(i))) return a; return nullptr; }

/** Kulit basah, bukan logam: peta logam dari pembuat 3D membuatnya hitam di tempat gelap. */
static void kulit(Node *n) {
	if (auto *m = Object::cast_to<MeshInstance3D>(n)) for (int i = 0; m->get_mesh().is_valid() && i < m->get_mesh()->get_surface_count(); i++) if (Ref<StandardMaterial3D> b = m->get_active_material(i); b.is_valid()) { b->set_metallic(0); b->set_specular(.6f); b->set_roughness(.85f); }
	for (int i = 0; i < n->get_child_count(); i++) kulit(n->get_child(i));
}
static Skeleton3D *cari_rangka(Node *n) { if (auto *a = Object::cast_to<Skeleton3D>(n)) return a; for (int i = 0; i < n->get_child_count(); i++) if (auto *a = cari_rangka(n->get_child(i))) return a; return nullptr; }
/** Buang gerak maju dari animasi supaya tokoh berjalan di tempat. Hasilnya perpindahan yang dibuang, dalam ruang rangka. */
static V3 di_tempat(const Ref<Animation> &a, Skeleton3D *r) {
	int terbaik = -1; V3 geser; float jauh = 0;
	for (int i = 0; i < a->get_track_count(); i++) { if (a->track_get_type(i) != Animation::TYPE_POSITION_3D || a->track_get_key_count(i) < 2) continue; V3 d = V3(a->track_get_key_value(i, a->track_get_key_count(i) - 1)) - V3(a->track_get_key_value(i, 0)); if (d.length() > jauh) { jauh = d.length(); geser = d; terbaik = i; } }
	if (terbaik < 0) return V3();
	const int n = a->track_get_key_count(terbaik); const double t0 = a->track_get_key_time(terbaik, 0), t1 = a->track_get_key_time(terbaik, n - 1);
	int tulang = r->find_bone(a->track_get_path(terbaik).get_concatenated_subnames()), induk = tulang < 0 ? -1 : r->get_bone_parent(tulang); Basis b = induk < 0 ? Basis() : r->get_bone_global_rest(induk).basis; V3 maju = b.xform(geser); maju.y = 0; V3 lokal = b.inverse().xform(maju);
	for (int i = 0; i < n; i++) a->track_set_key_value(terbaik, i, V3(a->track_get_key_value(terbaik, i)) - lokal * float((a->track_get_key_time(terbaik, i) - t0) / (t1 - t0)));
	return maju;
}

Hantu::Hantu(Node3D *n, Kos &kk, Suara &ss) : induk(n), k(kk), s(ss) {
	akar = memnew(Node3D); n->add_child(akar); muat_glb();
	if (!glb) { // pengganti: tokoh pustaka yang dipanjangkan, basah, dan membungkuk
		buatan = true; badan = new Orang(akar, "kaus_cokelat", 1.12f); auto bahan = [](const char *f, const char *n, Color c, float kasar) { Ref<StandardMaterial3D> m; m.instantiate(); const String d = "res://aset/orang/kaus_cokelat/"; m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, tekstur((String(f) == "rambut.png" ? String("res://aset/orang/gondrong/") : d) + String(f))); if (n) { m->set_feature(BaseMaterial3D::FEATURE_NORMAL_MAPPING, true); m->set_texture(BaseMaterial3D::TEXTURE_NORMAL, tekstur(d + String(n))); m->set_normal_scale(1.6f); } m->set_albedo(c); m->set_roughness(kasar); m->set_specular(.25f); return m; };
		Ref<StandardMaterial3D> r = bahan("rambut.png", nullptr, Color(.04f, .04f, .045f), .5f); r->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA_SCISSOR); r->set_alpha_scissor_threshold(.3f); r->set_cull_mode(BaseMaterial3D::CULL_DISABLED); badan->warnai(bahan("badan.jpg", "badan_n.jpg", Color(.3f, .29f, .28f), .8f), bahan("kepala.jpg", "kepala_n.jpg", Color(.5f, .62f, .68f), .78f), r);
		// Rambut basah yang menutupi muka.
		rambut = memnew(Node3D); akar->add_child(rambut); rambut->set_as_top_level(true); { Kit q(rambut); Acak z(13); for (int i = 0; i < 420; i++) { float a = z.r(-PI, PI), m = std::abs(a) / PI, R = .108f + z.r(0, .03f), x = std::sin(a), y = std::cos(a), l = z.r(.28f, .78f), g = z.r(-.035f, .035f), g2 = z.r(-.03f, .03f), b = z.r(.0016f, .0046f); V3 k0(x * .035f + g2, .115f + z.r(0, .02f), y * .035f), k1(x * R * .82f, .085f + g2 * .5f, y * R * .85f), k2(x * R + g * .4f, -.02f, y * R * 1.05f), k3(x * R * 1.12f + g, -l * .5f, y * R * 1.1f + g2), k4(x * R * (.95f - m * .1f) + g * 1.8f, -l, y * R + g2 * 1.6f); q.pipa("kain", kali(W(0x17151a, .1f), z.r(.35f, 1.5f)), { k0, k1, k2, k3, k4 }, b, 3, 8); } q.jadi(); }
		for (const char *b : { "L Forearm", "R Forearm" }) badan->panjang(b, 1.35f); for (const char *b : { "L Hand", "R Hand" }) badan->panjang(b, 1.42f); badan->panjang("Head", 1.5f); badan->panjang("Neck", 1.12f); for (const char *b : { "L Finger1", "L Finger2", "L Finger3", "R Finger1", "R Finger2", "R Finger3" }) badan->panjang(b, 1.25f); badan->gerak("m_idle_nervous_01"); }
	raka = new Orang(n, "raka", 1, Color(.82f, .84f, .88f)); raka->gerak("m_idle_breathe_01"); raka->tampil(false); hilang();
}
void Hantu::muat_glb() {
	Node *n = baca_glb(GLB + String("monster.glb")); if (!n) return; glb = Object::cast_to<Node3D>(n); if (!glb) { memdelete(n); return; } AABB b = batas(glb, Transform3D()); float skala = 2.15f / std::max(.01f, float(b.size.y)); Node3D *w = memnew(Node3D); w->add_child(glb); akar->add_child(w); w->set_transform(Transform3D(Basis().scaled(V3(skala, skala, skala)), V3(-(b.position.x + b.size.x / 2) * skala, -b.position.y * skala, -(b.position.z + b.size.z / 2) * skala)));
	kulit(glb); pemutar = cari_pemutar(glb); struct L { const char *file; std::string *ke; std::vector<const char *> nama; }; const L D[] = { { "jalan.glb", &k_jalan, { "walk", "jalan" } }, { "lari.glb", &k_lari, { "run", "lari", "sprint" } }, { "diam.glb", &k_diam, { "idle", "diam", "stand" } } };
	for (const L &l : D) { Node *m = pemutar ? baca_glb(GLB + String(l.file)) : nullptr; if (m) { if (AnimationPlayer *a = cari_pemutar(m)) if (a->get_animation_list().size()) { Ref<AnimationLibrary> p; p.instantiate(); p->add_animation("x", a->get_animation(a->get_animation_list()[0])); pemutar->add_animation_library(String(l.file).get_basename(), p); *l.ke = (std::string(l.file).substr(0, std::string(l.file).find('.')) + "/x"); } memdelete(m); } }
	if (pemutar) { PackedStringArray a = pemutar->get_animation_list(); for (int i = 0; i < a.size(); i++) { pemutar->get_animation(a[i])->set_loop_mode(Animation::LOOP_LINEAR); for (const L &l : D) if (l.ke->empty()) for (const char *q : l.nama) if (a[i].to_lower().contains(q)) *l.ke = a[i].utf8().get_data(); } if (a.size() && k_jalan.empty()) k_jalan = a[0].utf8().get_data(); if (k_lari.empty()) k_lari = k_jalan;
		if ((rangka = cari_rangka(glb))) { // arah depan dan laju asli dibaca dari langkahnya sendiri
			Transform3D ke_glb; for (Node *q = rangka; q && q != glb; q = q->get_parent()) if (auto *d = Object::cast_to<Node3D>(q)) ke_glb = d->get_transform() * ke_glb; auto ukur = [&](const std::string &nama, float &laju) { if (nama.empty()) return; Ref<Animation> x = pemutar->get_animation(nama.c_str()); V3 m = ke_glb.basis.xform(di_tempat(x, rangka)); m.y = 0; if (m.length() * skala < .3f) return; laju = m.length() * skala / float(x->get_length()); depan = m.normalized(); };
			ukur(k_jalan, laju_jalan); if (k_lari != k_jalan) ukur(k_lari, laju_lari); else laju_lari = laju_jalan;
			Basis pb(V3(0, 1, 0), -std::atan2(depan.x, depan.z)); V3 c = pb.xform(b.position + b.size * .5f); w->set_transform(Transform3D(pb.scaled(V3(skala, skala, skala)), V3(-c.x, -b.position.y, -c.z) * skala)); depan = ke_glb.basis.inverse().xform(depan).normalized(); samping = V3(ke_glb.basis.inverse().xform(V3(0, 1, 0))).normalized().cross(depan).normalized();
			auto tl = [&](std::vector<const char *> n) { for (const char *q : n) { int i = rangka->find_bone(q); if (i >= 0) return i; } return -1; }; t_kepala = tl({ "Head", "head", "mixamorig_Head" }); t_dada = tl({ "Spine01", "Spine1", "Spine", "spine_01", "mixamorig_Spine1" }); }
		pemutar->set_callback_mode_process(AnimationMixer::ANIMATION_CALLBACK_MODE_PROCESS_MANUAL); }
	UtilityFunctions::print("[monster] GLB dimuat, tinggi asal ", b.size.y, ", jalan '", k_jalan.c_str(), "', lari '", k_lari.c_str(), "', diam '", k_diam.c_str(), "', laju ", laju_jalan, " / ", laju_lari, ", kepala ", t_kepala, ", dada ", t_dada);
}
void Hantu::muncul(V3 p, float h, Laku l) { acak = Acak(uint32_t(UtilityFunctions::randi() % 100000 + 1)); pos = p; hadap = h; laku = l; longgar = l == Laku::SISIR ? 12 : 0; sadar = curiga_napas = tunggu = ulang = tahan = 0; hilang_jejak = 9; jalan.clear(); ke = 0; tiba = nullptr; jejak = tujuan = p; akar->set_visible(true); gerak(0, 0); }
void Hantu::hilang() { laku = Laku::TIADA; akar->set_visible(false); jarak = 99; sadar = 0; melihat = false; }
void Hantu::rute(V3 q) { tujuan = q; jalan = k.jalur(pos, q); ke = 0; ulang = 0; }
void Hantu::pergi(V3 q, float l, std::function<void()> f) { laku = Laku::SKRIP; laju_skrip = l; tiba = f; rute(q); if (std::abs(q.y - pos.y) < .3f && k.lurus(pos, q)) jalan.clear(); }
void Hantu::pingsan(float d) { laku = Laku::PINGSAN; tunggu = d; sadar = .5f; s.di("jerit", pos + V3(0, 1.8f, 0), .8f, 26, 1.12f); }
void Hantu::kejar() { if (laku == Laku::TIADA) return; bool baru = laku != Laku::KEJAR; laku = Laku::KEJAR; hilang_jejak = 0; ulang = 0; tunggu = 0; if (baru) { s.di("jerit", mata(), 1, 34, UtilityFunctions::randf_range(.86, 1.02)); if (ketahuan) ketahuan(); } }
void Hantu::dengar(V3 p, float jauh) { if (buta || laku == Laku::TIADA || laku == Laku::KEJAR || laku == Laku::PINGSAN || laku == Laku::SKRIP) return; V3 d = p - pos; d.y *= 1.8f; float j = d.length(); if (j > jauh) return; laku = Laku::PERIKSA; tunggu = 0; rute(p); if (suara_t > 1.5f) suara_t = .4f; }

Pintu *Hantu::halangan(V3 q) { V3 a = q - pos; a.y = 0; float j = a.length(); if (j < .01f) return nullptr; a /= j; for (Pintu &p : k.pintu_) { if (p.mau > .5f && p.buka > .55f) continue; V3 b = p.pos - pos; if (std::abs(b.y - 1) > 1.3f) continue; b.y = 0; float s0 = b.dot(a); if (s0 < -.1f || s0 > std::min(j + .2f, 1.0f)) continue; if ((b - a * s0).length() < .45f) return &p; } return nullptr; }
/** Maju satu langkah di rute. Benar bila sampai. */
bool Hantu::langkah(float dt, float laju) {
	if (laju <= 0) { laju_kini = 0; return true; } // disuruh diam: jangan ikut berputar
	while (ke < jalan.size()) { V3 d = k.simpul[jalan[ke]] - pos; d.y = 0; if (d.length() > .28f) break; ke++; } bool akhir = ke >= jalan.size(); V3 q = akhir ? tujuan : k.simpul[jalan[ke]]; V3 d = q - pos; d.y = 0; float j = d.length(); if (akhir && (j < .45f || (!k.lurus(pos, tujuan) && !jalan.empty()))) { laju_kini = 0; return true; }
	if (Pintu *p = halangan(q)) { if (p->kunci) { laju_kini = 0; return true; } bool marah = laku == Laku::KEJAR; laju_kini = 0; hadap = sudut_dekat(hadap, std::atan2(d.x, d.z), 9, dt); if (p->mau < .5f) { if (tahan <= 0) { tahan = marah ? 1.5f : .9f; gebrak = marah ? 3 : 1; if (!marah) s.di("derit", p->pos, .8f, 13, UtilityFunctions::randf_range(.75, 1.0)); } tahan -= dt; if (marah && gebrak > 0 && tahan < gebrak * .5f) { gebrak--; s.di("gebrak", p->pos, 1, 26, UtilityFunctions::randf_range(.85, 1.1)); sentak = 1; } if (tahan <= 0) { p->mau = 1; p->laju = marah ? 9 : 1.4f; tahan = 0; if (marah) s.di("pecah", p->pos, .4f, 18, .7f); } } return false; }
	float h = std::atan2(d.x, d.z); hadap = sudut_dekat(hadap, h, laju > 2.5f ? 11 : 5, dt); laju_kini = laju * jepit(1.25f - std::abs(std::remainder(h - hadap, 2 * PI)) * .8f, .15f, 1); V3 m = d / j * std::min(j, laju_kini * dt); pos += m; pos.y = dekati(pos.y, pijak(pos.x, pos.z, pos.y), 14, dt); return false;
}
/** Tangga hanya satu yang terbuka: selama pemain di sana, patroli menyingkir ke lantainya sendiri supaya tidak pernah bertabrakan buta. */
void Hantu::acak_tujuan(V3 r) { V3 q = pos; const bool tangga = std::abs(r.x - KX) > 5.7f; if (tangga || longgar > 0) { float l = pos.y / TL, y = TL * (std::abs(l - std::round(l)) < .1f ? std::round(l) : pos.y < r.y ? std::floor(l) : std::ceil(l)), n = -1e9f; for (const V3 &s : k.simpul) { if (std::abs(s.y - y) > .3f || std::abs(s.x - KX) > 5.7f || (s - pos).length() < 2) continue; float w = (tangga ? (s.x - KX) * 1.2f : (s - r).length() * .5f) + acak.r(0, 7); if (w > n) { n = w; q = s; } } rute(q); return; } for (int c = 0; c < 14; c++) { q = k.simpul[acak.i(int(k.simpul.size()))]; float j = (q - r).length(), m = (q - pos).length(); bool lantai = std::abs(q.y - r.y) < 1; if (m < 4 || std::abs(std::fmod(q.y + .5f, TL) - .5f) > .3f) continue; if (longgar > 0 ? j > 9 : j < 15 && j > 3 && (lantai || acak.f() < .35f)) break; } rute(q); }

void Hantu::maju(float dt, Pemain &p, float napas) {
	if (laku == Laku::TIADA) return; t += dt; longgar -= dt; V3 r = p.pos(), d = r - pos; jarak = d.length(); bool sama = std::abs(d.y) < 1.2f; hilang_jejak += dt;
	// Mata.
	V3 m = mata(), g = r + V3(0, p.mengendap ? .95f : 1.2f, 0) - m; float j = g.length(); V3 f(std::sin(hadap), 0, std::cos(hadap)); V3 gd = V3(g.x, 0, g.z).normalized(); float jauh = p.nyala_senter ? 14.f : k.nyala ? 11.f : 7.5f; if (p.mengendap) jauh *= .72f; jauh *= 1 - .08f * ampun; bool sudut = gd.dot(f) > (laku == Laku::KEJAR ? -.2f : .5f) || (sama && j < 1.6f && !p.mengendap); melihat = !buta && !p.sembunyi && laku != Laku::PINGSAN && j < (laku == Laku::KEJAR ? 20 : jauh) && std::abs(d.y) < 4 && sudut && k.lihat(m, m + g);
	if (melihat) { hilang_jejak = 0; jejak = r; } else if (hilang_jejak < 1.1f && !p.sembunyi) jejak = r;
	if (laku != Laku::KEJAR && laku != Laku::SKRIP && laku != Laku::PINGSAN) { sadar = jepit(sadar + (melihat ? dt / campur(.3f, 1.5f, jepit(j / jauh)) * (sama ? 1 : .55f) : -dt * .22f)); if (sadar >= 1) kejar(); else if (sadar > .35f && melihat && laku == Laku::SISIR) { laku = Laku::PERIKSA; rute(r); } }
	// Napas di tempat sembunyi.
	if (p.sembunyi && sama && jarak < 2.7f && laku != Laku::SKRIP && laku != Laku::PINGSAN) curiga_napas = jepit(curiga_napas + (p.tahan_napas ? -dt * .1f : napas * dt / 2.2f)); else curiga_napas = std::max(0.f, curiga_napas - dt * .3f); if (curiga_napas >= 1 && tangkap && laku != Laku::SKRIP) { tangkap(); return; }
	switch (laku) {
		case Laku::SISIR: if (std::abs(r.x - KX) > 5.7f && !melihat) { bool lewat = false; for (size_t n = ke; n < jalan.size(); n++) lewat |= std::abs(k.simpul[jalan[n]].x - KX) > 5.7f; if (lewat && std::abs(std::remainder(pos.y, TL)) < .3f) { tunggu = 0; acak_tujuan(r); } } if (tunggu > 0) { tunggu -= dt; laju_kini = 0; if (tunggu <= 0) acak_tujuan(r); } else if (jalan.empty()) acak_tujuan(r); else if (langkah(dt, 1.15f)) { tunggu = acak.r(.8f, 2.6f); jalan.clear(); } break;
		case Laku::PERIKSA: if (tunggu > 0) { tunggu -= dt; laju_kini = 0; hadap += std::sin(t * 1.7f) * dt * 1.1f; if (tunggu <= 0) { laku = Laku::SISIR; jalan.clear(); } } else if (langkah(dt, 1.75f)) tunggu = 3.2f; break;
		case Laku::CARI: if (tunggu > 0) { tunggu -= dt; laju_kini = 0; hadap += std::sin(t * 2.1f) * dt * 1.6f; if (tunggu <= 0) { if (--sisa_cari <= 0) { laku = Laku::SISIR; longgar = 22 + 6 * ampun; jalan.clear(); break; } std::vector<int> v; for (const Sembunyi &x : k.sembunyi) { V3 q = k.simpul[x.simpul]; if (std::abs(q.y - pos.y) < 1 && (q - jejak).length() < 9 && (q - pos).length() > 1.2f) v.push_back(x.simpul); } if (v.empty()) sisa_cari = 0; else rute(k.simpul[acak.pilih(v)]); } } else if (langkah(dt, 2.1f)) tunggu = 2.6f; break;
		case Laku::KEJAR: { ulang -= dt; if (ulang <= 0) { ulang = .3f; V3 q = hilang_jejak < 1.1f ? r : jejak; if (!p.sembunyi && k.lurus(pos, q)) { jalan.clear(); ke = 0; tujuan = q; } else { float u = ulang; rute(q); ulang = u; } }
			float lj = laju_kejar - .14f * ampun; if (jarak > 11) lj += .7f; if (jarak < 2.6f) lj -= .25f; bool tiba_ = langkah(dt, lj);
			if (p.sembunyi) { if (hilang_jejak > 1.0f) { laku = Laku::CARI; sisa_cari = 3; tunggu = 0; rute(jejak); } else if (sama && jarak < 1.7f && tangkap) { tangkap(); return; } } else if (hilang_jejak > 4.2f || (tiba_ && hilang_jejak > 1.5f)) { laku = Laku::CARI; sisa_cari = 3; tunggu = 1.2f; }
			tersangkut = laju_kini < .2f ? tersangkut + dt : 0; if (tersangkut > 3) { tersangkut = 0; rute(r); } if (sama && jarak < 1.0f && !p.sembunyi && tangkap) { tangkap(); return; } break; }
		case Laku::PINGSAN: tunggu -= dt; laju_kini = 0; if (tunggu <= 0) { laku = Laku::KEJAR; hilang_jejak = std::min(hilang_jejak, 2.f); ulang = 0; } break;
		case Laku::SKRIP: if (langkah(dt, laju_skrip)) { auto q = tiba; tiba = nullptr; if (q) q(); } break;
		default: break;
	}
	// Bunyi langkah dan gumam.
	tapak += laju_kini * dt; if (tapak > (laju_kini > 2.5f ? 1.35f : .82f)) { tapak = 0; s.di("langkah_dia", pos, laju_kini > 2.5f ? 1 : .75f, laju_kini > 2.5f ? 24 : 15, acak.r(.88f, 1.08f)); if (laju_kini < 2.5f && acak.f() < .5f) s.di("seret", pos, .4f, 11, acak.r(.8f, 1.1f)); if (jarak < 5 && laju_kini > 2.5f) p.guncang = std::max(p.guncang, .35f * (1 - jarak / 6)); }
	suara_t -= dt; if (suara_t < 0) { bool kj = laku == Laku::KEJAR; suara_t = kj ? acak.r(1.6f, 3) : acak.r(4.5f, 9); int q = acak.i(kj ? 3 : 6); s.di(q < 2 ? "geram" : q == 2 ? "tulang" : q == 3 ? "raka_bisik" : q == 4 ? "napas" : "tulang", mata(), kj ? .9f : .7f, kj ? 22 : 14, acak.r(.8f, 1.05f)); if (q == 2 || q == 5) sentak = 1; }
	gerak(dt, laju_kini);
}
void Hantu::gerak(float dt, float l) {
	sentak = std::max(0.f, sentak - dt * 3); float g = laku == Laku::PINGSAN ? 1 : 0; Basis b(V3(0, 1, 0), hadap); akar->set_transform(Transform3D(b, pos));
	if (badan) { static float simpan = 0; simpan += dt; if (simpan < 1 / 24.f && dt > 0) return; float q = simpan; simpan = 0; badan->gerak(l > 2.5f ? "m_run_neutral" : l > .1f ? "m_walk_slow_01" : "m_idle_nervous_01", l > 2.5f ? l / 3.3f : l > .1f ? std::max(.6f, l / 1.0f) : .6f, .2f); badan->maju(q);
		float lr = jepit(l / 3), w = std::sin(t * 1.3f), kd = std::sin(t * 31) * sentak; badan->lipat("Spine", V3(.22f + lr * .25f + g * .5f, 0, w * .05f)); badan->lipat("Spine1", V3(.16f + lr * .1f, kd * .3f, 0)); badan->lipat("Neck", V3(-.12f - lr * .25f, 0, .22f + kd * .4f)); badan->lipat("Head", V3(.12f - g * .5f, kd * .5f, .3f + w * .08f + kd * .6f)); if (l > .1f && l < 2.5f) { badan->lipat("L UpperArm", V3(.15f + w * .1f, 0, 0)); badan->lipat("R UpperArm", V3(.25f - w * .1f, 0, 0)); } if (l > 2.5f) for (const char *a : { "L UpperArm", "R UpperArm" }) badan->lipat(a, V3(-.7f, 0, 0)); if (g > 0) for (const char *a : { "L Forearm", "R Forearm" }) badan->lipat(a, V3(-1.5f, 0, 0)); Basis pr = badan->putaran("Head"); V3 pu = badan->tulang("Head") + pr.xform(V3(0, .125f, -.02f)); Quaternion tegak = Basis(V3(0, 1, 0), hadap).get_rotation_quaternion(); rambut->set_global_transform(Transform3D(Basis(pr.get_rotation_quaternion().slerp(tegak, .8f)), pu)); }
	if (pemutar) {
		const std::string &a = l > 2.5f ? k_lari : l > .1f ? k_jalan : k_diam.empty() ? k_jalan : k_diam;
		if (!a.empty()) {
			if (std::string(String(pemutar->get_current_animation()).utf8().get_data()) != a) pemutar->play(a.c_str(), .2);
			// Tanpa animasi diam: menetap pada satu pose langkah, bergoyang pelan.
			if (l <= .1f && k_diam.empty()) { double p = pemutar->get_current_animation_length(), q = pemutar->get_current_animation_position(), d = std::fmod(p * .02 + std::sin(t * 1.1) * .06 - q + p * 2.5, p) - p * .5; pemutar->seek(std::fmod(q + d * std::min(1.f, dt * 5) + p, p), true); }
			else pemutar->advance(dt * (l > 2.5f ? l / laju_lari : l > .1f ? l / laju_jalan : 1));
		}
		if (rangka) { float lr = jepit((l - 1) / 2), kd = std::sin(t * 31) * sentak; auto putar = [&](int b, float tunduk, float toleh, float miring) { if (b < 0) return; int in = rangka->get_bone_parent(b); Basis gi = in < 0 ? Basis() : rangka->get_bone_global_pose(in).basis.orthonormalized(), gb = rangka->get_bone_global_pose(b).basis.orthonormalized(); Basis r = Basis(samping, tunduk) * Basis(depan.cross(samping).normalized(), toleh) * Basis(depan, miring); rangka->set_bone_pose_rotation(b, (gi.inverse() * r * gb).get_rotation_quaternion()); };
			putar(t_dada, .08f + lr * .14f + g * .55f, kd * .15f, std::sin(t * 1.3f) * .04f); putar(t_kepala, -.1f - lr * .15f + g * .4f, kd * .5f, .22f + std::sin(t * .9f) * .06f + kd * .5f); }
	}
	if (glb && !pemutar) { float w = t * (l > 2.5f ? 13 : l > .1f ? 6 : 1.4f), a = l > 2.5f ? 1 : l > .1f ? .55f : .15f; akar->set_transform(Transform3D(b * Basis::from_euler(V3(.12f * a + g * .5f + std::sin(w * 2) * .05f * a, std::sin(w) * .12f * a, std::sin(w) * .09f * a + sentak * .2f * std::sin(t * 40))), pos + V3(0, std::abs(std::sin(w)) * .07f * a, 0))); }
}
void Hantu::sebagai_raka(bool ya, V3 q) { akar->set_visible(!ya && laku != Laku::TIADA); raka->tampil(ya); if (ya) { V3 d = q - pos; raka->akar->set_transform(letak(pos, std::atan2(d.x, d.z))); raka->toleh(q + V3(0, 1.6f, 0), 1); raka->maju(.6f); } }
