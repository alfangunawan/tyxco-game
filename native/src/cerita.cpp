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
struct Jual { const char *ket, *label, *nama, *tanya, *jawab; };
// Penjual tidak pernah benar-benar menjawab. Ucapan mereka hanya kebetulan pas.
const std::vector<Jual> JUAL = {
	{ "sate", "Pesan sate", "Cak Rohman", "Cak, sepuluh tusuk.", "Sebentar, sebentar. Arangnya rewel malam ini." },
	{ "bakso", "Pesan bakso", "Pak Kumis", "Mang, bakso satu. Nggak pakai mi.", "Dingin begini mah kuahnya cepat habis." },
	{ "martabak", "Pesan martabak", "Mang Oji", "Mang, cokelat kacang satu.", "Antri, antri. Yang di depan dulu, ya." },
	{ "goreng", "Beli gorengan", "Mang Ujang", "Tempenya lima ribu, Mang.", "Aduh, minyaknya mati sendiri lagi." },
	{ "es", "Beli cendol", "Teh Eli", "Teh, masih ada?", "Tutup sebentar lagi ah. Merinding dari tadi." },
	{ "jagung", "Beli jagung bakar", "Kang Dadan", "Pedas manis satu, Kang.", "Siapa yang tadi pesan? Kok nggak ada orangnya." },
	{ "bunga", "Lihat bunga", "Teh Rina", "Melatinya buat siapa, Teh?", "Empat puluh hari. Cepat, ya. Rasanya baru kemarin." },
	{ "buah", "Lihat buah", "Haji Mamat", "Jeruknya manis, Pak Haji?", "Bismillah. Lancarkan, jauhkan dari yang aneh-aneh." },
	{ "baju", "Lihat jaket", "Penjaga lapak", "Hoodie abu-abunya berapa?", "Yang abu-abu itu jangan dijual dulu. Ada yang titip." },
	{ "warkop", "Pesan kopi", "Mang Jajang", "Mang, kopi hitam.", "Kursi pojok biarin kosong. Itu langganan." },
	{ "makan", "Pesan mi ayam", "Bang Jago", "Bang, satu, pangsitnya banyakin.", "Biasanya jam segini ada yang pesan pangsitnya banyak." },
	{ "kelontong", "Tanya warung", "Penjaga warung", "Bu, lihat perempuan pakai senter lewat sini?", "Senter? Baterainya di rak bawah. Laku terus minggu ini." },
	{ "konter", "Tanya pulsa", "Acep", "Cep, nomor saya masih aktif, kan?", "Nomor ini aneh. Mati, tapi pesannya keluar terus." },
	{ "laundry", "Tanya laundry", "Teh Wulan", "Teh, cucian saya sudah?", "Yang satu ini empat puluh hari nggak diambil-ambil." },
	{ "apotek", "Tanya apotek", "Apoteker", "Mbak, ada obat buat susah tidur?", "Lampunya kok kedip kalau ada yang di situ." },
	{ "cukur", "Tanya potong rambut", "Kang Asgar", "Kang, masih bisa?", "Kursinya muter sendiri. Angin, meureun." },
	{ "balon", "Lihat balon", "Tukang balon", "Balonnya berapa, Pak?", "Yang merah sudah dikasih ke anak itu. Dulu." },
	{ "tanjakan", "Pesan makan", "Teh Neng", "Teh, geprek level dua.", "Pesan dulu, baru nongkrong. Eh... kirain ada orang." },
};
const std::vector<V3> RUTE_SOSOK = { V3(6, 0, .5f), V3(20, 0, .8f), V3(34, 0, .4f), V3(24, 0, -1.2f), V3(10, 0, -2), V3(-1.4f, 0, -5), V3(-1.4f, 0, -13), V3(-.4f, 0, -18.4f), V3(5, 0, -19.4f), V3(11, 0, -18.4f), V3(12.2f, 0, -12), V3(12.6f, 0, -5) };
} // namespace

Cerita::Cerita(Node3D *n, Dunia &dd, Kota &kk, Pemain &pp, Antarmuka &aa, Suara &ss) : akar(n), d(dd), k(kk), p(pp), a(aa), s(ss) {
	sosok.o = new Orang(n, "mbak_b", .98f, Color(.12f, .12f, .14f)); sosok.o->gerak("f_walk_slow_01"); sosok.o->tampil(false); sosok.rute = RUTE_SOSOK;
	SpotLight3D *l = memnew(SpotLight3D); l->set_color(Color(.93f, .97f, 1)); l->set_param(Light3D::PARAM_RANGE, 26); l->set_param(Light3D::PARAM_SPOT_ANGLE, 24); l->set_param(Light3D::PARAM_ENERGY, 15); l->set_param(Light3D::PARAM_ATTENUATION, .7f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1.8f); l->set_shadow(true); n->add_child(l); sosok.l = l; l->set_visible(false);
	OmniLight3D *o = memnew(OmniLight3D); o->set_color(Color(.9f, .95f, 1)); o->set_param(Light3D::PARAM_RANGE, 5); o->set_param(Light3D::PARAM_ENERGY, 1.1f); o->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 1); n->add_child(o); sosok.omni = o; o->set_visible(false);
	sosok.cahaya = memnew(Node3D); n->add_child(sosok.cahaya); { Kit kit(sosok.cahaya); kit.bola("bintang", Color(1, 1, 1, 1), V3(), V3(.05f, .05f, .05f), 12); kit.jadi(false); } sosok.cahaya->set_visible(false);
	susun(); b2 = new Bab2(*this, n);
}
Cerita::~Cerita() { delete b2; }

