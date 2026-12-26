#include "cerita.h"
#include "bab2.h"
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/classes/gpu_particles3d.hpp>
#include <godot_cpp/classes/gradient.hpp>
#include <godot_cpp/classes/gradient_texture1_d.hpp>
#include <godot_cpp/classes/gradient_texture2d.hpp>
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/particle_process_material.hpp>
#include <godot_cpp/classes/quad_mesh.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/physics_direct_space_state3d.hpp>
#include <godot_cpp/classes/physics_ray_query_parameters3d.hpp>
#include <godot_cpp/classes/world3d.hpp>

Cerita::Cerita(Node3D *n, Dunia &dd, Kota &kk, Pemain &pp, Antarmuka &aa, Suara &ss) : akar(n), d(dd), k(kk), p(pp), a(aa), s(ss) {
	kertas.reset(new Kertas(p)); ponsel.reset(new Ponsel(p));
	gadis = new Arwah(n, Rupa::GADIS); pocong = new Arwah(n, Rupa::POCONG); lampu_muka = memnew(OmniLight3D); lampu_muka->set_color(Color(1, .98f, .95f)); lampu_muka->set_param(Light3D::PARAM_RANGE, 2.4f); lampu_muka->set_param(Light3D::PARAM_ENERGY, .5f); lampu_muka->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); lampu_muka->set_visible(false); n->add_child(lampu_muka); lampu_bicara = memnew(OmniLight3D); lampu_bicara->set_param(Light3D::PARAM_RANGE, 1.5f); lampu_bicara->set_param(Light3D::PARAM_ENERGY, 0); lampu_bicara->set_param(Light3D::PARAM_SPECULAR, .2f); lampu_bicara->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); lampu_bicara->set_visible(false); n->add_child(lampu_bicara); daftar = new Daftar(n, ss); teman_awal();
	p.tangan->bunyi = [this](const char *n) { s.putar(n, .7f, float(UtilityFunctions::randf_range(.94, 1.06))); };
	susun(); b2 = new Bab2(*this, n);
}
Cerita::~Cerita() { delete bab3; delete bab4; delete bab5; delete b2; delete gadis; delete pocong; delete daftar; }

void Cerita::tujuan() {
	if (tahap >= 10 && tahap < 30) { b2->tujuan(); return; }
	std::string t = bab() ? bab()->tujuan() : tahap < 10 ? tujuan_gang() : ""; if (t != teks_tujuan) { teks_tujuan = t; a.tujuan(t); }
}
/** Mengosongkan semua yang sedang berjalan, lalu memulai tahap `t`. */
void Cerita::mulai(int t) {
	tugas.reset(); a.tugas(""); lambat = 1; p.lepas_fokus(); p.tangan->henti(); p.beraksi = p.tangan_bebas = p.membawa = false; p.lupa_genggam(); dok = false; sesudah_dok = nullptr; a.dokumen(0); if (kertas) kertas->putus(); a.celah = a.rusak = 0; p.lepas_paksa(); p.sembunyi = p.merokok = p.gemetar = p.kebal_lelah = false; p.sempit = di_kos = t >= 10 && t < 16; bara = kilat = tenang = 0; takut = 0; b2->bersih(); if (t <= 1) { rokok = 0; uang = 40000; sandal = 0; }
	bicara_ = nullptr; warna_bicara = Color(1, .86f, .7f); kuat_bicara = 1; antre.clear(); opsi.clear(); jadwal.clear(); susulan.clear(); s.diam_dialog(); a.menu("", "", {}, 0); a.kartu("", "", ""); a.sembunyi_subtitel(); p.lepas_tatap(); p.terkunci = false; p.set_senter(false); set_hp(false); set_buku(false); teks_tujuan = "-"; tamat = false; tahap = t; hujan = t >= 4 && t < 60 ? 1 : 0; padam_jalan = false; gelap_x = t >= 4 ? 200 : -9999; k.lenyap(t >= 4); k.beku = 0; daftar->hilang(); daftar->tangkap = nullptr; daftar->saat_memanggil = nullptr; gadis->hilang(); pocong->hilang(); padam_muka(); tegang = 0; ukur = 0; a.laju_hitam = .55f; a.putih = 0;
	auto ganti = [&](Bab *&b, bool perlu) { if (!perlu) { if (b) { b->bersih(); delete b; b = nullptr; } } }; ganti(bab3, t / 10 == 3); ganti(bab4, t / 10 == 4); ganti(bab5, t >= 50);
	if (t < 10) mulai_gang(t); else if (t < 30) { for (auto &x : tokoh) x.second->tampil(false); b2->mulai(t); } else { for (auto &x : tokoh) x.second->tampil(false); buat_bab(t); if (bab()) bab()->mulai(t); tujuan(); }
}

