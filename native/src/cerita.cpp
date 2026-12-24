#include "cerita.h"
#include "bab2.h"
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

namespace {
struct Jual { const char *ket, *label, *nama, *tanya, *jawab; int harga; const char *barang; };
// Penjual melayani dan menatap balik. Yang mereka ingat tentang pembelinya tidak cocok dengan yang kita kira.
const std::vector<Jual> JUAL = {
	{ "sate", "Beli sate  (15.000)", "Cak Rohman", "Cak, sepuluh tusuk.", "Sepuluh lagi? Yang kemarin saja nggak dimakan.", 15000, "Sate ayam" },
	{ "bakso", "Beli bakso  (12.000)", "Pak Kumis", "Mang, bakso satu. Nggak pakai mi.", "Loh. Biasanya minta minya dibanyakin.", 12000, "Bakso" },
	{ "martabak", "Beli martabak  (10.000)", "Mang Oji", "Mang, cokelat kacang, sepotong saja.", "Kacang? Katanya alergi.", 10000, "Martabak" },
	{ "goreng", "Beli gorengan  (5.000)", "Mang Ujang", "Tempenya lima ribu, Mang.", "Ini. Ya ampun, tangannya dingin amat.", 5000, "Tempe goreng" },
	{ "es", "Beli cendol  (6.000)", "Teh Eli", "Teh, masih ada?", "Masih. Tapi suaranya serak begitu. Yang hangat sajalah.", 6000, "Cendol" },
	{ "jagung", "Beli jagung bakar  (8.000)", "Kang Dadan", "Pedas manis satu, Kang.", "Siap. Jangan ngelamun di situ. Kemarin hampir keserempet motor.", 8000, "Jagung bakar" },
	{ "bunga", "Lihat bunga", "Teh Rina", "Melatinya buat siapa, Teh?", "Lho. Kan kamu yang pesan. Tiap malam.", 0, "" },
	{ "buah", "Beli jeruk  (5.000)", "Haji Mamat", "Jeruknya manis, Pak Haji?", "Manis. Bawa pulang. Pulang ya, jangan naik ke atas.", 5000, "Jeruk" },
	{ "baju", "Lihat jaket", "Penjaga lapak", "Hoodie kayak yang saya pakai masih ada?", "Habis. Itu juga kebesaran di kamu, sudah kubilang dari dulu.", 0, "" },
	{ "warkop", "Pesan kopi  (4.000)", "Mang Jajang", "Mang, kopi hitam.", "Tumben. Biasanya teh manis, terus nangis di pojok.", 4000, "Kopi hitam" },
	{ "makan", "Pesan mi ayam  (13.000)", "Bang Jago", "Bang, satu, pangsitnya banyakin.", "Satu apa dua? Kemarin ngotot dua.", 13000, "Mi ayam" },
	{ "kelontong", "Tanya warung", "Bu Euis", "Bu, lihat perempuan sendirian lewat sini?", "Jangan bercanda malam-malam, atuh.", 0, "" },
	{ "konter", "Tanya pulsa", "Acep", "Cep, nomornya Naya masih aktif, kan?", "Aktif. Barusan masuk pulsanya. Kamu yang isi, kan?", 0, "" },
	{ "laundry", "Tanya laundry", "Teh Wulan", "Teh, cucian saya sudah?", "Sudah dari kemarin. Noda merahnya nggak mau hilang.", 0, "" },
	{ "apotek", "Tanya apotek", "Apoteker", "Mbak, ada obat buat susah tidur?", "Kamu bukan susah tidur. Kamu jalan sambil merem. Banyak yang lihat.", 0, "" },
	{ "cukur", "Tanya potong rambut", "Kang Asgar", "Kang, masih bisa?", "Bisa. Buka dulu kupluknya.", 0, "" },
	{ "balon", "Lihat balon", "Tukang balon", "Balonnya berapa, Pak?", "Habis diborong anak kecil itu. Katanya buat dua orang.", 0, "" },
	{ "tanjakan", "Pesan geprek  (14.000)", "Teh Neng", "Teh, geprek level dua.", "Yakin? Kemarin level satu saja nangis.", 14000, "Ayam geprek" },
};
const std::vector<V3> RUTE_SOSOK = { V3(6, 0, .5f), V3(20, 0, .8f), V3(34, 0, .4f), V3(24, 0, -1.2f), V3(10, 0, -2), V3(-1.4f, 0, -5), V3(-1.4f, 0, -13), V3(-.4f, 0, -18.4f), V3(5, 0, -19.4f), V3(11, 0, -18.4f), V3(12.2f, 0, -12), V3(12.6f, 0, -5) };
} // namespace

Cerita::Cerita(Node3D *n, Dunia &dd, Kota &kk, Pemain &pp, Antarmuka &aa, Suara &ss) : akar(n), d(dd), k(kk), p(pp), a(aa), s(ss) {
	gadis = new Arwah(n, Rupa::GADIS); pocong = new Arwah(n, Rupa::POCONG); lampu_muka = memnew(OmniLight3D); lampu_muka->set_color(Color(1, .98f, .95f)); lampu_muka->set_param(Light3D::PARAM_RANGE, 2.4f); lampu_muka->set_param(Light3D::PARAM_ENERGY, .5f); lampu_muka->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); lampu_muka->set_visible(false); n->add_child(lampu_muka); sosok.o = gadis; sosok.rute = RUTE_SOSOK;
	SpotLight3D *l = memnew(SpotLight3D); l->set_color(Color(.93f, .97f, 1)); l->set_param(Light3D::PARAM_RANGE, 26); l->set_param(Light3D::PARAM_SPOT_ANGLE, 24); l->set_param(Light3D::PARAM_ENERGY, 15); l->set_param(Light3D::PARAM_ATTENUATION, .7f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1.8f); l->set_shadow(true); n->add_child(l); sosok.l = l; l->set_visible(false);
	OmniLight3D *o = memnew(OmniLight3D); o->set_color(Color(.9f, .95f, 1)); o->set_param(Light3D::PARAM_RANGE, 5); o->set_param(Light3D::PARAM_ENERGY, 1.1f); o->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1); n->add_child(o); sosok.omni = o; o->set_visible(false);
	sosok.cahaya = memnew(Node3D); n->add_child(sosok.cahaya); { Kit kit(sosok.cahaya); kit.bola("bintang", Color(1, 1, 1, 1), V3(), V3(.05f, .05f, .05f), 12); kit.jadi(false); } sosok.cahaya->set_visible(false);
	susun(); b2 = new Bab2(*this, n);
}
Cerita::~Cerita() { delete b2; delete gadis; delete pocong; }

