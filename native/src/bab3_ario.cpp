// Kos Ario: sesuatu yang hanya bergerak saat sepi, dan pemutar kaset yang harus terus diputar.
#include "bab3.h"
#include <godot_cpp/classes/os.hpp>

namespace {
const V3 KASET(1.66f, .765f, -1.55f), LEMARI(-1.1f, 0, -3.95f), KURSI_A(.15f, 0, -2.75f), TELEPON(1.6f, .76f, -2.02f);
struct Ario : Tempat3 {
	enum { LORONG, KELUAR, AJAK, CERITA, PUTAR, PILIH, TEMANI, KUSUT, USAI, GANTI, SELESAI };
	Ario(Bab3 &b) : Tempat3(b, 0, "ario", "Ario") {}
	float pegas = .5f, jarak = 0, langkah_ = 0, buka = 0, obrol = 0, petik = 0, napas = 0, gulung = 0; int babak = 0, baris = 0; bool gelap = false; Node3D *engkol = nullptr, *pk = nullptr, *pn = nullptr, *layar = nullptr; int LS = 0, LK = 0, LM = 0; Light3D *l_putar = nullptr; Transform3D dk, dn; V3 tuju;

	void bangun() {
		GayaRuang g; g.w = 3.9f; g.d = 4.8f; g.px = -.9f; g.l = 5; g.dinding = "plester_biru"; g.cat = W(0x9fb0b8, .5f); g.lantai = "ubin"; g.c_lantai = W(0x8d8a80, .5f); r = std::make_unique<Ruang>(c, V3(600, 0, 0), g); Kit &k = r->k;
		LS = r->bohlam(V3(g.px, 2.42f, 2.2f), W(0xffd9a0), 2.1f, 6.5f, true); LK = r->bohlam(V3(.1f, 2.2f, -2.2f), W(0xffc27a), 1.9f, 6.5f, true); LM = r->bohlam(V3(-.3f, 1.5f, -4.62f), W(0x4d6fae), .55f, 5, false, 0); r->lampu[LM].rusak = 0; k.lampu(V3(g.px + .5f, 2.1f, 3.9f), W(0x7d93b8), .55f, 5.5f, true, 0); k.lampu(V3(-.9f, .09f, .22f), W(0xffb468), .5f, 1.7f, false, .02f); // sisa cahaya jalan dari ujung lorong, dan lampu kamar yang bocor dari bawah pintu
		k.benda("sensor_gerak", V3(g.px + .74f, 2.1f, 2.2f), -PI / 2); k.benda("jendela_nako", V3(-.05f, 1.62f, -4.79f)); k.benda("gorden", V3(-.05f, 1.62f, -4.7f)); k.kotak("plastik", W(0x33507e, .3f), -.55f, .45f, 1.0f, 2.2f, -4.795f, -4.79f, 0);
		Node3D *lm = k.benda("lemari_kayu", V3(-1.4f, 0, -4.78f)); k.padat(-1.9f, -.9f, 0, 1.96f, -4.8f, -4.2f); pk = cari_simpul(lm, "pintu_kiri"); pn = cari_simpul(lm, "pintu_kanan"); if (pk) dk = pk->get_transform(); if (pn) dn = pn->get_transform();
		k.benda("kasur_lantai", V3(1.3f, 0, -4.76f)); k.padat(.7f, 1.95f, 0, .3f, -4.8f, -2.85f, false); k.benda("meja_belajar", V3(1.93f, 0, -1.6f), -PI / 2); k.padat(1.4f, 1.95f, 0, .8f, -2.1f, -1.1f, false); k.benda("kursi_kayu", KURSI_A, .8f); k.padat_putar(KURSI_A + V3(0, .4f, 0), V3(.44f, .8f, .44f), .8f);
		k.benda("gitar", V3(-1.72f, 0, -1.7f), PI / 2); k.benda("poster", V3(-1.94f, 1.65f, -2.6f), PI / 2); k.benda("gantungan_baju", V3(.9f, 0, -.02f), PI); k.benda("sampah_kos", V3(1.2f, 0, -.5f), 1); k.benda("kalender", V3(1.93f, 1.75f, -2.6f), -PI / 2); k.benda("lemari_plastik", V3(1.6f, 0, -.35f), -PI / 2); k.benda("sepatu_kos", V3(g.px + .6f, 0, .55f), 2.6f); k.benda("stopkontak", V3(1.945f, .35f, -.95f), -PI / 2); k.benda("galon_dispenser", V3(-1.7f, 0, -.35f), PI / 2);
		Node3D *kst = k.benda("pemutar_kaset", KASET, -PI / 2); engkol = cari_simpul(kst, "engkol"); k.benda("pena", V3(1.52f, .77f, -1.98f), 0); k.benda("gelas_belimbing", V3(1.7f, .765f, -1.2f)); layar = k.benda("hp", TELEPON, -PI / 2 + .3f); k.jadi(); l_putar = k.lampu(KASET + V3(-.34f, .36f, .05f), W(0xff8a30), 0, 3.4f, true, 0);
		Sosok *s = new Sosok(r->akar, "makhluk/alpa_a"); sosok.push_back(s);
		r->titik("a_ketuk", V3(g.px, 1.25f, .1f), 1.6f, "Ketuk", [this]() { c.p.terkunci = true; c.p.fokus(di(V3(-.8f, 1.58f, 2.75f)), di(V3(-.9f, 1.5f, .2f)), 62, 2.4f, .4f); c.nanti(.9f, [this]() { c.p.pindah(di(V3(-.8f, 0, 2.75f)), PI); }); ke(KELUAR); }, [this]() { return aktif(LORONG); }, "ketuk");
		r->titik("a_putar", KASET + V3(-.1f, .05f, 0), 1.5f, "Putar engkol", [this]() { putar(); }, [this]() { return kamar() && !gelap_kusut() && pegas < .9f; }, "-");
		r->titik("a_kusut", KASET + V3(-.1f, .06f, 0), 1.5f, "Betulkan pitanya", [this]() { kusut(); }, [this]() { return aktif(KUSUT); }, "-");
		r->titik("a_gitar", V3(-1.6f, .75f, -1.7f), 1.5f, "Petik gitar", [this]() { petik = 3.4f; }, [this]() { return kamar() && petik <= 0; }, "gapai");
		r->titik("a_ganti", TELEPON, 1.5f, "Angkat sebagai Ario", [this]() { ganti(); }, [this]() { return aktif(PILIH); }, "ambil");
		r->titik("a_temani", KURSI_A + V3(0, 1.0f, 0), 1.45f, "Kasih HP-nya ke Ario", [this]() { temani(); }, [this]() { return aktif(PILIH); }, "beri");
		r->titik("a_pulang", V3(g.px, 1.05f, -.06f), 1.4f, "Pintu keluar", [this]() { b.pulang(); }, [this]() { return aktif(SELESAI); });
	}
	bool aktif(int f) const { return c.tahap == Bab3::ARIO && r && fase == f; } bool kamar() const { return c.tahap == Bab3::ARIO && r && (fase == PUTAR || fase == PILIH || fase == TEMANI || fase == KUSUT); } bool gelap_kusut() const { return fase == KUSUT; }
	bool main() const { return pegas > 0 && fase != KUSUT && fase != LORONG && fase != KELUAR && fase != AJAK; }
	bool tenang() const { return main() || petik > 0 || (fase == KUSUT && napas > 0); }

