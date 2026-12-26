// Bab 3, EMPAT PINTU: gang kosong, empat tempat dengan urutan bebas, lalu meja Mas Jono.
#include "bab3.h"
#include "gang.h"
#include "vario.h"
#include <godot_cpp/classes/os.hpp>
#include <godot_cpp/classes/world3d.hpp>

namespace {
const char *NAMA[4] = { "Ario", "Fadhlan", "Alifio", "Zharif" };
const V3 KURSI(-42.03f, 1.2f, 5.84f), TENGAH(-41.75f, 1.1f, 4.4f);
/** Daftar menyusuri gang dari ujung ke ujung, sampai ke depan semua pintu. */
const std::vector<V3> RUTE = { V3(-45, 0, .2f), V3(-36, 0, -.4f), V3(-27, 0, .5f), V3(-18, 0, -.3f), V3(-9, 0, .4f), V3(2, 0, -.2f), V3(12, 0, .4f), V3(22, 0, -.3f), V3(33, 0, .3f), V3(22, 0, .6f), V3(12.4f, 0, -4), V3(12.2f, 0, -12), V3(11, 0, -18.4f), V3(5, 0, -19.4f), V3(-.4f, 0, -18.4f), V3(-1.4f, 0, -12), V3(-1.4f, 0, -5), V3(-12, 0, -.4f), V3(-24, 0, .4f), V3(-36, 0, .3f) };
V3 jauh_dari(V3 p) { V3 b = RUTE[0]; float n = -1; for (const V3 &q : RUTE) { float j = (q - p).length(); float w = j < 26 ? j : 52 - j; if (w > n) { n = w; b = q; } } return b; }
}

Tempat3::Tempat3(Bab3 &bb, int n, const std::string &i, const std::string &nm) : b(bb), c(bb.c), no(n), id(i), nama(nm) {}
void Tempat3::ke(int f) { fase = f; tf = 0; c.tujuan(); }
void Tempat3::ucap(const std::string &s, const std::string &x) { b.ucap(s, x); }
void Tempat3::taruh(const std::string &n, V3 p, float h, const std::string &k) { Pelaku &x = c.P(n); x.ikut_tanah = false; x.baring = false; x.lihat_titik = false; x.taruh(di(p), h, k); }
/** Menggantikan orangnya tercatat dan dibayar. Menemaninya tidak pernah muncul di mana pun. */
void Tempat3::selesai(bool temani) {
	tandai("selesai_" + id); Teman &x = c.T(nama); if (temani) { x.temani = true; c.ubah_hadir(nama, 6); } else { x.ganti = true; c.ubah_hadir(nama, -12); c.uang += 20000; c.a.kabar("Titipan selesai", nama + ": HADIR, 23.17      +20.000"); c.s.putar("berhasil", .4f); c.nanti(2.2f, [this]() { c.chat_masuk(nama + ": hadir"); }); } c.tujuan();
}

/** Arah depan pintu: rumah di Tanjakan menghadap +x, sisanya menghadap jalan. */
static float depan_pintu(V3 q) { return q.x < -6 && q.z < -8 ? PI / 2 : q.z > 0 ? PI : 0; }
Bab3::Bab3(Cerita &cc) : Bab(cc) {
	pilih_ganti = OS::get_singleton()->has_environment("GANTI"); cahaya = { .16f, .012f, 0, 0, Color(.05f, .06f, .09f), 1.05f, .3f, Color(.47f, .54f, .69f) }; dia = new Sosok(c.akar, "monster/alpa");
	tempat[0] = buat_ario(*this); tempat[1] = buat_fadhlan(*this); tempat[2] = buat_alifio(*this); tempat[3] = buat_danis(*this);
	auto rumah = [&](const char *n, V3 lain) { auto i = c.d.titik.find(n); return i == c.d.titik.end() ? lain : i->second; }; tempat[0]->muka = V3(-47, 1.2f + pijak(-47, -3.6f), -4.35f); tempat[1]->muka = rumah("rumah23", V3(-22, 1.2f, 4.4f)); tempat[2]->muka = rumah("rumah31", V3(30, 1.2f, 4.4f)); tempat[3]->muka = rumah("rumah18", V3(-12, 1.2f, 4.4f));
	static const char *LB[] = { "Naik ke Kos Ario", "Masuk Kos Fadhlan", "Masuk Kos Alifio", "Masuk Rumah Danis" }, *PP[] = { "KOS ARIO\nlantai 2, naik lewat samping", "KOS FADHLAN\nterima putra, tenang", "KOS ALIFIO\ncuci cetak foto hitam putih", "RUMAH DANIS" }; Kit k(c.latar ? c.latar : c.akar);
	for (int i = 0; i < 4; i++) { V3 q = tempat[i]->muka; Di d(k, q, depan_pintu(q)); k.kotak("papan", W(i == 3 ? 0x2f4a3a : 0x2a2f3a, .3f), -.98f, -.42f, .42f, .74f, .0f, .03f); k.tulis(PP[i], V3(-.7f, .58f, .034f), .5f, .24f, W(0xe8dfc4), i == 3 ? "judul" : "papan"); c.tambah("pintu3_" + std::to_string(i), q, 2.5f, LB[i], [this, i]() { masuk(ARIO + i); }, [this, i]() { return c.tahap == LUAR && !ya("selesai_" + tempat[i]->id); }, "buka"); }
	k.jadi(true); V3 mj = c.d.titik["meja_jono"]; c.tambah("meja3", mj + V3(.2f, .3f, 0), 3.2f, "Duduk bersama mereka", [this]() { c.tahap = WARUNG; warung(); }, [this]() { return c.tahap == LUAR && sudah_selesai() == 4; }, "-"); kursi_gang();
}
Bab3::~Bab3() { for (auto &x : tempat) x.reset(); for (Sosok *s : murid) delete s; delete dia; }
void Bab3::bersih() { c.saat_dijawab = nullptr; c.daftar->tuli = false; for (auto &x : tempat) if (x->r) x->r->tampil(false); for (Node3D *n : kursi) if (n) n->queue_free(); for (Sosok *s : murid) s->b->akar->queue_free(); dia->b->akar->queue_free(); if (meja_) meja_->queue_free(); for (auto &x : c.tokoh) { x.second->baring = false; x.second->ikut_tanah = true; } }
int Bab3::sudah_uji() const { int n = 0; for (auto s : { "uji_ario", "uji_fadhlan", "uji_alifio", "uji_zharif" }) n += ya(s); return n; }
int Bab3::sudah_selesai() const { int n = 0; for (auto s : { "selesai_ario", "selesai_fadhlan", "selesai_alifio", "selesai_danis" }) n += ya(s); return n; }
/** Ucapan yang tidak menghentikan permainan: tidak masuk antrean, jadi tangan tetap bebas. */
void Bab3::ucap(const std::string &s, const std::string &x) { if (!c.antre.empty()) return; c.susul([this, s, x]() { int n = ++n_ucap; c.ucapkan({ s, x, nullptr }); c.nanti(std::max(1.7f + x.size() * .055f, c.sisa), [this, n]() { if (n == n_ucap && c.antre.empty()) c.a.sembunyi_subtitel(); }); }); }

