// Pekerjaan tangan, teman, kehadiran, dan simpanan: bagian Cerita yang dipakai semua bab.
#include "bab2.h"
#include "ruang.h"
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/classes/physics_direct_space_state3d.hpp>
#include <godot_cpp/classes/physics_ray_query_parameters3d.hpp>
#include <godot_cpp/classes/world3d.hpp>
#include <sstream>

void Cerita::pikir(std::vector<std::string> v, std::function<void()> f) { std::vector<Ucap> u; for (auto &x : v) u.push_back({ "Aku", x, nullptr }); if (!u.empty()) u.back().lalu = f; kata(u); }
bool Cerita::terlihat(V3 x, V3 y) const { return akar->get_world_3d()->get_direct_space_state()->intersect_ray(PhysicsRayQueryParameters3D::create(x, y, LAPIS_KAMERA | LAPIS_LANGKAH)).is_empty(); }
void Cerita::tambah(const std::string &id, V3 pos, float r, const std::string &label, std::function<void()> f, std::function<bool()> aktif, const std::string &gerak) { titik.push_back({ id, pos, r, label, f, aktif, gerak }); kini = nullptr; }

Bab::Bab(Cerita &cc) : c(cc), n_titik(cc.titik.size()), n_janggal(cc.janggal.size()), n_lampu(semua_lampu().size()), n_lantai(semua_lantai().size()) {}
/** Hanya satu bab hidup pada satu waktu, jadi yang ditambahkannya selalu di ujung. */
Bab::~Bab() { c.titik.resize(n_titik, Interaksi{}); c.janggal.resize(n_janggal, Janggal{}); semua_lampu().resize(n_lampu, Lampu{}); semua_lantai().resize(n_lantai, Lantai{}); c.kini = nullptr; }

bool Bab::ya(const std::string &x) const { return c.sudah.count(x) > 0; }
void Bab::tandai(const std::string &x) { c.sudah.insert(x); }
void Bab::bicara(std::vector<Ucap> u, V3 q) { c.kata(u, &q); }
void Bab::bicara(std::vector<Ucap> u) { c.kata(u); }
void Bab::pikir(std::vector<std::string> v, std::function<void()> f) { c.pikir(v, f); }

/** Tokoh dengan nama tampilan dan ukurannya. */
Pelaku &Cerita::P(const std::string &id) {
	auto i = tokoh.find(id); if (i != tokoh.end()) return *i->second; static const std::map<std::string, std::pair<const char *, float>> N = { { "ario", { "Ario", 1 } }, { "zharif", { "Zharif", 1 } }, { "fadhlan", { "Fadhlan", 1 } }, { "alifio", { "Alifio", 1 } }, { "alfan", { "Alfan", 1 } }, { "naya", { "Naya", 1 } }, { "mas_jono", { "Mas Jono", 1 } }, { "bu_danis", { "Bu Danis", 1 } }, { "pak_udin", { "Pak Udin", 1 } }, { "danis", { "Danis", 1 } } };
	auto n = N.find(id); return *tokoh.emplace(id, std::make_unique<Pelaku>(akar, id, n == N.end() ? id : n->second.first, n == N.end() ? 1.f : n->second.second)).first->second;
}

