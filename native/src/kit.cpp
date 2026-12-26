#include "kit.h"
#include <godot_cpp/classes/array_mesh.hpp>
#include <godot_cpp/classes/box_shape3d.hpp>
#include <godot_cpp/classes/collision_shape3d.hpp>
#include <godot_cpp/classes/label3d.hpp>
#include <godot_cpp/classes/omni_light3d.hpp>
#include <godot_cpp/classes/spot_light3d.hpp>

std::vector<Lampu> &semua_lampu() { static std::vector<Lampu> v; return v; }

Kit::Kit(Node3D *a) : akar(a) {}

int Kit::titik(Tumpuk &t, V3 p, V3 n, Color c, V2 uv, V2 uv2, V3 s) {
	int k = int(t.v.size());
	t.v.push_back(di.xform(p));
	t.n.push_back(di.basis.xform(n).normalized());
	t.c.push_back(c);
	t.uv.push_back(uv);
	t.uv2.push_back(uv2);
	V3 g = di.basis.xform(s).normalized();
	t.t.push_back(g.x); t.t.push_back(g.y); t.t.push_back(g.z); t.t.push_back(1);
	return k;
}
/** Segitiga yang selalu menghadap searah normal titiknya. */
void Kit::seg(Tumpuk &t, int a, int b, int c) {
	V3 n = t.n[a] + t.n[b] + t.n[c], f = (t.v[b] - t.v[a]).cross(t.v[c] - t.v[a]);
	if (f.dot(n) > 0) std::swap(b, c);
	t.i.push_back(a); t.i.push_back(b); t.i.push_back(c);
}

void Kit::segi4(const std::string &m, Color c, V3 a, V3 b, V3 cc, V3 d, V2 uv) {
	Tumpuk &t = isi[m];
	V3 n = (b - a).cross(d - a).normalized();
	if (n.length_squared() < .5f) n = (cc - b).cross(d - cc).normalized();
	int k = titik(t, a, n, c, V2(0, uv.y)); titik(t, b, n, c, uv); titik(t, cc, n, c, V2(uv.x, 0)); titik(t, d, n, c, V2(0, 0));
	seg(t, k, k + 2, k + 1); seg(t, k, k + 3, k + 2);
}
void Kit::segi3(const std::string &m, Color c, V3 a, V3 b, V3 cc) {
	Tumpuk &t = isi[m];
	V3 n = (b - a).cross(cc - a).normalized();
	int k = titik(t, a, n, c); titik(t, b, n, c); titik(t, cc, n, c);
	seg(t, k, k + 2, k + 1);
}

void Kit::kotak(const std::string &m, Color c, float x0, float x1, float y0, float y1, float z0, float z1, float s) {
	if (x1 < x0) std::swap(x0, x1);
	if (y1 < y0) std::swap(y0, y1);
	if (z1 < z0) std::swap(z0, z1);
	Tumpuk &t = isi[m];
	s = std::min(s, std::min(x1 - x0, std::min(y1 - y0, z1 - z0)) * .33f);
	const float P[2][3] = { { x0, y0, z0 }, { x1, y1, z1 } };
	// Titik sudut untuk tiap muka: dua sumbu lain masuk sebesar serong.
	int id[3][2][2][2];
	for (int ax = 0; ax < 3; ax++) for (int sg = 0; sg < 2; sg++) for (int u = 0; u < 2; u++) for (int w = 0; w < 2; w++) {
		int a1 = (ax + 1) % 3, a2 = (ax + 2) % 3;
		float p[3], n[3] = { 0, 0, 0 };
		p[ax] = P[sg][ax]; n[ax] = sg ? 1.f : -1.f;
		p[a1] = P[u][a1] + (u ? -s : s); p[a2] = P[w][a2] + (w ? -s : s);
		id[ax][sg][u][w] = titik(t, V3(p[0], p[1], p[2]), V3(n[0], n[1], n[2]), c, V2(float(u), float(w)));
	}
	for (int ax = 0; ax < 3; ax++) for (int sg = 0; sg < 2; sg++) {
		int a = id[ax][sg][0][0], b = id[ax][sg][1][0], d = id[ax][sg][1][1], e = id[ax][sg][0][1];
		if (sg) { seg(t, a, d, b); seg(t, a, e, d); }
		else { seg(t, a, b, d); seg(t, a, d, e); }
	}
	if (s <= 0) return;
	// Tepi serong antara muka ax dan muka a1, memanjang di sumbu a2.
	for (int ax = 0; ax < 3; ax++) {
		int a1 = (ax + 1) % 3;
		for (int sa = 0; sa < 2; sa++) for (int sb = 0; sb < 2; sb++) {
			// Muka ax: (u = a1, w = a2). Muka a1: (u = a2, w = ax).
			int p0 = id[ax][sa][sb][0], p1 = id[ax][sa][sb][1], q0 = id[a1][sb][0][sa], q1 = id[a1][sb][1][sa];
			if (sa == sb) { seg(t, p0, p1, q1); seg(t, p0, q1, q0); }
			else { seg(t, p0, q1, p1); seg(t, p0, q0, q1); }
		}
	}
	for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) for (int z = 0; z < 2; z++) {
		int a = id[0][x][y][z], b = id[1][y][z][x], d = id[2][z][x][y];
		if ((x + y + z) & 1) seg(t, a, d, b); else seg(t, a, b, d);
	}
}

