#include "tanda.h"
#include <godot_cpp/classes/color_rect.hpp>
#include <godot_cpp/classes/control.hpp>
#include <godot_cpp/classes/file_access.hpp>
#include <godot_cpp/classes/label.hpp>
#include <godot_cpp/classes/plane_mesh.hpp>
#include <godot_cpp/classes/texture_rect.hpp>
#include <godot_cpp/classes/viewport_texture.hpp>

void Tanda::tarik(V2 p) { if (garis.empty()) garis.push_back({}); auto &g = garis.back(); if (!g.empty() && ((g.back() - p) * V2(nisbah, 1)).length() < .018f) return; g.push_back(p); kotor = true; }
Ref<ImageTexture> Tanda::gambar() {
	if (!kotor && tex.is_valid()) return tex; kotor = false; int h = int(lebar / nisbah); PackedByteArray d; d.resize(lebar * h * 4); uint8_t *w = d.ptrw(); for (int i = 0; i < lebar * h; i++) { w[i * 4] = uint8_t(tinta.r * 255); w[i * 4 + 1] = uint8_t(tinta.g * 255); w[i * 4 + 2] = uint8_t(tinta.b * 255); w[i * 4 + 3] = 0; }
	auto cap = [&](V2 p, float r, float kuat) { int x0 = std::max(0, int(p.x - r - 1)), x1 = std::min(lebar - 1, int(p.x + r + 1)), y0 = std::max(0, int(p.y - r - 1)), y1 = std::min(h - 1, int(p.y + r + 1)); for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float j = std::hypot(x + .5f - p.x, y + .5f - p.y); float a = jepit(r + .7f - j) * kuat; uint8_t &q = w[(y * lebar + x) * 4 + 3]; q = std::max(q, uint8_t(a * 255)); } };
	for (auto &g : garis) for (size_t i = 0; i < g.size(); i++) { // Catmull-Rom, tebal menipis saat cepat
		auto P = [&](int k) { V2 q = g[std::clamp(k, 0, int(g.size()) - 1)]; return V2(q.x * lebar, q.y * h); }; V2 a = P(int(i) - 1), b = P(int(i)), e = P(int(i) + 1), f = P(int(i) + 2); float l = (e - b).length(); int n = std::max(1, int(l / 1.2f)); float r = campur(lebar / 150.f, lebar / 300.f, jepit(l / (lebar * .06f)));
		for (int k = 0; k <= n; k++) { float t = float(k) / n, t2 = t * t, t3 = t2 * t; V2 q = (b * 2 + (e - a) * t + (a * 2 - b * 5 + e * 4 - f) * t2 + (b * 3 - a - e * 3 + f) * t3) * .5f; cap(q, r, .92f); } }
	img = Image::create_from_data(lebar, h, false, Image::FORMAT_RGBA8, d); if (tex.is_null() || tex->get_height() != h || tex->get_width() != lebar) tex = ImageTexture::create_from_image(img); else tex->update(img); return tex;
}
Tanda Tanda::rekaan(uint32_t b, float rapi) {
	Tanda t; Acak a(b * 7919 + 13); int n = 5 + a.i(6); float x = .1f + a.f() * .06f, y = .55f; std::vector<V2> g; float m = a.r(-.12f, .12f); float tinggi_ = a.r(.18f, .42f); // satu tarikan berombak, lalu garis bawah atau coretan silang
	for (int i = 0; i <= n * 6; i++) { float u = float(i) / (n * 6); float s = std::sin(u * n * PI + a.s % 7) * tinggi_ * (1 - u * .55f) * (i < 8 ? 1.4f : 1); g.push_back(V2(x + u * a.r(.72f, .76f) + std::cos(u * n * 2 * PI) * .03f, y + s * .7f + m * u + a.r(-.02f, .02f) * (1 - rapi))); } t.garis.push_back(g);
	int k = a.i(3); if (k) { std::vector<V2> q; float y1 = a.r(.7f, .88f); for (int i = 0; i <= 10; i++) q.push_back(V2(campur(.2f, .92f, i / 10.f), y1 + std::sin(i * .5f) * .02f - i * .006f)); t.garis.push_back(q); } if (k == 2) t.garis.push_back({ V2(.7f, .25f), V2(.74f, .5f), V2(.78f, .8f) }); return t;
}
Tanda Tanda::tiruan(uint32_t b, float beda) const { Tanda t = *this; t.img = Ref<Image>(); t.tex = Ref<ImageTexture>(); t.kotor = true; Acak a(b + 5); float f = a.f() * 6, sx = a.r(-.05f, .05f) * beda, sy = a.r(-.08f, .08f) * beda, k = 1 + a.r(-.08f, .08f) * beda; for (auto &g : t.garis) for (V2 &p : g) p = V2((p.x - .5f) * k + .5f + sx + std::sin(p.y * 9 + f) * .012f * beda, (p.y - .5f) * k + .5f + sy + std::sin(p.x * 14 + f) * .025f * beda); return t; }
V2 Tanda::di(float k, bool *angkat) const { int n = titik(); if (n < 2) { if (angkat) *angkat = true; return V2(.5f, .5f); } float s = jepit(k) * (n - 1); int i = 0; if (angkat) *angkat = false; for (size_t j = 0; j < garis.size(); j++) { int m = int(garis[j].size()); if (s < i + m - 1 || j + 1 == garis.size()) { float u = jepit(s - i, 0, float(m - 1)); int a = int(u); return garis[j][a].lerp(garis[j][std::min(a + 1, m - 1)], u - a); } if (s < i + m) { if (angkat) *angkat = true; return garis[j].back().lerp(garis[j + 1].front(), s - (i + m - 1)); } i += m; } return garis.back().back(); }
void Tanda::simpan(const String &j) const { Ref<FileAccess> f = FileAccess::open(j, FileAccess::WRITE); if (f.is_null()) return; String s; for (auto &g : garis) { for (V2 p : g) s += String::num(p.x, 4) + "," + String::num(p.y, 4) + " "; s += "\n"; } f->store_string(s); }
bool Tanda::muat(const String &j) { if (!FileAccess::file_exists(j)) return false; Ref<FileAccess> f = FileAccess::open(j, FileAccess::READ); if (f.is_null()) return false; garis.clear(); for (const String &b : f->get_as_text().split("\n", false)) { std::vector<V2> g; for (const String &q : b.split(" ", false)) { PackedStringArray z = q.split(","); if (z.size() == 2) g.push_back(V2(jepit(z[0].to_float()), jepit(z[1].to_float()))); } if (!g.empty()) garis.push_back(g); } kotor = true; return titik() >= 4; }
static Tanda *aku = nullptr;
Tanda &tandaku() { if (!aku) { aku = new Tanda(); if (!aku->muat("user://tanda.txt")) *aku = Tanda::rekaan(4017, .9f); } return *aku; }
void lepas_tanda() { delete aku; aku = nullptr; }