/** Kursi kuliah kosong yang bertambah di gang setiap kali sebuah pintu ditutup. Semuanya menghadap ke kamu bila tidak dilihat. */
void Bab3::kursi_gang() {
	static const std::vector<V3> P[4] = { { V3(-24, 0, 2.2f), V3(-22.8f, 0, 2.2f), V3(-24, 0, 1.2f), V3(-15.5f, 0, -1.9f), V3(-14.3f, 0, -1.9f) }, { V3(1.2f, 0, 1.9f), V3(2.4f, 0, 1.9f), V3(3.6f, 0, 1.9f), V3(1.2f, 0, 2.9f), V3(2.4f, 0, 2.9f), V3(-31, 0, -1.8f), V3(-29.8f, 0, -1.8f) }, { V3(17, 0, 1.8f), V3(18.2f, 0, 1.8f), V3(19.4f, 0, 1.8f), V3(-6, 0, 2.0f), V3(-7.2f, 0, 2.0f), V3(-6, 0, 3.0f), V3(-38, 0, -2.4f) }, { V3(-37.2f, 0, 2.6f), V3(-36, 0, 2.6f), V3(-34.8f, 0, 2.6f), V3(-37.2f, 0, 1.6f), V3(-36, 0, 1.6f), V3(-34.8f, 0, 1.6f), V3(-40, 0, -1.6f), V3(-38.8f, 0, -1.6f), V3(-28, 0, 1.5f) } };
	for (int g = 0; g < 4; g++) { kursi[g] = memnew(Node3D); c.akar->add_child(kursi[g]); for (V3 q : P[g]) { q.y = pijak(q.x, q.z); Node3D *n = muat_benda("kursi_kuliah"); n->set_position(q); kursi[g]->add_child(n); } kursi[g]->set_visible(false); }
	const char *J[] = { "makhluk/alpa_a", "makhluk/alpa_b", "makhluk/alpa_c" }; for (int i = 0; i < 3; i++) murid.push_back(new Sosok(c.akar, J[i]));
}
void Bab3::mulai(int th) {
	for (auto &x : tempat) if (x->r) x->r->tampil(false); dia->hilang(); c.p.set_senter(false); c.k.lenyap(true); c.hujan = 1; c.p.sempit = false; c.a.laju_hitam = .6f; for (Sosok *s : murid) s->hilang();
	c.saat_dijawab = [this](const std::string &n) { if (c.tahap != LUAR || !c.daftar->ada()) return false; if (n == c.daftar->dipanggil && (c.daftar->laku == Daftar::Laku::MEMANGGIL || c.daftar->laku == Daftar::Laku::MENDENGAR)) { c.daftar->puas(); return true; } c.daftar->dengar(c.p.pos(), 40); return false; };
	if (th >= ARIO && th <= DANIS) { masuk(th); return; } if (th == WARUNG) { warung(); return; }
	c.tahap = LUAR; bool baru = !ya("bab3"); tandai("bab3"); int akhir = -1; for (int i = 0; i < 4; i++) if (ya("selesai_" + tempat[i]->id)) akhir = i;
	if (akhir < 0) c.p.pindah(V3(5.2f, 0, -24.4f), 0); else ke_pintu(akhir); c.titik_aman = c.p.pos(); c.arah_aman = 0; c.a.hitam = 1; c.a.mau_hitam = 0;
	if (baru) { c.p.terkunci = true; c.nanti(1.2f, [this]() { pikir({ "Grup sepi. Nggak ada yang balas.", "Yang nggak dikenal itu nulis: lampu, asap, foto, cermin. Empat cara.", "Empat orang.", "Kalau salah satu dari mereka memang bukan orang, mungkin dia sendiri nggak tahu." }, [this]() { c.p.terkunci = false; c.tujuan(); c.a.kabar("Empat pintu", "Urutannya terserah. Gang tidak kosong."); }); }); c.nanti(11, [this]() { c.chat_masuk("Nomor tidak dikenal: jangan bilang ke mereka kamu lagi nguji"); }); }
	c.nanti(baru ? 16.f : 5.f, [this]() { if (c.tahap != LUAR) return; c.mulai_daftar(); c.daftar->tangkap = [this]() { c.tertangkap++; V3 ar = c.sergap(c.daftar->pos - c.p.pos(), "daftar_terkam"); c.daftar->terkam(c.p.mata(), ar); c.nanti(1.2f, [this]() { c.daftar->hilang(); c.padam_muka(); }); c.titip_nyawa([this]() { c.p.pindah(c.titik_aman, c.arah_aman); c.p.terkunci = false; c.p.lepas_paksa(); c.a.laju_hitam = .8f; c.a.mau_hitam = 0; c.a.sembunyi_subtitel(); c.antre.clear(); c.daftar->muncul(jauh_dari(c.p.pos()), RUTE); }); }; c.daftar->muncul(jauh_dari(c.p.pos()), RUTE); });
}
void Bab3::ke_pintu(int n) { V3 q = tempat[n]->muka; float h = depan_pintu(q); V3 d(std::sin(h), 0, std::cos(h)); c.p.pindah(V3(q.x, 0, q.z) + d * 1.3f, h); c.p.yaw = h + PI; }
void Bab3::masuk(int th) {
	c.daftar->hilang(); c.tegang = 0; c.p.terkunci = true; c.a.laju_hitam = 2.2f; c.a.mau_hitam = 1; c.s.putar(th == DANIS ? "gerbang_buka" : "pintu_kayu_buka", .7f); c.tahap = th; Tempat3 *x = tempat[th - ARIO].get();
	c.nanti(c.a.hitam > .9f ? .05f : .9f, [this, x]() { c.jadwal.clear(); c.susulan.clear(); c.a.hitam = 1; for (auto &o : c.tokoh) o.second->tampil(false); c.p.set_senter(false); c.p.terkunci = false; x->fase = 0; x->t = x->tf = 0; x->masuk(); x->r->tampil(true); x->r->maju(0); c.titik_aman = c.p.pos(); c.arah_aman = PI; c.a.laju_hitam = .8f; c.a.mau_hitam = 0; c.s.putar(c.tahap == DANIS ? "gerbang" : "pintu_kayu_tutup", .6f); c.tujuan(); });
}
void Bab3::pulang() {
	c.warna_bicara = Color(1, .86f, .7f); c.kuat_bicara = 1;
	int n = c.tahap - ARIO; c.p.terkunci = true; c.a.laju_hitam = 2; c.a.mau_hitam = 1; c.s.putar(c.tahap == DANIS ? "gerbang_buka" : "pintu_kayu_buka", .6f);
	c.nanti(.95f, [this, n]() { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.a.sembunyi_subtitel(); if (OS::get_singleton()->has_environment("SATU")) { c.tamat = true; return; } for (auto &o : c.tokoh) { o.second->baring = false; o.second->tampil(false); } tempat[n]->r->tampil(false); c.bawa(""); mulai(LUAR); ke_pintu(n); c.p.terkunci = false; c.titik_aman = c.p.pos(); c.arah_aman = c.p.yaw + PI; int s = sudah_selesai(); static const char *K[] = { "", "Tadi nggak ada kursi di sini.", "Kursinya nambah.", "Ada yang duduk.", "" }; c.nanti(2.4f, [this, s]() { if (s < 4) pikir({ K[s] }); else pikir({ "Dari warung Mas Jono ada lilin.", "Kursinya semua menghadap ke sana." }); }); if (s == 4) c.nanti(6, [this]() { c.chat_masuk("Ario: ke mas jono. semuanya. sekarang"); }); });
}
/** Tertangkap si Alpa di dalam kamar. */
void Bab3::jatuh(V3 ar, std::function<void()> bangun) {
	if (dia->menerkam || c.a.hitam > .9f) return; c.tertangkap++; V3 a = c.sergap(ar, "dia_teriak"); dia->terkam(c.p.mata(), a); c.nanti(1.25f, [this]() { dia->hilang(); dia->menerkam = false; c.padam_muka(); }); c.titip_nyawa([this, bangun]() { c.antre.clear(); c.a.sembunyi_subtitel(); c.p.lepas_paksa(); c.p.terkunci = false; c.a.laju_hitam = .8f; c.a.mau_hitam = 0; c.p.pindah(c.titik_aman, c.arah_aman); bangun(); });
}
void Bab3::langkah(float k) { if (c.tahap == LUAR) c.bunyi_kaki(k); else if (auto *x = kini()) x->langkah(k); }
void Bab3::lempar() { if (c.tahap == LUAR) c.tiup_peluit(); else if (auto *x = kini()) x->lempar(); }
void Bab3::adegan(const std::string &n) { if (auto *x = kini()) { if (!x->r) { c.jadwal.clear(); c.susulan.clear(); x->masuk(); x->r->tampil(true); } x->adegan(n); return; }
	// Bahan foto cetakan Alifio: dipotret di sini, lalu dijadikan hitam putih oleh tools/potret.py.
	if (n.rfind("potret", 0)) return; c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); c.a.sembunyi_subtitel(); c.a.tersembunyi = true; c.p.terkunci = true; auto lampu = [&](V3 q, float e, float r) { OmniLight3D *l = memnew(OmniLight3D); l->set_param(Light3D::PARAM_ENERGY, e); l->set_param(Light3D::PARAM_RANGE, r); l->set_shadow(true); l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); l->set_position(q); c.akar->add_child(l); };
	if (n == "potret1") { V3 mj = c.d.titik["meja_jono"]; float y0 = mj.y - .74f; auto duduk = [&](const char *id, V3 q, float h, const char *raut) { Pelaku &x = c.P(id); x.ikut_tanah = false; q.y = y0; x.taruh(q, h, "m_sit_table_idle_neutral_01"); x.diam = "m_sit_table_idle_neutral_01"; x.tatap = 0; x.o->raut(raut, .9f); }; duduk("ario", V3(-42.07f, 0, 4.56f), .15f, "senyum"); duduk("zharif", V3(-41.27f, 0, 4.56f), -.1f, "senyum"); duduk("fadhlan", V3(-42.7f, 0, 5.32f), PI / 2 + .1f, "senyum"); Kit k(c.akar); const float X[] = { -.5f, 0, .5f }; for (int i = 0; i < 5; i++) k.benda("piring_nasi", V3(mj.x + X[i % 3], mj.y, mj.z + (i < 3 ? -.17f : .18f)), i * 1.1f, .92f); k.jadi(); V3 e(-40.15f, y0 + 1.8f, 6.9f); c.p.paksa(e, V3(-42.05f, y0 + .74f, 4.95f), 52); lampu(e + V3(.1f, .3f, 0), 1.5f, 9); }
	if (n == "potret2") { V3 e(7.5f, 0, -2.4f); e.y = pijak(e.x, e.z) + 1.7f; c.p.paksa(e, V3(-14, .9f, .6f), 30); Sosok *s = new Sosok(c.akar, "makhluk/daftar", 1.05f); s->taruh(V3(-8.5f, pijak(-8.5f, .1f), .1f), 1.75f, "melayang"); s->maju(.3f, e, 1); lampu(V3(-7.2f, 3.2f, -.9f), 2.4f, 8); lampu(e + V3(-1, .9f, .6f), .9f, 13); }
}

