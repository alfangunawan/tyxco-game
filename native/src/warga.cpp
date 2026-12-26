#include "warga.h"
#include <godot_cpp/classes/resource_loader.hpp>
#include <godot_cpp/classes/spot_light3d.hpp>

namespace {
// Pakaian resmi jarang dipilih: ini pasar malam.
std::vector<std::string> ada_saja(std::vector<std::string> a) { std::vector<std::string> r; for (auto &q : a) if (ResourceLoader::get_singleton()->exists(String("res://aset/orang/") + q.c_str() + "/model.glb")) r.push_back(q); return r.empty() ? a : r; }
const std::vector<std::string> &pria() { static const std::vector<std::string> v = ada_saja({ "warga_jaket", "warga_bapak", "warga_kaus", "warga_ojol", "warga_koko", "warga_parkir" }); return v; }
const std::vector<std::string> &wanita_() { static const std::vector<std::string> v = ada_saja({ "warga_jilbab", "warga_kemeja", "warga_ibu" }); return v; }
const std::vector<uint32_t> KAIN = { 0xffffff, 0xd8c8b8, 0xb8c8d8, 0xd8d0a8, 0xc8b0b0, 0xa8c0a8, 0xe8d8c8 };
const std::map<std::string, std::vector<std::string>> CELOTEH = {
	{ "sate", { "Sepuluh tusuk, lontongnya dua.", "Arangnya basah, euy. Lama.", "Bumbunya dipisah, Cak?" } },
	{ "bakso", { "Baksonya habis dua lagi.", "Kuahnya tambah, Mang." } },
	{ "martabak", { "Cokelat kacang, jangan terlalu manis.", "Antri tiga lagi, ya." } },
	{ "goreng", { "Gorengannya lima ribu, campur.", "Bakwannya masih panas." } },
	{ "es", { "Cendolnya jangan pakai es. Dingin pisan malam ini." } },
	{ "jagung", { "Pedas manis dua.", "Jagungnya tinggal ini, Teh." } },
	{ "bunga", { "Kembangnya diborong lagi?", "Banyak yang cari kembang malam ini." } },
	{ "buah", { "Jeruknya manis, coba dulu.", "Sekilo dua puluh." } },
	{ "baju", { "Yang hitam ada ukuran L?", "Jaketnya masih bagus." } },
	{ "warteg", { "Nasinya setengah, Bu.", "Orek sama telur balado.", "Itu yang suka ngobrol sendiri di pojok, kan?" } },
	{ "warkop", { "Kopinya satu lagi, Mang.", "Bimbingan diundur lagi. Lagi.", "Lantai tiga belas dikunci sejak kejadian itu.", "Jangan dilihatin. Pura-pura ngobrol." } },
	{ "makan", { "Pangsitnya tambah.", "Besok kelas pagi, euy." } },
	{ "tanjakan", { "Gepreknya level tiga.", "Dari sini kelihatan kampus, ya.", "Tuh, yang tiap malam berdiri di sini." } },
	{ "lapangan", { "Tadi ada yang lewat?", "Kok merinding, ya.", "Sst. Orangnya lewat." } },
	{ "pohon", { "Pulang, yuk. Udah malam.", "Kasihan, ya. Masih nyari juga." } },
	{ "jalan", { "Dingin banget di sebelah sini.", "Matanya kayak nggak tidur berhari-hari.", "Jangan lewat sana, gelap.", "Udah jam berapa, sih?", "Tugas besar minggu depan, aduh." } },
	{ "fotokopi", { "Jilidnya biru, bukan hijau.", "Dua rangkap, Mang." } }, { "kelontong", { "Token listriknya lima puluh.", "Kopi saset satu renceng." } }, { "konter", { "Paket malamnya masih ada?", "Jam sebelas tutup, ya. Yang itu keburu lewat." } },
};
const Color HP_CAHAYA(.6f, .78f, 1);
} // namespace

Warga &Kota::tambah(const std::string &id, V3 p, float hadap, const std::string &jenis, const std::string &ket, float skala, Color kain) {
	Warga w; w.o = new Orang(induk, id, skala, kain); w.pos = p; w.hadap = hadap; w.jenis = jenis; w.ket = ket; w.nomor = int(isi.size()); if (id.rfind("warga_", 0) == 0) w.o->ragam(w.nomor); w.o->akar->set_transform(letak(p, hadap)); for (int i = 0; i < w.o->rangka->get_child_count(); i++) if (auto *m = Object::cast_to<MeshInstance3D>(w.o->rangka->get_child(i))) m->set_layer_mask(LAPIS_KECIL); isi.push_back(w); return isi.back();
}