// --- Tugas tangan. ---
void Cerita::beri_tugas(Tugas t) { a.atas_tugas = 0; tugas.reset(new Tugas(std::move(t))); tugas->t = 0; p.tangan->henti(); p.beraksi = false; p.terkunci = p.tangan_bebas = true; set_hp(false); a.tugas(tugas->petunjuk, tugas->bergaris ? tugas->n : -1); }
void Cerita::akhiri_tugas(bool jadi) {
	if (!tugas) return; std::unique_ptr<Tugas> q = std::move(tugas); a.tugas(""); p.tangan_bebas = p.terkunci = false; p.tangan->pegang(KIRI, nullptr); p.tangan->pegang(KANAN, nullptr); p.lupa_genggam(); p.tangan->lepas(KIRI); p.tangan->lepas(KANAN); p.lepas_fokus(); auto f = jadi ? q->selesai : q->batal; if (f) f();
}
void Cerita::jalan_tugas(float dt) {
	if (!tugas) return; Tugas *q = tugas.get(); q->t += dt; p.terkunci = p.tangan_bebas = true; if (bot && q->bot && !(lengah && !tertangkap && (q->id == "tutup" || q->id == "genggam" || q->id == "senter" || q->id == "gantung"))) q->bot(*q, dt); q->kursor += q->geser; if (q->maju) q->maju(*q, dt); if (tugas.get() != q) return;
	a.tugas(q->petunjuk, q->bergaris ? q->n : -1); q->geser = V2(); q->tekan_lalu = q->tekan; q->aksi = q->ulang = false; if (q->n >= 1) akhiri_tugas(true);
}
void Cerita::tanda_tangan(Transform3D kertas, Rect2 kotak, const std::string &petunjuk, Tanda *td, std::function<void()> gores, std::function<void()> f, int min_titik) {
	Tugas q; q.id = "ttd"; q.petunjuk = petunjuk; q.bergaris = false; q.kursor = V2(.14f, .55f); td->hapus(); td->nisbah = kotak.size.x * KX_LEMBAR / (kotak.size.y * KZ_LEMBAR);
	auto T = [kertas, kotak](V2 u) { return kertas.xform(V3((kotak.position.x + kotak.size.x * u.x - .5f) * KX_LEMBAR, 0, (kotak.position.y + kotak.size.y * u.y - .5f) * KZ_LEMBAR)); }; V3 pusat = T(V2(.5f, .5f)), at = kertas.basis.get_column(1).normalized(), bw = kertas.basis.get_column(2).normalized();
	p.fokus(pusat + at * .25f + bw * .15f, pusat + bw * .008f, 42, 3.6f, 0); p.tangan->pegang(KANAN, "pena"); auto angkat = std::make_shared<float>(1.f); auto jarak = std::make_shared<float>(0.f); auto diam = std::make_shared<float>(0.f); const float nb = td->nisbah;
	q.maju = [=](Tugas &t, float dt) {
		t.kursor -= t.geser; V2 g(t.geser.x * 1.35f, t.geser.y * 1.35f * nb); if (t.t > .8f) t.kursor += g; t.kursor = V2(jepit(t.kursor.x, .02f, .98f), jepit(t.kursor.y, .04f, .96f)); bool turun = t.tekan && t.t > .9f; *angkat = dekati(*angkat, turun ? 0 : 1, 18, dt); *diam = turun ? 0 : *diam + dt;
		p.baca = .3f; if (t.ulang) { td->hapus(); if (gores) gores(); s.putar("kertas_gesek", .5f); }
		if (turun) { if (!t.tekan_lalu || td->garis.empty()) td->mulai(t.kursor); else td->tarik(t.kursor); *jarak += (g / V2(1, nb)).length(); if (*jarak > .16f) { *jarak = 0; s.putar("pena_tulis", .55f, float(UtilityFunctions::randf_range(.9, 1.12))); } if (gores && int(t.t * 60) % 2 == 0) gores(); }
		bool cukup = td->titik() >= min_titik; t.petunjuk = cukup ? "E  selesai      klik kanan  ulangi" : petunjuk; if ((t.aksi || *diam > 3.5f) && cukup) { if (gores) gores(); t.n = 1; }
		Sikap k; k.jari = V3(-.42f, .5f, -.62f); k.telapak = V3(-.62f, -.5f, -.35f); k.g = "jepit"; p.tangan->ujung_ke(KANAN, T(t.kursor) + at * (.0008f + *angkat * .009f), V3(), k, 26);
		Sikap l; l.p = p.tangan->ke_kamera(pusat - kertas.basis.get_column(0).normalized() * .115f + bw * .1f + at * .03f); l.jari = V3(.35f, .75f, -.5f); l.telapak = V3(.1f, -.55f, -.8f); l.g = "telapak"; p.tangan->sikap(KIRI, l, 7);
	};
	q.bot = [=](Tugas &t, float dt) { if (t.t < 1.2f) return; float u = (t.t - 1.2f) / 1.8f; bool kurang = td->titik() < min_titik + 2; t.tekan = u < 1 || kurang; if (t.tekan) t.geser = V2(dt * .36f * (std::fmod(u, 2.f) < 1 ? 1 : -1), std::cos(u * 26) * dt * 1.9f); else if (u > 1.25f) t.aksi = true; }; // coretan bot
	q.selesai = f; beri_tugas(std::move(q));
}