void Cerita::kata(std::vector<Ucap> u, V3 *arah) {
	susulan.clear();
	const bool menyambung = !antre.empty(); for (auto &x : u) antre.push_back(x); manual = arah != nullptr; if (arah) { p.tatap(*arah); p.terkunci = true; menatap = true; } if (menyambung) return; sisa = 0; umur = 0; tunda = s.sisa_bicara() > .1f ? (manual ? 5.5f : 2.6f) : 0; if (!antre.empty() && tunda <= 0) ucapkan(antre.front()); // yang sedang bicara dibiarkan selesai dulu
}
/** Subtitel dan, bila berkasnya ada, suaranya. Subtitel bertahan selama suaranya. */
void Cerita::ucapkan(const Ucap &x) { a.subtitel(x.siapa, x.teks); float l = s.dialog(x.siapa, x.teks); sisa = std::max(l > 0 ? l + .35f : 0.f, l > 0 ? 1.2f : 1.5f + x.teks.size() * .058f); for (auto &t : tokoh) if (t.second->ada && t.second->nama == x.siapa) { t.second->o->bicara(l > 0 ? l : .4f + x.teks.size() * .05f); bicara_ = t.second.get(); } }
/** Celetukan adegan menunggu kalimat sebelumnya habis diucapkan, paling lama 3,4 detik. Tanpa suara: langsung. */
void Cerita::susul(std::function<void()> f) { if (susulan.empty() && s.sisa_bicara() <= .1f) { f(); return; } if (susulan.empty()) tunggu_susul = 0; susulan.push_back(f); }
void Cerita::sinari_bicara(float dt) {
	float e = lampu_bicara->get_param(Light3D::PARAM_ENERGY), mau = 0; if (bicara_ && bicara_->ada && (!antre.empty() || menatap)) { V3 m = bicara_->muka(), d = p.kamera->get_global_position() - m; float j = d.length(); if (j > .4f && j < 5) { V3 f = d / j, k = f.cross(V3(0, 1, 0)).normalized(); lampu_bicara->set_position(m + f * std::min(.8f, j * .7f) + k * .34f + V3(0, .24f, 0)); lampu_bicara->set_color(warna_bicara); mau = .2f * kuat_bicara; } }
	e = dekati(e, mau, mau > e ? 2.2f : 1.4f, dt); lampu_bicara->set_param(Light3D::PARAM_ENERGY, e); lampu_bicara->set_visible(e > .004f);
}
void Cerita::hening(float t) { if (k.kosong) return; k.beku = t; s.hentikan_ruang(); s.putar("dengung_gelap", .5f, .8f); nanti(t, [this]() { s.putar("bum", .35f, 1.3f); }); }
void Cerita::bayar_makan(int harga, const std::string &n) { uang -= harga; p.tenaga = 1; tenang = std::max(tenang, .5f); s.putar("uang", .5f); a.kabar(n, "Sisa uang " + std::to_string(uang / 1000) + ".000"); }
V3 Cerita::sergap(V3 ar, const char *jerit) {
	ar.y = 0; ar = ar.length() < .05f ? p.depan() : ar.normalized(); V3 m = p.sembunyi ? p.kamera->get_global_position() : p.mata(), b = ar; float n = -9; auto *r = akar->get_world_3d()->get_direct_space_state();
	for (int i = 0; i < 12; i++) { V3 v = Basis(V3(0, 1, 0), (i + 1) / 2 * (i % 2 ? 1 : -1) * PI / 6).xform(ar); Ref<PhysicsRayQueryParameters3D> q = PhysicsRayQueryParameters3D::create(m, m + v * 1.5f, LAPIS_KAMERA); Dictionary h = r->intersect_ray(q); float j = h.is_empty() ? 1.5f : (V3(h["position"]) - m).length(), x = std::min(j, 1.2f) + v.dot(ar) * .35f; if (x > n) { n = x; b = v; } }
	kertas->putus(); ponsel->putus(); p.tangan->henti(); p.beraksi = p.tangan_bebas = false; set_hp(false); set_buku(false); p.terkunci = true; p.lepas_tatap(); p.sembunyi = false; a.celah = 0; p.paksa(m, m + b, 60); p.set_senter(false); p.guncang = 1.5f; lampu_muka->set_param(Light3D::PARAM_RANGE, 2.4f); lampu_muka->set_param(Light3D::PARAM_ENERGY, .5f); lampu_muka->set_position(m + V3(0, .16f, 0) - b * .05f); lampu_muka->set_visible(true); s.putar(jerit, 1, .96f); s.putar("kejut_2", 1, .95f); a.sembunyi_subtitel(); s.diam_dialog(); antre.clear(); susulan.clear(); return b;
}
void Cerita::mulai_ucap() { tunda = umur = 0; ucapkan(antre.front()); }
void Cerita::lanjut() {
	if (antre.empty()) return; auto f = antre.front().lalu; antre.pop_front(); bool habis = antre.empty(); if (habis) { a.sembunyi_subtitel(); s.diam_dialog(); if (menatap) { menatap = false; p.lepas_tatap(); p.terkunci = false; } } else { ucapkan(antre.front()); umur = 0; }
	if (f) f();
}
void Cerita::tanya(std::vector<std::string> q, std::vector<std::function<void()>> f) { opsi = q; opsi_f = f; opsi_k = 0; p.terkunci = true; a.pilihan(opsi, 0); }
void Cerita::pilih(int ar) { if (opsi.empty()) return; opsi_k = (opsi_k + ar + int(opsi.size())) % int(opsi.size()); a.pilihan(opsi, opsi_k); s.putar("klik", .25f); }
void Cerita::pilih_ke(int n) { if (n >= 0 && n < int(opsi.size()) && n != opsi_k) { opsi_k = n; a.pilihan(opsi, n); } }
/** Gerak tangan yang cocok dengan kata kerja pada labelnya. */
std::string gerak_untuk(const Interaksi &i) {
	if (i.gerak == "-") return ""; if (!i.gerak.empty()) return i.gerak; std::string k = i.label.substr(0, i.label.find(' '));
	static const std::map<std::string, const char *> M = { { "Beli", "beri" }, { "Pesan", "beri" }, { "Ambil", "ambil" }, { "Buka", "buka" }, { "Gerbang", "buka" }, { "Pintu", "buka" }, { "Tutup", "buka" }, { "Kunci", "kunci" }, { "Ketuk", "ketuk" }, { "Geser", "geser" }, { "Dorong", "dorong" }, { "Sentuh", "gapai" }, { "Raba", "gapai" }, { "Baca", "gapai" }, { "Nyalakan", "putar_saklar" }, { "Matikan", "putar_saklar" }, { "Tekan", "tekan" }, { "Naikkan", "tarik_tuas" }, { "Sobek", "sobek" }, { "Usap", "usap" }, { "Panggil", "gapai" }, { "Periksa", "gapai" }, { "Masuk", "buka" }, { "Sembunyi", "tarik" }, { "Coretan", "gapai" } };
	auto m = M.find(k); return m == M.end() ? "" : m->second;
}
void Cerita::aksi() {
	if (tugas) { tugas->aksi = true; return; }
	if (!opsi.empty()) { auto f = opsi_f[opsi_k]; opsi.clear(); opsi_f.clear(); a.menu("", "", {}, 0); p.terkunci = false; s.putar("klik", .4f); f(); return; }
	if (dok) { if (umur < .35f) return; dok = false; a.dokumen(0); kertas->ketuk(); kertas->tutup(); p.terkunci = false; s.putar("klik", .3f); auto f = sesudah_dok; sesudah_dok = nullptr; if (f) f(); return; }
	if (!antre.empty()) { if (umur > .25f && (manual || a.hitam < .5f)) { if (tunda > 0) mulai_ucap(); else lanjut(); } return; }
	if (p.sembunyi) { if (bab()) bab()->keluar_sembunyi(); else b2->keluar(); return; }
	if (hp || buku || p.terkunci || p.beraksi || !kini) return; auto f = kini->aksi; std::string g = gerak_untuk(*kini); if (g.empty()) { s.putar("klik", .3f); f(); return; } p.lakukan(g, kini->tangan(), f, nullptr, kini->lihat());
}
void Cerita::set_hp(bool ya) { if (ya && b2 && b2->terpotret) return; if (ya && (p.terkunci || buku || p.sembunyi)) return; hp = ya; p.set_hp(ya); a.bidik(ya, ""); }
void Cerita::set_buku(bool ya) { if (ya && hp) set_hp(false); buku = ya; if (ya) s.putar("klik", .4f); a.hp(ya, halaman, teks_tujuan, chat, bukti, rekap()); if (ya) ponsel->buka(a.layar_hp(), 0); else ponsel->tutup(); }
void Cerita::ganti_halaman(int ar) { halaman = (halaman + ar + 4) % 4; s.putar("klik", .25f); a.hp(true, halaman, teks_tujuan, chat, bukti, rekap()); ponsel->buka(a.layar_hp(), ar); }
void Cerita::chat_masuk(const std::string &t) { static const std::string TK = "Nomor tidak dikenal"; const bool luar = t.compare(0, TK.size(), TK) == 0; chat.push_back({ t, false, luar ? "di luar grup" : "23.17" }); s.putar("pesan", .8f); a.kabar(luar ? TK : "Titip Absen", luar && t.size() > TK.size() + 2 ? t.substr(TK.size() + 2) : t); halaman = 1; if (buku) { a.hp(true, halaman, teks_tujuan, chat, bukti, rekap()); ponsel->buka(a.layar_hp(), 0); } }

