#include "uji.h"
#include "bab2.h"
#include <godot_cpp/classes/os.hpp>

Uji::Uji(Cerita &cc, Pemain &pp, Kota &kk, int tahap) : c(cc), p(pp), k(kk) {
	bab2 = tahap >= 10; awal = tahap;
	rute = { { V3(-49, 0, 0), "tahap1", false }, { V3(-36, 0, -1.4f), "", true }, { V3(-34.8f, 0, -3.3f), "E:mang_asep", true }, { V3(-34.8f, 0, -3.4f), "foto:rekap", false }, { V3(-31.5f, 0, -2.6f), "", true }, { V3(-14, 0, -2.4f), "E:kucing", true }, { V3(-12.2f, 0, -2.5f), "", true }, { V3(-12.2f, .1f, -6.6f), "", true }, { V3(-11.7f, .1f, -7.2f), "E:bu_danis", false }, { V3(-12.2f, .1f, -6.4f), "foto:piring", false }, { V3(-12.2f, 0, -2.4f), "", true }, { V3(1, 0, -2.2f), "", true }, { V3(8.2f, 0, -3.8f), "E:dika", true }, { V3(16, 0, -.6f), "tahap2", true }, { V3(40, 0, .8f), "", true }, { V3(44.4f, 0, 1.3f), "E:udin", true }, { V3(52, 0, .6f), "", true }, { V3(56, 0, .4f), "foto:lantai13", false }, { V3(56, 0, .4f), "sosok", false },
		{ V3(38, 0, -1.8f), "", true }, { V3(27, 0, -2.6f), "", true }, { V3(26.4f, 0, -6.2f), "lewat", true }, { V3(26.2f, 0, -2.6f), "", true }, { V3(15, 0, -3.2f), "", true }, { V3(12.6f, 0, -7), "", true }, { V3(12.4f, 0, -15), "", true }, { V3(9, 0, -20), "", true }, { V3(6.4f, 0, -23.6f), "", true }, { V3(5.2f, 0, -25), "E:gerbang", true }, { V3(5.2f, 0, -25), "tamat", false } };
}
void Uji::arahkan(V3 t) { V3 d = t - p.kamera->get_global_position(); p.yaw = std::atan2(-d.x, -d.z); p.pitch = std::atan2(d.y, std::hypot(d.x, d.z)); }
Masukan Uji::maju(float dt, const std::function<Ref<Image>()> &tangkap) {
	if (bab2) return maju2(dt, tangkap); Masukan m; if (selesai || gagal) return m; t += dt; total += dt; tekan -= dt;
	if (c.tahap != tahap_lama) { tahap_lama = c.tahap; UtilityFunctions::print("[uji] tahap ", c.tahap, " pada ", total, " s"); }
	if (t > 75) { gagal = true; UtilityFunctions::print("[uji] GAGAL: macet di langkah ", int(i), " aksi ", rute[i].aksi.c_str(), " posisi ", p.pos(), " tahap ", c.tahap); return m; }
	if (c.tertangkap > kena) { kena = c.tertangkap; UtilityFunctions::print("[uji] tertangkap ke-", kena); if (kena > 8) { gagal = true; return m; } for (size_t j = 0; j < rute.size(); j++) if (rute[j].aksi == "sosok") i = j; t = 0; sudah_aksi = false; return m; }
	if (c.sibuk()) { if (tekan < 0) { c.aksi(); tekan = .5f; } return m; }
	if (i >= rute.size()) { selesai = true; return m; } Langkah &l = rute[i]; V3 d = l.ke - p.pos(); d.y = 0; auto berikut = [&]() { i++; t = 0; sudah_aksi = false; };
	if (d.length() > .55f && !sudah_aksi) { if (p.terkunci) return m; p.yaw = std::atan2(-d.x, -d.z); p.pitch = -.05f; m.arah = V2(0, 1); m.lari = l.lari; return m; }
	const std::string &a = l.aksi; if (a.empty()) berikut(); else if (a == "tahap1") { if (c.tahap == 1) berikut(); } else if (a == "tahap2") { if (c.tahap == 2) berikut(); } else if (a == "sosok") { if (c.sosok.ada && c.tahap == 4 && !p.terkunci) berikut(); } else if (a == "lewat") { if (c.sosok.pos.x > 29 && c.sosok.ke <= 3) berikut(); } else if (a == "tamat") { if (c.tamat) { selesai = true; UtilityFunctions::print("[uji] LULUS: bab 1 tamat, ", total, " s, bukti ", int(c.bukti.size()), ", tertangkap ", c.tertangkap); } }
	else if (a.rfind("E:", 0) == 0) { std::string id = a.substr(2); if (sudah_aksi) { berikut(); return m; } for (auto &x : c.titik) if (x.id == id) arahkan(x.pos); if (c.dekat() && c.dekat()->id == id && tekan < 0) { c.aksi(); sudah_aksi = true; tekan = .5f; } }
	else if (a.rfind("foto:", 0) == 0) { std::string id = a.substr(5); if (sudah_aksi) { if (tekan < 0) { c.set_hp(false); berikut(); } return m; } if (!c.hp) { c.set_hp(true); tekan = .8f; } for (auto &x : c.janggal) if (x.id == id) arahkan(x.pos); if (tekan < 0 && c.terbidik() && c.terbidik()->id == id) { c.foto(tangkap()); sudah_aksi = true; tekan = 1; } }
	return m;
}

