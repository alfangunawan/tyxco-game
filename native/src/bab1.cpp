// Bab 1, HADIR: warung Mas Jono, gang Sukabirus, sampai gerbang Kos Seruni.
#include "bab2.h"
#include "bab1_cukur.h"
#include "bab1_kucing.h"
#include "vario.h"
#include <godot_cpp/classes/image_texture.hpp>
#include <godot_cpp/classes/viewport.hpp>
#include <godot_cpp/classes/viewport_texture.hpp>

namespace {
struct Jual { const char *ket, *label, *nama, *tanya, *jawab; int harga; const char *barang; };
// Penjual mengingat kebiasaan pembelinya. Kebiasaan itu milik lima orang yang berbeda.
const std::vector<Jual> JUAL = {
	{ "sate", "Beli sate  (15.000)", "Cak Rohman", "Cak, sepuluh tusuk.", "Sepuluh lagi? Yang kemarin saja nggak dimakan.", 15000, "Sate ayam" },
	{ "bakso", "Beli bakso  (12.000)", "Pak Kumis", "Mang, bakso satu. Nggak pakai mi.", "Lho. Biasanya minta minya dibanyakin, sambil nyanyi.", 12000, "Bakso" },
	{ "martabak", "Beli martabak  (10.000)", "Mang Oji", "Mang, cokelat kacang, sepotong saja.", "Kacang? Minggu lalu katanya alergi.", 10000, "Martabak" },
	{ "goreng", "Beli gorengan  (5.000)", "Mang Ujang", "Tempenya lima ribu, Mang.", "Ini. Ya ampun, tangannya dingin amat.", 5000, "Tempe goreng" },
	{ "es", "Beli cendol  (6.000)", "Teh Eli", "Teh, masih ada?", "Masih. Eh, kameranya mana? Biasanya dikalungin terus.", 6000, "Cendol" },
	{ "jagung", "Beli jagung bakar  (8.000)", "Kang Dadan", "Pedas manis satu, Kang.", "Siap. Motornya mana? Tumben jalan kaki.", 8000, "Jagung bakar" },
	{ "bunga", "Lihat bunga", "Teh Rina", "Melatinya buat siapa, Teh?", "Lho. Kan kamu yang pesan. Tiap malam.", 0, "" },
	{ "buah", "Beli jeruk  (5.000)", "Haji Mamat", "Jeruknya manis, Pak Haji?", "Manis. Bawa pulang. Pulang ya, jangan naik ke atas.", 5000, "Jeruk" },
	{ "baju", "Lihat jaket", "Penjaga lapak", "Jaket hujan yang tebal masih ada?", "Kemarin sudah beli. Buat kerja malam, katamu.", 0, "" },
	{ "warkop", "Pesan kopi  (4.000)", "Mang Jajang", "Mang, kopi hitam.", "Tumben. Biasanya teh manis, gulanya tiga.", 4000, "Kopi hitam" },
	{ "makan", "Pesan geprek  (13.000)", "Teh Neng", "Teh, geprek satu, levelnya satu saja.", "Satu? Kemarin level lima habis sendirian.", 13000, "Ayam geprek" },
	{ "konter", "Tanya pulsa", "Acep", "Cep, nomornya Naya masih aktif, kan?", "Aktif. Barusan masuk pulsanya. Kamu yang isi, kan?", 0, "" },
	{ "laundry", "Tanya laundry", "Teh Wulan", "Teh, cucian saya sudah?", "Yang mana? Tiap minggu namanya beda-beda.", 0, "" },
	{ "apotek", "Tanya apotek", "Apoteker", "Mbak, ada obat buat susah tidur?", "Kamu bukan susah tidur. Kamu nggak pernah ngantuk. Beda.", 0, "" },
	{ "cukur", "Tanya potong rambut", "Kang Asgar", "Kang, masih bisa?", "Rambutmu segitu-gitu saja dari dua tahun lalu. Apanya yang mau dipotong?", 0, "" },
	{ "balon", "Lihat balon", "Tukang balon", "Balonnya berapa, Pak?", "Habis diborong anak kecil itu. Katanya buat dua orang.", 0, "" },
	{ "tanjakan", "Pesan nasi goreng  (14.000)", "Mbak Sri", "Mbak, nasi gorengnya satu.", "Atas nama siapa? ...Halo? Nggak jadi, Mas?", 14000, "Nasi goreng" },
};
const std::vector<V3> RUTE_DAFTAR = { V3(6, 0, .5f), V3(20, 0, .8f), V3(34, 0, .4f), V3(24, 0, -1.2f), V3(10, 0, -2), V3(-1.4f, 0, -5), V3(-1.4f, 0, -13), V3(-.4f, 0, -18.4f), V3(5, 0, -19.4f), V3(11, 0, -18.4f), V3(12.2f, 0, -12), V3(12.6f, 0, -5) };
const V3 MOTOR(-37.4f, 0, 3.0f), KURSI(-42.03f, 1.2f, 5.84f), TRIPOD(54.3f, 0, -1.3f), JENDELA13(-180.4f, 55.9f, -4);
const float ARAH_MOTOR = PI / 2;

/** Meja pojok Mas Jono: lembar absen, piring, dan gelasnya. */
struct Meja {
	Node3D *akar; LembarAbsen *absen; MeshInstance3D *kertas; Transform3D letak_; std::vector<Node3D *> piring; std::vector<V3> tuju; float t = -1; Node3D *pena; Tanda lain[4];
};
Meja *meja = nullptr; Vario *vario = nullptr; Node3D *tripod = nullptr, *piring_kedua = nullptr, *ikan = nullptr; Boneka *di_jendela = nullptr; OmniLight3D *lampu_jendela = nullptr;
} // namespace

Vario &Cerita::motor() { return *vario; }