Kota::Kota(Node3D *n, const Dunia &d, Suara *s) : induk(n), suara(s) {
	isi.reserve(96); int np = 0, nw = 0; std::map<std::string, int> isi_tempat; std::map<std::string, int> jumlah;
	auto pilih = [&](bool perempuan) { return perempuan ? wanita_()[nw++ % wanita_().size()] : pria()[np++ % pria().size()]; };
	auto skala = [&](const std::string &id) { return id == "anak_jilbab" ? 1.13f : acak.r(.95f, 1.0f); };
	for (const Tempat &t : d.tempat) {
		int urut = jumlah[t.jenis + t.ket]++; bool ada = true;
		if (t.jenis == "meja") { static const std::map<std::string, std::vector<int>> DUDUK = { { "warteg", { 0, 1, 4 } }, { "warkop", { 0, 1, 2, 5, 6 } }, { "makan", { 1, 2, 3, 6 } }, { "jono", { 1, 2, 5 } }, { "tanjakan", { 0, 1, 3, 7, 8, 11 } }, { "lapangan", { 0, 1, 4, 5 } } }; auto it = DUDUK.find(t.ket); ada = it != DUDUK.end() && std::find(it->second.begin(), it->second.end(), urut) != it->second.end(); }
		if (t.jenis == "duduk") ada = urut == 0 || urut == 1 || urut == 4; if (t.jenis == "motor") ada = urut < 3; if (t.jenis == "beli") ada = acak.i(5) > 0;
		if (!ada) continue;
		bool perempuan = acak.i(100) < 42; std::string id;
		if (t.jenis == "jual") { static const std::map<std::string, std::string> TETAP = { { "warteg", "bu_danis" }, { "sate", "warga_parkir" }, { "fotokopi", "asep" }, { "bunga", "warga_kemeja" }, { "buah", "warga_koko" }, { "martabak", "warga_kaus" }, { "bakso", "warga_bapak" }, { "goreng", "warga_jilbab" }, { "es", "warga_jilbab" }, { "jagung", "warga_bapak" }, { "tanjakan", "warga_ibu" }, { "warkop", "warga_koko" }, { "konter", "konter" }, { "laundry", "warga_jilbab" }, { "kelontong", "bu_euis" }, { "apotek", "warga_kemeja" }, { "balon", "warga_kaus" }, { "baju", "warga_ibu" }, { "cukur", "warga_jaket" }, { "makan", "warga_kaus" }, { "jono", "mas_jono" } }; auto it = TETAP.find(t.ket); id = it != TETAP.end() ? it->second : pilih(perempuan); }
		else { id = pilih(perempuan); if (id == "warga_jilbab" && (t.jenis == "meja" || t.jenis == "duduk")) id = pilih(perempuan); /* roknya sempit, tidak untuk duduk */ }
		Warga &w = tambah(id, t.pos, t.hadap, t.jenis, t.ket, skala(id), W(acak.pilih(KAIN)).linear_to_srgb()); bool pr = w.o->wanita(); std::string g = pr ? "f_" : "m_";
		if (t.jenis == "jual") { bool masak = t.ket == "sate" || t.ket == "goreng" || t.ket == "bakso" || t.ket == "martabak" || t.ket == "jagung"; w.klip = masak ? std::vector<std::string>{ g + "work_mid", g + "work_table", g + "work_mid", g + "idle_look_around_01" } : std::vector<std::string>{ g + "idle_look_around_01", g + "work_table", g + "gestic_listen_accept_01", g + "idle_breathe_01" }; }
		else if (t.jenis == "meja") { w.klip = pr ? std::vector<std::string>{ "f_sit_table_idle_neutral_01", "f_sit_table_gestic_thoughtful" } : std::vector<std::string>{ "m_sit_table_idle_neutral_01", "m_sit_table_gestic_shrug_01", "m_sit_table_breathe_01" }; w.pos.y += t.ket == "warteg" ? .0f : 0; }
		else if (t.jenis == "duduk") w.klip = pr ? std::vector<std::string>{ "f_sit_chair_idle_neutral_01", "f_sit_chair_idle_look_around" } : std::vector<std::string>{ "m_sit_chair_idle_relaxed_01", "m_sit_chair_idle_look_around", "m_sit_chair_idle_neutral_01" };
		else if (urut % 3 == 1 && t.jenis == "beli") { w.klip = { g + "cell_phone_textmessage" }; w.o->pegang(benda_hp(), true, Transform3D(Basis(), V3(.09f, .03f, 0))); }
		else if (urut % 3 == 2 || t.jenis == "motor") w.klip = { g + "gestic_talk_neutral_01", g + "gestic_listen_accept_01", g + "gestic_talk_relaxed_01", g + "gestic_laugh_low", g + "gestic_listen_neutral_01" };
		else w.klip = { g + "idle_waiting_01", g + "idle_look_around_01", g + "idle_touch_hair_01", pr ? "f_hold_bag_idle_01" : "m_idle_neutral_03" };
		w.o->gerak(w.klip[acak.i(int(w.klip.size()))], acak.r(.9f, 1.08f), 0, acak.f()); w.ganti = acak.r(4, 14);
	}
	// Pejalan kaki: lewat gang dan memutari pasar, sebagian berdua.
	const std::vector<std::vector<V3>> RUTE = {
		{ V3(-50, 0, 1.6f), V3(-31, 0, 1.2f), V3(-23, 0, 1.3f), V3(-10, 0, 2.3f), V3(8, 0, 2.2f), V3(18, 0, 2.4f), V3(30, 0, 1.9f), V3(46, 0, 1.8f), V3(58, 0, 1.6f), V3(58, 0, -1.4f), V3(44, 0, -1.9f), V3(26, 0, -1.6f), V3(18, 0, -1.3f), V3(2, 0, -2.4f), V3(-14, 0, -2.3f), V3(-34, 0, -2.4f), V3(-50, 0, -1.8f) },
		{ V3(-46, 0, -2.2f), V3(-14, 0, -2.3f), V3(-3, 0, -3.4f), V3(-1.6f, 0, -8), V3(-1.4f, 0, -13), V3(-.2f, 0, -18.3f), V3(4, 0, -19.2f), V3(10, 0, -18.6f), V3(12, 0, -14), V3(12.4f, 0, -8.6f), V3(13.2f, 0, -4.2f), V3(6, 0, 1.6f), V3(-12, 0, 2.2f), V3(-24, 0, 1.2f), V3(-46, 0, 2.0f) },
		{ V3(9.6f, 0, -4), V3(12.4f, 0, -8.6f), V3(12, 0, -14), V3(10, 0, -18.8f), V3(3.5f, 0, -19.4f), V3(-.4f, 0, -17.6f), V3(-1.3f, 0, -12), V3(-1.4f, 0, -6), V3(1, 0, -4.2f) } };
	for (int i = 0; i < 15; i++) {
		int r = i < 5 ? 0 : i < 11 ? 1 : 2; bool berdua = i % 4 == 3; bool perempuan = i % 2; std::string id = pilih(perempuan); Warga &w = tambah(id, V3(), 0, "jalan", "jalan", skala(id), W(acak.pilih(KAIN)).linear_to_srgb()); w.rute = RUTE[r]; if (i % 5 == 1) std::reverse(w.rute.begin(), w.rute.end());
		if (berdua) { Warga &x = isi[isi.size() - 2]; w.rute = x.rute; w.ke = x.ke; w.pos = x.pos; w.laju = x.laju; w.geser = x.geser + .72f; }
		else { w.ke = acak.i(int(w.rute.size())); V3 a = w.rute[w.ke], b = w.rute[(w.ke + 1) % w.rute.size()]; w.pos = a.lerp(b, acak.f()); w.ke = (w.ke + 1) % int(w.rute.size()); w.laju = acak.r(1.0f, 1.42f); w.geser = acak.r(-.25f, .1f); }
		w.klip = { w.o->wanita() ? (i % 3 ? "f_walk_neutral" : "f_walk_stroll_01") : (i % 3 ? "m_walk_neutral" : "m_walk_stroll_01") }; w.o->gerak(w.klip[0], w.laju / 1.35f, 0, acak.f());
	}
	// Dika, si anak pembawa balon, dan Pak Udin.
	{ Warga &w = tambah("dika", V3(8.9f, 0, -5.2f), .6f, "tokoh", "dika"); w.tokoh = true; w.klip = { "m_idle_neutral_03", "m_idle_look_around_01" }; w.o->gerak(w.klip[0], 1, 0); dika = w.o; Node3D *b = memnew(Node3D); Kit k(b); k.bola("bodi", W(0xc01818), V3(.3f, 1.95f, .12f), V3(.15f, .18f, .15f), 16); k.pipa("kertas", W(0xdddddd), { V3(.3f, 1.77f, .12f), V3(.31f, 1.2f, .1f), V3(.22f, .68f, .06f) }, .0022f, 4, 4); k.jadi(); w.o->akar->add_child(b); }
	{ Warga &w = tambah("pak_udin", V3(45.6f, tinggi(45.6f, 2.7f), 2.75f), PI - .5f, "tokoh", "udin"); w.tokoh = true; w.klip = { "m_idle_look_around_01", "m_idle_breathe_01", "m_idle_waiting_01" }; w.o->gerak(w.klip[0], 1, 0); udin = w.o; }
	// Motor yang melintas.
	for (int i = 0; i < 2; i++) { Pengendara p; p.akar = memnew(Node3D); n->add_child(p.akar); p.akar->add_child(motor_warga(i ? 3 : 0)); p.o = new Orang(p.akar, i ? "warga_ojol" : "warga_jaket", .97f); p.o->akar->set_position(V3(0, .3f, -.34f)); p.o->gerak("m_sit_table_idle_neutral_01", 1, 0, .2f); p.o->maju(.01f);
		SpotLight3D *sl = memnew(SpotLight3D); sl->set_color(Color(1, .9f, .72f)); sl->set_param(Light3D::PARAM_ENERGY, 2.2f); sl->set_param(Light3D::PARAM_RANGE, 12); sl->set_param(Light3D::PARAM_SPOT_ANGLE, 30); sl->set_transform(Transform3D(Basis::looking_at(V3(0, -.16f, 1)), V3(0, .62f, .56f))); p.akar->add_child(sl); p.lampu = sl; p.arah = i ? -1 : 1; p.x = i ? 61 : -52; p.z = i ? -.9f : .9f; p.laju = i ? 5.2f : 6.2f; p.tunggu = 3 + i * 9; p.akar->set_visible(false); motor.push_back(p); }
	buat_kucing(n);
}