void Kit::balok(const std::string &m, Color c, V3 p, V3 u, float putar, float s) {
	Di d(*this, p, putar);
	kotak(m, c, -u.x / 2, u.x / 2, -u.y / 2, u.y / 2, -u.z / 2, u.z / 2, s);
}

static void sumbu(V3 arah, V3 &u, V3 &w) {
	u = std::abs(arah.y) < .95f ? V3(0, 1, 0).cross(arah).normalized() : V3(1, 0, 0).cross(arah).normalized();
	w = arah.cross(u);
}

void Kit::silinder(const std::string &m, Color c, V3 a, V3 b, float r0, float r1, int n, bool tutup) {
	if (r1 < 0) r1 = r0;
	Tumpuk &t = isi[m];
	V3 d = (b - a).normalized(), u, w; sumbu(d, u, w);
	float miring = (r0 - r1) / std::max(.001f, (b - a).length());
	int k0 = int(t.v.size());
	for (int i = 0; i <= n; i++) {
		float s = i * 2 * PI / n; V3 r = u * std::cos(s) + w * std::sin(s), nn = (r + d * miring).normalized();
		titik(t, a + r * r0, nn, c); titik(t, b + r * r1, nn, c);
		if (i) { int k = k0 + i * 2; seg(t, k - 2, k - 1, k + 1); seg(t, k - 2, k + 1, k); }
	}
	if (tutup) for (int e = 0; e < 2; e++) {
		float r = e ? r1 : r0; if (r < .002f) continue;
		V3 p = e ? b : a, nn = e ? d : -d;
		int p0 = titik(t, p, nn, c);
		for (int i = 0; i <= n; i++) { float s = i * 2 * PI / n; titik(t, p + (u * std::cos(s) + w * std::sin(s)) * r, nn, c); }
		for (int i = 1; i <= n; i++) if (e) seg(t, p0, p0 + i + 1, p0 + i); else seg(t, p0, p0 + i, p0 + i + 1);
	}
}

void Kit::pipa(const std::string &m, Color c, const Titik &p, float r, int n, int bagi) {
	Tumpuk &t = isi[m];
	int N = int(p.size()); if (N < 2) return;
	Titik q;
	auto P = [&](int i) { return p[std::max(0, std::min(N - 1, i))]; };
	for (int i = 0; i < N - 1; i++) for (int j = 0; j < bagi; j++) {
		float f = float(j) / bagi; V3 a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2);
		q.push_back((b * 2 + (d - a) * f + (a * 2 - b * 5 + d * 4 - e) * f * f + (b * 3 - a - d * 3 + e) * f * f * f) * .5f);
	}
	q.push_back(p.back());
	int k0 = int(t.v.size()), M = int(q.size());
	V3 u, w; sumbu((q[1] - q[0]).normalized(), u, w);
	for (int i = 0; i < M; i++) {
		V3 d = (q[std::min(M - 1, i + 1)] - q[std::max(0, i - 1)]).normalized();
		u = (u - d * u.dot(d)).normalized(); w = d.cross(u);
		for (int s = 0; s <= n; s++) { float a = s * 2 * PI / n; V3 nn = u * std::cos(a) + w * std::sin(a); titik(t, q[i] + nn * r, nn, c); }
		if (i) for (int s = 0; s < n; s++) { int a = k0 + (i - 1) * (n + 1) + s, b = a + n + 1; seg(t, a, b, b + 1); seg(t, a, b + 1, a + 1); }
	}
}