std::string Bab3::tujuan() {
	if (auto *x = kini()) return x->tujuan(); if (c.tahap == WARUNG) return "";
	if (sudah_selesai() == 4) return "Ke warung Mas Jono"; std::string s = "Datangi mereka satu per satu"; static const char *Q[] = { "\n-  Kos Ario, di atas ruko dekat gapura", "\n-  Kos Fadhlan, pintu cokelat", "\n-  Kos Alifio, dekat Tanjakan", "\n-  Rumah Danis, tempat Zharif menyewa" }; for (int i = 0; i < 4; i++) if (!ya("selesai_" + tempat[i]->id)) s += Q[i]; return s;
}
void Bab3::maju(float dt) {
	t += dt; dia->maju(dt, c.p.mata()); cahaya_luar = c.tahap == WARUNG; if (auto *x = kini()) { if (!x->r) return; x->t += dt; x->tf += dt; x->r->maju(dt); x->maju(dt); for (Sosok *s : x->sosok) if (!s->menerkam) s->maju(dt, c.p.mata(), .0f); return; }
	if (c.tahap == WARUNG) { c.maju_gang(dt); for (Sosok *s : murid) s->maju(dt, c.p.mata(), 0); if (lilin_) lilin_->set_param(Light3D::PARAM_ENERGY, dekati(lilin_->get_param(Light3D::PARAM_ENERGY), fase_w == 2 ? 0 : 1.7f + .3f * std::sin(t * 9) * std::sin(t * 3.7f), 7, dt)); c.daftar->maju(dt, c.p, true); return; }
	c.maju_gang(dt); c.gerak_daftar(dt);
	// Kursi berputar hanya saat tidak dilihat; yang duduk mengangkat muka saat kamu dekat.
	int n = sudah_selesai(); Transform3D kt = c.p.kamera->get_global_transform(); V3 f = -kt.basis.get_column(2); auto lihat = [&](V3 q) { V3 d = q + V3(0, .8f, 0) - kt.origin; return d.length() < 45 && d.normalized().dot(f) > .5f; };
	for (int g = 0; g < 4; g++) { if (kursi[g]->is_visible() != (g < n)) kursi[g]->set_visible(g < n); if (g >= n) continue; for (int i = 0; i < kursi[g]->get_child_count(); i++) { Node3D *q = Object::cast_to<Node3D>(kursi[g]->get_child(i)); V3 p = q->get_position(); if (!lihat(p)) { V3 d = c.p.pos() - p; q->set_rotation(V3(0, std::atan2(d.x, d.z) + std::sin(i * 7.f) * .12f, 0)); } } }
	for (int i = 0; i < 3; i++) { Sosok *s = murid[i]; bool mau = n >= 2 + (i + 1) / 2; if (!mau) { if (s->ada) s->hilang(); continue; } Node3D *q = Object::cast_to<Node3D>(kursi[i == 0 ? 1 : i == 1 ? 2 : 0]->get_child(i)); V3 p = q->get_position(); float j = (p - c.p.pos()).length(); bool l = lihat(p); if (!s->ada) { if (!l) s->taruh(p, 0, "duduk_tunduk"); continue; } if (!l) { s->hadap = q->get_rotation().y; std::string k = j < 7 ? "duduk_tatap" : "duduk_tunduk"; if (s->b->klip != k) { s->pose(k, 0); if (j < 7) c.s.di("tulang", p + V3(0, 1, 0), .5f, 10, .8f); } } s->maju(dt, c.p.mata(), j < 7 && !l ? 1.f : 0.f); }
}
void Bab3::suara(float dt, bool main) {
	bool luar = c.tahap == LUAR; float tg = c.tegang; Suara &s = c.s; s.lapis("musik_sahabat", 0, .7f); s.lapis("musik_sepi", main && luar && tg < .5f ? .16f : 0, .5f); s.lapis("musik_intai", main && luar && tg >= .3f && tg < .95f ? .4f : 0, .8f); s.lapis("musik_kejar", main && luar && tg >= .95f ? .6f : 0, 2.5f); s.lapis("malam_kosong", main && luar ? .3f : 0, .8f); s.lapis("musik_pulang", main && c.tahap == WARUNG ? .22f : 0, .4f);
	auto *x = kini(); s.lapis("hujan_genteng", main && x ? .34f : 0, 1); s.lapis("kamar_dengung", main && x ? .3f : 0, 1); if (x && x->r) x->suara(dt); else { s.lapis("musik_kotak", 0); s.lapis("napas_dia", 0); } s.ruangan(x ? .28f : 0, 0, dt);
}