void Cerita::susun() {
	auto T = [&](const std::string &id, V3 pos, float r, const std::string &label, std::vector<std::string> pikir) { titik.push_back({ id, pos, r, label, [this, pikir, id]() { sudah.insert(id); std::vector<Ucap> u; for (auto &x : pikir) u.push_back({ "Aku", x, nullptr }); kata(u); }, nullptr }); };
	for (const Tempat &t : d.tempat) if (t.jenis == "jual") for (const Jual &j : JUAL) if (t.ket == j.ket) {
		V3 f(std::sin(t.hadap), 0, std::cos(t.hadap)); V3 pos = t.pos + f * .5f + V3(0, 1.3f, 0); std::string id = std::string("jual_") + j.ket + std::to_string(titik.size());
		titik.push_back({ id, pos, 3.0f, j.label, [this, j, id, pos]() { bool lagi = sudah.count(id); sudah.insert(id); V3 q = pos; Warga *w = k.cari("jual", j.ket); if (w) w->bicara = 6; if (j.harga > uang) { kata({ { "Aku", "Uangku nggak cukup.", nullptr } }); return; } auto beres = [this, j]() { if (!j.harga) return; bayar_makan(j.harga, j.barang); if (std::string(j.ket) == "goreng") { tandai("tempe"); a.kabar("Tempe goreng", "Disimpan satu. Mungkin ada yang mau."); } }; if (lagi && j.harga) { kata({ { "Aku", "Satu lagi.", beres } }, &q); return; } kata({ { "Aku", j.tanya, nullptr }, { j.nama, j.jawab, beres } }, &q); }, [this]() { return !k.kosong; } });
	}
	// Meja pojok warung Mas Jono.
	meja = new Meja; meja->akar = memnew(Node3D); akar->add_child(meja->akar); V3 mj = d.titik["meja_jono"]; { Kit kit(meja->akar); for (int i = 0; i < 4; i++) meja->lain[i] = Tanda::rekaan(uint32_t(311 + i * 97), .35f + i * .14f);
		meja->absen = new LembarAbsen(meja->akar, "Metodologi Riset", "Pertemuan 40", { { "1", "ALFAN", &tandaku(), "" }, { "2", "ALIFIO", &meja->lain[3], "" }, { "3", "ARIO", &meja->lain[0], "" }, { "4", "FADHLAN", &meja->lain[2], "" }, { "5", "NAYA LARASATI", nullptr, "" }, { "6", "ZHARIF", &meja->lain[1], "" } });
		meja->letak_ = Transform3D(Basis(V3(0, 1, 0), .06f), V3(KURSI.x + .02f, mj.y + .004f, mj.z + .1f)); meja->kertas = meja->absen->lembar(meja->akar, meja->letak_);
		for (float x : { -.56f, .16f, .62f }) kit.benda(x < 0 ? "gelas_es_teh" : "gelas_belimbing", V3(mj.x + x, mj.y, mj.z - .22f), x * 3); kit.benda("gitar", V3(mj.x - 1.12f, mj.y - .74f, mj.z - .1f), 1.3f); kit.jadi(false);
		const float X[] = { -.5f, 0, .5f }; for (int i = 0; i < 6; i++) { Node3D *n = kit.benda("piring_nasi", V3(), i * 1.1f, .92f); n->set_visible(false); meja->piring.push_back(n); meja->tuju.push_back(V3(mj.x + X[i % 3], mj.y, mj.z + (i < 3 ? -.15f : .16f))); } }
	// Motor, tripod, dan piring kedua Bu Danis.
	cukur_susun(*this); vario = new Vario(akar); vario->taruh(MOTOR, ARAH_MOTOR);
	tripod = memnew(Node3D); akar->add_child(tripod); { Kit kit(tripod); V3 q(TRIPOD.x, tinggi(TRIPOD.x, TRIPOD.z), TRIPOD.z); for (int i = 0; i < 3; i++) { float s = i * 2.094f + .3f; kit.silinder("besi", W(0x17181a), q + V3(0, 1.22f, 0), q + V3(std::sin(s) * .42f, 0, std::cos(s) * .42f), .014f, .011f, 8); } kit.silinder("besi", W(0x17181a), q + V3(0, 1.1f, 0), q + V3(0, 1.36f, 0), .016f, .016f, 8); kit.benda("kamera_film", q + V3(0, 1.36f, 0), -PI / 2); kit.jadi(); }
	V3 dp = d.titik["dua_piring"]; { Kit kit(akar); piring_kedua = kit.benda("piring_nasi", dp + V3(0, .002f, -.18f), .4f); piring_kedua->set_visible(false); }
	di_jendela = new Boneka(akar, "monster/alpa"); di_jendela->tampil(false); lampu_jendela = memnew(OmniLight3D); lampu_jendela->set_color(Color(1, .2f, .1f)); lampu_jendela->set_param(Light3D::PARAM_RANGE, 6); lampu_jendela->set_param(Light3D::PARAM_ENERGY, 3); lampu_jendela->set_position(JENDELA13 + V3(1.2f, 1.6f, .8f)); lampu_jendela->set_visible(false); akar->add_child(lampu_jendela);

	titik.push_back({ "zharif_motor", MOTOR + V3(.1f, .95f, 0), 2.6f, "Bantu Zharif menyalakan motor", [this]() { bantu_motor(); }, [this]() { return tahap >= 1 && tahap < 4 && !ya("motor_nyala") && !P("zharif").berjalan(); }, "-" });
	titik.push_back({ "zharif_tanya", MOTOR + V3(0, 1.4f, -.9f), 2.6f, "Bicara dengan Zharif", [this]() { Pelaku &z = P("zharif"); V3 q = z.muka(); int n = hitung++ % 3; kata(n == 0 ? std::vector<Ucap>{ { "Zharif", "Kupanasin dulu. Kalau langsung ditinggal, mati lagi.", nullptr } } : n == 1 ? std::vector<Ucap>{ { "Zharif", "Kuncinya kupegang, ya. Kalau perlu motor, minta ke aku. Jangan ambil sendiri.", nullptr } } : std::vector<Ucap>{ { "Aku", "Kamu nggak takut pulang malam?", nullptr }, { "Zharif", "Takut. Makanya sambil nyanyi.", nullptr } }, &q); }, [this]() { return tahap >= 1 && tahap < 3 && ya("motor_nyala") && P("zharif").ada; } });
	V3 js = d.titik["meja_jono"] + V3(4.8f, .7f, 1.6f); titik.push_back({ "mas_jono", js, 3.2f, "Bicara dengan Mas Jono", [this, js]() { V3 q = js; if (Warga *w = k.cari("jual", "jono")) w->bicara = 10; if (ya("kasbon")) { kata({ { "Mas Jono", "Bayarnya nanti saja. Yang penting piringnya balik semua.", nullptr } }, &q); return; } tandai("kasbon");
		kata({ { "Aku", "Mas, tadi kenapa enam piring?", nullptr }, { "Mas Jono", "Lah, memang enam. Dari dua tahun lalu juga enam.", nullptr }, { "Aku", "Kami berlima. Berenam kalau ada Naya.", nullptr }, { "Mas Jono", "Naya nggak pernah makan di sini, Mas. Alergi micin katanya.", nullptr }, { "Mas Jono", "Orang bisa lupa. Buku kasbon nggak.", [this]() { dokumen(1, "Kasbon, meja pojok", "Ario        1    (mi dobel)\nZharif      1    (teh manis, gula 3)\nFadhlan     1    (tanpa kacang)\nAlifio      1    (level 1, nangis)\nAlfan       1    (bungkus, buat kerja)\n\n.........   1    (piring bersih,\n                  nggak tahu siapa)\n\nTotal       6    LUNAS", [this]() { pikir({ "Satu porsi tanpa nama. Tiap malam.", "Mungkin salah catat." }); }); } } }, &q); }, [this]() { return !k.kosong && tahap >= 1; } });
	// Tiga orang yang membawa cerita.
	V3 fk = d.titik["fotokopi"]; titik.push_back({ "mang_asep", fk + V3(0, .3f, 0), 3.0f, "Tanya Mang Asep", [this, fk]() {
		V3 q = fk + V3(0, .5f, -.6f); if (Warga *w = k.cari("jual", "fotokopi")) { w->o->gerak("m_gestic_talk_neutral_01"); w->bicara = 16; }
		if (sudah.count("asep")) { kata({ { "Mang Asep", "Rekapnya di meja. Lihat sendiri saja, ya.", nullptr } }, &q); return; }
		kata({ { "Aku", "Mang, lihat Naya? Anak yang suka fotokopi rekap absen.", nullptr }, { "Mang Asep", "...Naya?", nullptr }, { "Mang Asep", "Kamu nanya itu terus. Tiap malam.", nullptr }, { "Aku", "Aku baru sekali ini nanya, Mang.", nullptr }, { "Mang Asep", "Ya sudah. Iya.", nullptr }, { "Mang Asep", "Rekapnya di meja. Kolom tanda tangannya kututup lakban. Jangan dibuka.", nullptr }, { "Aku", "Kenapa?", nullptr }, { "Mang Asep", "Empat puluh lembar, goresannya sama persis. Orang nggak ada yang bisa begitu.", [this]() { sudah.insert("asep"); sk_t = 6; a.kabar("Bukti di dekat sini", "Tekan Q, bidik rekap di meja, lalu klik."); tujuan(); cek_tanya(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	V3 bd = d.titik["bu_danis"]; titik.push_back({ "bu_danis", bd + V3(-1.1f, 1.3f, 1.0f), 3.2f, "Tanya Bu Danis", [this, bd]() {
		V3 q = bd + V3(0, 1.5f, 0); if (Warga *w = k.cari("jual", "warteg")) { w->o->gerak("f_gestic_talk_neutral_01"); w->bicara = 18; }
		if (ya("piring_antar") && !ya("piring_terima")) { tandai("piring_terima"); kata({ { "Bu Danis", "Sudah? Dia nggak bilang apa-apa?", nullptr }, { "Aku", "Nggak ada siapa-siapa di situ, Bu.", nullptr }, { "Bu Danis", "Semua orang bilang begitu. Makasih, ya, sudah mau naruh piringnya.", nullptr }, { "Bu Danis", "Ini, bawa. Dibungkus. Kamu nggak pernah kelihatan kenyang.", [this]() { uang += 10000; p.tenaga = 1; a.kabar("Titipan selesai", "Uang 10.000 dan nasi bungkus."); s.putar("berhasil", .35f); tujuan(); } } }, &q); return; }
		if (sudah.count("danis")) { kata({ { "Bu Danis", ya("piring_bawa") ? "Meja pojok, ya. Yang dekat dinding." : "Kalau ketemu yang seumuran kamu di jalan, suruh pulang. Sudah malam.", nullptr } }, &q); return; }
		kata({ { "Aku", "Bu, Naya pernah ke sini?", nullptr }, { "Bu Danis", "Duduk dulu. Pucat begitu.", nullptr }, { "Bu Danis", "Pernah. Pesannya selalu tiga piring.", nullptr }, { "Aku", "Tiga? Dia datang sama siapa?", nullptr }, { "Bu Danis", "Sendirian. Satu buat dia, satu buat anak saya di pojok, satu lagi buat kamu.", nullptr }, { "Aku", "Aku nggak pernah makan di sini sama dia, Bu.", nullptr }, { "Bu Danis", "Iya. Piringmu juga nggak pernah habis.", [this]() { sudah.insert("danis"); tujuan(); cek_tanya(); hening(2.6f); nanti(3.2f, [this]() { V3 q = d.titik["bu_danis"] + V3(0, 1.5f, 0); kata({ { "Bu Danis", "Mumpung di sini. Tolong taruh piring ini di meja pojok. Ibu nggak kuat kalau lihat kursinya kosong.", nullptr } }, &q); tanya({ "Bawa piringnya", "Nanti saja, Bu" }, { [this]() { p.lakukan("ambil", d.titik["bu_danis"] + V3(-.5f, 1.05f, .9f), [this]() { tandai("piring_bawa"); s.putar("piring_taruh", .4f, 1.1f); bawa("piring_nasi", "piring"); tujuan(); }); }, [this]() { a.kabar("Titipan", "Bu Danis menunggu kalau kamu berubah pikiran."); } }); }); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "bu_danis_piring", bd + V3(.7f, 1.1f, 1.0f), 2.8f, "Ambil piring titipan", [this]() { tandai("piring_bawa"); s.putar("piring_taruh", .4f, 1.1f); bawa("piring_nasi", "piring"); tujuan(); }, [this]() { return !k.kosong && ya("danis") && !ya("piring_bawa"); }, "ambil" });
	titik.push_back({ "meja_pojok", dp + V3(0, .05f, 0), 2.0f, "Taruh piring", [this]() { bawa(""); piring_kedua->set_visible(true); s.di("piring_taruh", d.titik["dua_piring"], .9f, 8); tandai("piring_antar"); hening(2.2f); tujuan(); nanti(2.4f, [this]() { s.di("kursi_geser", d.titik["dua_piring"], .8f, 9); }); nanti(3.0f, [this]() { pikir({ "Kursinya bergeser sedikit. Mendekat ke meja.", "Lantainya memang miring. Pasti." }); }); }, [this]() { return ya("piring_bawa") && !ya("piring_antar"); }, "taruh" });
	titik.push_back({ "dika", k.dika->akar->get_position() + V3(0, 1.05f, 0), 2.6f, "Bicara dengan anak itu", [this]() {
		V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); if (sudah.count("dika")) { kata({ { "Dika", "Sst. Aku lagi ngitung ulang.", nullptr } }, &q); return; }
		kata({ { "Dika", "...delapan belas, sembilan belas, dua puluh.", nullptr }, { "Aku", "Ngitung apa, Dek?", nullptr }, { "Dika", "Orang. Biar ketahuan siapa yang hilang.", nullptr }, { "Aku", "Aku nomor berapa?", nullptr }, { "Dika", "Kakak nggak kehitung.", [this]() {
			V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); auto usai = [this]() { sudah.insert("dika"); tujuan(); cek_tanya(); hening(3); sk_t = .2f; };
			tanya({ "Kenapa nggak kehitung?", "Kamu lihat Kak Naya?" }, { [this, q, usai]() { V3 z = q; kata({ { "Dika", "Soalnya kalau Kakak kuhitung, jumlahnya lebih satu.", nullptr }, { "Dika", "Nanti yang manggil marah.", nullptr }, { "Dika", "Kalau dipanggil jangan dijawab, ya, Kak. Diam saja. Dia nggak bisa lihat.", usai } }, &z); }, [this, q, usai]() { V3 z = q; kata({ { "Dika", "Lagi ngumpet. Jagonya dia.", nullptr }, { "Aku", "Ngumpet dari siapa?", nullptr }, { "Dika", "Dari yang nyari.", nullptr }, { "Dika", "Kalau dipanggil jangan dijawab, ya, Kak. Diam saja. Dia nggak bisa lihat.", usai } }, &z); } }); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "udin", k.udin->akar->get_position() + V3(0, 1.55f, 0), 2.8f, "Bicara dengan Pak Udin", [this]() {
		V3 q = k.udin->akar->get_position() + V3(0, 1.6f, 0); auto minta = [this]() { V3 q = k.udin->akar->get_position() + V3(0, 1.6f, 0); if (ya("peluit")) return;
			if (rokok >= 2) tanya({ "Kasih dua batang garpit", "Simpan" }, { [this]() { V3 t = k.udin->akar->get_position() + V3(0, 1.25f, 0); p.lakukan("beri", t, [this]() { rokok -= 2; tandai("peluit"); s.putar("berhasil", .35f); V3 q = k.udin->akar->get_position() + V3(0, 1.6f, 0); kata({ { "Pak Udin", "Nah. Ini tukarnya. Peluit ronda.", nullptr }, { "Pak Udin", "Kalau gang ini kosong dan ada yang manggil-manggil, tiup. Saya pukul kentongan dari sini. Dia ke saya, bukan ke kamu.", nullptr }, { "Aku", "Bapak nggak takut?", nullptr }, { "Pak Udin", "Dia manggil dari daftar. Nama saya nggak pernah saya tulis di mana-mana.", [this]() { a.kabar("Peluit ronda", "X untuk meniup saat gang kosong. Tiga kali."); tujuan(); } } }, &q); }); }, []() {} });
			else if (!ya("minta_garpit")) kata({ { "Pak Udin", "Punya garpit? Dua batang saja. Saya tukar sama yang lebih berguna dari duit.", [this]() { tandai("minta_garpit"); a.kabar("Titipan", "Garpit untuk Pak Udin. Bu Euis menjualnya."); tujuan(); } } }, &q); };
		if (tahap < 2) { kata({ { "Pak Udin", ya("minta_garpit") ? "Sudah muter?" : "Malam. Masih kuat jalan?", nullptr }, { "Pak Udin", "Tanya-tanya dulu di bawah. Nanti ke sini lagi.", minta } }, &q); return; }
		if (tahap > 2) { kata({ { "Pak Udin", "Temanmu yang bawa kamera sudah di atas. Saya tunggu di gerbang kos.", minta } }, &q); return; }
		kata({ { "Aku", "Bapak lihat Naya?", nullptr }, { "Pak Udin", "Lihat.", nullptr }, { "Aku", "Di mana?", nullptr }, { "Pak Udin", "Malam itu dia turun dari TULT sendirian, lari. Naiknya berdua.", nullptr }, { "Aku", "Berdua sama siapa?", nullptr }, { "Pak Udin", "Itu yang saya mau tanya ke kamu.", nullptr }, { "Pak Udin", "Temanmu di Tanjakan, bawa kamera panjang. Lihat sendiri lantai tiga belasnya. Kalau lampu gang padam, lari ke gerbang kos. Jangan bersuara.", [this, minta]() { tahap = 3; titik_aman = p.pos(); siapkan_tanjakan(); tujuan(); minta(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "lensa", V3(TRIPOD.x, tinggi(TRIPOD.x, TRIPOD.z) + 1.42f, TRIPOD.z), 2.4f, "Lihat lewat lensa Alifio", [this]() { teropong(); }, [this]() { return tahap == 3 && tripod->is_visible() && !ya("lantai13"); }, "-" });
	// Garpit di warung Bu Euis.
	for (const Tempat &t : d.tempat) if (t.jenis == "jual" && t.ket == "kelontong" && t.pos.z < 0) { V3 pos = t.pos + V3(-1.5f, 1.15f, .62f); titik.push_back({ "garpit", pos, 2.6f, "Beli garpit", [this]() { beli(false); }, [this]() { return !k.kosong; }, "-" }); Kit kit(akar); kit.di = letak(t.pos + V3(-1.5f, 1.0f, .62f)); for (int i = 0; i < 6; i++) bungkus_garpit(kit, V3(-.2f + i * .08f, 0, 0), 0); kit.kotak("kertas", W(0xf0e4b8, .1f), -.27f, .27f, .1f, .24f, -.05f, -.04f, 0); kit.tulis("GARPIT  25.000", V3(0, .17f, -.035f), .5f, .1f, W(0x8a1c14), "tebal"); kit.jadi(false); }
	// Selebaran, benda, dan sudut-sudut gang.
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) T("selebaran" + std::to_string(i), it->second, 1.7f, "Baca selebaran", { "\"Mengenang 40 hari.\" Namanya disobek. Fotonya cuma punggung.", "Naya hilang, bukan meninggal. Ini selebaran siapa?" }); }
	T("jam", d.titik["jam"] + V3(0, 0, 1.2f), 3.2f, "Lihat jam", { "23.17.", "Jarum detiknya diam. Pasti baterainya." }); T("piring", d.titik["dua_piring"] + V3(0, .3f, 0), 1.6f, "Lihat meja pojok", { "Satu piring bersih, satu piring masih penuh.", "Yang bersih, sendoknya basah. Baru dipakai." });
	T("gapura", V3(-50.6f, 1.5f, 0), 2.2f, "Lihat keluar gang", { "Kosku di luar gang, lewat jalan sawah. Sepuluh menit naik motor.", "Nanti saja. Sudah malam." }); T("mobil", V3(-47, 1, 1.4f), 2.6f, "Mobil berselubung", { "Mobil ini nggak pernah pindah. Penutupnya sudah lumutan." });
	T("tv", V3(-15.2f, 1.9f, -7), 3.2f, "Dengar berita", { "Berita malam. \"...lift gedung kampus... pemadaman listrik...\"", "\"...rekaman kamera menunjukkan dua orang masuk. Petugas hanya menemukan satu nama.\"" });
	T("pohon", V3(5, .9f, -13.0f), 2.4f, "Duduk di bawah pohon", { "Naya suka nunggu di sini. Katanya biar gampang dicari.", "Ada goresan di batangnya. Lima garis, lalu satu garis yang dicoret." }); T("lentera", V3(5, 1.3f, -8.4f), 2.4f, "Lihat lentera", { "Lentera kecil di tengah kembang. Apinya condong ke arahku.", "Padahal nggak ada angin." });
	T("gang_barat", V3(-32.8f, 1.2f, 11.5f), 2.4f, "Lihat ke dalam gang", { "Bau tanah basah. Dan kapur barus." }); T("gang_timur", V3(-1.8f, 1.2f, 11), 2.4f, "Dengar", { "Ada bunyi melompat. Berhenti tiap aku lihat." }); T("jemuran", V3(-1.8f, 1.8f, 8), 1.8f, "Lihat jemuran", { "Sudah kering, tapi nggak ada yang angkat." });
	T("meteran", V3(16.4f, 1.1f, -23.6f), 2.0f, "Gardu listrik", { "Dengungnya keras. Panas.", "Kalau yang ini mati, satu gang gelap." }); T("kos_naya", V3(8.5f, 1.7f, -27.0f), 2.2f, "Baca papan", { "\"Kos Putri Seruni. Tamu dilarang menginap.\"", "Kamar Naya di lantai tiga. Tirainya merah. Ada yang berdiri di baliknya." }); T("tong", V3(10.8f, .8f, -26.8f), 1.9f, "Buka tong sampah", { "Buku catatan kuliah. Rapi sekali, lengkap semua pertemuan.", "Nggak ada namanya. Kenapa dibuang?" });
	T("pagar", V3(61, 1.2f + tinggi(61, 9), -1.4f), 2.6f, "Duduk di bangku", { "Dari sini seluruh gang kelihatan. Ramai, tapi rasanya jauh." }); T("balon_lepas", V3(10.6f, 2.0f, -6.2f), 2.0f, "Sentuh balon", { "Ada tulisan spidol kecil. \"Buat yang nggak kehitung.\"" }); T("menu", V3(-11.8f, 1.9f, -10.6f), 2.6f, "Baca menu", { "Harga lama. Nasi sama lauk dua belas ribu.", "Di bawahnya ada tulisan anak kecil. D, A, N. Belum selesai." });
	T("beton", V3(23, 1.4f, 4.4f), 2.0f, "Coretan di pintu", { "Tulisan spidol: \"lift lt. 13 jangan dipakai\".", "Tanggalnya empat puluh hari lalu." }); T("mesin", V3(16.0f, 1.2f, -3.6f), 1.6f, "Pintu minimarket", { "Pintu otomatisnya nggak terbuka. Orang lain bisa masuk.", "Sensornya lemot. Dari dulu." });
	titik.push_back({ "kucing", V3(), 2.9f, "Panggil kucing", [this]() {
		if (ya("kucing_makan")) { s.di("meong", k.kucing.pos, .8f, 8, 1.15f); k.kucing.ngeong = .76f; p.tangan->main("elus", k.kucing.pos + V3(0, .3f, 0)); kata({ { "Aku", hitung++ % 2 ? "Dia ikut ke mana aku pergi. Tapi jaraknya selalu dua meter." : "Bulunya berdiri. Tapi dia nggak lari.", nullptr } }); return; }
		if (ya("tempe")) { suapi_kucing(*this); return; }
		k.kucing.desis = 2.6f; tandai("kucing"); s.di("kucing_desis", k.kucing.pos, .9f, 9); hitung++; if (hitung % 2) kata({ { "Aku", "Oren. Sini.", nullptr }, { "Aku", "Dia mendesis. Ke semua orang manja, ke aku nggak pernah.", nullptr } }); else kata({ { "Aku", "Mungkin dia lapar. Mang Ujang jual tempe.", nullptr } }); }, nullptr });
	titik.push_back({ "gerbang", d.titik["gerbang"] + V3(0, 1.2f, -.6f), 3.0f, "Gerbang kos", [this]() {
		if (tahap < 4) { s.di("gembok_gagal", d.titik["gerbang"] + V3(0, 1.2f, 0), .9f, 10); kata({ { "Aku", "Digembok. Penjaganya belum kelihatan.", nullptr } }); return; }
		tahap = 5; daftar->hilang(); tegang = 0; tujuan(); k.udin->tampil(true); V3 g = d.titik["gerbang"]; for (Warga &w : k.isi) if (w.ket == "udin") { w.pos = g + V3(1.3f, 0, -.35f); w.hadap = -1.0f; k.udin->akar->set_transform(letak(w.pos, w.hadap)); } k.udin->gerak("m_idle_breathe_01"); static V3 q; q = g + V3(1.3f, 1.55f, -.35f);
		kata({ { "Pak Udin", "Cepat. Sini.", nullptr }, { "Aku", "Pak! Orang-orang pada ke mana?", nullptr }, { "Pak Udin", "Masuk rumah. Tutup mulut. Tiap jam segini memang begitu.", nullptr }, { "Aku", "Itu tadi apa?", nullptr }, { "Pak Udin", "Yang ngabsen.", nullptr }, { "Pak Udin", "Kamar tiga belas, lantai tiga. Langsung naik.", nullptr }, { "Aku", "Bapak tahu dari mana aku mau ke sana?", nullptr }, { "Pak Udin", "Saya cuma disuruh ngunci pintunya dari luar.", nullptr }, { "Aku", "Disuruh siapa?", nullptr }, { "Pak Udin", "Disuruh kamu. Tiap malam.", [this]() { s.lapis("tegang", 0); s.putar("bum", .9f); s.putar("dengung_gelap", .8f); a.laju_hitam = .8f; a.mau_hitam = 1; nanti(2.6f, [this]() { tamat = true; if (selesai) selesai(); }); } } }, &q);
	}, nullptr, "macet" });
	// Hal janggal yang bisa dipotret.
	janggal = {
		{ "rekap", fk + V3(0, 0, .02f), 3.4f, .24f, "Rekap absen Naya", "Empat puluh baris HADIR, jam 23.17 semua. Kolom tanda tangannya dilakban.", "Empat puluh malam, nggak sekali pun bolong. Naya saja nggak serajin itu.", [this]() { return sudah.count("asep") > 0 && !k.kosong; } },
		{ "piring", d.titik["dua_piring"], 3.6f, .24f, "Meja pojok", "Dipesan tiap malam. Satu habis, satu utuh.", "Yang utuh sudah dingin. Kursinya masih hangat.", nullptr },
		{ "jam", d.titik["jam"], 6.5f, .12f, "Jam mati", "Berhenti di 23.17. Sama dengan jam absen.", "Jam HP-ku juga 23.17.", nullptr } };
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) janggal.push_back({ "selebaran", it->second, 2.6f, .2f, "Selebaran", "\"Mengenang 40 hari.\" Namanya disobek, fotonya cuma punggung.", "Yang nyobek pakai kuku.", nullptr }); }
}

std::string Cerita::tujuan_gang() {
	std::string t; if (tahap == 1) { t = "Cari tahu ke mana Naya"; if (!ya("motor_nyala")) t += "\n-  Bantu Zharif menyalakan motor"; if (!ya("asep")) t += "\n-  Mang Asep, tukang fotokopi"; else if (!punya("rekap")) t += "\n-  Potret rekap di meja fotokopi (Q)"; if (!ya("danis")) t += "\n-  Bu Danis di Warteg Danis"; if (!ya("dika")) t += "\n-  Anak pembawa balon merah di pasar"; }
	if (tahap == 2) t = "Temui Pak Udin, hansip di kaki Tanjakan"; if (tahap == 3) t = "Naik ke Tanjakan, temui Alifio"; if (tahap == 4) t = "Lari ke gerbang kos Naya di ujung pasar\nDia tidak melihat. Dia mendengar.";
	if (tahap >= 1 && tahap < 4) { std::string z; if (ya("piring_bawa") && !ya("piring_antar")) z += "\n-  Taruh piring di meja pojok warteg"; else if (ya("piring_antar") && !ya("piring_terima")) z += "\n-  Kembali ke Bu Danis"; if (ya("minta_garpit") && !ya("peluit")) z += rokok >= 2 ? "\n-  Garpit untuk Pak Udin" : "\n-  Garpit untuk Pak Udin (warung Bu Euis)"; if (ya("cermin_usap") && !ya("ikat_rambut")) z += ya("sisir") ? "\n-  Taruh sisir di rak cermin tukang cukur" : "\n-  Sisir di kaki kursi cukur"; if (!z.empty()) t += "\n\nTitipan" + z; } return t;
}
void Cerita::cek_tanya() { if (tahap == 1 && ya("asep") && ya("danis") && ya("dika") && ya("motor_nyala") && punya("rekap")) { tahap = 2; tujuan(); a.kabar("Petunjuk baru", "Pak Udin sudah lama menjaga gang ini."); s.putar("berhasil", .4f); titik_aman = p.pos(); } }

/** Membawa benda di tangan kanan sambil berjalan. Kosong meletakkannya. */
void Cerita::bawa(const std::string &benda, const std::string &g) { bawaan_ = benda; genggam_ = g; p.lupa_genggam(); if (benda.empty()) { p.tangan->pegang(KANAN, nullptr); p.tangan->lepas(KANAN); } else p.tangan->pegang(KANAN, benda); p.membawa = !benda.empty(); }

void Cerita::mulai_gang(int t) {
	for (auto &x : tokoh) x.second->tampil(false); bawa(""); meja->akar->set_visible(t <= 1); tripod->set_visible(t <= 3); vario->tampil(true); vario->taruh(MOTOR, ARAH_MOTOR); vario->standar = 1; vario->kontak = 0; vario->nyala = false; di_jendela->tampil(false); lampu_jendela->set_visible(false); piring_kedua->set_visible(ya("piring_antar"));
	if (t <= 1) {
		sudah.clear(); bukti.clear(); teman_awal(); saat_dijawab = nullptr; piring_kedua->set_visible(false);
		chat = { { "Naya: kelas pindah ke 13.02. jam 23.17", false, "malam 0" }, { "Naya: jangan titip ya. dipanggil satu-satu", false, "malam 0" }, { "Ario: titip gue wkwk", false, "malam 0" }, { "Zharif: titip juga, motor mogok", false, "malam 0" }, { "Fadhlan: aku demam. titip ya", false, "malam 0" }, { "Alifio: titip, ketiduran", false, "malam 0" }, { "titip dulu ya. lagi narik", true, "malam 0" }, { "eh aku dateng. ini di lift", true, "malam 0" }, { "Naya: tadi yang jawab ada enam", false, "malam 0" }, { "Naya: kalian cuma berlima", false, "malam 0" }, { "Naya, kamu di mana", true, "malam 1" } };
		cukur_ulang(*this); po_kaget = false; sk_ke = 0; sk_t = 0; pocong->hilang(); tahap = 0; pembuka(); return; }
	cukur_ulang(*this); static const V3 POS[] = { V3(), V3(), V3(30, 0, .5f), V3(43.6f, 0, 1.4f), V3(50, 0, -.4f) }; if (t >= 2) for (auto x : { "asep", "danis", "dika", "motor_nyala" }) sudah.insert(x); p.pindah(POS[std::min(t, 4)], t == 4 ? -PI / 2 : PI / 2); titik_aman = p.pos(); arah_aman = t == 4 ? -PI / 2 : PI / 2; a.hitam = 1; a.mau_hitam = 0; if (t == 3) siapkan_tanjakan(); if (t == 4) mulai_daftar(); if (t == 2) { P("zharif").taruh(MOTOR + V3(0, 0, -.95f), 0); vario->nyala = true; vario->kontak = 1; } tujuan();
}

/** Pembuka: meja warung, absen, enam piring. */
void Cerita::pembuka() {
	V3 mj = d.titik["meja_jono"]; float y0 = mj.y - .74f; p.pindah(V3(-39.4f, 0, 1.7f), PI / 2); titik_aman = p.pos(); arah_aman = PI / 2; p.fokus(KURSI, V3(-41.75f, 1.1f, 4.4f), 63, 50, .75f); p.terkunci = true; a.hitam = a.mau_hitam = 1; meja->absen->segarkan(); tandaku().hapus(); meja->absen->segarkan(); meja->kertas->set_visible(true); meja->t = -1; for (auto *n : meja->piring) n->set_visible(false);
	auto duduk = [&](const char *id, V3 q, float h) { Pelaku &x = P(id); q.y = y0; x.taruh(q, h, "m_sit_table_idle_neutral_01"); x.diam = "m_idle_breathe_01"; x.tatap = .9f; }; duduk("ario", V3(-42.07f, 0, 4.56f), 0); duduk("zharif", V3(-41.27f, 0, 4.56f), 0); duduk("alifio", V3(-41.2f, 0, 5.92f), PI);
	P("ario").o->gerak("m_sit_table_gestic_shrug_01"); s.putar("pena_tulis", .5f); nanti(1.2f, [this]() { s.putar("pena_tulis", .5f, .9f); });
	auto habis = [this]() { // sesudah tanda tangan: piring datang
		P("ario").o->gerak("m_sit_table_gestic_shrug_01"); V3 mj = d.titik["meja_jono"]; Pelaku &j = P("mas_jono"); if (Warga *w = k.cari("jual", "jono")) w->o->tampil(false); j.taruh(V3(-37.6f, mj.y - .74f, 6.3f), -PI / 2, "m_idle_breathe_01"); j.ikut_tanah = false; j.tatap = .5f; j.jalan({ V3(-39.2f, 0, 6.2f), V3(-40.35f, 0, 5.75f) }, 1.3f, [this]() { P("mas_jono").balik(V3(-41.6f, 0, 5.2f)); P("mas_jono").klip("m_work_table"); meja->t = 0; });
		kata({ { "Ario", "Rapi amat. Makin lama tanda tangan lu makin rapi, Fan.", nullptr }, { "Zharif", "Punya Fadhlan sudah?", nullptr }, { "Ario", "Udah gue titipin. Dia demam. Naya...", nullptr }, { "Alifio", "Naya nggak usah. Punya dia keisi sendiri.", [this]() { s.putar("pesan", .7f); a.kabar("SIAKAD", "Naya Larasati: HADIR, 23.17"); } }, { "Mas Jono", "Misi, panas. Enam piring, kayak biasa.", nullptr }, { "Alifio", "Kita berempat, Mas.", nullptr }, { "Mas Jono", "Oh.", nullptr }, { "Mas Jono", "Ya sudah. Telanjur enam.", [this]() { P("mas_jono").jalan({ V3(-39.2f, 0, 6.2f), V3(-36.5f, 0, 6.9f) }, 1.2f, [this]() { P("mas_jono").tampil(false); if (Warga *w = k.cari("jual", "jono")) w->o->tampil(true); }); } },
			{ "Aku", "Siapa yang terakhir ketemu Naya?", nullptr }, { "Ario", "Lu.", nullptr }, { "Zharif", "Kamu, kan?", nullptr }, { "Alifio", "Malam itu cuma kamu yang naik ke tiga belas, Fan.", nullptr }, { "Aku", "Aku ingat pintu lift terbuka. Habis itu nggak ada apa-apa.", nullptr }, { "Alifio", "Aku ke Tanjakan. Dari sana lantai tiga belas kelihatan. Tiap malam lampunya nyala sendiri.", nullptr }, { "Ario", "Gue balik. Jam segini gue nggak suka di luar.", nullptr }, { "Zharif", "Motorku ngambek lagi. Bantuin bentar, Fan.", [this]() { bubar(); } } });
	};
	nanti(1.6f, [this, habis]() { kata({ { "Ario", "Fan. Woi. Alfan.", nullptr }, { "Zharif", "Biarin. Dia belum tidur.", [this]() { a.laju_hitam = .5f; a.mau_hitam = 0; } }, { "Ario", "Absen Pak Hendra. Tanda tangan dulu sebelum kena kuah.", [this, habis]() { nanti(.6f, [this, habis]() { p.tangan->main("ambil", d.titik["meja_jono"] + V3(-.1f, 0, .1f)); tanda_tangan(meja->letak_, meja->absen->kotak(0), "Tahan klik kiri untuk menulis di baris ALFAN", &tandaku(), [this]() { meja->absen->segarkan(); }, [this, habis]() { tandaku().simpan("user://tanda.txt"); p.fokus(KURSI, V3(-41.75f, 1.1f, 4.4f), 63, 2.4f, .75f); p.terkunci = true; habis(); }); }); } } }); });
}
/** Semua bangkit; pemain berdiri di depan warung. */
void Cerita::bubar() {
	auto pulang = [this](const char *id, std::vector<V3> r, float l) { std::string n = id; Pelaku &x = P(id); x.pos.y = pijak(x.pos.x, x.pos.z); x.jalan(r, l, [this, n]() { P(n).tampil(false); }); };
	pulang("ario", { V3(-42.6f, 0, 3.6f), V3(-45, 0, 0), V3(-46.8f, 0, -3.4f) }, 1.5f); pulang("alifio", { V3(-40.5f, 0, 5.9f), V3(-39.6f, 0, 3.4f), V3(-34, 0, 1.6f), V3(-20, 0, 1.2f) }, 1.6f); Pelaku &z = P("zharif"); z.pos.y = pijak(z.pos.x, z.pos.z); z.jalan({ V3(-40.6f, 0, 3.7f), V3(-38.6f, 0, 2.0f), MOTOR + V3(0, 0, -.95f) }, 1.4f, [this]() { P("zharif").balik(MOTOR + V3(0, 0, 3)); });
	s.putar("kursi_geser", .6f); nanti(.5f, [this]() { p.lepas_fokus(); p.terkunci = false; tahap = 1; tujuan(); }); nanti(6, [this]() { a.kabar("Kendali", "WASD jalan, Shift lari, F senter, Tab HP, Q kamera"); });
}
void Cerita::bantu_motor() {
	Pelaku &z = P("zharif"); if (!z.ada) z.taruh(MOTOR + V3(0, 0, -.95f), 0); if (z.berjalan()) return; V3 q = z.muka(); auto coba = [this]() {
		vario->standar = 0; nyalakan_vario(*this, *vario, [this](int n) { static const char *K[] = { "Belum. Coba lagi, gasnya dikit.", "Gasnya kurang. Tarik pelan ke bawah.", "Kebanyakan. Businya basah nanti." }; a.subtitel("Zharif", K[n]); P("zharif").o->bicara(2); nanti(2.6f, [this]() { if (antre.empty()) a.sembunyi_subtitel(); }); },
			[this]() { vario->standar = 1; tandai("motor_nyala"); s.putar("berhasil", .3f); tujuan(); V3 q = P("zharif").muka(); kata({ { "Zharif", "Nah! Tanganmu enteng, Fan. Biasanya kamu nggak bisa naik motor.", nullptr }, { "Aku", "Aku kan kurir.", nullptr }, { "Zharif", "...Oh iya. Lupa.", nullptr }, { "Zharif", "Kalau nyari Naya, mulai dari Mang Asep. Rekap absennya dicetak di situ.", [this]() { cek_tanya(); } } }, &q); }); };
	kata({ { "Zharif", "Sini, kamu di jok. Aku pegangin.", nullptr }, { "Zharif", "Spionnya jangan disentuh. Retak, sudah kututup lakban.", coba } }, &q);
}

// --- Tanjakan. ---
void Cerita::siapkan_tanjakan() { tripod->set_visible(true); Pelaku &x = P("alifio"); V3 q = TRIPOD + V3(.55f, 0, .75f); q.y = pijak(q.x, q.z); x.taruh(q, -PI / 2, "m_idle_look_around_01"); x.tatap = .7f; vario->nyala = false; vario->kontak = 0; P("zharif").tampil(false); di_jendela->akar->set_transform(letak(JENDELA13, PI / 2 + .35f)); di_jendela->main("diam", .5f, 0); di_jendela->maju(.1f); }
/** Lensa panjang di tripod: cari lantai yang menyala, lalu tekan rana. */
void Cerita::teropong() {
	struct L { float yaw, pitch, fov = 30, kunci = 0, kabur = 1; bool jepret = false; float usai = 0; }; auto l = std::make_shared<L>(); V3 m(TRIPOD.x - .1f, tinggi(TRIPOD.x, TRIPOD.z) + 1.42f, TRIPOD.z), ar = JENDELA13 + V3(0, 1.4f, 0) - m; float y0 = std::atan2(ar.z, -ar.x), p0 = std::atan2(ar.y, std::hypot(ar.x, ar.z)); l->yaw = y0 + .07f; l->pitch = p0 - .06f; V3 q = P("alifio").muka();
	auto mulai_ = [=]() { di_jendela->tampil(true); lampu_jendela->set_visible(true); a.celah = 3; s.putar("klik", .5f); Tugas t; t.id = "lensa"; t.bergaris = false; t.petunjuk = "Cari lantai yang menyala"; t.maju = [=](Tugas &k, float dt) {
			a.celah = 3; l->fov = dekati(l->fov, l->kunci > .2f ? 2.1f : 4.6f, 1.6f, dt); float s_ = l->fov / 60; if (!l->jepret) { l->yaw -= k.geser.x * s_ * .8f; l->pitch -= k.geser.y * s_ * .8f; l->yaw = jepit(l->yaw, y0 - .13f, y0 + .13f); l->pitch = jepit(l->pitch, p0 - .13f, p0 + .09f); } float gy = std::sin(k.t * 1.1f) * .0006f, gp = std::sin(k.t * .83f) * .0005f; V3 f(-std::cos(l->yaw + gy) * std::cos(l->pitch + gp), std::sin(l->pitch + gp), std::sin(l->yaw + gy) * std::cos(l->pitch + gp)); p.fokus(m, m + f * 20, l->fov, 30, 0);
			float sl = std::hypot(l->yaw - y0, l->pitch - p0); bool kena = sl < .013f; l->kunci = kena ? l->kunci + dt : std::max(0.f, l->kunci - dt * 2); if (!l->jepret) k.petunjuk = kena ? "Klik kiri: potret" : "Cari lantai yang menyala"; di_jendela->maju(dt); if (l->kunci > 1.0f) di_jendela->toleh(p.kamera->get_global_position(), 1);
			if (kena && l->kunci > .5f && k.baru_tekan() && !l->jepret) { l->jepret = true; s.putar("kamera_rana", .9f); s.putar("jepret", .5f); a.putih = .35f; Ref<Image> g = ambil_gambar(); int w = g->get_width(), h = g->get_height(); g = g->get_region(Rect2i(int(w * .3f), int(h * .2f), int(w * .4f), int(h * .6f))); g->resize(400, 260, Image::INTERPOLATE_BILINEAR); bukti.push_back({ "lantai13", "Lantai 13", "Satu-satunya lantai yang menyala. Ada yang berdiri di jendelanya.", ImageTexture::create_from_image(g) }); nanti(.9f, [this]() { s.putar("kejut_kecil", .7f, .7f); }); }
			if (l->jepret && (l->usai += dt) > 1.0f && l->usai - dt <= 1.0f) { di_jendela->tampil(false); lampu_jendela->set_param(Light3D::PARAM_ENERGY, .4f); } if (l->usai > 2.4f) { lampu_jendela->set_param(Light3D::PARAM_ENERGY, 3); lampu_jendela->set_visible(false); k.n = 1; } };
		t.bot = [=](Tugas &k, float dt) { float s_ = std::max(.02f, l->fov / 60) * .8f; k.geser = V2((l->yaw - y0) / s_, (l->pitch - p0) / s_) * std::min(1.f, dt * 4); k.tekan = l->kunci > .8f && int(k.t * 4) % 2; };
		t.selesai = [this]() { a.celah = 0; tandai("lantai13"); p.pindah(TRIPOD + V3(-.8f, 0, 1.0f), PI / 2); V3 q = P("alifio").muka(); kata({ { "Alifio", "Dapat? Lihat apa?", nullptr }, { "Aku", "Ada orang di jendela. Terus nggak ada.", nullptr }, { "Alifio", "Tiap malam begitu. Dari tadi dia ngadep ke warung Mas Jono.", nullptr }, { "Alifio", "Waktu kamu jalan ke sini, dia ikut noleh.", [this]() { tahap = 4; padam_jalan = true; a.tujuan(""); teks_tujuan = "-"; nanti(1.0f, [this]() { chat_masuk("Naya: kamu masih hadir ya?"); }); nanti(3.6f, [this]() { kata({ { "Aku", "Naya?", nullptr }, { "Alifio", "Fan. Lampunya.", [this]() { Pelaku &x = P("alifio"); x.jalan({ V3(57, 0, .4f), V3(59.6f, 0, 1.6f) }, 3.4f, [this]() { P("alifio").tampil(false); }); } } }); hening(4); }); nanti(8.2f, [this]() { padam(); }); } } }, &q); };
		beri_tugas(std::move(t)); };
	if (ya("lensa_kenal")) { mulai_(); return; } tandai("lensa_kenal"); kata({ { "Alifio", "Pas banget. Lihat deh, biar bukan aku doang yang gila.", nullptr }, { "Alifio", "Dua ratus lima puluh mili. Cari yang merah.", mulai_ } }, &q);
}

// --- Listrik padam. ---
void Cerita::mulai_daftar() {
	daftar->nama = { "Ario", "Zharif", "Fadhlan", "Alifio", "Naya", "Alfan" }; V3 asal(6, 0, .5f); if ((asal - p.pos()).length() < 20) for (const V3 &q : RUTE_DAFTAR) if ((q - p.pos()).length() > (asal - p.pos()).length()) asal = q; daftar->muncul(asal, RUTE_DAFTAR); daftar->belas = jepit((ditangkap_sini - 1) * .15f, 0, .45f); daftar->tangkap = [this]() { tangkap(); }; daftar->saat_memanggil = [this](const std::string &n) { a.gema("\"" + n + "...?\"", 2.8f); if (!ya("kenal_panggil")) { tandai("kenal_panggil"); nanti(1.0f, [this]() { a.kabar("Dia memanggil", "Diam di tempat. Spasi menahan napas."); }); } };
}
void Cerita::padam() {
	s.putar("dengung_gelap", .9f); gelap_x = -300; ukur = .001f; titik_aman = V3(50, 0, -.4f); arah_aman = -PI / 2;
	nanti(6.4f, [this]() { k.lenyap(true); tripod->set_visible(true); p.guncang = 1; s.putar("padam", 1); s.putar("guntur", .7f); hujan = 1; }); nanti(8.6f, [this]() { kata({ { "Aku", "...Alifio?", nullptr }, { "Aku", "Tadi ramai. Piringnya masih mengepul semua.", nullptr } }); });
	nanti(13, [this]() { mulai_daftar(); daftar->panggil("Ario"); }); nanti(17, [this]() { kata({ { "Aku", "Ada yang manggil nama anak-anak. Dari pasar.", nullptr }, { "Aku", "Kata Dika jangan dijawab.", [this]() { tujuan(); a.kabar("Jangan bersuara", "Lari terdengar jauh. Ctrl berjalan pelan."); } } }); });
}
void Cerita::tangkap() { tertangkap++; ditangkap_sini++; V3 ar = sergap(daftar->pos - p.pos(), "daftar_terkam"); daftar->terkam(p.mata(), ar); nanti(1.2f, [this]() { daftar->hilang(); padam_muka(); }); titip_nyawa([this]() { p.pindah(titik_aman, arah_aman); p.terkunci = false; p.lepas_paksa(); a.laju_hitam = .8f; a.mau_hitam = 0; mulai_daftar(); a.sembunyi_subtitel(); antre.clear(); }); }
void Cerita::gerak_daftar(float dt) {
	bool aman = p.terkunci || a.hitam > .6f || sibuk(); daftar->maju(dt, p, aman);
	// Kemajuan di gang yang gelap disimpan selagi ia jauh, supaya tertangkap tidak berarti mengulang semuanya.
	if (tahap == 4 && !aman && daftar->laku == Daftar::Laku::KELILING && daftar->jarak > 17 && std::abs(p.pos().z) < 3.2f && titik_aman.x - p.pos().x > 13) { titik_aman = p.pos(); arah_aman = PI / 2; ditangkap_sini = std::min(ditangkap_sini, 2); } bool ada = daftar->ada(); float t = !ada ? 0 : daftar->laku == Daftar::Laku::KEJAR ? 1 : jepit(1.15f - daftar->jarak / 24) * .8f; tegang = dekati(tegang, t, 1.5f, dt); if (ada && daftar->jarak < 14) takut = std::max(takut, jepit(1 - daftar->jarak / 14) * .8f);
	if (ada && ya("kucing_makan") && daftar->jarak < 24) { k.kucing.waspada = .5f; k.kucing.bahaya = daftar->pos; } if (ada && ya("kucing_makan") && daftar->jarak < 24 && (geram -= dt) < 0) { geram = 6; s.di("kucing_geram", k.kucing.pos, 1, 26); }
}
/** Seberapa jauh langkah terdengar oleh yang mendengarkan. */
void Cerita::bunyi_kaki(float keras) { if (!daftar->ada()) return; float r = p.mengendap ? 1.2f : keras > .75f ? 15 : 6.5f; if (hujan > .5f) r *= .8f; daftar->dengar(p.pos(), r); }
void Cerita::maju_gang(float dt) {
	cukur_maju(*this, dt);
	if (meja->t >= 0 && meja->t < 9) { meja->t += dt; for (int i = 0; i < 6; i++) { float w = (meja->t - .3f - i * .42f) / .38f; Node3D *n = meja->piring[i]; if (w <= 0) continue; if (!n->is_visible()) { n->set_visible(true); meja->kertas->set_visible(i < 2 ? meja->kertas->is_visible() : false); } V3 dr = P("mas_jono").pos + V3(-.45f, 1.15f, -.1f), ke = meja->tuju[i]; float u = jepit(w); u = u * u * (3 - 2 * u); n->set_position(dr.lerp(ke, u) + V3(0, std::sin(u * PI) * .06f, 0)); if (w >= 1 && w - dt / .38f < 1) s.di("piring_taruh", ke, .7f, 7, .95f + i * .03f); } }
	vario->maju(dt); if (vario->nyala) s.sumber_tetap("vario_idle", vario->pos + V3(0, .5f, 0), .55f, 14); else s.sumber_tetap("vario_idle", vario->pos, 0, 14); if (di_jendela->akar->is_visible() && !tugas) di_jendela->maju(dt);
	if (p.membawa && !p.beraksi && !tugas) { Sikap q; q.p = V3(.17f, -.3f, -.42f); q.jari = V3(-.25f, .1f, -1); q.telapak = V3(0, 1, 0); q.g = genggam_; p.tangan->sikap(KANAN, q, 8); }
}