void Kit::bola(const std::string &m, Color c, V3 p, V3 r, int n) {
	Tumpuk &t = isi[m];
	int k0 = int(t.v.size()), h = std::max(4, n / 2);
	for (int i = 0; i <= h; i++) for (int j = 0; j <= n; j++) {
		float a = i * PI / h, b = j * 2 * PI / n; V3 d(std::sin(a) * std::cos(b), std::cos(a), std::sin(a) * std::sin(b));
		titik(t, p + d * r, V3(d.x / r.x, d.y / r.y, d.z / r.z).normalized(), c);
		if (i && j) { int k = k0 + i * (n + 1) + j, q = k - n - 1; seg(t, q - 1, q, k); seg(t, q - 1, k, k - 1); }
	}
}

void Kit::cincin(const std::string &m, Color c, V3 p, V3 s, float r, float tebal, int n, float lebar) {
	Tumpuk &t = isi[m];
	V3 d = s.normalized(), u, w; sumbu(d, u, w);
	int k0 = int(t.v.size()), q = 8;
	for (int i = 0; i <= n; i++) for (int j = 0; j <= q; j++) {
		float a = i * 2 * PI / n, b = j * 2 * PI / q; V3 o = u * std::cos(a) + w * std::sin(a), nn = (o * std::cos(b) + d * std::sin(b));
		titik(t, p + o * (r + std::cos(b) * tebal) + d * std::sin(b) * tebal * lebar, nn, c);
		if (i && j) { int k = k0 + i * (q + 1) + j, z = k - q - 1; seg(t, z - 1, z, k); seg(t, z - 1, k, k - 1); }
	}
}

void Kit::lembar(const std::string &m, Color c, float x0, float x1, float z0, float y0, float z1, float y1, float h) {
	V3 a(x0, y0, z0), b(x1, y0, z0), d(x1, y1, z1), e(x0, y1, z1), t(0, h, 0);
	segi4(m, c, e + t, d + t, b + t, a + t);
	segi4(m, kali(c, .8f), a, b, d, e);
	segi4(m, c, e, d, d + t, e + t); segi4(m, c, b, a, a + t, b + t);
	segi4(m, c, a, e, e + t, a + t); segi4(m, c, d, b, b + t, d + t);
}

void Kit::terpal(Color c, Color c2, V3 a, V3 b, V3 cc, V3 d, float lendut, int garis) {
	Tumpuk &t = isi["terpal"];
	int n = garis ? garis : 10, k0 = int(t.v.size()), h = 8;
	auto P = [&](float u, float v) { V3 p = a.lerp(b, u).lerp(d.lerp(cc, u), v); p.y -= lendut * 4 * (u * (1 - u) + v * (1 - v)) * .5f + lendut * .25f * std::sin(u * 9 + v * 5); return p; };
	for (int i = 0; i < n; i++) for (int j = 0; j <= h; j++) for (int e = 0; e < 2; e++) {
		float u = float(i + e) / n, v = float(j) / h; V3 p = P(u, v), nn = (P(u, v + .01f) - p).cross(P(u + .01f, v) - p).normalized(); if (nn.y < 0) nn = -nn;
		titik(t, p, nn, garis && (i & 1) ? c2 : c);
		if (j && e) { int k = k0 + (i * (h + 1) + j) * 2; seg(t, k - 2, k - 1, k + 1); seg(t, k - 2, k + 1, k); }
	}
}

void Kit::busur(const std::string &m, Color c, V3 p, float r, float y0, float y1, float dari, float panjang, int n) {
	Tumpuk &t = isi[m]; int k0 = int(t.v.size()); n = std::max(3, int(n * panjang / (2 * PI) + .5f));
	for (int i = 0; i <= n; i++) {
		float a = dari + panjang * i / n; V3 d(std::sin(a), 0, std::cos(a));
		titik(t, p + d * r + V3(0, y0, 0), d, c, V2(a * r, y0)); titik(t, p + d * r + V3(0, y1, 0), d, c, V2(a * r, y1));
		if (i) { int k = k0 + i * 2; seg(t, k - 2, k - 1, k + 1); seg(t, k - 2, k + 1, k); }
	}
}
void Kit::piring(const std::string &m, Color c, V3 p, float r0, float r1, float y, float dari, float panjang, bool bawah, int n) {
	Tumpuk &t = isi[m]; int k0 = int(t.v.size()); n = std::max(3, int(n * panjang / (2 * PI) + .5f)); V3 nn(0, bawah ? -1.f : 1.f, 0);
	for (int i = 0; i <= n; i++) {
		float a = dari + panjang * i / n; V3 d(std::sin(a), 0, std::cos(a));
		titik(t, p + d * r0 + V3(0, y, 0), nn, c); titik(t, p + d * r1 + V3(0, y, 0), nn, c);
		if (i) { int k = k0 + i * 2; if (bawah) { seg(t, k - 2, k - 1, k + 1); seg(t, k - 2, k + 1, k); } else { seg(t, k - 2, k + 1, k - 1); seg(t, k - 2, k, k + 1); } }
	}
}