const Janggal *Cerita::terbidik() const {
	if (!hp) return nullptr; Transform3D c = p.kamera->get_global_transform(); V3 f = -c.basis.get_column(2);
	for (const Janggal &j : janggal) { if (j.aktif && !j.aktif()) continue; V3 v = j.pos - c.origin; if (v.length() > j.jauh) continue; if (std::acos(jepit(v.normalized().dot(f), -1, 1)) < j.sudut) return &j; } return nullptr;
}
void Cerita::foto(const Ref<Image> &g) {
	if (bab() ? bab()->jepret(g) : tahap >= 10 && b2->jepret(g)) return;
	ponsel->ketuk(); s.putar("jepret", .8f); a.putih = .55f; const Janggal *j = terbidik(); if (!j) { nanti(.4f, [this]() { if (antre.empty()) kata({ { "Aku", hitung++ % 2 ? "Cuma foto gelap." : "Nggak ada yang aneh di situ.", nullptr } }); }); return; }
	if (punya(j->id)) { kata({ { "Aku", "Yang ini sudah kupotret.", nullptr } }); return; }
	Ref<Image> kecil = g->duplicate(); int w = g->get_width(), h = g->get_height(); kecil = kecil->get_region(Rect2i(int(w * .24f), int(h * .2f), int(w * .52f), int(h * .6f))); kecil->resize(400, 260, Image::INTERPOLATE_BILINEAR); bukti.push_back({ j->id, j->judul, j->isi, ImageTexture::create_from_image(kecil) }); a.kabar("Bukti tersimpan", j->judul); s.putar("berhasil", .35f); std::string id = j->id;
	kata({ { "Aku", j->pikir, [this]() { tujuan(); cek_tanya(); } } });
}