void Cerita::susun() {
	auto T = [&](const std::string &id, V3 pos, float r, const std::string &label, std::vector<std::string> pikir) {
		titik.push_back({ id, pos, r, label, [this, pikir, id]() { sudah.insert(id); std::vector<Ucap> u; for (auto &x : pikir) u.push_back({ "Raka", x, nullptr }); kata(u); }, nullptr });
	};
	for (const Tempat &t : d.tempat) if (t.jenis == "jual") for (const Jual &j : JUAL) if (t.ket == j.ket) {
		V3 f(std::sin(t.hadap), 0, std::cos(t.hadap)); V3 pos = t.pos + f * .5f + V3(0, 1.3f, 0); std::string id = std::string("jual_") + j.ket + std::to_string(titik.size());
		titik.push_back({ id, pos, 3.0f, j.label, [this, j, id, pos]() { bool lagi = sudah.count(id); sudah.insert(id); V3 q = pos; Warga *w = k.cari("jual", j.ket); if (w) w->bicara = 6; if (j.harga > uang) { kata({ { "Raka", "Uangku nggak cukup.", nullptr } }); return; } if (lagi && j.harga) { kata({ { "Raka", "Satu lagi.", [this, j]() { bayar_makan(j.harga, j.barang); } } }, &q); return; } kata({ { "Raka", j.tanya, nullptr }, { j.nama, j.jawab, [this, j]() { if (j.harga) bayar_makan(j.harga, j.barang); } } }, &q); }, [this]() { return !k.kosong; } });
	}
	// Tiga orang yang membawa cerita.
	V3 fk = d.titik["fotokopi"]; titik.push_back({ "mang_asep", fk + V3(0, .3f, 0), 3.0f, "Tanya Mang Asep", [this, fk]() {
		V3 q = fk + V3(0, .5f, -.6f); if (Warga *w = k.cari("jual", "fotokopi")) { w->o->gerak("m_gestic_talk_neutral_01"); w->bicara = 16; }
		if (sudah.count("asep")) { kata({ { "Mang Asep", "Rekapnya di meja. Lihat sendiri saja, ya.", nullptr } }, &q); return; }
		kata({ { "Raka", "Mang, lihat Naya? Yang pakai kupluk hitam.", nullptr }, { "Mang Asep", "...Naya?", nullptr }, { "Mang Asep", "Kamu nanya itu terus. Tiap malam.", nullptr }, { "Raka", "Saya baru kali ini ke sini.", nullptr }, { "Mang Asep", "Ya sudah. Iya.", nullptr }, { "Mang Asep", "Rekap absennya di meja. Tanda tangannya kamu bandingkan sendiri.", [this]() { sudah.insert("asep"); sk_t = 6; a.kabar("Bukti di dekat sini", "Tekan Q, bidik rekap di meja, lalu klik."); tujuan(); cek_tanya(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	V3 bd = d.titik["bu_danis"]; titik.push_back({ "bu_danis", bd + V3(-1.1f, 1.3f, 1.0f), 3.2f, "Tanya Bu Danis", [this, bd]() {
		V3 q = bd + V3(0, 1.5f, 0); if (Warga *w = k.cari("jual", "warteg")) { w->o->gerak("f_gestic_talk_neutral_01"); w->bicara = 18; }
		if (sudah.count("danis")) { kata({ { "Bu Danis", "Yang satu piring itu jangan disentuh. Nanti dia marah.", nullptr } }, &q); return; }
		kata({ { "Raka", "Bu, Naya pernah ke sini?", nullptr }, { "Bu Danis", "Duduk dulu. Pucat begitu.", nullptr }, { "Bu Danis", "Dua piring, seperti biasa?", nullptr }, { "Raka", "Seperti biasa? Dia makan sama siapa, Bu?", nullptr }, { "Bu Danis", "Sendirian.", nullptr }, { "Bu Danis", "Tapi ngobrolnya berdua.", [this]() { sudah.insert("danis"); a.kabar("Bukti di dekat sini", "Dua piring di meja pojok. Q untuk memotret."); tujuan(); cek_tanya(); hening(2.6f); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "dika", k.dika->akar->get_position() + V3(0, 1.05f, 0), 2.6f, "Bicara dengan anak itu", [this]() {
		V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); if (sudah.count("dika")) { kata({ { "Dika", "Sst. Yang satu lagi tidur.", nullptr } }, &q); return; }
		kata({ { "Dika", "Kakak dua, ya?", nullptr }, { "Raka", "Dua apanya, Dek?", nullptr }, { "Dika", "Yang satu nangis.", nullptr }, { "Dika", "Kalau dipanggil jangan dijawab, ya, Kak. Nanti ketahuan.", [this]() {
			tanya({ "Siapa yang nangis?", "Kamu sendirian, Dek?" }, { [this]() { V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); kata({ { "Dika", "Nggak boleh bilang.", nullptr }, { "Dika", "Dia lagi dengerin.", [this]() { sudah.insert("dika"); tujuan(); cek_tanya(); hening(3); } } }, &q); }, [this]() { V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); kata({ { "Dika", "Enggak. Sama Kak Seruni.", nullptr }, { "Raka", "Seruni siapa?", nullptr }, { "Dika", "Yang rambutnya panjang. Di belakang Kakak.", [this]() { sudah.insert("dika"); tujuan(); cek_tanya(); hening(3); sk_t = .2f; } } }, &q); } }); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "udin", k.udin->akar->get_position() + V3(0, 1.55f, 0), 2.8f, "Bicara dengan Pak Udin", [this]() {
		V3 q = k.udin->akar->get_position() + V3(0, 1.6f, 0); if (tahap < 2) { kata({ { "Pak Udin", "Malam. Masih kuat jalan?", nullptr }, { "Pak Udin", "Muter dulu di bawah. Nanti ke sini.", nullptr } }, &q); return; }
		if (tahap > 2) { kata({ { "Pak Udin", "Naik. Lihat sendiri. Saya tunggu di gerbang.", nullptr } }, &q); return; }
		kata({ { "Raka", "Bapak lihat Naya?", nullptr }, { "Pak Udin", "Lihat.", nullptr }, { "Raka", "Di mana?", nullptr }, { "Pak Udin", "Tiap malam dia berdiri di Tanjakan. Ngelihatin gedung itu.", nullptr }, { "Raka", "TULT?", nullptr }, { "Pak Udin", "Lantai tiga belas. Tempat temannya jatuh.", nullptr }, { "Pak Udin", "Kalau lampu gang padam, lari ke gerbang kos. Yang bawa cahaya putih itu bukan orang.", [this]() { tahap = 3; titik_aman = p.pos(); tujuan(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	// Garpit di warung Bu Euis.
	for (const Tempat &t : d.tempat) if (t.jenis == "jual" && t.ket == "kelontong" && t.pos.z < 0) { V3 pos = t.pos + V3(-1.5f, 1.15f, .62f); titik.push_back({ "garpit", pos, 2.6f, "Beli Garpit", [this]() { beli(false); }, [this]() { return !k.kosong; } }); Kit kit(akar); kit.di = letak(t.pos + V3(-1.5f, 1.0f, .62f)); for (int i = 0; i < 6; i++) bungkus_garpit(kit, V3(-.2f + i * .08f, 0, 0), 0); kit.kotak("kertas", W(0xf0e4b8, .1f), -.27f, .27f, .1f, .24f, -.05f, -.04f, 0); kit.tulis("GARPIT  25.000", V3(0, .17f, -.035f), .5f, .1f, W(0x8a1c14), "tebal"); kit.jadi(false); }
	// Selebaran, benda, dan sudut-sudut gang.
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) T("selebaran" + std::to_string(i), it->second, 1.7f, "Baca selebaran", { "\"Mengenang 40 hari.\" Namanya disobek.", "Naya cuma hilang. Kenapa sudah didoakan?" }); }
	T("jam", d.titik["jam"] + V3(0, 0, 1.2f), 3.2f, "Lihat jam", { "23.17.", "Jarum detiknya diam. Pasti baterainya." }); T("piring", d.titik["dua_piring"], 1.9f, "Lihat meja pojok", { "Dua piring. Yang satu bersih, yang satu penuh.", "Orek, telur balado, sambal dipisah. Itu kesukaanku." });
	T("gapura", V3(-50.6f, 1.5f, 0), 2.2f, "Lihat keluar gang", { "Ke kampus cuma sepuluh menit dari sini.", "Kakiku berhenti sendiri di sini. Nggak mau maju." }); T("kos", V3(-47, 1.3f, -4.3f), 2.2f, "Pintu kos", { "Kosku. Gemboknya diganti.", "Kunciku nggak masuk." });
	T("motor", V3(-34.7f, .9f, -3.7f), 1.9f, "Lihat motor", { "Motorku. Joknya berdebu tebal.", "Di sakuku cuma ada gantungan kunci kucing. Ini bukan punyaku." }); T("tv", V3(-15.2f, 1.9f, -7), 3.2f, "Dengar berita", { "Berita malam. \"...lift gedung kampus... pemadaman listrik...\"", "\"...satu mahasiswa jatuh. Satu lagi selamat, tapi menolak bicara.\"" }); T("cermin", V3(26.3f, 1.4f, -6.6f), 3.0f, "Lihat cermin", { "Kacanya berembun. Kuusap.", "Tanganku keburu gemetar. Kenapa aku takut lihat cermin?" });
	T("mobil", V3(-47, 1, 1.4f), 2.6f, "Mobil berselubung", { "Mobil ini nggak pernah pindah. Penutupnya sudah lumutan." }); T("pohon", V3(5, .9f, -13.0f), 2.4f, "Duduk di bawah pohon", { "Naya suka nunggu di sini. Katanya biar gampang dicari.", "Ada goresan kuku di batangnya. Masih baru." }); T("lentera", V3(5, 1.3f, -8.4f), 2.4f, "Lihat lentera", { "Lentera kecil di tengah kembang. Apinya condong ke arahku." });
	T("gang_barat", V3(-32.8f, 1.2f, 11.5f), 2.4f, "Lihat ke dalam gang", { "Bau tanah basah. Dan kapur barus." }); T("gang_timur", V3(-1.8f, 1.2f, 11), 2.4f, "Dengar", { "Ada bunyi melompat. Berhenti tiap aku lihat." }); T("jemuran", V3(-1.8f, 1.8f, 8), 1.8f, "Lihat jemuran", { "Sudah kering, tapi nggak ada yang angkat." });
	T("meteran", V3(16.4f, 1.1f, -23.6f), 2.0f, "Gardu listrik", { "Dengungnya keras. Panas.", "Kalau yang ini mati, satu gang gelap." }); T("kos_naya", V3(8.5f, 1.7f, -27.0f), 2.2f, "Baca papan", { "\"Kos Putri Seruni. Tamu dilarang menginap.\"", "Kamar Naya di lantai tiga. Tirainya merah. Ada yang berdiri di baliknya." }); T("tong", V3(10.8f, .8f, -26.8f), 1.9f, "Buka tong sampah", { "Buku catatan basah. Halamannya penuh satu kata.", "\"Hadir.\"" });
	T("pagar", V3(61, 1.2f + tinggi(61, 9), -1.4f), 2.6f, "Duduk di bangku", { "Dari sini seluruh gang kelihatan. Ramai, tapi rasanya jauh." }); T("balon_lepas", V3(10.6f, 2.0f, -6.2f), 2.0f, "Sentuh balon", { "Ada tulisan spidol kecil. \"Buat yang satu lagi.\"" }); T("menu", V3(-11.8f, 1.9f, -10.6f), 2.6f, "Baca menu", { "Harga lama. Nasi sama lauk dua belas ribu.", "Naya selalu pesan dua porsi. Yang satu buat aku." });
	T("beton", V3(23, 1.4f, 4.4f), 2.0f, "Coretan di pintu", { "Tulisan spidol: \"lift lt. 13 jangan dipakai\".", "Tanggalnya empat puluh hari lalu." });
	titik.push_back({ "kucing", V3(), 2.9f, "Panggil kucing", [this]() { sudah.insert("kucing"); s.di("meong", k.kucing.pos, 1, 8, .62f); hitung++; if (hitung % 2) kata({ { "Raka", "Oren. Sini.", nullptr }, { "Raka", "Dia mendesis. Biasanya dia paling nempel sama Naya.", nullptr } }); else kata({ { "Raka", "Matanya bukan ke aku. Ke belakangku.", nullptr } }); }, nullptr });
	titik.push_back({ "gerbang", d.titik["gerbang"] + V3(0, 1.2f, -.6f), 3.0f, "Gerbang kos", [this]() {
		if (tahap < 4) { kata({ { "Raka", "Digembok. Penjaganya belum kelihatan.", nullptr } }); return; }
		tahap = 5; sosok.ada = false; gadis->hilang(); sosok.l->set_visible(false); sosok.omni->set_visible(false); sosok.cahaya->set_visible(false); tegang = 0; tujuan(); k.udin->tampil(true); V3 g = d.titik["gerbang"]; for (Warga &w : k.isi) if (w.ket == "udin") { w.pos = g + V3(1.3f, 0, -.35f); w.hadap = -1.0f; k.udin->akar->set_transform(letak(w.pos, w.hadap)); } k.udin->gerak("m_idle_breathe_01"); static V3 q; q = g + V3(1.3f, 1.55f, -.35f);
		kata({ { "Pak Udin", "Cepat. Sini.", nullptr }, { "Raka", "Pak! Orang-orang pada ke mana?", nullptr }, { "Pak Udin", "Masuk rumah. Kunci pintu. Tiap jam segini memang begitu.", nullptr }, { "Pak Udin", "Kamar tiga belas, lantai tiga. Langsung naik.", nullptr }, { "Raka", "Bapak tahu dari mana saya mau ke sana?", nullptr }, { "Pak Udin", "Saya cuma disuruh ngunci pintunya dari luar.", nullptr }, { "Raka", "Disuruh siapa?", nullptr }, { "Pak Udin", "Disuruh kamu.", [this]() { s.lapis("tegang", 0); s.putar("bum", .9f); s.putar("dengung_gelap", .8f); a.laju_hitam = .8f; a.mau_hitam = 1; nanti(2.6f, [this]() { tamat = true; if (selesai) selesai(); }); } } }, &q);
	}, nullptr });
	// Hal janggal yang bisa dipotret.
	janggal = {
		{ "rekap", fk + V3(0, 0, .02f), 3.4f, .24f, "Rekap absen Naya", "Empat puluh baris HADIR, jam 23.17 semua.", "Empat puluh tanda tangan. Makin ke bawah makin rapi. Kayak orang belajar.", [this]() { return sudah.count("asep") > 0 && !k.kosong; } },
		{ "piring", d.titik["dua_piring"], 3.6f, .24f, "Dua piring", "Dipesan tiap malam oleh satu orang.", "Masih mengepul. Baru ditaruh.", nullptr },
		{ "jam", d.titik["jam"], 6.5f, .12f, "Jam mati", "Berhenti di 23.17. Sama dengan jam absen.", "Jam HP-ku juga 23.17.", nullptr },
		{ "lantai13", V3(-181, 57, -4), 400, .13f, "Lantai 13", "Satu-satunya lantai yang menyala merah.", "Semua lantai gelap. Kecuali tiga belas.", [this]() { return p.pos().x > 45 && tahap >= 3; } } };
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) janggal.push_back({ "selebaran", it->second, 2.6f, .2f, "Selebaran", "\"Mengenang 40 hari.\" Namanya disobek.", "Yang nyobek pakai kuku.", nullptr }); }
}

void Cerita::tujuan() {
	if (tahap >= 10) { b2->tujuan(); return; }
	std::string t;
	if (tahap == 1) { t = "Tanya warga soal Naya"; if (!sudah.count("asep")) t += "\n-  Mang Asep, tukang fotokopi"; else if (!punya("rekap")) t += "\n-  Potret rekap di meja fotokopi (Q)"; if (!sudah.count("danis")) t += "\n-  Bu Danis di Warteg Danis"; if (!sudah.count("dika")) t += "\n-  Anak pembawa balon merah di pasar"; }
	if (tahap == 2) t = "Temui Pak Udin, hansip di kaki Tanjakan"; if (tahap == 3) t = "Naik ke Tanjakan, potret lantai 13 TULT (Q)"; if (tahap == 4) t = "Lari ke gerbang kos Naya di ujung pasar\nJangan kena cahaya putih";
	if (t != teks_tujuan) { teks_tujuan = t; a.tujuan(t); }
}
void Cerita::cek_tanya() { if (tahap == 1 && sudah.count("asep") && sudah.count("danis") && sudah.count("dika") && punya("rekap")) { tahap = 2; tujuan(); a.kabar("Petunjuk baru", "Pak Udin sudah lama menjaga gang ini."); s.putar("berhasil", .4f); titik_aman = p.pos(); } }

void Cerita::mulai(int t) {
	dok = false; sesudah_dok = nullptr; a.dokumen(0); kode.clear(); a.kode(""); a.celah = a.rusak = 0; p.lepas_paksa(); p.sembunyi = p.merokok = p.gemetar = p.kebal_lelah = false; p.sempit = di_kos = t >= 10 && t < 16; bara = kilat = tenang = 0; takut = 0; b2->bersih(); if (t <= 1) { rokok = 0; uang = 40000; sandal = 0; }
	antre.clear(); opsi.clear(); jadwal.clear(); a.menu("", "", {}, 0); a.kartu("", "", ""); a.sembunyi_subtitel(); p.lepas_tatap(); p.terkunci = false; p.set_senter(false); set_hp(false); set_buku(false); teks_tujuan = "-"; tamat = false; tahap = t; hujan = t >= 4 ? 1 : 0; padam_jalan = false; gelap_x = t >= 4 ? 200 : -9999; k.lenyap(t >= 4); k.beku = 0; sosok.ada = false; gadis->hilang(); pocong->hilang(); padam_muka(); tegang = 0; a.laju_hitam = .55f; a.putih = 0;
	if (t <= 1) { sudah.clear(); bukti.clear(); chat = { { "kelas pindah ke 13.02", false, "malam 0" }, { "titip absen ya kalau aku telat", true, "malam 0" }, { "aman. janji.", false, "malam 0" }, { "kamu di mana", true, "malam 0" }, { "jawab dong", true, "malam 0" } }; po_kaget = false; sk_ke = 0; sk_t = 0; pocong->hilang(); tahap = 0; p.pindah(V3(-49, 0, .6f), PI / 2); titik_aman = p.pos(); arah_aman = PI / 2; a.hitam = a.mau_hitam = 1;
		p.terkunci = true; nanti(.8f, [this]() { kata({ { "Raka", "Naya hilang empat puluh malam lalu.", nullptr }, { "Raka", "Tapi tiap malam, jam 23.17, absennya keisi.", nullptr }, { "Raka", "Hadir.", [this]() { a.mau_hitam = 0; s.putar("pesan", .7f); a.kabar("SIAKAD", "Naya Larasati: HADIR, 23.17"); } }, { "Raka", "Ada yang ngisi absen dia. Dari gang ini.", nullptr }, { "Raka", "Malam ini aku cari orangnya.", [this]() { p.terkunci = false; tahap = 1; tujuan(); nanti(5, [this]() { a.kabar("Kendali", "WASD jalan, Shift lari, F senter, Tab HP"); }); } } }); });
	} else if (t >= 10) { ukur = 0; b2->mulai(t);
	} else { static const V3 POS[] = { V3(), V3(), V3(30, 0, .5f), V3(43.6f, 0, 1.4f), V3(50, 0, -.4f) }; if (t >= 2) for (auto x : { "asep", "danis", "dika" }) sudah.insert(x); p.pindah(POS[std::min(t, 4)], t == 4 ? -PI / 2 : PI / 2); titik_aman = p.pos(); arah_aman = t == 4 ? -PI / 2 : PI / 2; a.hitam = 1; a.mau_hitam = 0; if (t == 4) { sosok.ada = true; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; } tujuan(); }
}

void Cerita::kata(std::vector<Ucap> u, V3 *arah) {
	for (auto &x : u) antre.push_back(x); manual = arah != nullptr; if (arah) { p.tatap(*arah); p.terkunci = true; menatap = true; } sisa = 0; umur = 0; if (!antre.empty()) { ucapkan(antre.front()); }
}
/** Subtitel dan, bila berkasnya ada, suaranya. Subtitel bertahan selama suaranya. */
void Cerita::ucapkan(const Ucap &x) { a.subtitel(x.siapa, x.teks); float l = s.dialog(x.siapa, x.teks); sisa = std::max(l > 0 ? l + .35f : 0.f, l > 0 ? 1.2f : 1.5f + x.teks.size() * .058f); }
void Cerita::hening(float t) { if (k.kosong) return; k.beku = t; s.hentikan_ruang(); s.putar("dengung_gelap", .5f, .8f); nanti(t, [this]() { s.putar("bum", .35f, 1.3f); }); }
void Cerita::bayar_makan(int harga, const std::string &n) { uang -= harga; p.tenaga = 1; tenang = std::max(tenang, .5f); s.putar("kunci", .5f, 1.3f); a.kabar(n, "Sisa uang " + std::to_string(uang / 1000) + ".000"); }
V3 Cerita::sergap(V3 ar, const char *jerit) {
	ar.y = 0; ar = ar.length() < .05f ? p.depan() : ar.normalized(); V3 m = p.sembunyi ? p.kamera->get_global_position() : p.mata(), b = ar; float n = -9; auto *r = akar->get_world_3d()->get_direct_space_state();
	for (int i = 0; i < 12; i++) { V3 v = Basis(V3(0, 1, 0), (i + 1) / 2 * (i % 2 ? 1 : -1) * PI / 6).xform(ar); Ref<PhysicsRayQueryParameters3D> q = PhysicsRayQueryParameters3D::create(m, m + v * 1.5f, LAPIS_KAMERA); Dictionary h = r->intersect_ray(q); float j = h.is_empty() ? 1.5f : (V3(h["position"]) - m).length(), x = std::min(j, 1.2f) + v.dot(ar) * .35f; if (x > n) { n = x; b = v; } }
	set_hp(false); set_buku(false); p.terkunci = true; p.lepas_tatap(); p.sembunyi = false; a.celah = 0; p.paksa(m, m + b, 60); p.set_senter(false); p.guncang = 1.5f; lampu_muka->set_param(Light3D::PARAM_RANGE, 2.4f); lampu_muka->set_param(Light3D::PARAM_ENERGY, .5f); lampu_muka->set_position(m + V3(0, .16f, 0) - b * .05f); lampu_muka->set_visible(true); s.putar(jerit, 1, .96f); s.putar("kejut_2", 1, .95f); a.sembunyi_subtitel(); antre.clear(); return b;
}
void Cerita::lanjut() {
	if (antre.empty()) return; auto f = antre.front().lalu; antre.pop_front(); bool habis = antre.empty(); if (habis) { a.sembunyi_subtitel(); if (menatap) { menatap = false; p.lepas_tatap(); p.terkunci = false; } } else { ucapkan(antre.front()); umur = 0; }
	if (f) f();
}
void Cerita::tanya(std::vector<std::string> q, std::vector<std::function<void()>> f) { opsi = q; opsi_f = f; opsi_k = 0; p.terkunci = true; a.pilihan(opsi, 0); }
void Cerita::pilih(int ar) { if (opsi.empty()) return; opsi_k = (opsi_k + ar + int(opsi.size())) % int(opsi.size()); a.pilihan(opsi, opsi_k); s.putar("klik", .25f); }
void Cerita::pilih_ke(int n) { if (n >= 0 && n < int(opsi.size()) && n != opsi_k) { opsi_k = n; a.pilihan(opsi, n); } }
void Cerita::aksi() {
	if (!opsi.empty()) { auto f = opsi_f[opsi_k]; opsi.clear(); opsi_f.clear(); a.menu("", "", {}, 0); p.terkunci = false; s.putar("klik", .4f); f(); return; }
	if (!kode.empty()) { b2->coba_kode(); return; }
	if (dok) { if (umur < .35f) return; dok = false; a.dokumen(0); p.terkunci = false; s.putar("klik", .3f); auto f = sesudah_dok; sesudah_dok = nullptr; if (f) f(); return; }
	if (!antre.empty()) { if (umur > .25f && (manual || a.hitam < .5f)) lanjut(); return; }
	if (p.sembunyi) { b2->keluar(); return; }
	if (hp || buku || p.terkunci || !kini) return; s.putar("klik", .3f); auto f = kini->aksi; f();
}
void Cerita::set_hp(bool ya) { if (ya && b2 && b2->terpotret) return; if (ya && (p.terkunci || buku || p.sembunyi)) return; hp = ya; p.set_hp(ya); a.bidik(ya, ""); }
void Cerita::set_buku(bool ya) { if (ya && hp) set_hp(false); buku = ya; if (ya) s.putar("klik", .4f); a.hp(ya, halaman, teks_tujuan, chat, bukti); }
void Cerita::ganti_halaman(int ar) { halaman = (halaman + ar + 3) % 3; s.putar("klik", .25f); a.hp(true, halaman, teks_tujuan, chat, bukti); }
void Cerita::chat_masuk(const std::string &t) { chat.push_back({ t, false }); s.putar("pesan", .8f); a.kabar("Titip Absen", t); halaman = 1; }

const Janggal *Cerita::terbidik() const {
	if (!hp) return nullptr; Transform3D c = p.kamera->get_global_transform(); V3 f = -c.basis.get_column(2);
	for (const Janggal &j : janggal) { if (j.aktif && !j.aktif()) continue; V3 v = j.pos - c.origin; if (v.length() > j.jauh) continue; if (std::acos(jepit(v.normalized().dot(f), -1, 1)) < j.sudut) return &j; } return nullptr;
}
void Cerita::foto(const Ref<Image> &g) {
	if (tahap >= 10 && b2->jepret(g)) return;
	s.putar("jepret", .8f); a.putih = .55f; const Janggal *j = terbidik(); if (!j) { nanti(.4f, [this]() { if (antre.empty()) kata({ { "Raka", hitung++ % 2 ? "Cuma foto gelap." : "Nggak ada yang aneh di situ.", nullptr } }); }); return; }
	if (punya(j->id)) { kata({ { "Raka", "Yang ini sudah kupotret.", nullptr } }); return; }
	Ref<Image> kecil = g->duplicate(); int w = g->get_width(), h = g->get_height(); kecil = kecil->get_region(Rect2i(int(w * .24f), int(h * .2f), int(w * .52f), int(h * .6f))); kecil->resize(400, 260, Image::INTERPOLATE_BILINEAR); bukti.push_back({ j->id, j->judul, j->isi, ImageTexture::create_from_image(kecil) }); a.kabar("Bukti tersimpan", j->judul); s.putar("berhasil", .35f); std::string id = j->id;
	kata({ { "Raka", j->pikir, [this, id]() { tujuan(); cek_tanya(); if (id == "lantai13" && tahap == 3) { tahap = 4; padam_jalan = true; set_hp(false); a.tujuan(""); teks_tujuan = "-"; nanti(1.2f, [this]() { chat_masuk("kamu masih hadir ya?"); }); nanti(4.0f, [this]() { kata({ { "Raka", "Naya?", [this]() { chat.push_back({ "kamu di mana??", true }); } } }); hening(4); }); nanti(7.5f, [this]() { chat_masuk("di belakangmu."); }); nanti(9.5f, [this]() { padam(); }); } } } });
}

void Cerita::padam() {
	s.putar("dengung_gelap", .9f); gelap_x = -300; ukur = .001f; titik_aman = V3(50, 0, -.4f); arah_aman = -PI / 2;
	nanti(6.4f, [this]() { k.lenyap(true); p.guncang = 1; s.putar("padam", 1); s.putar("guntur", .7f); hujan = 1; }); nanti(8.6f, [this]() { kata({ { "Raka", "...Pak Udin?", nullptr }, { "Raka", "Tadi ramai. Mereka lari semua. Dari apa?", nullptr } }); });
	nanti(14, [this]() { sosok.ada = true; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; sosok.panggil = .5f; }); nanti(16.5f, [this]() { kata({ { "Raka", "Itu yang diceritain Dika. Jangan sampai kena cahayanya.", [this]() { tujuan(); a.kabar("Bersembunyi", "Berdiri di balik lapak, gerobak, atau tembok."); } } }); });
}
void Cerita::tangkap() {
	tertangkap++; sosok.curiga = 0; sosok.ada = false; sosok.l->set_visible(false); sosok.omni->set_visible(false); sosok.cahaya->set_visible(false); V3 ar = sergap(sosok.pos - p.pos(), "jerit_gadis"); gadis->terkam(p.mata(), ar);
	nanti(1.25f, [this]() { gadis->hilang(); padam_muka(); a.hitam = a.mau_hitam = 1; a.putih = 0; s.putar("bum", .9f); }); nanti(2.4f, [this]() { kata({ { "Seruni", "Ketemu.", nullptr } }); }); nanti(4.6f, [this]() { p.pindah(titik_aman, arah_aman); p.terkunci = false; a.laju_hitam = .8f; a.mau_hitam = 0; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; sosok.ada = true; sosok.curiga = 0; a.sembunyi_subtitel(); antre.clear(); });
}

/** Pocong hanya bergerak saat tidak dilihat. Ditatap cukup lama, ia pergi. */
void Cerita::gerak_pocong(float dt) {
	Arwah &w = *pocong; V3 r = p.pos();
	if (!w.ada()) { if (tahap == 1 && !po_kaget && sudah.count("asep") && !sibuk() && !p.terkunci && !k.kosong) for (float x : { -32.8f, -1.8f }) if (std::abs(r.x - x) < 1.7f && r.z > 8.2f) { po_kaget = true; po_lihat = 0; po_cincin = false; V3 q(x, 0, r.z + 5.5f); auto *c = akar->get_world_3d()->get_direct_space_state(); Dictionary h = c->intersect_ray(PhysicsRayQueryParameters3D::create(p.mata(), V3(q.x, p.mata().y, q.z), LAPIS_KAMERA | LAPIS_LANGKAH)); if (!h.is_empty()) q.z = V3(h["position"]).z - .6f; if (q.z - r.z < 2.4f) q.z = r.z - 5; q.y = pijak(q.x, q.z); w.muncul(q, 0); w.menghadap(r); s.di("tulang", q, 1, 16, .6f); kena_pocong = [this]() { tertangkap++; V3 ar = sergap(pocong->pos - p.pos(), "jerit_pocong"); pocong->terkam(p.mata(), ar); nanti(1.2f, [this]() { pocong->hilang(); padam_muka(); a.hitam = a.mau_hitam = 1; s.putar("bum", .9f); }); nanti(3.4f, [this]() { p.pindah(V3(p.pos().x, 0, 1.5f), PI); p.terkunci = false; a.laju_hitam = .8f; a.mau_hitam = 0; kata({ { "Raka", "...Kapur barus. Bajuku bau kapur barus.", nullptr } }); }); }; } return; }
	if (p.terkunci || sibuk()) return; V3 d = r - w.pos; float jy = std::abs(d.y); d.y = 0; float j = d.length(); bool lihat = !p.sembunyi && w.terlihat(p.kamera->get_global_transform()); w.menghadap(r); takut = std::max(takut, jepit(1 - j / 8) * .7f); if (!di_kos) tegang = std::max(tegang, jepit(1.1f - j / 9));
	if (lihat) { if (po_lihat <= 0) { s.putar("kejut_kecil", jepit(1.3f - j / 9), .7f); s.hentikan_ruang(); } po_lihat += dt; w.loncat = 0; w.resah = po_lihat > 3.6f ? 1 : 0; if (po_lihat > 4.6f) { s.di("bisik_banyak", w.pos, .8f, 12, .7f); a.hitam = std::max(a.hitam, .85f); w.hilang(); po_lihat = -14; } return; }
	if (po_lihat > 0) po_lihat = std::max(0.f, po_lihat - dt * .6f); w.resah = 0; w.loncat = 1; if ((po_langkah -= dt) < 0) { po_langkah = .483f; s.di("langkah_atas", w.pos, 1, 13, .7f); }
	float l = 2.35f * dt; if (!po_cincin) { if (j > .05f) w.pos += d / j * std::min(l, j); w.pos.y = pijak(w.pos.x, w.pos.z); if (j > 13) { w.hilang(); return; } }
	else { // menyusuri lorong melingkar, tidak pernah masuk kamar
		auto ke = [](V3 q) { float x = jepit(q.x - KX, -4.95f, 4.95f), z = jepit(q.z, -3.4f, 3.4f); if (std::min(4.95f - std::abs(x), 99.f) < 3.4f - std::abs(z)) x = x > 0 ? 4.95f : -4.95f; else z = z > 0 ? 3.4f : -3.4f; return z <= -3.39f ? x + 4.95f : x >= 4.94f ? 9.9f + z + 3.4f : z >= 3.39f ? 16.7f + 4.95f - x : 26.6f + 3.4f - z; }; auto dari = [&](float u) { u = std::fmod(u + 33.4f * 2, 33.4f); return u < 9.9f ? V3(KX - 4.95f + u, w.pos.y, -3.4f) : u < 16.7f ? V3(KX + 4.95f, w.pos.y, -3.4f + u - 9.9f) : u < 26.6f ? V3(KX + 4.95f - (u - 16.7f), w.pos.y, 3.4f) : V3(KX - 4.95f, w.pos.y, 3.4f - (u - 26.6f)); };
		float a0 = ke(w.pos), b0 = ke(r), s0 = std::remainder(b0 - a0, 33.4f); bool kamar = std::abs(r.z) > 4.25f || std::abs(r.x - KX) > 5.8f; float sisa_ = std::abs(s0) - (kamar ? 2.5f : 0); if (sisa_ > 0) w.pos = dari(a0 + (s0 > 0 ? 1 : -1) * std::min(l, sisa_)); if (jy > 1.2f) { w.hilang(); return; } }
	if (j < .95f && jy < 1 && kena_pocong) { auto f = kena_pocong; f(); }
}
/** Seruni di antara orang banyak: ada saat kau melihat ke arahnya, hilang begitu kau yakin. */
void Cerita::sekilas(float dt) {
	if (tahap != 1 && tahap != 2 && tahap != 3) return; if (gadis->ada()) { V3 v = gadis->pos - p.pos(); sk_t += dt; bool l = gadis->terlihat(p.kamera->get_global_transform(), .38f); gadis->menghadap(p.pos()); if (l) { if (po_langkah < 50) { po_langkah = 100; s.putar("kejut_kecil", .75f, .8f); p.guncang = std::max(p.guncang, .4f); } sk_kilas += dt; tegang = std::max(tegang, .6f); } if (sk_kilas > .9f || v.length() < 5 || sk_t > 25) { gadis->hilang(); po_langkah = 0; sk_kilas = 0; sk_t = nasib.r(38, 70); if (l) { s.putar("hadir_bisik", .6f, .8f); if (sk_ke == 1) nanti(1.2f, [this]() { if (antre.empty()) kata({ { "Raka", "Barusan ada perempuan. Rambutnya panjang.", nullptr } }); }); } } return; }
	if (sk_t <= 0 || p.terkunci || sibuk() || (sk_t -= dt) > 0) return; sk_t = .1f; V3 f = p.depan(), kn(-f.z, 0, f.x); auto *c = akar->get_world_3d()->get_direct_space_state();
	for (int i = 0; i < 10; i++) { float j = nasib.r(9, 17); V3 q = p.pos() + (f * std::cos(.5f) + kn * nasib.r(-.6f, .6f)).normalized() * j; q.y = pijak(q.x, q.z); if (std::abs(q.y - p.pos().y) > 1.6f) continue; if (!c->intersect_ray(PhysicsRayQueryParameters3D::create(p.mata(), q + V3(0, 1.4f, 0), LAPIS_KAMERA | LAPIS_LANGKAH)).is_empty()) continue; gadis->muncul(q, 0); gadis->menghadap(p.pos()); sk_ke++; sk_t = .01f; sk_kilas = 0; return; } sk_t = 1;
}

void Cerita::gerak_sosok(float dt) {
	Sosok &x = sosok; if (x.l->is_visible() != x.ada) { x.l->set_visible(x.ada); x.omni->set_visible(x.ada); x.cahaya->set_visible(x.ada); if (x.ada) x.o->muncul(x.pos, x.hadap); else x.o->hilang(); } if (!x.ada) { x.curiga = 0; tegang = dekati(tegang, 0, 1, dt); return; }
	x.t += dt; V3 r = p.pos() - x.pos; r.y = 0; float jr = r.length(); bool kejar = x.curiga > .22f; V3 tuju = kejar ? p.pos() : x.rute[x.ke]; V3 v = tuju - x.pos; v.y = 0; float j = v.length(); if (!kejar && j < .7f) x.ke = (x.ke + 1) % int(x.rute.size());
	float lj = kejar ? (jr > 3 ? 2.0f : 0) : 1.55f; if (j > .1f) { x.hadap = sudut_dekat(x.hadap, std::atan2(v.x, v.z), kejar ? 3 : 1.6f, dt); x.pos += V3(std::sin(x.hadap), 0, std::cos(x.hadap)) * lj * dt; } x.pos.y = pijak(x.pos.x, x.pos.z);
	x.o->pos = x.pos; x.o->hadap = x.hadap; x.o->tinggi = .05f + .03f * std::sin(x.t * 1.3f); x.o->resah = kejar ? .5f : 0;
	float ay = x.hadap + (kejar ? 0 : std::sin(x.t * .9f) * .55f), ap = -.10f + std::sin(x.t * .7f) * .04f; V3 f(std::sin(ay) * std::cos(ap), std::sin(ap), std::cos(ay) * std::cos(ap)); if (kejar) f = (p.pos() + V3(0, 1.1f, 0) - (x.pos + V3(0, 1.25f, 0))).normalized(); V3 t = x.pos + V3(0, 1.25f, 0) + V3(std::sin(x.hadap), 0, std::cos(x.hadap)) * .42f; x.l->set_transform(Transform3D(Basis::looking_at(f), t)); x.cahaya->set_position(t); x.omni->set_position(t + f * .3f);
	V3 ke = p.pos() + V3(0, .95f, 0) - t; float jauh = ke.length(); bool kena = jauh < (p.nyala_senter ? 27.f : 19.f) && (std::acos(jepit(ke.normalized().dot(f), -1, 1)) < .40f || jauh < 1.6f);
	if (kena) { Ref<PhysicsRayQueryParameters3D> q = PhysicsRayQueryParameters3D::create(t, t + ke, LAPIS_KAMERA | LAPIS_LANGKAH); Dictionary h = akar->get_world_3d()->get_direct_space_state()->intersect_ray(q); if (!h.is_empty()) kena = false; }
	x.curiga = jepit(x.curiga + (kena ? dt / campur(.9f, 2.6f, jepit(jauh / 19)) : -dt * .32f), 0, 1); a.putih = std::max(a.putih, x.curiga * x.curiga * .95f); tegang = dekati(tegang, std::max(jepit(1.25f - jr / 26), x.curiga), 1.5f, dt);
	x.panggil -= dt; if (x.panggil < 0) { x.panggil = kejar ? 3.2f : 7 + std::sin(x.t) * 2; s.di("panggil", x.pos + V3(0, 1.5f, 0), 1, 26, kejar ? 1.05f : 1); }
	if (x.curiga >= 1 || (jr < 1.1f && !p.terkunci)) tangkap();
}

void Cerita::maju(float dt) {
	umur += dt; if (!antre.empty()) { sisa -= dt; if (sisa < (manual ? -2.5f : 0.f)) lanjut(); }
	for (size_t i = 0; i < jadwal.size();) { jadwal[i].first -= dt; if (jadwal[i].first <= 0) { auto f = jadwal[i].second; jadwal.erase(jadwal.begin() + i); f(); } else i++; }
	a.putih = dekati(a.putih, 0, 3, dt);
	if (ukur > 0) { ukur += dt; float t = ukur < 2 ? ukur * .1f : ukur; gelap_x = campur(-260, 70, jepit((t - 2) / 4.4f) * jepit((t - 2) / 4.4f)); if (ukur > 6.6f) { gelap_x = 200; ukur = 0; } }
	nyala_rokok(dt); gerak_pocong(dt); sekilas(dt); if (tahap >= 10) b2->maju(dt); else if (tahap >= 4) gerak_sosok(dt); else tegang = dekati(tegang, 0, 1, dt); gadis->maju(dt, p.mata()); pocong->maju(dt, p.mata());
	// Interaksi terdekat dengan arah pandang.
	kini = nullptr; if (!hp && !buku && !p.terkunci && !p.sembunyi && !sibuk()) {
		for (Interaksi &t : titik) if (t.id == "kucing") t.pos = k.kucing.pos + V3(0, .3f, 0); float nilai = 0; V3 kp = p.kamera->get_global_position(), f = -p.kamera->get_global_transform().basis.get_column(2);
		for (Interaksi &t : titik) { V3 g = t.pos - p.pos(); g.y = 0; if (g.length() > t.jangkau || (t.aktif && !t.aktif())) continue; if (di_kos && (std::abs(t.pos.y - p.pos().y - 1) > 1.5f || !b2->terjangkau(t.pos))) continue; float c = (t.pos - kp).normalized().dot(f); if (c < .8f) continue; float n = c * 2 - g.length() / t.jangkau * .5f + (sudah.count(t.id) ? 0 : .12f) + (t.id == "mang_asep" || t.id == "bu_danis" || t.id == "gerbang" ? .4f : 0); if (n > nilai) { nilai = n; kini = &t; } }
	}
	a.ajakan("E", p.sembunyi ? "Keluar" : kini ? kini->label : ""); if (hp) { const Janggal *j = terbidik(); a.bidik(true, j ? (punya(j->id) ? j->judul + " (sudah)" : j->judul) : ""); }
}

void Cerita::dokumen(int g, const std::string &j, const std::string &i, std::function<void()> f, const Ref<Texture2D> &t, const std::string &kaki) { dok = true; umur = 0; sesudah_dok = f; p.terkunci = true; a.dokumen(g, j, i, kaki, t); s.putar("klik", .3f); }
void Cerita::beli(bool kos) {
	auto bayar = [this, kos](int harga, int isi, const std::string &nama) { if (uang < harga) { kata({ { "Raka", "Uangku nggak cukup.", nullptr } }); return; } uang -= harga; rokok += isi; sudah.insert("garpit"); s.putar("kunci", .5f, 1.3f); a.kabar("Garpit", nama + ". G untuk mengisap."); if (kos) kata({ { "Raka", "Uangnya kumasukkan ke kaleng.", nullptr }, { "Raka", "Di dalamnya ada kertas. \"Jangan beli lagi. Tolong.\"", nullptr } }); else { kata({ { "Raka", "Garpit, Bu.", nullptr }, { "Bu Euis", "Sejak kapan kamu merokok?", nullptr } }); nanti(9, [this]() { if (antre.empty()) kata({ { "Bu Euis", "Empat puluh hari ini, tiap malam beli. Bau cengkihnya sampai ke kasur, katanya.", nullptr } }); }); } };
	tanya({ "Ketengan, dua batang  (5.000)", "Sebungkus, dua belas batang  (25.000)", "Nggak jadi" }, { [=]() { bayar(5000, 2, "Dua batang"); }, [=]() { bayar(25000, 12, "Sebungkus, dua belas batang"); }, []() {} });
}
void Cerita::isap() {
	if (p.terkunci || p.sembunyi || hp || buku || sibuk() || bara > 0) return; if (rokok <= 0) { kata({ { "Raka", di_kos ? "Garpitku habis." : "Nggak ada rokok. Di warung Bu Euis biasanya ada.", nullptr } }); return; }
	rokok--; bara = 24; p.merokok = true; s.putar("korek", .7f); nanti(1.2f, [this]() { s.putar("isap", .75f); tenang = 1; takut *= .4f; sosok.curiga *= .3f; }); nanti(4.4f, [this]() { p.merokok = false; }); int n = hitung++; if (!sudah.count("isap1")) { sudah.insert("isap1"); nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Raka", di_kos ? "Tanganku berhenti gemetar. Tapi baunya ke mana-mana." : "Tenggorokanku menolak. Kayak belum pernah merokok.", nullptr } }); }); } else if (di_kos && n % 2) nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Raka", "Sebatang saja. Jangan lama.", nullptr } }); });
}

/** Bara di tangan dan asapnya. */
void Cerita::nyala_rokok(float dt) {
	static OmniLight3D *l = nullptr; static GPUParticles3D *asap = nullptr; tenang = std::max(0.f, tenang - dt / 34); bool ada = bara > 0; if (ada) { bara -= dt; if (bara <= 12 && bara + dt > 12 && di_kos) { b2->h->dengar(p.pos(), 40); if (b2->h->laku == Laku::PERIKSA && antre.empty()) kata({ { "Raka", "Langkahnya berhenti. Dia mencium baunya.", nullptr } }); } }
	if (!l) { l = memnew(OmniLight3D); l->set_color(Color(1, .42f, .14f)); l->set_param(Light3D::PARAM_RANGE, 1.6f); l->set_param(Light3D::PARAM_ENERGY, .5f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, .4f); l->set_cull_mask(~4u); akar->add_child(l);
		asap = memnew(GPUParticles3D); asap->set_amount(26); asap->set_lifetime(2.6); asap->set_use_local_coordinates(false); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_direction(V3(0, 1, 0)); m->set_spread(7); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .16f); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .3f); m->set_gravity(V3(.03f, .05f, 0)); m->set_param_min(ParticleProcessMaterial::PARAM_SCALE, .4f); m->set_param_max(ParticleProcessMaterial::PARAM_SCALE, 1.3f); Ref<Gradient> g; g.instantiate(); g->set_color(0, Color(1, 1, 1, .3f)); g->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture1D> gt; gt.instantiate(); gt->set_gradient(g); m->set_color_ramp(gt); asap->set_process_material(m);
		Ref<Gradient> h; h.instantiate(); h->set_color(0, Color(1, 1, 1, 1)); h->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture2D> t; t.instantiate(); t->set_gradient(h); t->set_fill(GradientTexture2D::FILL_RADIAL); t->set_fill_from(V2(.5f, .5f)); t->set_fill_to(V2(.96f, .5f)); Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.13f, .13f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_PARTICLES); s->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true); s->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, t); s->set_albedo(Color(.8f, .8f, .82f, .5f)); s->set_specular(0); q->set_material(s); asap->set_draw_pass_mesh(0, q); asap->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); akar->add_child(asap); pakai_mata = false; }
	if (ada != pakai_mata) { pakai_mata = ada; l->set_visible(ada); asap->set_visible(true); asap->set_emitting(ada); p.ada_rokok = ada; }
	else if (!l->is_visible() && ada) l->set_visible(true); else if (l->is_visible() && !ada) l->set_visible(false);
	if (ada) { V3 t = p.ujung_rokok(); l->set_position(t); asap->set_position(t); l->set_param(Light3D::PARAM_ENERGY, .32f + .16f * std::sin(umur * 7) * std::sin(umur * 3)); }
}
