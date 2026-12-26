#include "daftar.h"
#include "gang.h"
#include "kit.h"

Daftar::Daftar(Node3D *n, Suara &ss) : s(ss) {
	akar = memnew(Node3D); n->add_child(akar); b = new Boneka(akar, "makhluk/daftar"); if (!b->nyata()) b->akar->set_scale(V3(1, 1.6f, 1));
	cahaya = memnew(OmniLight3D); cahaya->set_color(Color(1, .82f, .56f)); cahaya->set_param(Light3D::PARAM_RANGE, 7.5f); cahaya->set_param(Light3D::PARAM_ENERGY, 1.5f); cahaya->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 2.2f); cahaya->set_shadow(true); cahaya->set_position(V3(0, 1.9f, .5f)); akar->add_child(cahaya); akar->set_visible(false); l_wajah = memnew(OmniLight3D); l_wajah->set_color(Color(.82f, .92f, 1)); l_wajah->set_param(Light3D::PARAM_ENERGY, .55f); l_wajah->set_param(Light3D::PARAM_RANGE, 1.5f); l_wajah->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, .2f); akar->add_child(l_wajah);
	nama = { "Ario", "Zharif", "Fadhlan", "Alifio", "Naya", "Alfan" };
}
void Daftar::muncul(V3 p, std::vector<V3> r, Laku l) { pos = p; rute = r; i = 0; laku = l; akar->set_visible(true); tunggu = acak.r(6, 11); curiga = tahan = dengar_t = 0; if (!rute.empty()) { float n = 1e9f; for (size_t k = 0; k < rute.size(); k++) if ((rute[k] - p).length() < n) { n = (rute[k] - p).length(); i = k; } } b->main("melayang", 1, 0); }
void Daftar::hilang() { laku = Laku::TIADA; akar->set_visible(false); s.lapis("daftar_dekat", 0, 2); }
void Daftar::pergi(float) { laku = Laku::PERGI; t = 0; }
void Daftar::puas() { if (!ada()) return; s.di("daftar_centang", pos + V3(0, 2, 0), .9f, 26); laku = Laku::PERGI; t = 0; curiga = 0; }
void Daftar::ke(V3 p, float l, std::function<void()> f) { laku = Laku::SKRIP; sumber = p; l_skrip = l; tiba = f; }
void Daftar::panggil(const std::string &n) { dipanggil = n; laku = Laku::MEMANGGIL; t = 0; panggilan++; b->main("memanggil", 1, .3f, false); s.di("daftar_panggil", pos + V3(0, 2.4f, 0), 1, 40, acak.r(.94f, 1.04f)); if (saat_memanggil) saat_memanggil(n); }
void Daftar::dengar(V3 p, float jauh) { jauh *= 1 - belas;
	if (!ada() || tuli || laku == Laku::TERKAM || laku == Laku::SKRIP || laku == Laku::PERGI) return; V3 d = p - pos; d.y = 0; float j = d.length(); bool pasang = laku == Laku::MENDENGAR || laku == Laku::MEMANGGIL; if (j > jauh * (pasang ? 1.7f : 1)) return; sumber = p;
	if (pasang || laku == Laku::KEJAR) { if (laku != Laku::KEJAR) { s.di("daftar_robek", pos + V3(0, 2, 0), 1, 40); s.putar("kejut", .8f); } laku = Laku::KEJAR; t = 0; return; }
	curiga += jauh > 12 ? .8f : .34f; if (laku == Laku::KELILING) { laku = Laku::DEKATI; t = 0; s.di("kertas_desir", pos + V3(0, 2, 0), .9f, 20); } if (curiga > 1.2f && j < 9) { laku = Laku::KEJAR; t = 0; s.di("daftar_robek", pos + V3(0, 2, 0), 1, 40); s.putar("kejut", .8f); }
}
void Daftar::gerak(V3 k, float l, float dt) { V3 d = k - pos; d.y = 0; float j = d.length(); l_kini = dekati(l_kini, j > .15f ? l : 0, 3.2f, dt); if (j > .05f) { hadap = sudut_dekat(hadap, std::atan2(d.x, d.z), l > 3 ? 6 : 2.2f, dt); pos += d / j * std::min(j, l_kini * dt); } }
void Daftar::terkam(V3 m, V3 ar) { laku = Laku::TERKAM; mata_ = m; arah_ = ar; t_terkam = 0; b->main("terkam", 1.3f, .05f, false); }
V3 Daftar::muka() const { return pos + V3(0, 2.35f, 0) + V3(std::sin(hadap), 0, std::cos(hadap)) * .2f; }
void Daftar::maju(float dt, Pemain &p, bool aman) {
	if (!ada()) return; t += dt; if (terbang && laku != Laku::TERKAM) { rupa(dt); return; } V3 r = p.pos(), d = r - pos; d.y = 0; jarak = d.length(); curiga = std::max(0.f, curiga - dt * .06f);
	switch (laku) {
		case Laku::KELILING: if (!rute.empty()) { gerak(rute[i], 1.15f, dt); if ((rute[i] - pos).length() < 1.6f) i = (i + 1) % rute.size(); } tunggu -= dt; if (tunggu < 0 && !aman) { if (jarak < 24) { tunggu = acak.r(17, 27); panggil(nama[acak.i(int(nama.size()))]); } else { tunggu = 3; float n = 1e9f; for (size_t k = 0; k < rute.size(); k++) if ((rute[k] - r).length() < n) { n = (rute[k] - r).length(); i = k; } } } break; // yang jauh mendekat ke pemain
		case Laku::DEKATI: gerak(sumber, 1.9f, dt); if ((V3(sumber.x, pos.y, sumber.z) - pos).length() < 1.8f || t > 9) { laku = Laku::MENDENGAR; t = 0; dengar_t = 4.2f; b->main("mendengar", 1, .5f); } break;
		case Laku::MEMANGGIL: l_kini = dekati(l_kini, 0, 4, dt); hadap = sudut_dekat(hadap, std::atan2(d.x, d.z) + std::sin(t * .7f) * .8f, 1.2f, dt); if (t > 2.4f) { laku = Laku::MENDENGAR; t = 0; dengar_t = 4.6f; b->main("mendengar", 1, .5f); } break;
		case Laku::MENDENGAR: l_kini = 0; hadap += std::sin(t * 1.1f) * .5f * dt; if (jarak < 6 && t > .6f) { sumber = pos + d / std::max(.1f, jarak) * std::max(0.f, jarak - 1.5f); gerak(sumber, .32f, dt); } if ((dengar_t -= dt) < 0) { laku = Laku::KELILING; b->main("melayang", 1, .6f); s.di("daftar_centang", pos + V3(0, 2, 0), .5f, 20, .8f); tunggu = std::max(tunggu, 9.f); } break;
		case Laku::KEJAR: b->main("terkam", .5f, .2f); gerak(sumber, 5.4f * (1 - belas * .5f), dt); if ((V3(sumber.x, pos.y, sumber.z) - pos).length() < 1.1f || t > 6) { laku = Laku::MENDENGAR; t = 0; dengar_t = 5; b->main("mendengar", 1, .3f); } break;
		case Laku::PERGI: { V3 j = pos - d / std::max(.1f, jarak) * 6; gerak(j, 2.6f, dt); if (t > 7) { laku = Laku::KELILING; tunggu = acak.r(22, 32); b->main("melayang", 1, .5f); } break; }
		case Laku::SKRIP: gerak(sumber, l_skrip, dt); if ((V3(sumber.x, pos.y, sumber.z) - pos).length() < .3f && tiba) { auto f = tiba; tiba = nullptr; f(); } break;
		default: break; }
	if (laku == Laku::TERKAM) { t_terkam += dt; float w = jepit(t_terkam / .22f); w = w * w * (3 - 2 * w); V3 tuju = mata_ + arah_ * .78f - V3(0, 2.42f, 0); pos = pos.lerp(tuju, w); hadap = std::atan2(-arah_.x, -arah_.z); } else pos.y = pijak(pos.x, pos.z, pos.x > 200 ? pos.y + .3f : 1e9f);
	// Yang diam sambil menahan napas dilewati sejengkal: ia menggeser, tidak menabrak.
	if (p.tahan_napas && p.laju < .25f && laku != Laku::KEJAR && laku != Laku::TERKAM && jarak < 1.3f && jarak > .01f) { V3 sp(-d.z, 0, d.x); pos -= d / jarak * (1.3f - jarak) + sp / jarak * dt * .5f; jarak = 1.3f; }
	// Napas pemain yang terlalu dekat terdengar olehnya.
	if (!aman && !tuli && laku != Laku::TERKAM && laku != Laku::SKRIP && laku != Laku::PERGI) { bool rapat = jarak < 3.4f && !p.tahan_napas; if (rapat && (laku == Laku::MENDENGAR || jarak < 2)) { tahan += dt * (laku == Laku::MENDENGAR ? 1 : .6f); if (tahan > 1.5f) { tahan = 0; dengar(r, 9); } } else tahan = std::max(0.f, tahan - dt); if (jarak < .95f && tangkap) { auto f = tangkap; f(); return; } }
	rupa(dt);
}
void Daftar::rupa(float dt) {
	bool mk = laku == Laku::TERKAM; akar->set_transform(letak(pos + V3(0, mk ? 0 : .06f + std::sin(t * 1.3f) * .05f, 0), hadap)); b->maju(dt); b->bentuk("mulut_a", mk || laku == Laku::MEMANGGIL ? .5f + .5f * std::sin(t * 9) : 0); b->bentuk("rongga", mk ? 1 : laku == Laku::KEJAR ? .8f : laku == Laku::MEMANGGIL ? .5f : .1f);
	V3 wj = b->tulang("wajah"); l_wajah->set_global_position(wj + V3(std::sin(hadap), 0, std::cos(hadap)) * .42f + V3(std::cos(hadap), 0, -std::sin(hadap)) * .1f + V3(0, .16f, 0));
	float mau = laku == Laku::MENDENGAR ? .35f : laku == Laku::KEJAR || mk ? 2.6f : 1.2f; cahaya->set_param(Light3D::PARAM_ENERGY, dekati(cahaya->get_param(Light3D::PARAM_ENERGY), mau * (.86f + .14f * std::sin(t * 6.3f) * std::sin(t * 2.9f)), 4, dt)); s.lapis("daftar_dekat", jepit(1.15f - jarak / 19) * (laku == Laku::MENDENGAR ? .1f : .85f), laku == Laku::MENDENGAR ? 6 : 1.5f);
	if ((desir -= dt) < 0) { desir = acak.r(.7f, 1.9f) / (1 + l_kini * .4f); if (laku != Laku::MENDENGAR) s.di("kertas_desir", pos + V3(0, 1.6f, 0), .7f, 17, acak.r(.8f, 1.1f)); }
}
