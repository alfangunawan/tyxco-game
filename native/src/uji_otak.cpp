#include "bab2.h"

/** Uji otak makhluk: Hantu dan Kos yang asli dijalankan langkah demi langkah tanpa menunggu waktu nyata. Pintu dianggap terbuka. Hasilnya jumlah yang gagal. */
int uji_otak(Cerita &c) {
	Bab2 &b = *c.b2; Hantu &h = *b.h; Kos &k = *b.k; Pemain &p = c.p; int gagal = 0, kena = 0; const auto asli = h.tangkap; const float DT = 1 / 30.f;
	auto cek = [&](const char *s, bool ok) { UtilityFunctions::print("[otak] ", ok ? "LULUS " : "GAGAL ", s); gagal += !ok; };
	auto mulai = [&](int benih) { UtilityFunctions::seed(benih); c.mulai(12); c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); p.terkunci = false; for (Pintu &q : k.pintu_) if (!q.teralis) q.kunci = false, q.mau = q.buka = 1; kena = 0; h.tangkap = [&]() { kena++; h.hilang(); }; };
	auto jalan = [&](float detik) { for (float t = 0; t < detik && !kena; t += DT) h.maju(DT, p, .6f); };
	auto masuk = [&](int i) { for (auto &x : c.titik) if (x.id == "sembunyi:" + k.sembunyi[i].id) { p.pindah(k.simpul[k.sembunyi[i].simpul], 0); x.aksi(); } p.tahan_napas = true; }; // napas ditahan terus: hanya ingatan dan mata yang bisa menangkap
	/** Simpul selantai yang melihat kamar `i` dari jarak `a`..`z`. */
	auto intai = [&](int i, float a, float z) { V3 r = k.simpul[k.sembunyi[i].simpul]; for (const V3 &s : k.simpul) { float j = (s - r).length(); if (std::abs(s.y - r.y) < .3f && j > a && j < z && k.lihat(s + V3(0, 1.82f, 0), r + V3(0, 1.2f, 0))) return s; } return V3(); };
	auto arah = [](V3 a, V3 b_) { return std::atan2(b_.x - a.x, b_.z - a.z); };
	std::vector<int> pakai; for (size_t i = 0; i < k.sembunyi.size(); i++) if (k.sembunyi[i].id.rfind("13_", 0) != 0 && intai(int(i), 5, 9) != V3() && intai(int(i), 2.4f, 5) != V3()) pakai.push_back(int(i));
	UtilityFunctions::print("[otak] tempat sembunyi ", int(k.sembunyi.size()), ", dipakai uji ", int(pakai.size())); cek("ada tempat untuk diuji", pakai.size() >= 3); if (pakai.size() < 3) return gagal;

	// Masuk di depan matanya, lalu masuk tanpa terlihat.
	int dilihat = 0, n = 0, luput = 0; for (int i : pakai) { mulai(n + 1); V3 r = k.simpul[k.sembunyi[i].simpul], s = intai(i, 5, 9); p.pindah(r, 0); h.muncul(s, arah(s, r), Laku::KEJAR); h.maju(DT, p, .6f); masuk(i); jalan(15); dilihat += kena > 0 && h.sebab == Hantu::Sebab::LIHAT; n++; mulai(n + 50); masuk(i); h.muncul(s, arah(s, r), Laku::KEJAR); jalan(40); luput += kena == 0; }
	UtilityFunctions::print("[otak] terlihat masuk: tertangkap ", dilihat, "/", n, "; tidak terlihat: lolos ", luput, "/", n); cek("terlihat masuk berarti dibuka", dilihat == n); cek("tidak terlihat dan menahan napas tetap aman", luput == n);

	// Sudah telanjur dilihat, tetapi pemain keluar sebelum ia tiba.
	{ int i = pakai[0]; mulai(3); V3 r = k.simpul[k.sembunyi[i].simpul], s = intai(i, 5, 9); p.pindah(r, 0); h.muncul(s, arah(s, r), Laku::KEJAR); h.maju(DT, p, .6f); masuk(i); jalan(.5f); b.keluar(); V3 jauh = r; for (const V3 &q : k.simpul) if ((q - s).length() > (jauh - s).length()) jauh = q; p.pindah(jauh, 0); jalan(8); cek("keluar sebelum ia tiba masih bisa lolos", kena == 0); }

	// Tempat yang sama tiga kali.
	int ketiga = 0, awal = 0, lain = 0; n = 0; for (size_t u = 0; u < pakai.size(); u++) { int i = pakai[u], beda = -1; for (int j : pakai) if (k.sembunyi[j].simpul != k.sembunyi[i].simpul) beda = j; mulai(int(u) + 100); auto sekali = [&](int j) { V3 r = k.simpul[k.sembunyi[j].simpul], s = intai(j, 2.4f, 5); kena = 0; masuk(j); h.muncul(s, arah(s, r), Laku::KEJAR); jalan(40); bool q = kena > 0; if (p.sembunyi) b.keluar(); return q; }; awal += sekali(i) || sekali(i); lain += sekali(beda); ketiga += sekali(i) && h.sebab == Hantu::Sebab::INGAT; n++; }
	UtilityFunctions::print("[otak] tempat sama: dua kali pertama tertangkap ", awal, ", tempat lain ", lain, ", kali ketiga ", ketiga, " dari ", n); cek("dua kali pertama aman", awal == 0); cek("tempat lain tetap aman", lain == 0); cek("kali ketiga ia membuka", ketiga == n);

	// Tekanan: memuncak, menjauh, lalu datang lagi.
	int penuh = 0, jauh = 0, balik = 0, tenang = 0; const int BENIH = 6; float lama = 0; for (int z = 0; z < BENIH; z++) for (bool ramai : { false, true }) {
		mulai(200 + z); int i = pakai[z % pakai.size()]; V3 r = k.simpul[k.sembunyi[i].simpul]; masuk(i); h.muncul(intai(i, 2.4f, 5), 0, Laku::SISIR); float t = 0, bunyi = 0;
		while (t < 240 && h.mundur <= 0) { jalan(DT); t += DT; if (ramai && (bunyi -= DT) < 0) { bunyi = 10; h.dengar(r, 30); } } // bunyi berulang membuatnya terus datang
		if (!ramai) { tenang += t > 60; continue; } if (h.mundur <= 0) continue; penuh++; lama += t / BENIH;
		bool j = false; while (h.mundur > 0) { jalan(DT); j |= k.jauh(r)[k.dekat(h.pos)] > 13; } jauh += j; float u = 0; while (u < 90 && !(std::abs(h.pos.y - r.y) < 1 && h.jarak < 9)) jalan(DT), u += DT; balik += u < 90; if (u >= 90) UtilityFunctions::print("[otak]    benih ", z, " tidak kembali ke ", k.sembunyi[i].id.c_str(), " ", r - V3(KX, 0, 0), ": di ", h.pos - V3(KX, 0, 0), ", laku ", int(h.laku), ", kena ", kena, ", tujuan ", h.arah_tuju() - V3(KX, 0, 0), ", jalur ", int(k.jalur(h.pos, r).size())); }
	UtilityFunctions::print("[otak] tekanan memuncak ", penuh, " (rata-rata ", lama, " s), menjauh ", jauh, ", datang lagi ", balik, ", patroli tenang bertahan ", tenang, " dari ", BENIH); cek("ditekan terus, ia akhirnya menjauh", penuh == BENIH && jauh == BENIH); cek("setelah menjauh ia datang lagi", balik == BENIH); cek("patroli biasa tidak lekas mengusirnya", tenang == BENIH);
	{ mulai(300); V3 s = k.simpul[k.dekat(V3(KX + 4.9f, 0, 3.4f))]; h.muncul(s, 0, Laku::SISIR); h.mundur = 20; h.dengar(s + V3(-8, 0, 0), 11.5f); bool tuli = h.laku == Laku::SISIR; h.dengar(s + V3(-3, 0, 0), 11.5f); cek("saat menjauh ia hanya menoleh ke bunyi dekat", tuli && h.laku == Laku::PERIKSA); }

	// Kilat kamera, lewat jepretan yang sama dengan pemain.
	{ mulai(400); auto kilat = [&]() { V3 r = k.simpul[k.dekat(V3(KX + 3.6f, 0, -3.4f))], s = r + V3(-4, 0, 0); p.pindah(r, -PI / 2); p.tampil(.016f, 1); h.muncul(s, PI / 2, Laku::KEJAR); c.kilat = 0; if (!b.jepret(Ref<Image>())) return -1.f; float t = 0; while (h.laku == Laku::PINGSAN && t < 9) { h.maju(DT, p, .6f); t += DT; } return t; };
		float a = kilat(), d = kilat(), e = kilat(); for (int i = 0; i < 5; i++) kilat(); float f = kilat(); UtilityFunctions::print("[otak] kilat: ", a, " ", d, " ", e, " ... ", f, " s"); cek("kilat pertama penuh", a > 3.2f && a < 3.6f); cek("kilat makin lemah", d < a - .5f && e < d - .3f && d > 0 && e > 0); cek("kilat tidak pernah sia-sia", f > 1); mulai(401); cek("percobaan baru, kilat pulih", kilat() > 3.2f); }

	// Ingatan bertahan setelah tertangkap, hilang di permainan baru.
	{ mulai(500); h.hafal.assign(k.sembunyi.size(), 0); h.hafal[pakai[0]] = 2; h.muncul(k.simpul[0], 0, Laku::SISIR); h.tangkap = asli; h.tangkap(); for (float t = 0; t < 7; t += DT) c.maju(DT); cek("tertangkap lalu bangun, ia masih ingat", c.tahap == 12 && h.hafal.size() > size_t(pakai[0]) && h.hafal[pakai[0]] == 2); c.mulai(10); int j = 0; for (int x : h.hafal) j += x; cek("permainan baru, ia lupa", j == 0); }
	UtilityFunctions::print("[otak] gagal: ", gagal); return gagal;
}