/** Pocong hanya bergerak saat tidak dilihat. Ditatap cukup lama, ia pergi. */
void Cerita::gerak_pocong(float dt) {
	Arwah &w = *pocong; V3 r = p.pos();
	if (!w.ada()) { if (tahap == 1 && !po_kaget && sudah.count("asep") && !sibuk() && !p.terkunci && !k.kosong) for (float x : { -32.8f, -1.8f }) if (std::abs(r.x - x) < 1.7f && r.z > 8.2f) { po_kaget = true; po_lihat = 0; po_cincin = false; V3 q(x, 0, r.z + 5.5f); auto *c = akar->get_world_3d()->get_direct_space_state(); Dictionary h = c->intersect_ray(PhysicsRayQueryParameters3D::create(p.mata(), V3(q.x, p.mata().y, q.z), LAPIS_KAMERA | LAPIS_LANGKAH)); if (!h.is_empty()) q.z = V3(h["position"]).z - .6f; if (q.z - r.z < 2.4f) q.z = r.z - 5; q.y = pijak(q.x, q.z); w.muncul(q, 0); w.menghadap(r); s.di("tulang", q, 1, 16, .6f); kena_pocong = [this]() { tertangkap++; V3 ar = sergap(pocong->pos - p.pos(), "jerit_pocong"); pocong->terkam(p.mata(), ar); nanti(1.2f, [this]() { pocong->hilang(); padam_muka(); a.hitam = a.mau_hitam = 1; s.putar("bum", .9f); }); nanti(3.4f, [this]() { p.pindah(V3(p.pos().x, 0, 1.5f), PI); p.terkunci = false; a.laju_hitam = .8f; a.mau_hitam = 0; kata({ { "Aku", "...Kapur barus. Bajuku bau kapur barus.", nullptr } }); }); }; } return; }
	if (p.terkunci || sibuk()) return; V3 d = r - w.pos; float jy = std::abs(d.y); d.y = 0; float j = d.length(); bool lihat = !p.sembunyi && w.terlihat(p.kamera->get_global_transform()); w.menghadap(r); takut = std::max(takut, jepit(1 - j / 8) * .7f); if (!di_kos) tegang = std::max(tegang, jepit(1.1f - j / 9));
	if (lihat) { if (po_lihat <= 0) { s.putar("kejut_kecil", jepit(1.3f - j / 9), .7f); s.hentikan_ruang(); } po_lihat += dt; w.loncat = 0; w.resah = po_lihat > 3.6f ? 1 : 0; if (po_lihat > 4.6f) { s.di("bisik_banyak", w.pos, .8f, 12, .7f); a.hitam = std::max(a.hitam, .85f); w.hilang(); po_lihat = -14; } return; }
	if (po_lihat > 0) po_lihat = std::max(0.f, po_lihat - dt * .6f); w.resah = 0; w.loncat = 1; if (w.mendarat) s.di("loncat", w.pos, 1, 13, float(UtilityFunctions::randf_range(.92, 1.04)));
	float l = 2.35f * dt; if (!po_cincin) { if (j > .05f) w.pos += d / j * std::min(l, j); w.pos.y = pijak(w.pos.x, w.pos.z); if (j > 13) { w.hilang(); return; } }
	else { // menyusuri lorong melingkar, tidak pernah masuk kamar
		auto ke = [](V3 q) { float x = jepit(q.x - KX, -4.95f, 4.95f), z = jepit(q.z, -3.4f, 3.4f); if (std::min(4.95f - std::abs(x), 99.f) < 3.4f - std::abs(z)) x = x > 0 ? 4.95f : -4.95f; else z = z > 0 ? 3.4f : -3.4f; return z <= -3.39f ? x + 4.95f : x >= 4.94f ? 9.9f + z + 3.4f : z >= 3.39f ? 16.7f + 4.95f - x : 26.6f + 3.4f - z; }; auto dari = [&](float u) { u = std::fmod(u + 33.4f * 2, 33.4f); return u < 9.9f ? V3(KX - 4.95f + u, w.pos.y, -3.4f) : u < 16.7f ? V3(KX + 4.95f, w.pos.y, -3.4f + u - 9.9f) : u < 26.6f ? V3(KX + 4.95f - (u - 16.7f), w.pos.y, 3.4f) : V3(KX - 4.95f, w.pos.y, 3.4f - (u - 26.6f)); };
		float a0 = ke(w.pos), b0 = ke(r), s0 = std::remainder(b0 - a0, 33.4f); bool kamar = std::abs(r.z) > 4.25f || std::abs(r.x - KX) > 5.8f; float sisa_ = std::abs(s0) - (kamar ? 2.5f : 0); if (sisa_ > 0) w.pos = dari(a0 + (s0 > 0 ? 1 : -1) * std::min(l, sisa_)); if (jy > 1.2f) { w.hilang(); return; } }
	if (j < .95f && jy < 1 && kena_pocong) { auto f = kena_pocong; f(); }
}
/** Seruni di antara orang banyak: ada saat kau melihat ke arahnya, hilang begitu kau yakin. */
void Cerita::sekilas(float dt) {
	if (tahap != 1 && tahap != 2 && tahap != 3) return; if (gadis->ada()) { V3 v = gadis->pos - p.pos(); sk_t += dt; bool l = gadis->terlihat(p.kamera->get_global_transform(), .38f); gadis->menghadap(p.pos()); if (l) { if (po_langkah < 50) { po_langkah = 100; s.putar("kejut_kecil", .75f, .8f); p.guncang = std::max(p.guncang, .4f); } sk_kilas += dt; tegang = std::max(tegang, .6f); } if (sk_kilas > .9f || v.length() < 5 || sk_t > 25) { gadis->hilang(); po_langkah = 0; sk_kilas = 0; sk_t = nasib.r(38, 70); if (l) { s.putar("hadir_bisik", .6f, .8f); if (sk_ke == 1) nanti(1.2f, [this]() { if (antre.empty()) kata({ { "Aku", "Barusan ada perempuan. Rambutnya panjang.", nullptr } }); }); } } return; }
	if (sk_t <= 0 || p.terkunci || sibuk() || (sk_t -= dt) > 0) return; sk_t = .1f; V3 f = p.depan(), kn(-f.z, 0, f.x); auto *c = akar->get_world_3d()->get_direct_space_state();
	for (int i = 0; i < 10; i++) { float j = nasib.r(9, 17); V3 q = p.pos() + (f * std::cos(.5f) + kn * nasib.r(-.6f, .6f)).normalized() * j; q.y = pijak(q.x, q.z); if (std::abs(q.y - p.pos().y) > 1.6f) continue; if (!c->intersect_ray(PhysicsRayQueryParameters3D::create(p.mata(), q + V3(0, 1.4f, 0), LAPIS_KAMERA | LAPIS_LANGKAH)).is_empty()) continue; gadis->muncul(q, 0); gadis->menghadap(p.pos()); sk_ke++; sk_t = .01f; sk_kilas = 0; return; } sk_t = 1;
}