void Kota::buat_kucing(Node3D *n) {
	Kucing &c = kucing; c.akar = memnew(Node3D); n->add_child(c.akar); c.pos = V3(-13.6f, 0, -2.6f); c.tujuan = c.pos; bool ada = false; Node3D *m = muat_benda("kucing", &ada); if (!ada) { memdelete(m); return; }
	auto *rl = ResourceLoader::get_singleton(); auto bahan_ = [&](const char *f) { Ref<ShaderMaterial> b; b.instantiate(); b->set_shader(rl->load(String("res://shader/") + f + ".gdshader")); c.bahan.push_back(b); return b; };
	auto pasang = [&](const char *nama, const char *f) { MeshInstance3D *x = Object::cast_to<MeshInstance3D>(cari_simpul(m, nama)); Ref<Mesh> q = x ? x->get_mesh() : Ref<Mesh>(); MeshInstance3D *y = memnew(MeshInstance3D); y->set_mesh(q); y->set_material_override(bahan_(f)); y->set_custom_aabb(AABB(V3(-.4f, -.1f, -.5f), V3(.8f, .8f, 1))); c.akar->add_child(y); return y; };
	MeshInstance3D *b = pasang("badan", "kucing_bulu"); Ref<ShaderMaterial> kulit = c.bahan.back(); kulit->set_shader_parameter("lapis", 1.f); kulit->set_shader_parameter("derau", tekstur("res://aset/tekstur/derau.png")); pasang("mata", "kucing_mata")->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); pasang("kumis", "kucing_kumis")->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF);
	Ref<MultiMesh> mm; mm.instantiate(); mm->set_transform_format(MultiMesh::TRANSFORM_3D); mm->set_mesh(b->get_mesh()); mm->set_instance_count(16); for (int i = 0; i < 16; i++) mm->set_instance_transform(i, Transform3D()); c.bulu = memnew(MultiMeshInstance3D); c.bulu->set_multimesh(mm); Ref<ShaderMaterial> bl = bahan_("kucing_bulu"); bl->set_shader_parameter("lapis", 16.f); bl->set_shader_parameter("derau", tekstur("res://aset/tekstur/derau.png")); c.bulu->set_material_override(bl); c.bulu->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); c.bulu->set_custom_aabb(AABB(V3(-.4f, -.1f, -.5f), V3(.8f, .8f, 1))); c.akar->add_child(c.bulu); memdelete(m);
}