// --- Lembar absen. ---
constexpr int LW = 840, LH = 1188; constexpr float B0 = 250, BT = 92;
LembarAbsen::LembarAbsen(Node *induk, const std::string &mk, const std::string &pt, const std::vector<BarisAbsen> &b, uint32_t warna) : baris(b) {
	v = memnew(SubViewport); v->set_size(Vector2i(LW, LH)); v->set_disable_3d(true); v->set_update_mode(SubViewport::UPDATE_ONCE); v->set_use_own_world_3d(true); induk->add_child(v); Control *a = memnew(Control); a->set_size(V2(LW, LH)); v->add_child(a);
	auto kotak_ = [&](Rect2 r, Color c) { ColorRect *q = memnew(ColorRect); q->set_position(r.position); q->set_size(r.size); q->set_color(c); a->add_child(q); }; auto T = [&](const std::string &s, Rect2 r, int u, const char *g, int rata = 0, Color c = Color(.1f, .1f, .13f)) { Label *l = memnew(Label); l->add_theme_font_override("font", huruf(g)); l->add_theme_font_size_override("font_size", u); l->add_theme_color_override("font_color", c); l->set_position(r.position); l->set_size(r.size); l->set_horizontal_alignment(HorizontalAlignment(rata)); l->set_text(U(s)); l->set_clip_text(true); a->add_child(l); };
	Color k = Color(((warna >> 16) & 255) / 255.f, ((warna >> 8) & 255) / 255.f, (warna & 255) / 255.f), gr(.2f, .2f, .24f); kotak_(Rect2(0, 0, LW, LH), k); Acak r(uint32_t(mk.size() * 31 + pt.size())); for (int i = 0; i < 26; i++) kotak_(Rect2(r.r(0, LW), r.r(0, LH), r.r(3, 90), r.r(1, 3)), Color(.4f, .32f, .2f, .05f)); // serat dan noda
	T("DAFTAR HADIR KULIAH", Rect2(0, 44, LW, 50), 36, "tebal", 1); T(mk, Rect2(60, 104, LW - 120, 34), 25, "default"); T(pt, Rect2(60, 138, LW - 120, 34), 22, "default"); kotak_(Rect2(60, 182, LW - 120, 3), gr);
	const float X[] = { 60, 116, 470, 780 }; T("No", Rect2(66, 202, 50, 34), 21, "tebal"); T("Nama", Rect2(130, 202, 300, 34), 21, "tebal"); T("Tanda tangan", Rect2(486, 202, 290, 34), 21, "tebal"); for (int i = 0; i <= int(b.size()); i++) kotak_(Rect2(60, B0 + i * BT - 4, 720, 2), gr); for (float x : X) kotak_(Rect2(x, 190, 2, B0 - 194 + b.size() * BT), gr);
	for (size_t i = 0; i < b.size(); i++) { float y = B0 + i * BT; T(b[i].no, Rect2(66, y + 24, 50, 40), 24, "default"); T(b[i].nama, Rect2(130, y + 24, 335, 40), 26, "default"); if (!b[i].ket.empty()) T(b[i].ket, Rect2(486, y + 24, 290, 40), 23, "tangan", 1, Color(.5f, .1f, .08f)); Rect2 q = kotak(int(i)); TextureRect *t = memnew(TextureRect); t->set_position(q.position * V2(LW, LH)); t->set_size(q.size * V2(LW, LH)); t->set_expand_mode(TextureRect::EXPAND_IGNORE_SIZE); t->set_stretch_mode(TextureRect::STRETCH_SCALE); if (b[i].ttd) t->set_texture(b[i].ttd->gambar()); a->add_child(t); ttd.push_back(t); }
}
Rect2 LembarAbsen::kotak(int i) const { return Rect2(480.f / LW, (B0 + i * BT + 1) / LH, 288.f / LW, (BT - 6) / LH); }
Ref<Texture2D> LembarAbsen::gambar() const { return v->get_texture(); }
void LembarAbsen::segarkan() { for (size_t i = 0; i < baris.size(); i++) if (baris[i].ttd) ttd[i]->set_texture(baris[i].ttd->gambar()); v->set_update_mode(SubViewport::UPDATE_ONCE); }
MeshInstance3D *LembarAbsen::lembar(Node3D *n, Transform3D t, float s) {
	if (bahan_.is_null()) { bahan_.instantiate(); bahan_->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, gambar()); bahan_->set_roughness(.92f); bahan_->set_specular(.2f); bahan_->set_cull_mode(BaseMaterial3D::CULL_DISABLED); }
	MeshInstance3D *m = memnew(MeshInstance3D); Ref<PlaneMesh> q; q.instantiate(); q->set_size(V2(KX_LEMBAR, KZ_LEMBAR) * s); q->set_material(bahan_); m->set_mesh(q); m->set_transform(t); m->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); n->add_child(m); return m;
}