void Kit::irisan(const std::string &m, Color c, char sb, const std::vector<Iris> &s, int n) {
	Tumpuk &t = isi[m];
	int S = int(s.size()), baris = (S - 1) * 5 + 1;
	auto nilai = [&](float f, auto ambil) {
		int i = std::min(S - 2, int(f)); float u = f - i;
		auto v = [&](int k) { return float(ambil(s[std::max(0, std::min(S - 1, k))])); };
		float a = v(i - 1), b = v(i), d = v(i + 1), e = v(i + 2);
		return .5f * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u);
	};
	Titik q; std::vector<V3> pusat;
	for (int j = 0; j < baris; j++) {
		float f = std::min(float(S) - 1.0001f, float(j) / 5);
		float at = nilai(f, [](const Iris &i) { return i.at; }), cc = nilai(f, [](const Iris &i) { return i.c; }), x = nilai(f, [](const Iris &i) { return i.x; });
		float rx = std::max(.002f, nilai(f, [](const Iris &i) { return i.rx; })), r = std::max(.002f, nilai(f, [](const Iris &i) { return i.r; })), pw = nilai(f, [](const Iris &i) { return i.pow; });
		for (int k = 0; k <= n; k++) {
			float a = k * 2 * PI / n, co = std::cos(a), si = std::sin(a);
			float u = rx * std::copysign(std::pow(std::abs(co), 2 / pw), co), v = r * std::copysign(std::pow(std::abs(si), 2 / pw), si);
			q.push_back(sb == 'y' ? V3(x + u, at, cc + v) : V3(x + u, cc + v, at));
		}
		pusat.push_back(sb == 'y' ? V3(x, at, cc) : V3(x, cc, at));
	}
	int W0 = n + 1, k0 = int(t.v.size());
	auto Q = [&](int j, int k) { return q[std::max(0, std::min(baris - 1, j)) * W0 + ((k % n) + n) % n]; };
	V3 poros = pusat.back() - pusat.front();
	for (int j = 0; j < baris; j++) for (int k = 0; k <= n; k++) {
		V3 nn = (Q(j, k + 1) - Q(j, k - 1)).cross(Q(j + 1, k) - Q(j - 1, k)).normalized();
		if (nn.dot(Q(j, k) - pusat[j]) < 0) nn = -nn;
		titik(t, q[j * W0 + k], nn, c);
	}
	// Arah putaran: periksa satu segitiga terhadap normalnya.
	V3 a = q[0], b = q[1], d = q[W0]; bool balik = (b - a).cross(d - a).dot(a - pusat[0]) > 0;
	for (int j = 1; j < baris; j++) for (int k = 1; k <= n; k++) {
		int z = k0 + j * W0 + k, y = z - W0;
		if (balik) { seg(t, y - 1, z, y); seg(t, y - 1, z - 1, z); } else { seg(t, y - 1, y, z); seg(t, y - 1, z, z - 1); }
	}
	for (int e = 0; e < 2; e++) {
		int j = e ? baris - 1 : 0; V3 nn = e ? poros.normalized() : -poros.normalized();
		int p0 = titik(t, pusat[j], nn, c);
		for (int k = 0; k <= n; k++) titik(t, q[j * W0 + k], nn, c);
		V3 f = (q[j * W0 + 1] - pusat[j]).cross(q[j * W0 + 2] - pusat[j]); bool lurus = f.dot(nn) > 0;
		for (int k = 1; k <= n; k++) if (lurus) seg(t, p0, p0 + k + 1, p0 + k); else seg(t, p0, p0 + k, p0 + k + 1);
	}
}