void Cerita::maju(float dt) {
	kertas->maju(dt, sibuk()); ponsel->maju(dt); a.jendela(ponsel->lubang(), ponsel->memotret(), p.di_depan); sinari_bicara(dt); umur += dt;
	if (!susulan.empty() && antre.empty() && ((tunggu_susul += dt) > 3.4f || s.sisa_bicara() <= .05f || susulan.size() > 2)) { auto f = susulan.front(); susulan.pop_front(); tunggu_susul = 0; f(); }
	if (antre.empty()) tunda = 0; else if (tunda > 0) { if ((tunda -= dt) <= 0 || s.sisa_bicara() <= .05f) mulai_ucap(); } else { sisa -= dt; if (sisa < (manual ? -2.5f : 0.f)) lanjut(); }
	for (size_t i = 0; i < jadwal.size();) { jadwal[i].first -= dt; if (jadwal[i].first <= 0) { auto f = jadwal[i].second; jadwal.erase(jadwal.begin() + i); f(); } else i++; }
	a.putih = dekati(a.putih, 0, 3, dt);
	if (ukur > 0) { ukur += dt; float t = ukur < 2 ? ukur * .1f : ukur; gelap_x = campur(-260, 70, jepit((t - 2) / 4.4f) * jepit((t - 2) / 4.4f)); if (ukur > 6.6f) { gelap_x = 200; ukur = 0; } }
	nyala_rokok(dt); gerak_pocong(dt); sekilas(dt); jalan_tugas(dt); for (auto &x : tokoh) x.second->maju(dt, p.kamera->get_global_position()); if (bab()) bab()->maju(dt); else if (tahap >= 10) b2->maju(dt); else { maju_gang(dt); if (tahap >= 4) gerak_daftar(dt); else tegang = dekati(tegang, 0, 1, dt); } gadis->maju(dt, gadis->paku ? p.kamera->get_global_position() : p.mata()); pocong->maju(dt, p.mata());
	// Interaksi terdekat dengan arah pandang.
	kini = nullptr; if (!hp && !buku && !p.terkunci && !p.beraksi && !p.sembunyi && !sibuk()) {
		for (Interaksi &t : titik) if (t.id == "kucing") t.pos = k.kucing.pos + V3(0, .3f, 0); float nilai = 0; V3 kp = p.kamera->get_global_position(), f = -p.kamera->get_global_transform().basis.get_column(2);
		for (Interaksi &t : titik) { V3 g = t.pos - p.pos(); g.y = 0; if (g.length() > t.jangkau || (t.aktif && !t.aktif())) continue; if (di_kos && (std::abs(t.pos.y - p.pos().y - 1) > 1.5f || !b2->terjangkau(t.pos))) continue; if (std::abs(t.pos.y - p.pos().y - 1) > 2.6f) continue; float c = (t.pos - kp).normalized().dot(f); if (c < .8f) continue; float n = c * 2 - g.length() / t.jangkau * .5f + (sudah.count(t.id) ? 0 : .12f) + (t.id == "mang_asep" || t.id == "bu_danis" || t.id == "gerbang" || t.id == "zharif_motor" || t.id == "lensa" ? .4f : 0); if (n > nilai) { nilai = n; kini = &t; } }
	}
	a.ajakan("E", p.sembunyi ? "Keluar" : kini ? kini->label : ""); if (hp) { const Janggal *j = terbidik(); a.bidik(true, j ? (punya(j->id) ? j->judul + " (sudah)" : j->judul) : ""); }
}