	void masuk() override {
		if (!r) bangun(); c.p.pindah(di(V3(-.9f, 0, 4.4f)), PI); pegas = .42f; jarak = buka = petik = 0; babak = baris = 0; gelap = false; r->pintu.paksa(0); r->keluar.paksa(0); r->lampu[LS].mau = r->lampu[LS].kini = 0; r->lampu[LK].mau = 1; r->lampu[LM].mau = .4f; sosok[0]->hilang(); taruh("ario", V3(-.9f, 0, -1.0f), 0, "m_idle_neutral_03"); P("ario").tampil(false); if (layar) layar->set_visible(true); ke(LORONG);
		c.nanti(2.2f, [this]() { c.s.di("sensor_klik", di(V3(-.2f, 2.1f, 2.2f)), .9f, 12); }); c.nanti(3.2f, [this]() { if (fase == LORONG) ucap("Aku", "Sensornya klik. Lampunya nggak nyala. Rusak, mungkin."); });
	}
	void putar() { V3 p = di(KASET), m = di(V3(1.02f, 1.32f, -1.55f)); Node3D *e = engkol; Tugas q = tugas_engkol(c, e, p + V3(-.12f, .06f, 0), V3(-1, 0, 0), .045f, m, [this](float d) { pegas = std::min(1.f, pegas + d * .021f); return pegas >= .985f ? 1.f : std::min(.98f, pegas); }); q.selesai = [this]() { c.s.di("kaset_putar", di(KASET), .8f, 8); if (fase == PUTAR) sesudah_putar(); }; c.beri_tugas(std::move(q)); }
	void sesudah_putar() {
		c.kata({ { "Ario", "...Nah. Gitu.", nullptr }, { "Ario", "Itu kaset nyokap. Dulu diputer tiap gue mau tidur.", nullptr }, { "Aku", "Yang di lemari itu apa?", nullptr }, { "Ario", "Nggak tahu. Awalnya cuma pintunya doang yang kebuka.", nullptr }, { "Ario", "Makanya gue gitaran terus. Bukan karena jago.", [this]() { c.s.di("getar_hp", di(TELEPON), 1, 10); } }, { "Ario", "...Tuh. Bokap. Tiap malam, jam segini.", nullptr }, { "Ario", "Udah empat puluh malam nggak gue angkat. Titip dong, Fan. Bilang aja ini gue. Suara kita mirip.", [this]() { ke(PILIH); } } }, P("ario").muka());
	}
	/** Menjawab memakai namanya: cepat, dibayar, dan Ario berhenti dikenali. */
	void ganti() {
		ke(GANTI); if (layar) layar->set_visible(false); c.p.set_hp(false); c.s.hentikan_ruang(); pegas = 1; P("ario").tatap = 1;
		c.kata({ { "Bapak Ario", "Ario?", nullptr }, { "Aku", "Iya, Pak. Ini Ario.", [this]() { r->lampu[LK].rusak = .8f; } }, { "Bapak Ario", "Akhirnya. Kamu sehat?", nullptr }, { "Aku", "Sehat, Pak.", nullptr }, { "Bapak Ario", "...Kamu biasanya batuk dulu kalau bohong.", [this]() { r->lampu[LK].rusak = .3f; } }, { "Bapak Ario", "Ya sudah. Yang penting diangkat. Bapak bisa tidur.", [this]() { c.s.putar("tutup_telepon", .8f); if (layar) layar->set_visible(true); } },
			{ "Ario", "Dia percaya?", nullptr }, { "Aku", "Percaya.", nullptr }, { "Ario", "Oh.", [this]() { P("ario").o->raut("sedih", .8f); } }, { "Ario", "Bagus, deh.", [this]() { r->lampu[LK].rusak = 0; selesai(false); usai(); } } }, P("ario").muka());
	}
	void temani() {
		c.kata({ { "Ario", "Lah, kok ke gue?", nullptr }, { "Aku", "Aku yang jaga kasetnya. Kamu yang ngomong.", nullptr }, { "Ario", "...", [this]() { P("ario").o->raut("takut", .7f); } }, { "Ario", "Kalau berhenti gue nggak bisa ngomong, Fan. Sumpah. Jangan sampai berhenti.", [this]() { if (layar) layar->set_visible(false); babak = 0; mulai_babak(); } } }, P("ario").muka());
	}
	void mulai_babak() { ke(TEMANI); baris = 0; obrol = -1.2f; jarak = 0; pegas = std::max(pegas, .5f); sosok[0]->hilang(); if (babak == 1) { c.nanti(3.4f, [this]() { gelap = true; r->lampu[LK].mau = 0; c.s.putar("lampu_mati", .9f); c.s.putar("sting", .5f); }); } if (babak == 2) c.nanti(6.5f, [this]() { if (fase == TEMANI && babak == 2) { ke(KUSUT); gulung = 0; napas = 5; pegas = 0; c.s.di("kaset_henti", di(KASET), 1, 10); ucap("Ario", "Pitanya! Fan, pitanya kusut. Pakai pulpen!"); c.nanti(2.6f, [this]() { ucap("Aku", "Nyanyi, Yo. Apa aja. Jangan sepi."); }); } }); }
	void kusut() {
		V3 p = di(KASET) + V3(-.02f, .075f, 0); c.p.fokus(di(V3(1.12f, 1.24f, -1.55f)), p, 44, 3.6f, .05f); c.p.tangan->pegang(KANAN, "pena"); auto s = std::make_shared<float>(0.f); Tugas q; q.id = "pita"; q.petunjuk = "Tahan klik kiri, putar tetikus melingkar      E  lepas"; q.n = gulung;
		q.maju = [this, p, s](Tugas &t, float dt) { float d = t.tekan && t.t > .5f ? jepit((std::cos(*s) * t.geser.x + std::sin(*s) * t.geser.y) * 7.5f, -13 * dt, 13 * dt) : 0; *s += d; gulung += std::abs(d) / 46; t.n = gulung; if (int(*s * 1.4f) != int((*s - d) * 1.4f)) c.s.di("kaset_gulung", p, .5f, 6, 1.25f);
			Sikap k; k.jari = V3(-.3f + std::sin(*s) * .1f, .1f, -.9f); k.telapak = V3(-.55f, -.7f, -.2f); k.g = "jepit"; c.p.tangan->ujung_ke(KANAN, p + V3(-.02f, std::cos(*s) * .006f, std::sin(*s) * .006f), V3(), k, 24); Sikap l; l.p = c.p.tangan->ke_kamera(p + V3(-.04f, .02f, -.1f)); l.jari = V3(.35f, -.1f, -1); l.telapak = V3(.4f, -.9f, 0); l.g = "cubit"; c.p.tangan->sikap(KIRI, l, 8); if (t.aksi && t.t > .5f) c.akhiri_tugas(false); };
		q.bot = [s](Tugas &t, float dt) { t.tekan = true; t.geser = V2(std::cos(*s), std::sin(*s)) * dt * 1.4f; };
		q.selesai = [this]() { pegas = 1; c.s.di("kaset_putar", di(KASET), 1, 9); c.s.putar("berhasil", .3f); r->lampu[LK].mau = 1; gelap = false; ke(USAI); P("ario").o->raut("takut", 0);
			c.nanti(1.2f, [this]() { c.kata({ { "Bapak Ario", "Itu lagu ibumu.", nullptr }, { "Ario", "Iya, Pak. Masih Ario simpan.", nullptr }, { "Bapak Ario", "Kapan pulang?", nullptr }, { "Ario", "Sabtu. Ario sendiri yang pulang. Nggak dititipin.", [this]() { P("ario").o->raut("senyum", .8f); } }, { "Bapak Ario", "Bapak tunggu.", [this]() { c.s.putar("tutup_telepon", .8f); if (layar) layar->set_visible(true); c.s.di("pintu_kayu_tutup", di(LEMARI + V3(0, 1, 0)), .5f, 8, 1.3f); } }, { "Ario", "Lu nggak ngapa-ngapain, ya. Cuma muter engkol.", nullptr }, { "Aku", "Iya.", nullptr }, { "Ario", "Nggak ada yang pernah nemenin gue segitu lama, Fan.", [this]() { selesai(true); usai(); } } }, P("ario").muka()); }); };
		c.beri_tugas(std::move(q));
	}
	void usai() { jarak = 0; sosok[0]->hilang(); ke(SELESAI); r->lampu[LS].mau = T() ? 1.f : 0; }
	bool T() { return c.T("Ario").temani; }
	void tertangkap() { V3 ar = sosok[0]->pos + V3(0, 1.5f, 0) - c.p.mata(); int f = fase; sosok[0]->hilang(); c.p.tangan->pegang(KANAN, nullptr); b.jatuh(ar, [this, f]() { jarak = buka = 0; pegas = .75f; gelap = false; r->lampu[LK].mau = 1; if (f == KUSUT) { gulung = 0; babak = 2; } if (f == TEMANI || f == KUSUT) mulai_babak(); else ke(f); }); }