Warga *Kota::cari(const std::string &j, const std::string &k) { for (Warga &w : isi) if (w.jenis == j && w.ket == k) return &w; return nullptr; }
void Kota::lenyap(bool ya) { kosong = ya; for (Warga &w : isi) w.o->tampil(!ya); for (auto &m : motor) if (ya) { m.akar->set_visible(false); m.tunggu = 1e9f; } else m.tunggu = 6; }

V3 Kota::dorong(V3 p) {
	V3 g; if (kosong) return g;
	for (Warga &w : isi) { if (w.jenis == "meja" || w.jenis == "duduk") continue; V3 d = p - w.pos; if (std::abs(d.y) > 1) continue; d.y = 0; float r = d.length(); if (r < .5f && r > .001f) { g += d / r * (.5f - r); if (w.dingin <= 0) w.dingin = 1; } }
	for (auto &m : motor) { if (!m.akar->is_visible()) continue; float dx = p.x - m.x, dz = p.z - m.z; if (std::abs(dx) < 1.2f && std::abs(dz) < .75f) g.z += (dz >= 0 ? 1 : -1) * (.75f - std::abs(dz)); }
	return g;
}

void Kota::maju(float dt, V3 mata, V3 depan, V3 raka, float laju_raka) {
	bingkai++; jeda_celetuk -= dt; if (beku > 0) { beku -= dt; jeda_celetuk = std::max(jeda_celetuk, 5.f); if (!kosong) for (Warga &w : isi) { w.o->laju_klip = 0; w.o->toleh(raka + V3(0, 1.5f, 0), 1); if ((w.pos - mata).length() < 45) w.o->maju(dt); if (beku <= 0) w.o->laju_klip = 1; } return; }
	if (!kosong) for (Warga &w : isi) {
		w.sejak += dt; V3 d = w.pos - mata; float jarak = d.length(); bool depan_mata = d.dot(depan) > -2;
		if (!w.rute.empty()) {
			V3 t = w.rute[w.ke]; V3 a = t - w.pos; a.y = 0; float s = a.length(); if (s < .5f) w.ke = (w.ke + 1) % int(w.rute.size()); else { a /= s; w.hadap = sudut_dekat(w.hadap, std::atan2(a.x, a.z), 3.2f, dt); V3 f(std::sin(w.hadap), 0, std::cos(w.hadap)); w.pos += f * w.laju * dt; w.pos.y = pijak(w.pos.x, w.pos.z); }
			V3 sisi(std::cos(w.hadap), 0, -std::sin(w.hadap)), arah(std::sin(w.hadap), 0, std::cos(w.hadap)), e = mata - w.pos; e.y = 0; float ln = e.dot(arah), ls = e.dot(sisi) - w.geser, mau = 0; if (ln > -.8f && ln < 2.6f && std::abs(ls) < .95f && std::abs(mata.y - w.pos.y - 1.5f) < 1.5f) mau = ls > 0 ? ls - .95f : ls + .95f; w.sisih = dekati(w.sisih, mau, mau != 0 ? 3.5f : 1.2f, dt); w.o->akar->set_transform(letak(w.pos + sisi * (w.geser + w.sisih), w.hadap)); // menyisih saat berpapasan
		} else if (w.bicara > 0 && !w.ngobrol && w.jenis == "jual") { w.ngobrol = true; w.o->gerak(std::string(w.o->wanita() ? "f_" : "m_") + (acak.i(2) ? "gestic_talk_neutral_01" : "gestic_talk_relaxed_01"), acak.r(.92f, 1.05f), .5f); // tegak dan menghadap selama bercakap
		} else if ((w.ganti -= dt) < 0 && w.bicara <= 0) { w.ngobrol = false; w.ganti = acak.r(6, 16); w.o->gerak(w.klip[acak.i(int(w.klip.size()))], acak.r(.92f, 1.08f), .6f); }
		w.bicara -= dt; if (w.ngobrol && w.bicara <= 0) w.ganti = std::min(w.ganti, .2f);
		// Orang yang lewat dekat menatap pemain sedikit terlalu lama.
		V3 r = raka - w.pos; float dekat = std::hypot(r.x, r.z); w.o->toleh(raka + V3(0, 1.5f, 0), dekat < (w.tokoh ? 5.f : w.jenis == "jual" ? 4.2f : 2.6f + (w.nomor % 5) * .9f) ? .95f : 0);
		if (dekat < 3.2f && jeda_celetuk < 0 && !w.tokoh && w.bicara <= 0 && acak.i(40) == 0) { auto it = CELOTEH.find(w.ket); if (it != CELOTEH.end() && celetuk) { celetuk(it->second[acak.i(int(it->second.size()))], w.pos); jeda_celetuk = acak.r(7, 13); } }
		w.o->tampil(jarak < 75); if (jarak >= 75) continue; w.o->bayangan(jarak < 5 ? 2 : jarak < (depan_mata ? jauh_bayang : 7.f) ? 1 : 0);
		int tiap = !depan_mata ? 10 : jarak < 10 ? 1 : jarak < 20 ? 2 : jarak < 32 ? 3 : jarak < 45 ? 5 : 8; if ((bingkai + w.nomor) % tiap == 0) { w.o->maju(w.sejak); w.sejak = 0; }
	}
	for (Pengendara &m : motor) {
		if (m.tunggu > 0) { m.tunggu -= dt; if (m.tunggu <= 0) { m.x = m.arah > 0 ? -53 : 61; m.akar->set_visible(true); } continue; }
		m.x += m.arah * m.laju * dt; float y = tinggi(m.x, m.z), y2 = tinggi(m.x + m.arah * .6f, m.z); m.akar->set_transform(Transform3D(Basis(V3(0, 1, 0), m.arah * PI / 2) * Basis(V3(1, 0, 0), -std::atan2(y2 - y, .6f)), V3(m.x, y, m.z))); if ((mata - V3(m.x, y, m.z)).length() < 40) m.o->maju(dt);
		if (m.x > 61.2f || m.x < -53.5f) { m.akar->set_visible(false); m.tunggu = acak.r(9, 24); }
	}
	// Kucing: mendekat kalau pemain diam, duduk kalau lama menunggu, mendesis atau makan kalau diminta cerita.
	Kucing &c = kucing; c.t += dt; V3 r = raka - c.pos; r.y = 0; float jr = r.length(); c.diam -= dt; c.manja -= dt; c.desis -= dt; c.makan -= dt; c.waspada -= dt; bool sibuk_ = c.desis > 0 || c.makan > 0 || c.waspada > 0;
	if (c.undang > 0) c.tujuan = raka - r / std::max(.01f, jr) * c.undang; else if (c.makan > 0) c.tujuan = raka - r / std::max(.01f, jr) * .62f; else if (c.desis > 0) c.tujuan = c.pos; else if (c.waspada > 0) c.tujuan = c.pos;
	else if (jr < 9.1f && laju_raka < .4f && jr > 2.4f && (c.diam < 0 || jr > 4)) c.tujuan = raka - r.normalized() * 2.2f; else if (jr > 9 && c.diam < 0 && (c.pos - c.tujuan).length() < .3f) { c.tujuan = V3(acak.r(-17, -6), 0, acak.r(-3, -1.4f)); c.diam = acak.r(5, 12); }
	V3 a = c.tujuan - c.pos; a.y = 0; float s = a.length(); const float dkt = c.undang > 0 ? .03f : .15f; float mau = s > dkt ? std::min(s * 1.6f, jr < 6 ? 1.1f : .6f) : 0; if (c.undang > 0 && s < .5f) mau = std::min(mau, .38f); bool mundur = c.undang > 0 && jr < c.undang;  c.laju = dekati(c.laju, mau, 5, dt); V3 lihat = c.waspada > 0 ? c.bahaya - c.pos : r; lihat.y = 0; float ke = std::atan2(lihat.x, lihat.z);
	if (c.undang > 0) { c.hadap = sudut_dekat(c.hadap, ke, 5, dt); if (s > dkt) c.pos += a / s * c.laju * dt * (mundur ? 1.6f : 1.f); } else if (s > .15f) { c.hadap = sudut_dekat(c.hadap, std::atan2(a.x, a.z), 5, dt); c.pos += V3(std::sin(c.hadap), 0, std::cos(c.hadap)) * c.laju * dt; } else if (jr < 4 || c.waspada > 0) c.hadap = sudut_dekat(c.hadap, ke + (c.desis > 0 ? .75f : 0), c.desis > 0 ? 6 : 2, dt);
	c.pos.y = pijak(c.pos.x, c.pos.z); c.akar->set_transform(letak(c.pos, c.hadap)); float jauh = (mata - c.pos).length(); c.akar->set_visible(jauh < 34); if (jauh >= 34 || c.bahan.empty()) return;
	float w = jepit(c.laju / .55f); c.fase += dt * (4.5f + c.laju * 9.5f) * std::min(1.f, w * 3); c.lama_diam = c.laju > .06f || sibuk_ ? 0 : c.lama_diam + dt; c.duduk = dekati(c.duduk, c.lama_diam > 2.2f && c.manja <= 0 ? 1 : 0, 2.6f, dt); c.n_desis = dekati(c.n_desis, c.desis > 0 || c.waspada > 0 ? 1 : 0, c.desis > 0 ? 9 : 4, dt); c.n_makan = dekati(c.n_makan, c.makan > 0 && s < .3f ? 1 : 0, 4, dt);
	bool pandang = jr < 6 || c.waspada > 0; float ty = pandang ? jepit(std::remainder(ke - c.hadap, 2 * PI), -1.15f, 1.15f) : std::sin(c.t * .5f) * .5f; float naik = pandang && c.waspada <= 0 ? -jepit(std::atan2(1.25f, std::max(.8f, jr)), 0, .55f) : std::sin(c.t * .7f) * .1f; c.tengok = dekati(c.tengok, campur(ty, 0, c.n_makan), 4, dt); c.angguk = dekati(c.angguk, campur(naik, .62f + std::sin(c.t * 11) * .07f, c.n_makan) + c.n_desis * .12f, 5, dt); c.miring = dekati(c.miring, c.elus != 0 ? c.elus * .32f : c.manja > 1 ? std::sin(c.t * 2.2f) * .2f : 0, 6, dt);
	if ((c.jeda_kedip -= dt) < 0) { c.kedip += dt * 9; if (c.kedip > 2) { c.kedip = 0; c.jeda_kedip = acak.r(2, 6); } } float kd = std::max(c.kedip > 0 ? 1 - std::abs(c.kedip - 1) : 0.f, c.manja > 1 && c.makan <= 0 ? .6f : c.n_desis * .28f); V3 km = (c.pos - mata).normalized(); float sorot_ = nyala ? jepit((km.dot(depan) - .9f) * 14) * jepit(1.3f - jauh / 12) : 0; c.cahaya = dekati(c.cahaya, .06f + sorot_ * 1.1f, 8, dt); if (c.bulu) { c.bulu->get_multimesh()->set_visible_instance_count(jauh < 5 ? 16 : jauh < 9 ? 9 : jauh < 16 ? 5 : 2); c.bulu->set_visible(jauh < 22); }
	V2 ek(std::sin(c.t * (c.n_desis > .3f ? 9 : 1.9f)) * (c.n_desis > .3f ? .22f : .38f), c.duduk * .9f - c.n_desis * .35f + c.n_makan * .25f);
	c.ngeong = std::max(0.f, c.ngeong - dt); float ngeong = std::sin(jepit(c.ngeong / .76f) * PI);
	for (auto &b : c.bahan) { b->set_shader_parameter("fase", c.fase); b->set_shader_parameter("jalan", w); b->set_shader_parameter("kepala", V3(c.tengok, c.angguk - ngeong * .34f, c.miring + ngeong * .06f)); b->set_shader_parameter("ekor", ek); b->set_shader_parameter("lengkung", c.n_desis); b->set_shader_parameter("tegak", c.n_desis); b->set_shader_parameter("telinga", c.n_desis); b->set_shader_parameter("duduk", c.duduk); b->set_shader_parameter("waktu", c.t); b->set_shader_parameter("kedip", kd); b->set_shader_parameter("cahaya", c.cahaya); }
}