// --- Meja Mas Jono. ---
void Bab3::warung() {
	c.daftar->hilang(); c.tegang = 0; c.p.terkunci = true; c.a.laju_hitam = 2; c.a.mau_hitam = 1; fase_w = 0; c.tujuan(); cahaya = { .1f, .02f, .25f, .22f, Color(.04f, .05f, .09f), 1.0f, .5f, Color(.47f, .54f, .69f) };
	c.nanti(1.0f, [this]() { c.jadwal.clear(); c.susulan.clear(); c.antre.clear(); V3 mj = c.d.titik["meja_jono"]; float y0 = mj.y - .74f; c.p.pindah(V3(-39.4f, 0, 1.7f), PI / 2); c.p.fokus(KURSI, TENGAH, 63, 50, .7f); c.p.terkunci = true; c.a.hitam = 1; c.a.mau_hitam = 0; c.a.laju_hitam = .5f;
		auto duduk = [&](const char *id, V3 q, float h) { Pelaku &x = c.P(id); x.baring = false; x.ikut_tanah = false; q.y = y0; x.taruh(q, h, "m_sit_table_idle_neutral_01"); x.diam = "m_idle_breathe_01"; x.tatap = .8f; x.o->demam(false); for (auto r : { "takut", "senyum", "sedih" }) x.o->raut(r, 0); }; duduk("ario", V3(-42.07f, 0, 4.56f), 0); duduk("zharif", V3(-41.27f, 0, 4.56f), 0); duduk("alifio", V3(-41.2f, 0, 5.92f), PI); duduk("fadhlan", V3(-42.7f, 0, 5.32f), PI / 2);
		if (!meja_) { meja_ = memnew(Node3D); c.akar->add_child(meja_); Kit k(meja_); k.benda("lilin", mj + V3(.05f, 0, -.05f)); const float X[] = { -.5f, 0, .5f }; for (int i = 0; i < 6; i++) k.benda(i == 5 ? "piring_kosong" : "piring_nasi", V3(mj.x + X[i % 3], mj.y, mj.z + (i < 3 ? -.17f : .18f)), i * 1.1f, .92f); k.jadi(); lilin_ = memnew(OmniLight3D); lilin_->set_color(Color(1, .62f, .28f)); lilin_->set_param(Light3D::PARAM_RANGE, 5.5f); lilin_->set_param(Light3D::PARAM_ENERGY, 1.7f); lilin_->set_shadow(true); lilin_->set_position(mj + V3(.05f, .38f, -.05f)); meja_->add_child(lilin_); }
		for (int i = 0; i < 3; i++) { static const V3 Q[] = { V3(-44.5f, 0, .4f), V3(-41.4f, 0, -.6f), V3(-38.6f, 0, .2f) }; V3 q = Q[i]; q.y = pijak(q.x, q.z); Node3D *n = muat_benda("kursi_kuliah"); n->set_transform(letak(q, 0)); meja_->add_child(n); murid[i]->taruh(q, 0, i == 1 ? "duduk_tatap" : "duduk_tunduk"); }
		c.nanti(1.6f, [this]() { bicara({ { "Ario", "Nah. Lengkap.", nullptr }, { "Fadhlan", "Aku ngitung lima. Tapi rasanya kelebihan.", nullptr }, { "Zharif", "Jangan mulai, Lan.", nullptr }, { "Aku", "Ada yang nulis ke aku. Salah satu dari kita bukan orang.", [this]() { for (auto n : { "ario", "zharif", "alifio", "fadhlan" }) c.P(n).o->raut("takut", .5f); } },
			{ "Alifio", "...Aku nggak ada di satu foto pun.", nullptr }, { "Ario", "Lampu kosan gue mati waktu gue berdiri di bawahnya.", nullptr }, { "Fadhlan", "Asapnya condong ke ranjangku.", nullptr }, { "Zharif", "Spionku.", nullptr }, { "Ario", "Ya masa empat-empatnya.", nullptr }, { "Fadhlan", "Yang sama dari empat-empatnya apa?", [this]() { c.s.putar("sting_sadar", .5f); } },
			{ "Aku", "...", [this]() { c.s.hentikan_ruang(); c.daftar->nama = {}; c.daftar->tuli = true; c.daftar->muncul(V3(-41.6f, 0, -7.5f), {}, Daftar::Laku::SKRIP); c.daftar->ke(V3(-41.75f, 0, 1.5f), 1.1f); c.s.putar("daftar_panggil", .6f, .8f); } }, { "Alifio", "Dia di jalan. Jangan noleh.", nullptr }, { "Ario", "Dia nggak manggil siapa-siapa. Dia nunggu.", nullptr }, { "Zharif", "Nunggu apa?", nullptr }, { "Fadhlan", "Nunggu ditunjuk.", [this]() { tunjuk(); } } }); }); });
}
/** Menunjuk dengan tangan sendiri: tetikus mengarahkan telunjuk. */
void Bab3::tunjuk() {
	Tugas q; q.id = "tunjuk"; q.petunjuk = "Arahkan telunjuk"; auto lama = std::make_shared<float>(0.f); auto pil = std::make_shared<int>(-1); const bool lengkap = sudah_uji() >= 4 || (c.bot && OS::get_singleton()->has_environment("AKU"));
	q.maju = [this, lama, pil, lengkap](Tugas &t, float dt) {
		t.kursor = V2(jepit(t.kursor.x, -1.25f, 1.0f), jepit(t.kursor.y, -.35f, .95f)); V3 e = KURSI; float yaw = -t.kursor.x * 1.15f, pt = -t.kursor.y * .5f; V3 ar = Basis(V3(0, 1, 0), yaw).xform(Basis(V3(1, 0, 0), pt).xform((TENGAH - KURSI).normalized())); c.p.fokus(e, e + ar * 2, 60, 7, 0);
		static const char *ID[] = { "ario", "fadhlan", "alifio", "zharif" }; int k = -1; float n = .93f; for (int i = 0; i < 4; i++) { float d = (c.P(ID[i]).muka() - e).normalized().dot(ar); if (d > n) { n = d; k = i; } } if (t.kursor.y > .72f && lengkap) k = 4; if (k != *pil) { if (*pil >= 0 && *pil < 4) c.P(ID[*pil]).o->raut("takut", .4f); *pil = k; *lama = 0; if (k >= 0 && k < 4) { c.P(ID[k]).o->raut("takut", 1); c.s.putar("jarum_gerak", .4f); } if (k == 4) c.s.putar("sting_sadar", .35f, 1.1f); }
		*lama = t.tekan && k >= 0 ? *lama + dt : std::max(0.f, *lama - dt * 2); t.n = *lama / 1.9f; t.petunjuk = k < 0 ? "Arahkan telunjuk      klik kanan  turunkan tangan" : k == 4 ? "Tahan klik  tunjuk diri sendiri" : std::string("Tahan klik  tunjuk ") + NAMA[k];
		Sikap s; float gm = std::sin(t.t * 17) * .003f + std::sin(t.t * 29) * .002f; if (k == 4) { s.p = V3(.06f + gm, -.1f, -.34f); s.jari = V3(-.15f, .1f, 1); s.telapak = V3(-1, -.1f, 0); } else { s.p = V3(.12f + gm, -.13f + gm, -.4f - .06f * jepit(*lama * 3)); s.jari = V3(-.12f, .12f, -1); s.telapak = V3(-.5f, -.85f, 0); } s.g = "telunjuk"; c.p.tangan->sikap(KANAN, s, 9);
		if (t.ulang && t.t > 1) { *pil = 5; t.n = 1; } };
	q.bot = [this, lengkap](Tugas &t, float dt) { const bool g = pilih_ganti; if (t.t < 1.5f) return; if (!g) { if (OS::get_singleton()->has_environment("AKU")) { t.geser = V2(0, t.kursor.y < .85f ? dt * .8f : 0); t.tekan = t.kursor.y > .8f; } else t.ulang = true; } else { V3 e = KURSI, d = (c.P("ario").muka() - e).normalized(), a = (TENGAH - e).normalized(); float y = std::remainder(std::atan2(-d.x, -d.z) - std::atan2(-a.x, -a.z), 2 * PI) / -1.15f; t.geser = V2(jepit(y - t.kursor.x, -dt, dt), 0); t.tekan = std::abs(y - t.kursor.x) < .08f; } };
	q.selesai = [this, pil]() { int k = *pil; c.p.fokus(KURSI, TENGAH, 63, 3, .7f); c.p.terkunci = true; ditunjuk(k); }; c.beri_tugas(std::move(q));
}
void Bab3::ditunjuk(int k) {
	static const char *ID[] = { "ario", "fadhlan", "alifio", "zharif" };
	if (k >= 0 && k < 4) { std::string n = NAMA[k], id = ID[k]; std::string l1 = n == "Ario" ? "Gue?" : "Aku?", l2 = n == "Ario" ? "Fan. Ini gue. Kemarin kita masih..." : n == "Fadhlan" ? "Aku nggak marah. Cuma pastikan dulu, ya." : n == "Alifio" ? "Padahal aku yang paling takut sama dia." : "Aku yang nganterin kamu pulang, Fan. Tiap malam.";
		tandai("ada_ditunjuk"); bicara({ { n, l1, nullptr }, { n, l2, [this, n, id]() { fase_w = 2; c.s.putar("lilin_padam", .9f); c.s.hentikan_ruang(); c.daftar->hilang(); c.nanti(1.6f, [this, n]() { c.a.gema("\"" + n + "...?\"", 3); c.s.putar("daftar_panggil", .9f, .85f); }); c.nanti(5.4f, [this, n, id]() { Teman &x = c.T(n); x.hilang = x.tunjuk = true; x.temani = false; c.P(id).tampil(false); c.s.putar("daftar_robek", .8f); }); c.nanti(7.4f, [this, n]() { fase_w = 0; c.s.putar("korek", .7f); c.nanti(1.8f, [this, n]() {
			std::string a = n == "Ario" ? "Zharif" : "Ario"; bicara({ { "Aku", "Kursinya kosong. Piringnya masih mengepul.", nullptr }, { a, a == "Ario" ? "Berempat. Kayak biasa." : "Berempat. Kayak biasa.", nullptr }, { "Aku", "Tadi ada " + n + ".", nullptr }, { a, "Siapa?", [this]() { c.s.putar("sting_sadar", .7f, .9f); } }, { "Aku", "Nggak ada yang bercanda. Mereka benar-benar nggak ingat.", [this]() { sesudah_tunjuk(); } } }); }); }); } } }); return; }
	if (k == 4) { tandai("tunjuk_diri"); bicara({ { "Ario", "Lah. Lu nunjuk diri sendiri?", nullptr }, { "Zharif", "Nggak lucu, Fan.", nullptr }, { "Fadhlan", "Dia nggak bercanda.", [this]() { c.s.di("kertas_robek", c.daftar->pos + V3(0, 2, 0), .8f, 20); } }, { "Aku", "Yang di jalan itu membolak-balik lembarnya. Lama sekali.", [this]() { c.s.di("kertas_gesek", c.daftar->pos + V3(0, 2, 0), 1, 20); } }, { "Aku", "Lalu dia pergi.", [this]() { c.daftar->ke(V3(-41, 0, -9), 1.4f, [this]() { c.daftar->hilang(); }); } }, { "Alifio", "Kok pergi?", nullptr }, { "Fadhlan", "Mungkin yang ditunjuk nggak ada di daftarnya.", [this]() { c.s.putar("sting_sadar", .6f); sesudah_tunjuk(); } } }); return; }
	tandai("tidak_menunjuk"); std::vector<Ucap> u = { { "Aku", "Nggak. Aku nggak nunjuk siapa-siapa.", nullptr }, { "Ario", "...Oke. Kalau gitu gini aja.", nullptr } }; static const char *Z[] = { "Ario", "Fadhlan", "Alifio", "Zharif" };
	for (int i = 0; i < 4; i++) { std::string n = Z[i], id = ID[i]; if (c.T(n).temani) u.push_back({ n, n + ". Hadir.", [this]() { c.s.putar("jarum_gerak", .5f); } }); else u.push_back({ "Aku", "Mulut " + n + " bergerak. Nggak ada suaranya.", [this]() { c.s.putar("getar_dalam", .4f); } }); }
	u.push_back({ "Aku", "Yang di jalan itu mundur selangkah tiap satu nama.", [this]() { c.daftar->ke(V3(-41, 0, -9), 1.3f, [this]() { c.daftar->hilang(); }); } }); { std::string siapa = "Aku"; for (auto n : { "Fadhlan", "Alifio", "Zharif", "Ario" }) if (siapa == "Aku" && c.T(n).temani && !c.T(n).hilang) siapa = n; u.push_back({ siapa, siapa == "Aku" ? "Tinggal aku yang belum nyebut." : siapa == "Ario" ? "Tinggal lu yang belum nyebut, Fan." : "Tinggal kamu yang belum nyebut, Fan.", nullptr }); } u.push_back({ "Aku", "Aku buka mulut. Yang keluar cuma uap.", [this]() { c.s.putar("sting_sadar", .6f); sesudah_tunjuk(); } }); bicara(u);
}
void Bab3::sesudah_tunjuk() {
	bool z = !c.T("Zharif").hilang; std::string q = z ? "Zharif" : "Ario"; std::vector<Ucap> u; if (!ya("kunci_vario")) u.push_back({ q, z ? "Bawa Varioku, Fan. Kosmu paling jauh." : "Kunci motor siapa ini di meja? Pakai aja, Fan. Kos lu paling jauh.", [this]() { tandai("kunci_vario"); c.s.putar("kunci_ambil", .6f); } }); else u.push_back({ q, z ? "Kuncinya sudah di kamu, kan? Pulang, Fan. Kosmu paling jauh." : "Pulang, Fan. Kos lu paling jauh.", nullptr });
	u.push_back({ c.T("Alifio").hilang ? "Fadhlan" : "Alifio", "Kosmu di mana, sih? Dua tahun kita temenan, aku belum pernah diajak.", nullptr }); u.push_back({ "Aku", "Luar gang. Lewat jalan sawah. Sepuluh menit.", nullptr }); u.push_back({ "Aku", "Aku hafal jalannya. Aku nggak ingat kamarnya.", [this]() { c.s.putar("bum", .8f); c.a.laju_hitam = .7f; c.a.mau_hitam = 1; c.nanti(2.8f, [this]() { c.p.lepas_fokus(); for (auto &o : c.tokoh) o.second->tampil(false); c.daftar->hilang(); c.tamat = true; if (c.selesai) c.selesai(); }); } }); bicara(u);
}