void Kit::jendela(float x, float y, float z, float w, float h, Color cahaya, float nyala, bool kusen, Color wk) {
	Tumpuk &t = isi["jendela"]; Color c = dengan(cahaya, nyala); V3 n(0, 0, 1); V2 u2(w, h);
	int k = titik(t, V3(x, y, z), n, c, V2(0, h), u2); titik(t, V3(x + w, y, z), n, c, V2(w, h), u2);
	titik(t, V3(x + w, y + h, z), n, c, V2(w, 0), u2); titik(t, V3(x, y + h, z), n, c, V2(0, 0), u2);
	seg(t, k, k + 2, k + 1); seg(t, k, k + 3, k + 2);
	if (!kusen) return;
	const float b = .05f, d = .07f;
	kotak("cat", wk, x - b, x + w + b, y - b, y, z - .02f, z + d); kotak("cat", wk, x - b, x + w + b, y + h, y + h + b, z - .02f, z + d);
	kotak("cat", wk, x - b, x, y, y + h, z - .02f, z + d); kotak("cat", wk, x + w, x + w + b, y, y + h, z - .02f, z + d);
	int kol = std::max(1, int(w / .62f + .5f));
	for (int i = 1; i < kol; i++) { float q = x + w * i / kol; kotak("cat", wk, q - .02f, q + .02f, y, y + h, z, z + d * .7f); }
	if (h > .9f) kotak("cat", wk, x, x + w, y + h * .68f, y + h * .68f + .035f, z, z + d * .7f);
}

Label3D *Kit::tulis(const std::string &s, V3 p, float w, float h, Color tinta, const std::string &gaya, bool menyala, float putar) {
	Label3D *l = memnew(Label3D);
	Ref<Font> f = huruf(gaya);
	const int UK = 96;
	String teks = U(s);
	Vector2 u = f->get_multiline_string_size(teks, HORIZONTAL_ALIGNMENT_CENTER, -1, UK);
	float px = std::min(w / std::max(1.f, float(u.x)), h / std::max(1.f, float(u.y) * .82f));
	l->set_text(teks); l->set_font(f); l->set_font_size(UK); l->set_outline_size(0); l->set_pixel_size(px);
	Color c = tinta.linear_to_srgb(); c.a = 1;
	if (menyala) { c.r *= 1.6f; c.g *= 1.6f; c.b *= 1.6f; }
	l->set_modulate(c);
	l->set_draw_flag(Label3D::FLAG_SHADED, !menyala);
	l->set_draw_flag(Label3D::FLAG_DOUBLE_SIDED, false);
	l->set_alpha_cut_mode(Label3D::ALPHA_CUT_OPAQUE_PREPASS);
	l->set_texture_filter(BaseMaterial3D::TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC);
	l->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF);
	l->set_transform(di * Transform3D(Basis(V3(0, 1, 0), putar), p));
	l->set_visibility_range_end(45);
	akar->add_child(l);
	return l;
}

void Kit::bentuk(V3 u, Transform3D t, bool kamera) {
	StaticBody3D *&b = kamera ? badan_ : rendah_;
	if (!b) { b = memnew(StaticBody3D); b->set_collision_layer(kamera ? LAPIS_KAMERA | LAPIS_LANGKAH : LAPIS_LANGKAH); b->set_collision_mask(0); akar->add_child(b); }
	Ref<BoxShape3D> s; s.instantiate(); s->set_size(u);
	CollisionShape3D *c = memnew(CollisionShape3D); c->set_shape(s); c->set_transform(di * t); b->add_child(c);
}
std::vector<Lantai> &semua_lantai() { static std::vector<Lantai> v; return v; }
void Kit::lantai(float x0, float x1, float z0, float z1, float y0, float y1) { semua_lantai().push_back({ di.affine_inverse(), di.origin.y, x0, x1, z0, z1, y0, y1 }); }
void Kit::padat(float x0, float x1, float y0, float y1, float z0, float z1, bool kamera) {
	bentuk(V3(std::abs(x1 - x0), std::abs(y1 - y0), std::abs(z1 - z0)), Transform3D(Basis(), V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), kamera);
}
void Kit::padat_putar(V3 p, V3 u, float putar, bool kamera) { bentuk(u, Transform3D(Basis(V3(0, 1, 0), putar), p), kamera); }