// --- Teman dan kehadiran. ---
Teman &Cerita::T(const std::string &n) { for (Teman &t : teman) if (t.nama == n) return t; return teman.front(); }
bool Cerita::semua_ditemani() const { for (const Teman &t : teman) if (!t.temani) return false; return true; }
void Cerita::teman_awal() { teman = { { "Ario", 81 }, { "Zharif", 84 }, { "Fadhlan", 88 }, { "Alifio", 79 } }; hadirku = 77; }
void Cerita::ubah_hadir(const std::string &n, int d) { Teman &t = T(n); t.hadir = std::clamp(t.hadir + d, 61, 96); if (d < 0) hadirku = std::min(99, hadirku - d); }
std::vector<Hadir> Cerita::rekap() const {
	std::vector<Hadir> h; for (const Teman &t : teman) h.push_back({ t.nama, t.hilang ? 0 : t.hadir, t.hilang ? "tidak ditemukan" : t.temani ? "hadir sendiri" : t.hadir < 75 ? "di bawah batas" : "hadir, 23.17", t.hilang }); h.push_back({ "Naya", 100, "40 malam berturut-turut", false }); h.push_back({ "Alfan (kamu)", hadirku, tahap < 10 ? "sering dititipkan" : "naik terus", false }); return h;
}
void Cerita::titip_nyawa(std::function<void()> bangun, float jeda) {
	tugas.reset(); a.tugas(""); p.tangan_bebas = false; for (int i : { KIRI, KANAN }) { p.tangan->pegang(i, nullptr); p.tangan->lepas(i); } p.lupa_genggam(); opsi.clear(); a.menu("", "", {}, 0); lambat = 1; int w = -1; for (size_t i = 0; i < teman.size(); i++) if (!teman[i].hilang && (w < 0 || teman[i].hadir > teman[w].hadir)) w = int(i); bool baru = !ya("titip_nyawa"); tandai("titip_nyawa"); float l = baru ? 1.4f : .75f;
	nanti(jeda, [this]() { a.hitam = a.mau_hitam = 1; a.putih = 0; s.hentikan_ruang(); s.putar("bum", .9f); p.lepas_fokus(); }); nanti(jeda + .9f * l, [this]() { a.gema("Alfan.", 2.4f); s.putar("daftar_panggil", .7f, .82f); });
	nanti(jeda + 2.3f * l, [this, w]() { if (w < 0) return; Teman &t = teman[w]; ubah_hadir(t.nama, -2); chat_masuk(t.nama + ": hadir"); s.putar("hadir_bisik", .5f, .9f); }); nanti(jeda + 3.9f * l, bangun);
}
void Cerita::jawab_hadir() {
	if (tekan_hadir) { tekan_hadir(); return; } if (!opsi.empty() || tugas || dok || hp || buku) return; if (!saat_dijawab) { a.celetuk("Nggak ada yang memanggil."); return; } if (!antre.empty()) return;
	lambat = .12f; std::vector<std::string> o; std::vector<std::function<void()>> f; for (const Teman &t : teman) if (!t.hilang) { std::string n = t.nama; o.push_back("\"" + n + ", hadir.\"   " + std::to_string(t.hadir) + "%"); f.push_back([this, n]() { lambat = 1; ubah_hadir(n, -5); T(n).ganti = true; a.gema("Hadir.", 1.8f); s.putar("hadir_bisik", .9f); nanti(.9f, [this, n]() { chat_masuk(n + ": hadir"); }); if (saat_dijawab) saat_dijawab(n); }); }
	o.push_back("(diam)"); f.push_back([this]() { lambat = 1; }); tanya(o, f);
}