// --- Bot. ---
Bab::Saran Bab3::saran() {
	if (auto *x = kini()) { if (!x->r || c.a.hitam > .8f) { Saran s; s.diam = true; return s; } return x->saran(); } Saran s; s.ke = c.p.pos(); s.batas = 200; if (c.tahap == WARUNG || c.p.terkunci) { s.diam = true; return s; }
	static float diam = 0, lalu = 0; float dt = t - lalu; lalu = t; if (dt < 0 || dt > 1) dt = 0; Daftar &q = *c.daftar; V3 pp = c.p.pos();
	if (q.ada()) { // menepi, diam, menahan napas, lalu jalan lagi
		s.jongkok = q.jarak < 13; bool dg = q.laku == Daftar::Laku::MEMANGGIL || q.laku == Daftar::Laku::MENDENGAR; if (q.jarak < 8 || (dg && q.jarak < 16)) { diam += dt; if (!dg && pp.z > -3 && std::abs(pp.z) < 1.9f && q.jarak > 2) { s.ke = V3(pp.x, 0, pp.z < q.pos.z ? -2.5f : 2.5f); return s; } if (diam < 11) { s.diam = true; s.napas = q.jarak < 6; return s; } if (diam > 16) diam = 0; } else diam = std::max(0.f, diam - dt); }
	V3 p = c.p.pos(), ke; std::string id; if (sudah_selesai() == 4) { ke = V3(-39.4f, 0, 3.4f); id = "meja3"; } else { float n = 1e9f; int k = 0; for (int i = 0; i < 4; i++) if (!ya("selesai_" + tempat[i]->id)) { float j = std::abs(tempat[i]->muka.x - p.x); if (j < n) { n = j; k = i; } } ke = tempat[k]->muka; id = "pintu3_" + std::to_string(k); }
	static const std::vector<V3> KELUAR = { V3(6.4f, 0, -23.6f), V3(9, 0, -20), V3(12.4f, 0, -15), V3(12.6f, 0, -7), V3(13, 0, -2.6f), V3(12, 0, -.2f) }; if (p.z < -5 && p.x <= -4 && p.x > -7.2f && id != "pintu3_2") { s.ke = V3(-3.2f, 0, p.z); return s; } if (p.z < -3.2f && p.x > -4 && p.x < 16 && (id != "pintu3_2" || p.z > -18)) { size_t i = 0; while (i + 1 < KELUAR.size() && KELUAR[i].z < p.z + .5f) i++; s.ke = KELUAR[i]; return s; }
	V3 m = V3(ke.x, 0, ke.z > 0 ? .6f : -.6f); if (std::abs(p.x - ke.x) > 2.2f) { float d = ke.x > p.x ? 1.f : -1.f; s.ke = V3(p.x + d * std::min(5.f, std::abs(ke.x - p.x)), 0, 0); s.titik = ""; return s; } if (id == "meja3") { s.ke = c.d.titik["meja_jono"]; s.titik = id; return s; } s.ke = ke; s.titik = id; (void)m; return s;
}
Bab *buat_bab3(Cerita &c) { return new Bab3(c); }