void Cerita::dokumen(int g, const std::string &j, const std::string &i, std::function<void()> f, const Ref<Texture2D> &t, const std::string &kaki) { dok = true; umur = 0; sesudah_dok = f; p.terkunci = true; a.dokumen(g, j, i, kaki, t); kertas->buka(g, a.lukisan(), a.ukuran_dok); s.putar(g == 2 ? "klik" : "kertas_buka", g == 2 ? .3f : .5f); }
void Cerita::beli(bool kos) {
	auto bayar = [this, kos](int harga, int isi, const std::string &nama) { if (uang < harga) { kata({ { "Aku", "Uangku nggak cukup.", nullptr } }); return; } uang -= harga; rokok += isi; sudah.insert("garpit"); p.tangan->main("beri", p.mata(), [this]() { s.putar("uang", .5f); }); a.kabar("Garpit", nama + ". G untuk mengisap."); if (kos) kata({ { "Aku", "Uangnya kumasukkan ke kaleng.", nullptr }, { "Aku", "Di dalamnya ada kertas. \"Jangan beli lagi. Tolong.\"", nullptr } }); else { kata({ { "Aku", "Garpit, Bu.", nullptr }, { "Bu Euis", "Sejak kapan kamu merokok?", nullptr } }); nanti(9, [this]() { if (antre.empty()) kata({ { "Bu Euis", "Tiap malam beli, tapi nggak pernah kelihatan ngisap. Buat siapa?", nullptr } }); }); } };
	tanya({ "Ketengan, dua batang  (5.000)", "Sebungkus, dua belas batang  (25.000)", "Nggak jadi" }, { [=]() { bayar(5000, 2, "Dua batang"); }, [=]() { bayar(25000, 12, "Sebungkus, dua belas batang"); }, []() {} });
}
void Cerita::isap() {
	if (p.terkunci || p.beraksi || p.sembunyi || hp || buku || sibuk() || bara > 0) return; if (rokok <= 0) { kata({ { "Aku", di_kos ? "Garpitku habis." : "Nggak ada rokok. Di warung Bu Euis biasanya ada.", nullptr } }); return; }
	rokok--; p.merokok = true; p.tangan->main("nyala", p.mata(), [this]() { bara = 24; }); nanti(3.0f, [this]() { p.tangan->main("isap", p.mata()); hisap = 0; }); nanti(3.9f, [this]() { tenang = 1; takut *= .4f; }); nanti(6.4f, [this]() { p.merokok = false; }); int n = hitung++; if (!sudah.count("isap1")) { sudah.insert("isap1"); nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Aku", di_kos ? "Tanganku berhenti gemetar. Tapi baunya ke mana-mana." : "Tenggorokanku menolak. Kayak belum pernah merokok.", nullptr } }); }); } else if (di_kos && n % 2) nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Aku", "Sebatang saja. Jangan lama.", nullptr } }); });
}