void Cerita::susun() {
	auto T = [&](const std::string &id, V3 pos, float r, const std::string &label, std::vector<std::string> pikir) {
		titik.push_back({ id, pos, r, label, [this, pikir, id]() { sudah.insert(id); std::vector<Ucap> u; for (auto &x : pikir) u.push_back({ "Raka", x, nullptr }); kata(u); }, nullptr });
	};
	for (const Tempat &t : d.tempat) if (t.jenis == "jual") for (const Jual &j : JUAL) if (t.ket == j.ket) {
		V3 f(std::sin(t.hadap), 0, std::cos(t.hadap)); V3 pos = t.pos + f * .5f + V3(0, 1.3f, 0); std::string id = std::string("jual_") + j.ket + std::to_string(titik.size());
		titik.push_back({ id, pos, 3.0f, j.label, [this, j, id, pos]() { sudah.insert(id); V3 q = pos; Warga *w = k.cari("jual", j.ket); if (w) w->bicara = 6; kata({ { "Raka", j.tanya, nullptr }, { j.nama, j.jawab, nullptr }, { "Raka", sudah.size() % 3 == 0 ? "Nggak dilayani. Lagi ramai, mungkin." : "...", nullptr } }, &q); }, [this]() { return !k.kosong; } });
	}
	// Tiga orang yang membawa cerita.
	V3 fk = d.titik["fotokopi"]; titik.push_back({ "mang_asep", fk + V3(0, .3f, 0), 3.0f, "Tanya Mang Asep", [this, fk]() {
		V3 q = fk + V3(0, .5f, -.6f); if (Warga *w = k.cari("jual", "fotokopi")) { w->o->gerak("m_gestic_talk_neutral_01"); w->bicara = 16; }
		if (sudah.count("asep")) { kata({ { "Mang Asep", "Rekapnya biarin di situ. Nggak tega ngebuangnya.", nullptr } }, &q); return; }
		kata({ { "Raka", "Mang, lihat Naya? Yang dulu sering jilid tugas di sini.", nullptr }, { "Mang Asep", "Naya... aduh.", nullptr }, { "Mang Asep", "Rekap absennya masih ngegantung di sini. Nggak ada yang ngambil.", nullptr }, { "Raka", "Rekap absen? Boleh saya lihat?", nullptr }, { "Mang Asep", "Simpan di meja sajalah.", [this]() { sudah.insert("asep"); a.kabar("Bukti di dekat sini", "Tekan Q, bidik rekap di meja, lalu klik."); tujuan(); cek_tanya(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	V3 bd = d.titik["bu_danis"]; titik.push_back({ "bu_danis", bd + V3(-1.1f, 1.3f, 1.0f), 3.2f, "Tanya Bu Danis", [this, bd]() {
		V3 q = bd + V3(0, 1.5f, 0); if (Warga *w = k.cari("jual", "warteg")) { w->o->gerak("f_gestic_talk_neutral_01"); w->bicara = 18; }
		if (sudah.count("danis")) { kata({ { "Bu Danis", "Piring yang satu itu jangan diangkat dulu.", nullptr } }, &q); return; }
		kata({ { "Raka", "Bu, Naya pernah ke sini lagi?", nullptr }, { "Bu Danis", "Dua piring. Seperti biasa.", nullptr }, { "Raka", "Dua? Buat siapa, Bu?", nullptr }, { "Bu Danis", "Yang satu nggak pernah dimakan. Tapi kalau nggak disiapkan, rasanya ada yang kurang.", nullptr }, { "Raka", "Jadi Naya masih datang.", nullptr }, { "Bu Danis", "Anak itu duduknya selalu menghadap pintu. Nungguin.", [this]() { sudah.insert("danis"); a.kabar("Bukti di dekat sini", "Dua piring di meja pojok. Q untuk memotret."); tujuan(); cek_tanya(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "dika", k.dika->akar->get_position() + V3(0, 1.05f, 0), 2.6f, "Bicara dengan anak itu", [this]() {
		V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); if (sudah.count("dika")) { kata({ { "Dika", "Balonku nggak pernah kempes, lho.", nullptr } }, &q); return; }
		kata({ { "Dika", "Kakak nyari yang bawa senter, ya?", nullptr }, { "Raka", "Kamu lihat Naya?", nullptr }, { "Dika", "Dia ke sini tiap malam. Manggil-manggil.", nullptr }, { "Raka", "Manggil siapa?", nullptr }, { "Dika", "Kalau dipanggil jangan dijawab, ya, Kak. Nanti nggak bisa pulang.", [this]() {
			tanya({ "Siapa yang bilang begitu?", "Kamu sendirian, Dek?" }, { [this]() { V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); kata({ { "Dika", "Pak Hansip. Dia sudah lama banget di sini.", nullptr }, { "Dika", "Lebih lama dari aku.", [this]() { sudah.insert("dika"); tujuan(); cek_tanya(); } } }, &q); }, [this]() { V3 q = k.dika->akar->get_position() + V3(0, 1.1f, 0); kata({ { "Dika", "Enggak. Ramai, kok.", nullptr }, { "Dika", "Kakak nggak lihat?", nullptr }, { "Dika", "Tanya Pak Hansip saja. Dia yang jaga.", [this]() { sudah.insert("dika"); tujuan(); cek_tanya(); } } }, &q); } }); } } }, &q);
	}, [this]() { return !k.kosong; } });
	titik.push_back({ "udin", k.udin->akar->get_position() + V3(0, 1.55f, 0), 2.8f, "Bicara dengan Pak Udin", [this]() {
		V3 q = k.udin->akar->get_position() + V3(0, 1.6f, 0); if (tahap < 2) { kata({ { "Pak Udin", "Malam, Jang. Baru datang lagi?", nullptr }, { "Pak Udin", "Tanya-tanya dulu di bawah. Nanti ke sini.", nullptr } }, &q); return; }
		if (tahap > 2) { kata({ { "Pak Udin", "Naik, Jang. Lihat sendiri.", nullptr } }, &q); return; }
		kata({ { "Pak Udin", "Malam, Jang. Masih di sini?", nullptr }, { "Raka", "Bapak lihat Naya?", nullptr }, { "Pak Udin", "Saya jaga gang ini dari tahun '98. Semua yang lewat, saya lihat.", nullptr }, { "Pak Udin", "Neng Naya mah tiap malam berdiri di atas sana. Di Tanjakan. Melihat ke gedung itu.", nullptr }, { "Raka", "TULT?", nullptr }, { "Pak Udin", "Lantai tiga belas. Lampunya nggak pernah mati.", nullptr }, { "Pak Udin", "Lihat sendiri. Tapi kalau lampu gang padam, pulang. Jangan jalan ke arah cahaya.", [this]() { tahap = 3; titik_aman = p.pos(); tujuan(); } } }, &q);
	}, [this]() { return !k.kosong; } });
	// Garpit di warung Bu Euis.
	for (const Tempat &t : d.tempat) if (t.jenis == "jual" && t.ket == "kelontong" && t.pos.z < 0) { V3 pos = t.pos + V3(-1.5f, 1.15f, .62f); titik.push_back({ "garpit", pos, 2.6f, "Beli Garpit", [this]() { beli(false); }, [this]() { return !k.kosong; } }); Kit kit(akar); kit.di = letak(t.pos + V3(-1.5f, 1.0f, .62f)); for (int i = 0; i < 6; i++) bungkus_garpit(kit, V3(-.2f + i * .08f, 0, 0), 0); kit.kotak("kertas", W(0xf0e4b8, .1f), -.27f, .27f, .1f, .24f, -.05f, -.04f, 0); kit.tulis("GARPIT  25.000", V3(0, .17f, -.035f), .5f, .1f, W(0x8a1c14), "tebal"); kit.jadi(false); }
	// Selebaran, benda, dan sudut-sudut gang.
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) T("selebaran" + std::to_string(i), it->second, 1.7f, "Baca selebaran", { "\"Mengenang 40 hari.\" Namanya ketutup lem.", "Orang hilang kok diadakan doa bersama. Siapa yang nempel ini?" }); }
	T("jam", d.titik["jam"] + V3(0, 0, 1.2f), 3.2f, "Lihat jam", { "23.17.", "Jarum detiknya diam. Pasti baterainya." }); T("piring", d.titik["dua_piring"], 1.9f, "Lihat meja pojok", { "Dua piring. Yang satu bersih, yang satu penuh.", "Orek, telur balado, sambal dipisah. Itu pesananku." });
	T("gapura", V3(-50.6f, 1.5f, 0), 2.2f, "Lihat keluar gang", { "Ke kampus cuma sepuluh menit dari sini.", "Aneh. Aku nggak ingat kapan terakhir lewat gapura ini." }); T("kos", V3(-47, 1.3f, -4.3f), 2.2f, "Pintu kos", { "Kosku. Gemboknya baru.", "Ada karangan bunga kecil di samping pintu. Buat penghuni lama, mungkin." });
	T("motor", V3(-34.7f, .9f, -3.7f), 1.9f, "Lihat motor", { "Motorku. Joknya berdebu tebal.", "Kuncinya nggak ada di saku mana pun." }); T("tv", V3(-15.2f, 1.9f, -7), 3.2f, "Dengar berita", { "Berita malam. \"...lift gedung kampus... pemadaman listrik...\"", "Suaranya hilang tiap aku mendekat." }); T("cermin", V3(26.3f, 1.4f, -6.6f), 3.0f, "Lihat cermin", { "Kacanya berembun.", "Cuma kelihatan jalan di belakangku." });
	T("mobil", V3(-47, 1, 1.4f), 2.6f, "Mobil berselubung", { "Mobil ini nggak pernah pindah. Penutupnya sudah lumutan." }); T("pohon", V3(5, .9f, -13.0f), 2.4f, "Duduk di bawah pohon", { "Naya suka nunggu di sini. Katanya biar gampang dicari.", "Sekarang aku yang nyari." }); T("lentera", V3(5, 1.3f, -8.4f), 2.4f, "Lihat lentera", { "Lentera kecil di tengah kembang. Apinya condong ke arahku." });
	T("gang_barat", V3(-32.8f, 1.2f, 11.5f), 2.4f, "Lihat ke dalam gang", { "Bau tembok basah.", "Ada yang bergerak. Tikus. Semoga tikus." }); T("gang_timur", V3(-1.8f, 1.2f, 11), 2.4f, "Dengar", { "Air menetes. Terus suara lain, seperti nama orang." }); T("jemuran", V3(-1.8f, 1.8f, 8), 1.8f, "Lihat jemuran", { "Sudah kering, tapi nggak ada yang angkat." });
	T("meteran", V3(16.4f, 1.1f, -23.6f), 2.0f, "Gardu listrik", { "Dengungnya keras. Panas.", "Kalau yang ini mati, satu gang gelap." }); T("kos_naya", V3(8.5f, 1.7f, -27.0f), 2.2f, "Baca papan", { "\"Kos Putri Seruni. Tamu dilarang menginap.\"", "Kamar Naya di lantai tiga. Tirainya merah, lampunya nyala." }); T("tong", V3(10.8f, .8f, -26.8f), 1.9f, "Buka tong sampah", { "Buku catatan basah. Halamannya penuh satu kata.", "\"Hadir.\"" });
	T("pagar", V3(61, 1.2f + tinggi(61, 9), -1.4f), 2.6f, "Duduk di bangku", { "Dari sini seluruh gang kelihatan. Ramai, tapi rasanya jauh." }); T("balon_lepas", V3(10.6f, 2.0f, -6.2f), 2.0f, "Sentuh balon", { "Dingin. Kayak nyentuh kaca." }); T("menu", V3(-11.8f, 1.9f, -10.6f), 2.6f, "Baca menu", { "Harga lama. Nasi sama lauk dua belas ribu.", "Naya selalu bayar dua porsi." });
	T("beton", V3(23, 1.4f, 4.4f), 2.0f, "Coretan di pintu", { "Tulisan spidol: \"lift lt. 13 jangan dipakai\".", "Tanggalnya empat puluh hari lalu." });
	titik.push_back({ "kucing", V3(), 1.5f, "Elus kucing", [this]() { sudah.insert("kucing"); s.di("meong", k.kucing.pos, .8f, 8, 1.05f); k.kucing.manja = 3; kata({ { "Raka", hitung++ % 2 ? "Kamu doang yang nyambut, ya." : "Hai, Oren. Seenggaknya kamu lihat aku.", nullptr } }); }, nullptr });
	titik.push_back({ "gerbang", d.titik["gerbang"] + V3(0, 1.2f, -.6f), 3.0f, "Gerbang kos", [this]() {
		if (tahap < 4) { kata({ { "Raka", "Digembok. Penjaganya belum kelihatan.", nullptr } }); return; }
		tahap = 5; sosok.ada = false; tegang = 0; tujuan(); k.udin->tampil(true); V3 g = d.titik["gerbang"]; for (Warga &w : k.isi) if (w.ket == "udin") { w.pos = g + V3(1.3f, 0, -.35f); w.hadap = -1.0f; k.udin->akar->set_transform(letak(w.pos, w.hadap)); } k.udin->gerak("m_idle_breathe_01"); static V3 q; q = g + V3(1.3f, 1.55f, -.35f);
		kata({ { "Pak Udin", "Cepat, Jang. Sini.", nullptr }, { "Raka", "Pak! Orang-orang pada ke mana?", nullptr }, { "Pak Udin", "Mereka mah nggak ke mana-mana.", nullptr }, { "Pak Udin", "Kamar tiga belas. Lantai tiga. Pintunya nggak dikunci buat kamu.", nullptr }, { "Raka", "Bapak tahu dari mana saya mau ke sana?", nullptr }, { "Pak Udin", "Tiap malam kamu nanya hal yang sama.", [this]() { s.lapis("tegang", 0); s.putar("dengung_gelap", .8f); a.laju_hitam = .5f; a.mau_hitam = 1; nanti(2.6f, [this]() { tamat = true; if (selesai) selesai(); }); } } }, &q);
	}, nullptr });
	// Hal janggal yang bisa dipotret.
	janggal = {
		{ "rekap", fk + V3(0, 0, .02f), 3.4f, .24f, "Rekap absen Naya", "Empat puluh baris HADIR, jam 23.17 semua.", "Empat puluh tanda tangan. Kok aku kenal tulisannya.", [this]() { return sudah.count("asep") > 0 && !k.kosong; } },
		{ "piring", d.titik["dua_piring"], 3.6f, .24f, "Dua piring", "Disiapkan tiap malam. Satu tidak pernah dimakan.", "Masih mengepul. Baru ditaruh.", nullptr },
		{ "jam", d.titik["jam"], 6.5f, .12f, "Jam mati", "Berhenti di 23.17. Sama dengan jam absen.", "Jam HP-ku juga 23.17.", nullptr },
		{ "lantai13", V3(-181, 57, -4), 400, .13f, "Lantai 13", "Satu-satunya lantai yang menyala merah.", "Semua lantai gelap. Kecuali tiga belas.", [this]() { return p.pos().x > 45 && tahap >= 3; } } };
	for (int i = 0; i < 8; i++) { auto it = d.titik.find("selebaran" + std::to_string(i)); if (it != d.titik.end()) janggal.push_back({ "selebaran", it->second, 2.6f, .2f, "Selebaran", "\"Mengenang 40 hari.\" Nama tertutup lem.", "Empat puluh hari. Sama dengan hilangnya Naya.", nullptr }); }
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
	antre.clear(); opsi.clear(); jadwal.clear(); a.menu("", "", {}, 0); a.kartu("", "", ""); a.sembunyi_subtitel(); p.lepas_tatap(); p.terkunci = false; p.set_senter(false); set_hp(false); set_buku(false); teks_tujuan = "-"; tamat = false; tahap = t; hujan = t >= 4 ? 1 : 0; padam_jalan = false; gelap_x = t >= 4 ? 200 : -9999; k.lenyap(t >= 4); sosok.ada = false; tegang = 0; a.laju_hitam = .55f; a.putih = 0;
	if (t <= 1) { sudah.clear(); bukti.clear(); chat = { { "nay, kelas pindah ke 13.02", true, "kemarin" }, { "titip absen ya kalau aku telat", false, "kemarin" }, { "aman. janji.", true, "kemarin" }, { "nay?", true }, { "kamu di mana", true } }; tahap = 0; p.pindah(V3(-49, 0, .6f), PI / 2); titik_aman = p.pos(); arah_aman = PI / 2; a.hitam = a.mau_hitam = 1;
		p.terkunci = true; nanti(.8f, [this]() { kata({ { "", "Naya hilang empat puluh hari lalu. Tanpa pamit.", nullptr }, { "", "Tapi tiap malam, jam 23.17, absennya tetap keisi.", nullptr }, { "", "Hadir.", [this]() { a.mau_hitam = 0; s.putar("pesan", .7f); a.kabar("SIAKAD", "Naya Larasati: HADIR, 23.17"); } }, { "Raka", "Ada orang di sekitar sini yang ngisi absen Naya.", nullptr }, { "Raka", "Malam ini aku cari orangnya.", [this]() { p.terkunci = false; tahap = 1; tujuan(); nanti(5, [this]() { a.kabar("Kendali", "WASD jalan, Shift lari, F senter, Tab HP"); }); } } }); });
	} else if (t >= 10) { ukur = 0; b2->mulai(t);
	} else { static const V3 POS[] = { V3(), V3(), V3(30, 0, .5f), V3(43.6f, 0, 1.4f), V3(50, 0, -.4f) }; if (t >= 2) for (auto x : { "asep", "danis", "dika" }) sudah.insert(x); p.pindah(POS[std::min(t, 4)], t == 4 ? -PI / 2 : PI / 2); titik_aman = p.pos(); arah_aman = t == 4 ? -PI / 2 : PI / 2; a.hitam = 1; a.mau_hitam = 0; if (t == 4) { sosok.ada = true; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; } tujuan(); }
}

void Cerita::kata(std::vector<Ucap> u, V3 *arah) {
	for (auto &x : u) antre.push_back(x); manual = arah != nullptr; if (arah) { p.tatap(*arah); p.terkunci = true; menatap = true; } sisa = 0; umur = 0; if (!antre.empty()) { const Ucap &x = antre.front(); a.subtitel(x.siapa, x.teks); sisa = 1.5f + x.teks.size() * .058f; }
}
void Cerita::lanjut() {
	if (antre.empty()) return; auto f = antre.front().lalu; antre.pop_front(); bool habis = antre.empty(); if (habis) { a.sembunyi_subtitel(); if (menatap) { menatap = false; p.lepas_tatap(); p.terkunci = false; } } else { const Ucap &x = antre.front(); a.subtitel(x.siapa, x.teks); sisa = 1.5f + x.teks.size() * .058f; umur = 0; }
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
void Cerita::chat_masuk(const std::string &t) { chat.push_back({ t, false }); s.putar("pesan", .8f); a.kabar("Naya", t); halaman = 1; }

const Janggal *Cerita::terbidik() const {
	if (!hp) return nullptr; Transform3D c = p.kamera->get_global_transform(); V3 f = -c.basis.get_column(2);
	for (const Janggal &j : janggal) { if (j.aktif && !j.aktif()) continue; V3 v = j.pos - c.origin; if (v.length() > j.jauh) continue; if (std::acos(jepit(v.normalized().dot(f), -1, 1)) < j.sudut) return &j; } return nullptr;
}
void Cerita::foto(const Ref<Image> &g) {
	if (tahap >= 10 && b2->jepret(g)) return;
	s.putar("jepret", .8f); a.putih = .55f; const Janggal *j = terbidik(); if (!j) { nanti(.4f, [this]() { if (antre.empty()) kata({ { "Raka", hitung++ % 2 ? "Cuma foto gelap." : "Nggak ada yang aneh di situ.", nullptr } }); }); return; }
	if (punya(j->id)) { kata({ { "Raka", "Yang ini sudah kupotret.", nullptr } }); return; }
	Ref<Image> kecil = g->duplicate(); int w = g->get_width(), h = g->get_height(); kecil = kecil->get_region(Rect2i(int(w * .24f), int(h * .2f), int(w * .52f), int(h * .6f))); kecil->resize(400, 260, Image::INTERPOLATE_BILINEAR); bukti.push_back({ j->id, j->judul, j->isi, ImageTexture::create_from_image(kecil) }); a.kabar("Bukti tersimpan", j->judul); s.putar("berhasil", .35f); std::string id = j->id;
	kata({ { "Raka", j->pikir, [this, id]() { tujuan(); cek_tanya(); if (id == "lantai13" && tahap == 3) { tahap = 4; padam_jalan = true; set_hp(false); a.tujuan(""); teks_tujuan = "-"; nanti(1.2f, [this]() { chat_masuk("kamu masih hadir ya?"); }); nanti(4.0f, [this]() { kata({ { "Raka", "Naya?", [this]() { chat.push_back({ "kamu di mana??", true }); } } }); }); nanti(7.5f, [this]() { chat_masuk("di bawah."); }); nanti(9.5f, [this]() { padam(); }); } } } });
}

void Cerita::padam() {
	s.putar("dengung_gelap", .9f); gelap_x = -300; ukur = .001f; titik_aman = V3(50, 0, -.4f); arah_aman = -PI / 2;
	nanti(6.4f, [this]() { k.lenyap(true); p.guncang = 1; s.putar("padam", 1); s.putar("guntur", .7f); hujan = 1; }); nanti(8.6f, [this]() { kata({ { "Raka", "...Pak Udin?", nullptr }, { "Raka", "Tadi ramai. Barusan di sini ramai.", nullptr } }); });
	nanti(14, [this]() { sosok.ada = true; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; sosok.panggil = .5f; }); nanti(16.5f, [this]() { kata({ { "Raka", "Itu yang manggil. Jangan dijawab. Jangan kena cahayanya.", [this]() { tujuan(); a.kabar("Bersembunyi", "Berdiri di balik lapak, gerobak, atau tembok."); } } }); });
}
void Cerita::tangkap() {
	tertangkap++; sosok.curiga = 0; sosok.ada = false; p.terkunci = true; s.putar("panggil", 1, .9f); a.putih = 1.3f; antre.clear();
	nanti(1.6f, [this]() { a.hitam = 1; a.mau_hitam = 1; a.putih = 0; kata({ { "???", "Raka. Kamu masih di sini?", nullptr } }); }); nanti(4.6f, [this]() { p.pindah(titik_aman, arah_aman); p.terkunci = false; a.laju_hitam = .8f; a.mau_hitam = 0; sosok.pos = V3(6, 0, .5f); sosok.ke = 1; sosok.ada = true; sosok.curiga = 0; a.sembunyi_subtitel(); antre.clear(); });
}

void Cerita::gerak_sosok(float dt) {
	Sosok &x = sosok; if (x.l->is_visible() != x.ada) { x.l->set_visible(x.ada); x.omni->set_visible(x.ada); x.cahaya->set_visible(x.ada); x.o->tampil(x.ada); } if (!x.ada) { x.curiga = 0; tegang = dekati(tegang, 0, 1, dt); return; }
	x.t += dt; V3 r = p.pos() - x.pos; r.y = 0; float jr = r.length(); bool kejar = x.curiga > .22f; V3 tuju = kejar ? p.pos() : x.rute[x.ke]; V3 v = tuju - x.pos; v.y = 0; float j = v.length(); if (!kejar && j < .7f) x.ke = (x.ke + 1) % int(x.rute.size());
	float lj = kejar ? (jr > 3 ? 2.0f : 0) : 1.55f; if (j > .1f) { x.hadap = sudut_dekat(x.hadap, std::atan2(v.x, v.z), kejar ? 3 : 1.6f, dt); x.pos += V3(std::sin(x.hadap), 0, std::cos(x.hadap)) * lj * dt; } x.pos.y = pijak(x.pos.x, x.pos.z);
	x.o->akar->set_transform(letak(x.pos, x.hadap)); x.o->gerak(lj > .1f ? "f_walk_slow_01" : "f_idle_breathe_01", lj > .1f ? lj / 1.05f : 1); x.o->maju(dt);
	float ay = x.hadap + (kejar ? 0 : std::sin(x.t * .9f) * .55f), ap = -.10f + std::sin(x.t * .7f) * .04f; V3 f(std::sin(ay) * std::cos(ap), std::sin(ap), std::cos(ay) * std::cos(ap)); if (kejar) f = (p.pos() + V3(0, 1.1f, 0) - (x.pos + V3(0, 1.25f, 0))).normalized(); V3 t = x.pos + V3(0, 1.25f, 0) + V3(std::sin(x.hadap), 0, std::cos(x.hadap)) * .42f; x.l->set_transform(Transform3D(Basis::looking_at(f), t)); x.cahaya->set_position(t); x.omni->set_position(t + f * .3f);
	V3 ke = p.pos() + V3(0, .95f, 0) - t; float jauh = ke.length(); bool kena = jauh < (p.nyala_senter ? 27.f : 19.f) && (std::acos(jepit(ke.normalized().dot(f), -1, 1)) < .40f || jauh < 1.6f);
	if (kena) { Ref<PhysicsRayQueryParameters3D> q = PhysicsRayQueryParameters3D::create(t, t + ke, LAPIS_KAMERA | LAPIS_LANGKAH); Dictionary h = akar->get_world_3d()->get_direct_space_state()->intersect_ray(q); if (!h.is_empty()) kena = false; }
	x.curiga = jepit(x.curiga + (kena ? dt / campur(.9f, 2.6f, jepit(jauh / 19)) : -dt * .32f), 0, 1); a.putih = std::max(a.putih, x.curiga * x.curiga * .95f); tegang = dekati(tegang, std::max(jepit(1.25f - jr / 26), x.curiga), 1.5f, dt);
	x.panggil -= dt; if (x.panggil < 0) { x.panggil = kejar ? 3.2f : 7 + std::sin(x.t) * 2; s.di("panggil", x.pos + V3(0, 1.5f, 0), 1, 26, kejar ? 1.05f : 1); }
	if (x.curiga >= 1) tangkap();
}

void Cerita::maju(float dt) {
	umur += dt; if (!antre.empty()) { sisa -= dt; if (sisa < (manual ? -2.5f : 0.f)) lanjut(); }
	for (size_t i = 0; i < jadwal.size();) { jadwal[i].first -= dt; if (jadwal[i].first <= 0) { auto f = jadwal[i].second; jadwal.erase(jadwal.begin() + i); f(); } else i++; }
	a.putih = dekati(a.putih, 0, 3, dt);
	if (ukur > 0) { ukur += dt; float t = ukur < 2 ? ukur * .1f : ukur; gelap_x = campur(-260, 70, jepit((t - 2) / 4.4f) * jepit((t - 2) / 4.4f)); if (ukur > 6.6f) { gelap_x = 200; ukur = 0; } }
	nyala_rokok(dt); if (tahap >= 10) b2->maju(dt); else if (tahap >= 4) gerak_sosok(dt); else tegang = dekati(tegang, 0, 1, dt);
	// Interaksi terdekat dengan arah pandang.
	kini = nullptr; if (!hp && !buku && !p.terkunci && !p.sembunyi && !sibuk()) {
		for (Interaksi &t : titik) if (t.id == "kucing") t.pos = k.kucing.pos + V3(0, .3f, 0); float nilai = 0; V3 kp = p.kamera->get_global_position(), f = -p.kamera->get_global_transform().basis.get_column(2);
		for (Interaksi &t : titik) { V3 g = t.pos - p.pos(); g.y = 0; if (g.length() > t.jangkau || (t.aktif && !t.aktif())) continue; if (di_kos && (std::abs(t.pos.y - p.pos().y - 1) > 1.5f || !b2->terjangkau(t.pos))) continue; float c = (t.pos - kp).normalized().dot(f); if (c < .72f) continue; float n = c * 2 - g.length() / t.jangkau * .5f + (sudah.count(t.id) ? 0 : .12f) + (t.id == "mang_asep" || t.id == "bu_danis" || t.id == "gerbang" ? .4f : 0); if (n > nilai) { nilai = n; kini = &t; } }
	}
	a.ajakan("E", p.sembunyi ? "Keluar" : kini ? kini->label : ""); if (hp) { const Janggal *j = terbidik(); a.bidik(true, j ? (punya(j->id) ? j->judul + " (sudah)" : j->judul) : ""); }
}

void Cerita::dokumen(int g, const std::string &j, const std::string &i, std::function<void()> f, const Ref<Texture2D> &t, const std::string &kaki) { dok = true; umur = 0; sesudah_dok = f; p.terkunci = true; a.dokumen(g, j, i, kaki, t); s.putar("klik", .3f); }
void Cerita::beli(bool kos) {
	auto bayar = [this, kos](int harga, int isi, const std::string &nama) { if (uang < harga) { kata({ { "Raka", "Uangku nggak cukup.", nullptr } }); return; } uang -= harga; rokok += isi; sudah.insert("garpit"); s.putar("kunci", .5f, 1.3f); a.kabar("Garpit", nama + ". G untuk mengisap."); if (kos) kata({ { "Raka", "Uangnya kumasukkan ke kaleng.", nullptr }, { "Raka", "Isinya... daun kering semua.", nullptr } }); else { kata({ { "Raka", "Uangnya saya taruh di kaleng, Bu.", nullptr }, { "Raka", "\"Merokok membunuhmu.\" Iya, iya.", nullptr } }); nanti(9, [this]() { if (antre.empty()) kata({ { "Bu Euis", "Lho. Siapa yang naruh daun kering di kaleng uang?", nullptr } }); }); } };
	tanya({ "Ketengan, dua batang  (5.000)", "Sebungkus, dua belas batang  (25.000)", "Nggak jadi" }, { [=]() { bayar(5000, 2, "Dua batang"); }, [=]() { bayar(25000, 12, "Sebungkus, dua belas batang"); }, []() {} });
}
void Cerita::isap() {
	if (p.terkunci || p.sembunyi || hp || buku || sibuk() || bara > 0) return; if (rokok <= 0) { kata({ { "Raka", di_kos ? "Garpitku habis." : "Nggak ada rokok. Di warung Bu Euis biasanya ada.", nullptr } }); return; }
	rokok--; bara = 24; p.merokok = true; s.putar("korek", .7f); nanti(1.2f, [this]() { s.putar("isap", .75f); tenang = 1; takut *= .4f; sosok.curiga *= .3f; }); nanti(4.4f, [this]() { p.merokok = false; }); int n = hitung++; if (!sudah.count("isap1")) { sudah.insert("isap1"); nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Raka", di_kos ? "Tanganku berhenti gemetar. Tapi baunya ke mana-mana." : "Naya paling benci bau cengkih ini.", nullptr } }); }); } else if (di_kos && n % 2) nanti(3.2f, [this]() { if (antre.empty()) kata({ { "Raka", "Sebatang saja. Jangan lama.", nullptr } }); });
}

/** Bara di tangan dan asapnya. */
void Cerita::nyala_rokok(float dt) {
	static OmniLight3D *l = nullptr; static GPUParticles3D *asap = nullptr; tenang = std::max(0.f, tenang - dt / 34); bool ada = bara > 0; if (ada) { bara -= dt; if (bara <= 12 && bara + dt > 12 && di_kos) { b2->h->dengar(p.pos(), 40); if (b2->h->laku == Laku::PERIKSA && antre.empty()) kata({ { "Raka", "Langkahnya berhenti. Dia mencium baunya.", nullptr } }); } }
	if (!l) { l = memnew(OmniLight3D); l->set_color(Color(1, .42f, .14f)); l->set_param(Light3D::PARAM_RANGE, 1.6f); l->set_param(Light3D::PARAM_ENERGY, .5f); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, .4f); akar->add_child(l);
		asap = memnew(GPUParticles3D); asap->set_amount(26); asap->set_lifetime(2.6); asap->set_use_local_coordinates(false); Ref<ParticleProcessMaterial> m; m.instantiate(); m->set_direction(V3(0, 1, 0)); m->set_spread(7); m->set_param_min(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .16f); m->set_param_max(ParticleProcessMaterial::PARAM_INITIAL_LINEAR_VELOCITY, .3f); m->set_gravity(V3(.03f, .05f, 0)); m->set_param_min(ParticleProcessMaterial::PARAM_SCALE, .4f); m->set_param_max(ParticleProcessMaterial::PARAM_SCALE, 1.3f); Ref<Gradient> g; g.instantiate(); g->set_color(0, Color(1, 1, 1, .3f)); g->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture1D> gt; gt.instantiate(); gt->set_gradient(g); m->set_color_ramp(gt); asap->set_process_material(m);
		Ref<Gradient> h; h.instantiate(); h->set_color(0, Color(1, 1, 1, 1)); h->set_color(1, Color(1, 1, 1, 0)); Ref<GradientTexture2D> t; t.instantiate(); t->set_gradient(h); t->set_fill(GradientTexture2D::FILL_RADIAL); t->set_fill_from(V2(.5f, .5f)); t->set_fill_to(V2(.96f, .5f)); Ref<QuadMesh> q; q.instantiate(); q->set_size(V2(.13f, .13f)); Ref<StandardMaterial3D> s; s.instantiate(); s->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); s->set_billboard_mode(BaseMaterial3D::BILLBOARD_PARTICLES); s->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true); s->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, t); s->set_albedo(Color(.8f, .8f, .82f, .5f)); s->set_specular(0); q->set_material(s); asap->set_draw_pass_mesh(0, q); asap->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); akar->add_child(asap); pakai_mata = false; }
	if (ada != pakai_mata) { pakai_mata = ada; l->set_visible(ada); asap->set_visible(true); asap->set_emitting(ada); if (ada) { Node3D *n = memnew(Node3D); Kit k(n); k.silinder("kertas", W(0xf2eee2), V3(0, 0, 0), V3(0, .06f, 0), .0042f, -1, 8); k.silinder("kertas", W(0xc98a3a), V3(0, -.022f, 0), V3(0, 0, 0), .0044f, -1, 8); k.bola("bintang", Color(1, .3f, .1f, 1), V3(0, .061f, 0), V3(.004f, .004f, .004f), 6); k.jadi(false); p.badan->pegang(n, true, Transform3D(Basis::from_euler(V3(.3f, 0, 1.2f)), V3(.1f, -.03f, .035f))); } else p.badan->lepas(); }
	else if (!l->is_visible() && ada) l->set_visible(true); else if (l->is_visible() && !ada) l->set_visible(false);
	if (ada) { V3 t = p.badan->tulang("R Finger1"); l->set_position(t + V3(0, .04f, 0)); asap->set_position(t + V3(0, .05f, 0)); l->set_param(Light3D::PARAM_ENERGY, .32f + .16f * std::sin(umur * 7) * std::sin(umur * 3)); }
}