static std::map<std::string, Ref<PackedScene>> pustaka;
static void lepas_benda();
void lepas_kit() { pustaka.clear(); lepas_benda(); semua_lampu().clear(); semua_lantai().clear(); }
AABB kotak_batas(Node *n, Transform3D t) {
	AABB hasil; bool ada = false;
	if (auto *d = Object::cast_to<Node3D>(n)) t = t * d->get_transform();
	if (auto *m = Object::cast_to<MeshInstance3D>(n)) { hasil = t.xform(m->get_aabb()); ada = true; }
	for (int i = 0; i < n->get_child_count(); i++) { AABB b = kotak_batas(n->get_child(i), t); if (b.size == V3()) continue; hasil = ada ? hasil.merge(b) : b; ada = true; }
	return hasil;
}

Node3D *Kit::model(const std::string &id, V3 p, float putar, float skala, bool badan, bool bayangan) {
	auto it = pustaka.find(id);
	if (it == pustaka.end()) it = pustaka.emplace(id, ResourceLoader::get_singleton()->load(String("res://aset/model/") + id.c_str() + "/" + id.c_str() + ".gltf")).first;
	if (it->second.is_null()) { UtilityFunctions::push_error(String("model tidak ada: ") + id.c_str()); return nullptr; }
	Node3D *n = Object::cast_to<Node3D>(it->second->instantiate());
	AABB b; if (badan) b = kotak_batas(n, Transform3D());
	n->set_transform(di * letak(p, putar, skala));
	akar->add_child(n);
	std::function<void(Node *)> atur = [&](Node *x) {
		if (auto *g = Object::cast_to<GeometryInstance3D>(x)) {
			if (!bayangan) g->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF);
			float besar = g->get_aabb().size.length() * skala; g->set_visibility_range_end(besar < .8f ? 24 : besar < 2.5f ? 48 : 0);
		}
		for (int i = 0; i < x->get_child_count(); i++) atur(x->get_child(i));
	};
	atur(n);
	if (badan) { Transform3D t = letak(p, putar, 1); V3 u = b.size * skala; bentuk(u, t * Transform3D(Basis(), (b.position + b.size / 2) * skala), u.y > 1.6f); }
	return n;
}

static std::map<std::string, Ref<PackedScene>> pustaka_benda;
void tiap_mesh(Node *n, const std::function<void(MeshInstance3D *)> &f) { if (auto *m = Object::cast_to<MeshInstance3D>(n)) f(m); for (int i = 0; i < n->get_child_count(); i++) tiap_mesh(n->get_child(i), f); }
Node3D *cari_simpul(Node *n, const std::string &nama) { if (String(n->get_name()) == String(nama.c_str())) return Object::cast_to<Node3D>(n); for (int i = 0; i < n->get_child_count(); i++) if (Node3D *q = cari_simpul(n->get_child(i), nama)) return q; return nullptr; }
Node3D *muat_benda(const std::string &id, bool *ada) {
	auto it = pustaka_benda.find(id);
	if (it == pustaka_benda.end()) { String f = String("res://aset/benda/") + id.c_str() + ".glb"; Ref<PackedScene> p; if (ResourceLoader::get_singleton()->exists(f)) p = ResourceLoader::get_singleton()->load(f); else UtilityFunctions::print(String("[benda] belum ada: ") + id.c_str()); it = pustaka_benda.emplace(id, p).first; }
	if (ada) *ada = it->second.is_valid();
	return it->second.is_valid() ? Object::cast_to<Node3D>(it->second->instantiate()) : memnew(Node3D);
}
static void lepas_benda() { pustaka_benda.clear(); }
Node3D *Kit::benda(const std::string &id, V3 p, float putar, float skala, bool badan, bool bayangan) {
	bool ada; Node3D *n = muat_benda(id, &ada); AABB b; if (badan && ada) b = kotak_batas(n, Transform3D()); n->set_transform(di * letak(p, putar, skala)); akar->add_child(n);
	// Benda kecil tidak dilukis dari jauh dan tidak ikut bayangan bulan (LAPIS_KECIL).
	tiap_mesh(n, [&](MeshInstance3D *g) { if (!bayangan) g->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); float besar = g->get_aabb().size.length() * g->get_scale().x * skala; if (besar < .6f) g->set_visibility_range_end(24); else if (besar < 1.5f) g->set_visibility_range_end(44); if (besar < 1.8f) g->set_layer_mask(LAPIS_KECIL); });
	if (badan && ada) { V3 u = b.size * skala; bentuk(u, letak(p, putar, 1) * Transform3D(Basis(), (b.position + b.size / 2) * skala), u.y > 1.6f); }
	return n;
}

