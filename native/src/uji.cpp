#include "uji.h"

Uji::Uji(Cerita &cc, Pemain &pp, Kota &kk) : c(cc), p(pp), k(kk) {
	rute = { { V3(-49, 0, 0), "tahap1", false }, { V3(-36, 0, -1.4f), "", true }, { V3(-34.8f, 0, -3.3f), "E:mang_asep", true }, { V3(-34.8f, 0, -3.4f), "foto:rekap", false }, { V3(-31.5f, 0, -2.6f), "", true }, { V3(-14, 0, -2.4f), "E:kucing", true }, { V3(-12.2f, 0, -2.5f), "", true }, { V3(-12.2f, .1f, -6.6f), "", true }, { V3(-11.7f, .1f, -7.2f), "E:bu_danis", false }, { V3(-12.2f, .1f, -6.4f), "foto:piring", false }, { V3(-12.2f, 0, -2.4f), "", true }, { V3(1, 0, -2.2f), "", true }, { V3(8.2f, 0, -3.8f), "E:dika", true }, { V3(16, 0, -.6f), "tahap2", true }, { V3(40, 0, .8f), "", true }, { V3(44.4f, 0, 1.3f), "E:udin", true }, { V3(52, 0, .6f), "", true }, { V3(56, 0, .4f), "foto:lantai13", false }, { V3(56, 0, .4f), "sosok", false },
		{ V3(38, 0, -1.8f), "", true }, { V3(27, 0, -2.6f), "", true }, { V3(26.4f, 0, -6.2f), "lewat", true }, { V3(26.2f, 0, -2.6f), "", true }, { V3(15, 0, -3.2f), "", true }, { V3(12.6f, 0, -7), "", true }, { V3(12.4f, 0, -15), "", true }, { V3(9, 0, -20), "", true }, { V3(6.4f, 0, -23.6f), "", true }, { V3(5.2f, 0, -25), "E:gerbang", true }, { V3(5.2f, 0, -25), "tamat", false } };
}
void Uji::arahkan(V3 t) { V3 d = t - p.kamera->get_global_position(); p.yaw = std::atan2(-d.x, -d.z); p.pitch = std::atan2(d.y, std::hypot(d.x, d.z)); }
Masukan Uji::maju(float dt, const std::function<Ref<Image>()> &tangkap) {
	Masukan m; if (selesai || gagal) return m; t += dt; total += dt; tekan -= dt;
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