// --- Simpanan. ---
std::string Cerita::simpan() const {
	std::ostringstream o; for (auto &x : sudah) o << x << ';'; o << '|'; for (auto &t : teman) o << t.nama << ',' << t.hadir << ',' << t.temani << ',' << t.ganti << ',' << t.tunjuk << ',' << t.hilang << ';'; o << '|' << hadirku << '|' << rokok << '|' << uang << '|' << sandal << '|'; for (auto &m : chat) o << (m.aku ? '1' : '0') << m.jam << '~' << m.teks << '\x1f'; return o.str();
}
void Cerita::muat(const std::string &x) {
	std::vector<std::string> b; std::string q; std::istringstream i(x); while (std::getline(i, q, '|')) b.push_back(q); if (b.size() < 6) return; auto pecah = [](const std::string &s, char c) { std::vector<std::string> v; std::string q; std::istringstream i(s); while (std::getline(i, q, c)) if (!q.empty()) v.push_back(q); return v; };
	sudah.clear(); for (auto &s : pecah(b[0], ';')) sudah.insert(s); teman_awal(); for (auto &s : pecah(b[1], ';')) { auto v = pecah(s, ','); if (v.size() == 6) { Teman &t = T(v[0]); t.hadir = std::stoi(v[1]); t.temani = v[2] == "1"; t.ganti = v[3] == "1"; t.tunjuk = v[4] == "1"; t.hilang = v[5] == "1"; } }
	hadirku = std::stoi(b[2]); rokok = std::stoi(b[3]); uang = std::stoi(b[4]); sandal = std::stoi(b[5]); if (b.size() > 6) { chat.clear(); for (auto &s : pecah(b[6], '\x1f')) { size_t g = s.find('~'); if (g != std::string::npos && s.size() > 1) chat.push_back({ s.substr(g + 1), s[0] == '1', s.substr(1, g - 1) }); } }
}

void Cerita::buat_bab(int t) { if (t / 10 == 3 && !bab3) bab3 = buat_bab3(*this); if (t / 10 == 4 && !bab4) bab4 = buat_bab4(*this); if (t >= 50 && !bab5) bab5 = buat_bab5(*this); }

void Cerita::lempar() { if (bab()) { bab()->lempar(); return; } if (di_kos) { b2->lempar(); return; } if (tahap == 4) tiup_peluit(); }
/** Pak Udin membalas peluit dengan kentongan dari posnya; yang mendengarkan pergi ke sana. */
void Cerita::tiup_peluit() {
	if (!ya("peluit") || p.beraksi || p.terkunci || sibuk() || !daftar->ada()) return; if (peluit <= 0) { a.celetuk("Peluitnya sudah retak."); return; } peluit--; p.tangan->main("tiup", p.mata()); s.putar("peluit", .9f); a.kabar("Peluit ronda", "Sisa " + std::to_string(peluit) + " kali");
	V3 pos(47.7f, 1.2f, 3.9f); nanti(1.4f, [this, pos]() { for (int i = 0; i < 6; i++) nanti(i * .42f, [this, pos]() { s.di("kentongan", pos, 1, 60, .96f + (tertangkap % 2) * .03f); }); daftar->ke(V3(44, 0, 1.4f), 3.4f, [this]() { daftar->laku = Daftar::Laku::MENDENGAR; daftar->dengar_t = 7; }); });
}
/** Keadaan wajar bila pemain langsung memilih sebuah bab. */
void Cerita::siap_bab(int b) {
	sudah.clear(); bukti.clear(); teman_awal(); rokok = 4; uang = 30000; sandal = 0; akhir = 0; chat = { { "Naya: tadi yang jawab ada enam", false, "malam 0" }, { "Naya: kalian cuma berlima", false, "malam 0" }, { "Naya: kamu masih hadir ya?", false } }; if (tandaku().kosong()) tandaku() = Tanda::rekaan(2317, .9f);
	if (b >= 2) for (auto x : { "asep", "danis", "dika", "motor_nyala", "lantai13", "peluit", "kenal_panggil" }) tandai(x); if (b >= 3) tandai("kenal_hadir"); if (b >= 4) { for (auto x : { "uji_ario", "uji_zharif", "uji_fadhlan", "uji_alifio" }) tandai(x); T("Ario").temani = true; T("Zharif").temani = true; }
	if (b >= 5) { tandai("ktm_alfan"); if (OS::get_singleton()->get_environment("AKHIR") == String("C")) { for (Teman &x : teman) x.temani = true; tandai("danis_makan"); } }
}