/** Bab 2: tujuan dihitung dari keadaan cerita, jalannya dari graf kos. */
Masukan Uji::maju2(float dt, const std::function<Ref<Image>()> &) {
	Masukan m; if (selesai || gagal) return m; t += dt; total += dt; tekan -= dt; ulang -= dt; Bab2 &b = *c.b2; Kos &q = *b.k; Hantu &h = *b.h; auto ya = [&](const char *s) { return c.sudah.count(s) > 0; };
	std::string kunci = std::to_string(c.tahap); for (auto s : { "seberang", "buka13", "laptop_mati", "kunci_gudang", "sekring_a", "sekring_b", "barisan", "laptop", "lemari" }) kunci += ya(s) ? '1' : '0'; static std::string lama; if (kunci != lama) { lama = kunci; t = 0; UtilityFunctions::print("[uji] ", kunci.c_str(), " pada ", total, " s, posisi ", p.pos() - V3(KX, 0, 0)); }
	if (c.tertangkap > kena) { kena = c.tertangkap; UtilityFunctions::print("[uji] tertangkap ke-", kena, " di ", p.pos() - V3(KX, 0, 0), " tahap ", c.tahap); t = 0; if (kena > 12) { gagal = true; return m; } }
	if (c.tamat) { selesai = true; UtilityFunctions::print("[uji] LULUS: bab 2 tamat, ", total, " s, bukti ", int(c.bukti.size()), ", tertangkap ", c.tertangkap); return m; }
	static float lapor = 0; if (t > 35 && (lapor -= dt) < 0) { lapor = 8; std::string js; for (int n : jalan) js += " " + std::to_string(int((q.simpul[n].x - KX) * 10)) + "," + std::to_string(int(q.simpul[n].y * 10)) + "," + std::to_string(int(q.simpul[n].z * 10)); UtilityFunctions::print("[uji] ..", kunci.c_str(), " ", p.pos() - V3(KX, 0, 0), " kunci ", p.terkunci, " sibuk ", c.sibuk(), " hp ", c.hp, " ", p.benturan().c_str(), " hantu ", int(h.laku), " jarak ", h.jarak, " jalan", js.c_str()); }
	if (t > (c.tahap == 12 ? 150 : 80)) { gagal = true; std::string js; for (int n : jalan) { V3 z = q.simpul[n] - V3(KX, 0, 0); js += " (" + std::to_string(z.x).substr(0, 5) + "," + std::to_string(z.y).substr(0, 4) + "," + std::to_string(z.z).substr(0, 5) + ")"; } UtilityFunctions::print("[uji] jalur", js.c_str()); UtilityFunctions::print("[uji] GAGAL: macet ", kunci.c_str(), " posisi ", p.pos() - V3(KX, 0, 0), " sasaran ", c.dekat() ? c.dekat()->id.c_str() : "-", " terkunci ", p.terkunci, " sembunyi ", p.sembunyi, " hantu ", int(h.laku), " ", h.pos - V3(KX, 0, 0)); return m; }
	if (!c.kode.empty()) { static const char *A = "1998"; if (tekan > 0) return m; tekan = .12f; if (kode_i >= 4) { c.aksi(); kode_i = 0; return m; } if (c.kode_k != kode_i) b.tombol_kode(1, 0); else if (c.kode[kode_i] != A[kode_i]) b.tombol_kode(0, 1); else kode_i++; return m; }
	static const bool damai = OS::get_singleton()->has_environment("DAMAI"); if (damai && c.tahap == 12) { h.buta = true; if (h.ada()) h.hilang(); } // uji teka-teki tanpa gangguan
	if (p.sembunyi) { bool dekat = h.ada() && h.jarak < 3.2f; m.napas = dekat && p.udara > .05f; if (h.laku != Laku::KEJAR && (c.tahap != 11) && (!h.ada() || h.jarak > 4.2f || std::abs(h.pos.y - p.pos().y) > 1.5f) && tekan < 0 && !c.sibuk()) { c.aksi(); tekan = 1; } return m; }
	if (c.sibuk()) { if (tekan < 0) { c.aksi(); tekan = .45f; } if (c.tahap != 14 && c.tahap != 12) return m; }
	if (p.terkunci) return m;
	V3 r = p.pos(), ke = r; std::string id; auto cari = [&](const std::string &s) { id = s; for (auto &x : c.titik) if (x.id == s) ke = x.pos; };
	// Mekanik sampingan dicoba sekali.
	if (c.tahap == 10 && !ya("garpit") && !coba_isap) cari("kejujuran"); else if (c.tahap == 10) { if (c.rokok > 0 && !coba_isap && c.bara <= 0) { coba_isap = true; c.isap(); } ke = V3(KX - 4.95f, TL * 2, 0); }
	else if (c.tahap == 11 && !q.terbuka13) { ke = V3(q.titik["tembok13"].x, TL * 2, -2.95f); if ((r - ke).length() < 1.3f) { if (!c.hp) { c.set_hp(true); tekan = .8f; } for (auto &x : c.janggal) if (x.id == "kamar13") arahkan(x.pos); if (tekan < 0 && c.terbidik()) { klik = true; tekan = 1.5f; } return m; } }
	else if (c.tahap == 11) cari(ya("laptop_mati") ? "sembunyi:13_lemari" : "laptop");
	else if (c.tahap == 12) cari(!ya("kunci_gudang") ? "laci" : !ya("sekring_a") ? "sekring_a" : !ya("sekring_b") ? "sekring_b" : "panel");
	else if (c.tahap == 13) cari(!ya("laptop") ? "laptop" : "lemari13"); else if (c.tahap == 14) { Pintu *g = q.pintu("servis2"); cari(g->kunci ? "pintu:servis2" : "pintu_depan"); }
	else if (c.tahap == 15) { if (b.terpotret || !h.ada() || h.laku != Laku::SKRIP || h.jarak > 4.5f) { return m; } if (!c.hp) { c.set_hp(true); tekan = .7f; } arahkan(h.pos + V3(0, 1.3f, 0)); if (tekan < 0) { klik = true; tekan = 2; } return m; }
	else return m;
	if (c.hp && (c.tahap == 13 ? tekan < 0 : h.laku != Laku::KEJAR || c.kilat > 0)) c.set_hp(false); static Laku l_lama = Laku::TIADA; if (c.tahap == 12 && h.laku != l_lama) { l_lama = h.laku; UtilityFunctions::print("[uji]    hantu ", int(h.laku), " jarak ", h.jarak, " di ", h.pos - V3(KX, 0, 0), " bot ", r - V3(KX, 0, 0), " t ", t); }
	if (c.tahap == 12 && !coba_lempar && h.ada() && h.jarak < 13 && h.jarak > 6 && std::abs(h.pos.y - p.pos().y) < 1 && h.laku == Laku::SISIR) { coba_lempar = true; p.yaw += PI; b.lempar(); UtilityFunctions::print("[uji] lempar sandal, sisa ", c.sandal); }
	if (c.tahap == 12 && h.ada() && (h.laku == Laku::KEJAR || (h.jarak < 6.5f && std::abs(h.pos.y - r.y) < 1.7f))) { static float pilih = 0; static V3 aman; pilih -= dt; // lari ke simpul yang jauh dari dia, sembunyi bila jejak putus
		if (h.hilang_jejak > 1.2f && c.dekat() && c.dekat()->id.rfind("sembunyi:", 0) == 0 && tekan < 0) { UtilityFunctions::print("[uji] sembunyi di ", c.dekat()->id.c_str(), " jarak ", h.jarak); c.aksi(); tekan = 3; return m; }
		bool kilat = c.kilat <= 0 && h.jarak < 5.5f && q.lihat(p.kamera->get_global_position(), h.mata());
		if (!kilat && (pilih <= 0 || (r - aman).length() < 1)) { pilih = 1.6f; std::vector<float> a = q.jauh(r), z = q.jauh(h.pos); float n = -1e9f; for (size_t j = 0; j < q.simpul.size(); j++) { if (a[j] > 30 || a[j] * .9f > z[j]) continue; float w = z[j] - a[j] * .6f; for (auto &x : q.sembunyi) if (x.simpul == int(j)) w += h.laku == Laku::KEJAR ? 4 : 7; if (w > n) { n = w; aman = q.simpul[j]; } } }
		if (!kilat) { ke = aman; id.clear(); } }
	bool lari = c.tahap == 14 || h.laku == Laku::KEJAR; if (h.laku == Laku::KEJAR && c.tahap == 12 && h.jarak < 5.5f && c.kilat <= 0 && q.lihat(p.kamera->get_global_position(), h.mata())) { if (!c.hp) { c.set_hp(true); tekan = .3f; } arahkan(h.pos + V3(0, 1.3f, 0)); if (tekan < 0) { klik = true; tekan = .8f; if (!coba_kilat) UtilityFunctions::print("[uji] kilat kamera"); coba_kilat = true; } return m; }
	// Sasaran sudah terjangkau.
	V3 d = ke - r; float dy = d.y; d.y = 0; if (!id.empty() && std::abs(dy) < 2 && d.length() < 1.7f && b.terjangkau(ke)) { arahkan(ke); if (c.dekat() && c.dekat()->id == id) { if (tekan < 0) { c.aksi(); tekan = c.tahap == 14 ? .35f : .8f; } return m; } static float diam_t = 0; if (d.length() < 1.2f) { diam_t += dt; if (diam_t < 1.2f) return m; if (diam_t > 1.7f) diam_t = 0; } }
	// Jalan: hitung ulang rute berkala, buka pintu yang menghalangi.
	if (ulang <= 0) { ulang = .4f; V3 s = ke; if (!id.empty()) { float n = 1e9f; int g = 0; for (size_t j = 0; j < q.simpul.size(); j++) { V3 e = q.simpul[j] + V3(0, 1, 0) - ke; e.y *= 4; if (e.length() < n && (q.lihat(q.simpul[j] + V3(0, 1.3f, 0), ke.lerp(q.simpul[j] + V3(0, 1.3f, 0), .25f)) || e.length() < 1.2f)) { n = e.length(); g = int(j); } } s = q.simpul[g]; if (id.rfind("pintu:", 0) == 0 && q.pintu(id.substr(6))->luar >= 0) s = q.simpul[q.pintu(id.substr(6))->luar]; } Pintu *gd = q.pintu("gudang"); bool kk = gd->kunci; if (ya("kunci_gudang")) gd->kunci = false; jalan = q.jalur(r, s); gd->kunci = kk; if (!id.empty() && jalan.size() <= 1 && (r - s).length() < 1.7f && b.terjangkau(ke)) jalan.clear(); }
	while (!jalan.empty()) { V3 e = q.simpul[jalan[0]] - r; e.y = 0; if (e.length() > .38f) break; jalan.erase(jalan.begin()); } V3 s = jalan.empty() ? ke : q.simpul[jalan[0]]; V3 e = s - r; e.y = 0; if (e.length() < .3f && jalan.empty()) return m;
	for (Pintu &g : q.pintu_) { V3 f = g.pos - r; if (g.mau > .5f || std::abs(f.y - 1) > 1.2f) continue; f.y = 0; if (f.length() > 1.25f) continue; bool lewat = false; int a = q.dekat(r); for (int n : jalan) { if (q.pintu_di(a, n) == &g || g.dalam == n || g.luar == n) lewat = true; a = n; } if (!lewat) continue; arahkan(g.pos); if (c.dekat() && c.dekat()->id == "pintu:" + g.id && tekan < 0) { c.aksi(); tekan = .6f; } if (f.length() < 1.0f) return m; }
	p.yaw = std::atan2(-e.x, -e.z); p.pitch = -.05f; m.arah = V2(0, 1); m.lari = lari || (c.tahap != 12 && c.tahap != 11); return m;
}