/** Bara di tangan dan asapnya. */
void Cerita::nyala_rokok(float dt) {
	static OmniLight3D *l = nullptr; static GPUParticles3D *asap = nullptr; tenang = std::max(0.f, tenang - dt / 34); bool ada = bara > 0; if (ada) { bara -= dt; if (bara <= 12 && bara + dt > 12 && di_kos && !bab()) { b2->h->dengar(p.pos(), 40); if (b2->h->laku == Laku::PERIKSA && antre.empty()) kata({ { "Aku", "Langkahnya berhenti. Dia mencium baunya.", nullptr } }); } }
	if (!l) { l = memnew(OmniLight3D); l->set_color(Color(1, .42f, .14f)); l->set_param(Light3D::PARAM_RANGE, 1.6f); l->set_param(Light3D::PARAM_ENERGY, .5f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, .4f); l->set_cull_mask(~4u); akar->add_child(l);
		asap = memnew(GPUParticles3D); asap->set_amount(26); asap->set_lifetime(2.6); asap->set_use_local_coordinates(false); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_direction(V3(0, 1, 0)); m->set_spread(7); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .16f); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .3f); m->set_gravity(V3(.03f, .05f, 0)); m->set_param_min(ParticleProcessMaterial::PARAM_SCALE, .4f); m->set_param_max(ParticleProcessMaterial::PARAM_SCALE, 1.3f); Ref<Gradient> g; g.instantiate(); g->set_color(0, Color(1, 1, 1, .3f)); g->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture1D> gt; gt.instantiate(); gt->set_gradient(g); m->set_color_ramp(gt); asap->set_process_material(m);
		Ref<Gradient> h; h.instantiate(); h->set_color(0, Color(1, 1, 1, 1)); h->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture2D> t; t.instantiate(); t->set_gradient(h); t->set_fill(GradientTexture2D::FILL_RADIAL); t->set_fill_from(V2(.5f, .5f)); t->set_fill_to(V2(.96f, .5f)); Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.13f, .13f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_PARTICLES); s->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true); s->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, t); s->set_albedo(Color(.8f, .8f, .82f, .5f)); s->set_specular(0); q->set_material(s); asap->set_draw_pass_mesh(0, q); asap->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); akar->add_child(asap); pakai_mata = false; }
	if (ada != pakai_mata) { pakai_mata = ada; l->set_visible(ada); asap->set_visible(true); asap->set_emitting(ada); p.ada_rokok = ada; }
	else if (!l->is_visible() && ada) l->set_visible(true); else if (l->is_visible() && !ada) l->set_visible(false);
	if (ada) { V3 t = p.ujung_rokok(); l->set_position(t); asap->set_position(t); float h = 0; if (hisap >= 0) { hisap += dt; h = halus(.7f, 1.15f, hisap) * (1 - halus(1.75f, 2.2f, hisap)); if (hisap > 2.4f) hisap = -1; } l->set_param(Light3D::PARAM_ENERGY, .32f + .16f * std::sin(umur * 7) * std::sin(umur * 3) + h * 1.2f); asap->set_amount_ratio(1 - h * .8f); } // baranya memerah selama tarikan napas terdengar
}