static void daftar(Light3D *l, Color c, float terang, bool bayangan, float kedip) {
	Color s = c.linear_to_srgb(); s.a = 1;
	l->set_color(s); l->set_param(Light3D::PARAM_ENERGY, terang); l->set_param(Light3D::PARAM_SPECULAR, .8f); l->set_param(Light3D::PARAM_SIZE, .06f);
	l->set_shadow(bayangan); l->set_param(Light3D::PARAM_SHADOW_NORMAL_BIAS, 1.2f); l->set_param(Light3D::PARAM_SHADOW_BIAS, .04f);
	l->set_enable_distance_fade(true); l->set_distance_fade_begin(38); l->set_distance_fade_length(10); l->set_distance_fade_shadow(18);
	semua_lampu().push_back({ l, terang, kedip, float(semua_lampu().size()) * 1.7f });
}
Light3D *Kit::lampu(V3 p, Color c, float terang, float jangkau, bool bayangan, float kedip) {
	OmniLight3D *l = memnew(OmniLight3D);
	l->set_param(Light3D::PARAM_RANGE, jangkau); l->set_param(Light3D::PARAM_ATTENUATION, 1.3f); l->set_param(Light3D::PARAM_SPECULAR, .45f);
	daftar(l, c, terang, bayangan, kedip); l->set_position(di.xform(p)); akar->add_child(l); return l;
}
Light3D *Kit::sorot(V3 p, V3 ke, Color c, float terang, float jangkau, float sudut, bool bayangan, float kedip) {
	SpotLight3D *l = memnew(SpotLight3D);
	l->set_param(Light3D::PARAM_RANGE, jangkau); l->set_param(Light3D::PARAM_ATTENUATION, 1.1f); l->set_param(Light3D::PARAM_SPOT_ANGLE, sudut); l->set_param(Light3D::PARAM_SPOT_ATTENUATION, .7f);
	daftar(l, c, terang, bayangan, kedip);
	V3 a = di.xform(p), d = di.xform(ke) - a;
	l->set_transform(Transform3D(Basis::looking_at(d, std::abs(d.normalized().y) > .98f ? V3(1, 0, 0) : V3(0, 1, 0)), a)); if (!bayangan) l->set_param(Light3D::PARAM_VOLUMETRIC_FOG_ENERGY, 0); // lampu papan: tanpa gumpalan cahaya di udara
	akar->add_child(l); return l;
}
void Kit::bohlam(V3 p, Color c, float r, float terang, float jangkau) {
	bola("lampu", dengan(c, .9f), p, V3(r, r * 1.15f, r), 10);
	silinder("plastik", W(0x222222), p + V3(0, r * .9f, 0), p + V3(0, r * 1.9f, 0), r * .45f, r * .4f, 8);
	if (terang > 0) lampu(p - V3(0, r * 1.5f, 0), c, terang, jangkau);
}

Node3D *Kit::jadi(bool bayangan, float jauh) {
	Node3D *n = memnew(Node3D);
	for (auto &[nama, t] : isi) {
		if (t.i.is_empty()) continue;
		Array a; a.resize(Mesh::ARRAY_MAX);
		a[Mesh::ARRAY_VERTEX] = t.v; a[Mesh::ARRAY_NORMAL] = t.n; a[Mesh::ARRAY_COLOR] = t.c; a[Mesh::ARRAY_INDEX] = t.i;
		if (nama == "jendela" || nama == "terpal" || nama == "gedung") { a[Mesh::ARRAY_TEX_UV] = t.uv; a[Mesh::ARRAY_TEX_UV2] = t.uv2; a[Mesh::ARRAY_TANGENT] = t.t; }
		Ref<ArrayMesh> m; m.instantiate(); m->add_surface_from_arrays(Mesh::PRIMITIVE_TRIANGLES, a);
		m->surface_set_material(0, bahan(nama));
		MeshInstance3D *mi = memnew(MeshInstance3D); mi->set_mesh(m);
		if (!bayangan || nama == "lampu" || nama == "kaca" || nama == "jendela") mi->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF);
		if (jauh > 0) mi->set_visibility_range_end(jauh);
		n->add_child(mi);
	}
	isi.clear(); badan_ = rendah_ = nullptr;
	akar->add_child(n);
	return n;
}