	void maju(float dt) override {
		Pelaku &q = P("ario"); Sosok *s = sosok[0]; petik = std::max(0.f, petik - dt); if (c.a.hitam > .9f && fase != LORONG) return;
		if (fase == KELUAR) { if (tf > 1.4f && r->pintu.mau < .5f) { r->pintu.mau = 1; c.s.di("pintu_kayu_buka", di(V3(-.9f, 1, 0)), .9f, 10); q.tampil(true); q.jalan({ di(V3(-.9f, 0, .9f)) }, .95f, [this]() { r->lampu[LS].mau = 1; c.s.di("sensor_klik", di(V3(-.2f, 2.1f, 2.2f)), 1, 12); P("ario").balik(c.p.pos()); c.nanti(.8f, [this]() { lampu(); }); }); c.p.terkunci = true; } }
		if (fase == AJAK && lk().z < -.75f) { r->pintu.mau = 0; c.s.di("pintu_kayu_tutup", di(V3(-.9f, 1, 0)), .8f, 10); c.titik_aman = di(V3(-.6f, 0, -1.1f)); c.arah_aman = PI * .8f; ke(CERITA); q.ikut_tanah = false; c.nanti(1.0f, [this]() { c.kata({ { "Ario", "Duduk di mana aja. Asal jangan di depan lemari.", nullptr }, { "Aku", "Kenapa lemarinya?", nullptr }, { "Ario", "Dengerin musiknya aja, Fan.", [this]() { pegas = std::min(pegas, .16f); } } }, P("ario").muka()); }); }
		// Jendela pemutarnya ikut redup bersama pegasnya; saat lampu mati, itu satu-satunya cahaya.
		if (l_putar) { float e = gelap ? .12f + .5f * halus(0, .55f, pegas) : .08f; if (fase == KUSUT) e = .16f + .3f * std::max(0.f, napas / 5.2f); l_putar->set_param(Light3D::PARAM_ENERGY, dekati(l_putar->get_param(Light3D::PARAM_ENERGY), e * (.93f + .07f * std::sin(r->t * 9)), 5, dt)); }
		// Per kaset mengendur; nadanya turun lebih dulu, jadi pemain selalu diberi tahu.
		if (main() && c.antre.empty() && !c.tugas) pegas = std::max(0.f, pegas - dt / (fase == PILIH ? 75.f : fase == CERITA ? 26.f : 21.f - babak * 2.f)); if (fase == CERITA && pegas <= 0 && tf > 3) { ke(PUTAR); c.s.di("kaset_henti", di(KASET), 1, 10); ucap("Ario", "Kasetnya. Fan. Engkolnya, puter!"); q.o->raut("takut", 1); }
		if (fase == KUSUT) { if (napas > 0) { napas -= dt; if (napas <= 0) napas = -1.9f; } else { napas += dt; if (napas >= 0) { napas = 5.2f; static const char *L[] = { "~ Lampu kecil, jangan padam dulu... ~", "~ Anak Ibu belum pulang... ~", "~ Kalau malam kepanjangan... ~", "~ Sebut namamu pelan-pelan... ~" }; b.ucap("Ario", L[baris++ % 4]); q.o->bicara(4); } } }
		// Yang keluar dari lemari hanya maju saat sunyi.
		bool bahaya = kamar() && c.antre.empty() && fase != PILIH; if (bahaya && !tenang()) { langkah_ += dt; q.o->raut("takut", 1); if (langkah_ > (jarak <= 0 ? .9f : 1.25f)) { langkah_ = 0; jarak += 1; if (jarak == 1) c.s.di("pintu_kayu_buka", di(LEMARI + V3(0, 1, 0)), .8f, 9, .7f); else { c.s.di("tulang", s->pos + V3(0, 1, 0), .9f, 10, .8f); c.s.di("langkah_dia", s->pos, .7f, 9); r->lampu[LK].kini *= .2f; } } } else langkah_ = std::max(0.f, langkah_ - dt * .5f);
		if (!bahaya && fase != TEMANI) jarak = std::max(0.f, jarak - dt); buka = dekati(buka, jarak > 0 ? 1 : 0, jarak > 0 ? 2.2f : 1.1f, dt); if (pk) pk->set_transform(dk * Transform3D(Basis(V3(0, 1, 0), -buka * 1.5f), V3())); if (pn) pn->set_transform(dn * Transform3D(Basis(V3(0, 1, 0), buka * 1.2f), V3()));
		const V3 sasar = di(KURSI_A) + V3(-.1f, 0, -.1f); V3 a = di(LEMARI + V3(-.25f, 0, -.35f)); float n = jepit((jarak - 1) / 6.f), L = (sasar - a).length(); if (jarak >= 1 && bahaya) { V3 m = a.lerp(sasar, n * (L - .42f) / L); V3 d = sasar - m; s->pos = m; s->hadap = std::atan2(d.x, d.z); if (!s->ada) s->taruh(m, s->hadap, "berdiri"); s->pose(n > .55f ? "berdiri_condong" : "berdiri", .05f); if (n >= 1 && !b.dia->menerkam) tertangkap(); } else if (s->ada && jarak < 1) s->hilang();
		if (fase == TEMANI && main() && c.antre.empty()) { q.o->raut("takut", .25f); obrol += dt; static const std::vector<std::vector<std::pair<const char *, const char *>>> O = { { { "Ario", "...Halo, Pak." }, { "Bapak Ario", "Ario? Ini benar Ario?" }, { "Ario", "Iya. Beneran. Bukan temen Ario." }, { "Bapak Ario", "Suaramu berubah, Nak." }, { "Ario", "Udah lama nggak dipakai buat ngomong sama Bapak." } }, { { "Bapak Ario", "Kamu makan teratur?" }, { "Ario", "Makan, Pak. ...Lampunya. Fan, lampunya mati." }, { "Ario", "Kasetnya aja. Jangan lihat lemarinya." }, { "Bapak Ario", "Itu siapa di sebelahmu?" }, { "Ario", "Temen. Dia yang jagain Ario malam ini." } }, { { "Bapak Ario", "Bapak dengar ada musik." }, { "Ario", "Iya, Pak. Itu..." }, { "Ario", "Itu kaset yang..." } } }; const auto &o = O[babak];
			if (baris < int(o.size()) && obrol > baris * 4.3f) { ucap(o[baris].first, o[baris].second); if (std::string(o[baris].first) == "Ario") q.o->bicara(2); baris++; } if (baris >= int(o.size()) && obrol > baris * 4.3f && babak < 2) { babak++; mulai_babak(); } }
		if (layar && fase == PILIH && std::fmod(tf, 4.f) < dt) c.s.di("getar_hp", di(TELEPON), .8f, 8);
	}
	void lampu() {
		c.p.lepas_fokus(); c.kata({ { "Ario", "Lu ngapain gelap-gelapan?", nullptr }, { "Aku", "Lampunya nggak nyala.", nullptr }, { "Ario", "Nyala, kok. Nih.", [this]() { P("ario").jalan({ di(lk() + V3(0, 0, -.95f)) }, .7f, nullptr); c.nanti(1.1f, [this]() { r->lampu[LS].mau = 0; r->lampu[LS].kini = .1f; c.s.di("sensor_klik", di(V3(-.2f, 2.1f, 2.2f)), 1, 12); c.s.putar("sting_sadar", .4f); }); } }, { "Ario", "...Barusan nyala.", nullptr }, { "Aku", "Matinya pas dia berdiri di depanku.", [this]() { tandai("uji_ario"); } }, { "Ario", "Masuk, deh. Di luar sepi. Gue nggak kuat sepi.", [this]() { ke(AJAK); c.p.terkunci = false; Pelaku &q = P("ario"); q.jalan({ di(V3(-.9f, 0, .6f)), di(V3(-.9f, 0, -.7f)), di(V3(-.3f, 0, -2.0f)), di(KURSI_A + V3(.3f, 0, .3f)) }, 1.15f, [this]() { Pelaku &q = P("ario"); q.taruh(di(KURSI_A + V3(0, 0, .02f)), .8f, "m_sit_chair_idle_neutral_01"); q.diam = "m_sit_chair_idle_neutral_01"; }); r->lampu[LS].mau = 1; } } }, P("ario").muka());
	}
	std::string tujuan() override {
		switch (fase) { case LORONG: return "Ketuk pintu kamar Ario"; case AJAK: return "Masuk ke kamar Ario"; case PUTAR: return "Putar engkol pemutar kaset"; case PILIH: return "Titipan Ario: angkat telepon bapaknya, bilang ini Ario      +20.000"; case TEMANI: return "Jangan sampai kasetnya berhenti"; case KUSUT: return "Gulung pita kasetnya"; case SELESAI: return "Kembali ke gang"; default: return ""; }
	}
	Bab::Saran saran() override {
		auto s = diam(); if (c.sibuk() || c.p.terkunci) return s; switch (fase) { case LORONG: return S(V3(-.9f, 0, .75f), "a_ketuk"); case AJAK: return S(V3(-.4f, 0, lk().z > -.4f ? -.9f : -1.4f)); case PUTAR: return S(V3(1.0f, 0, -1.55f), "a_putar"); case PILIH: return b.pilih_ganti ? S(V3(1.05f, 0, -1.9f), "a_ganti") : S(V3(.5f, 0, -1.9f), "a_temani"); case TEMANI: if (c.lengah && !c.tertangkap) return s; if (pegas < .42f) return S(V3(1.0f, 0, -1.55f), "a_putar"); s = S(V3(.95f, 0, -1.55f)); return s; case KUSUT: return S(V3(1.0f, 0, -1.55f), "a_kusut"); case SELESAI: return S(V3(-.9f, 0, -.7f), "a_pulang"); } return s;
	}
	void suara(float dt) override {
		float n = jepit(pegas / .3f); bool m = main() && c.a.hitam < .9f; c.s.sumber_tetap("musik_kotak", di(KASET), m ? .5f : 0, 9, .5f + .5f * std::sqrt(n)); c.s.sumber_tetap("gitar_petik", di(V3(-1.6f, .8f, -1.7f)), petik > 0 ? .7f : 0, 9, 1); c.s.lapis("napas_dia", jarak >= 1 && !tenang() ? .55f : 0, 2.5f); c.s.lapis("musik_intai", (fase == TEMANI && pegas < .2f) || fase == KUSUT ? .28f : 0, 1);
	}
	void adegan(const std::string &n) override { if (n == "ario_kamar" || n == "ario_lemari") { r->pintu.paksa(0); taruh("ario", KURSI_A, .8f, "m_sit_chair_idle_neutral_01"); c.p.pindah(di(V3(.9f, 0, -1.2f)), PI); c.p.yaw = .75f; ke(TEMANI); pegas = n == "ario_kamar" ? 1 : 0; babak = n == "ario_kamar" ? 0 : 1; obrol = 0; if (n == "ario_lemari") jarak = 3; } if (n == "ario_engkol") { adegan("ario_kamar"); pegas = .3f; putar(); } }
};
}
std::unique_ptr<Tempat3> buat_ario(Bab3 &b) { return std::make_unique<Ario>(b); }
