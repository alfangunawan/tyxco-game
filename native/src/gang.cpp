#include "gang.h"
#include <godot_cpp/classes/resource_loader.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/array_mesh.hpp>
#include <godot_cpp/classes/gpu_particles3d.hpp>

float tinggi(float x, float z) { return 3.4f * halus(29, 47, x) + (std::abs(z) < 4.7f ? .05f * std::cos(jepit(z / 3.3f, -1, 1) * PI) * .5f : 0); }
float pijak(float x, float z, float dari) {
	float y = tinggi(x, z), atas = -100;
	for (const Lantai &l : semua_lantai()) {
		V3 p = l.balik.xform(V3(x, l.dasar, z));
		if (p.x < l.x0 || p.x > l.x1 || p.z < l.z0 || p.z > l.z1) continue;
		float h = l.dasar + campur(l.y0, l.y1, (p.z - l.z0) / (l.z1 - l.z0)); if (h > dari + .7f) continue;
		atas = std::max(atas, h);
	}
	return atas > -50 ? atas : y;
}

namespace {
enum Jenis { TUTUP, KELONTONG, FOTOKOPI, KONTER, LAUNDRY, WARKOP, RUMAH, CUKUR, APOTEK, MAKAN };
struct Ruko {
	float w, dalam; int lantai; Jenis jenis; const char *dinding; uint32_t cat; const char *nama; uint32_t papan, tinta, kanopi; int atap; uint32_t benih; const char *gaya = "papan";
};
const std::vector<uint32_t> BARANG = { 0xc8261d, 0xe8b21a, 0x1f6fb5, 0x2f8f4a, 0xe9e4d8, 0xd9591e, 0x7a2f8a, 0x14857d, 0xf0c9d0, 0x5a3a22, 0xf4f0e6, 0x2a3b8c };

/** Poster paket data yang menutupi dinding konter; miring sedikit dan sebagian bertumpuk. */
static void tempelan(Kit &k, Acak &a, float x0, float y0, float z, int n, int kolom) {
	PackedVector3Array v, nr; PackedVector2Array u; PackedInt32Array ix; for (int i = 0; i < n; i++) { int g = a.i(12), b = v.size(); float w = a.r(.2f, .235f), m = a.r(-.05f, .05f); V3 p(x0 + .24f + (i % kolom) * .47f + a.r(-.02f, .02f), y0 + .24f + (i / kolom) * .47f + a.r(-.02f, .02f), z + i * .0006f); for (int c = 0; c < 4; c++) { float sx = c == 1 || c == 2 ? 1.f : -1.f, sy = c > 1 ? 1.f : -1.f; v.push_back(k.di.xform(p + V3((sx * std::cos(m) - sy * std::sin(m)) * w, (sx * std::sin(m) + sy * std::cos(m)) * w, 0))); nr.push_back(k.di.basis.xform(V3(0, 0, 1))); u.push_back(V2((g % 4 + (sx > 0 ? .995f : .005f)) / 4, (g / 4 + (sy > 0 ? .005f : .995f)) / 3)); } for (int q : { 0, 2, 1, 0, 3, 2 }) ix.push_back(b + q); }
	Array ar; ar.resize(Mesh::ARRAY_MAX); ar[Mesh::ARRAY_VERTEX] = v; ar[Mesh::ARRAY_NORMAL] = nr; ar[Mesh::ARRAY_TEX_UV] = u; ar[Mesh::ARRAY_INDEX] = ix; Ref<ArrayMesh> q; q.instantiate(); q->add_surface_from_arrays(Mesh::PRIMITIVE_TRIANGLES, ar);
	Ref<StandardMaterial3D> m; m.instantiate(); String f = "res://aset/benda/konter.jpg"; if (ResourceLoader::get_singleton()->exists(f)) m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, ResourceLoader::get_singleton()->load(f)); m->set_roughness(.55f); m->set_albedo(Color(.8f, .8f, .78f)); MeshInstance3D *o = memnew(MeshInstance3D); o->set_mesh(q); o->set_material_override(m); o->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); k.akar->add_child(o);
}
/** Barang dagangan buatan Blender. Semuanya berbagi satu lembar gambar kemasan. */
static void kemasan(Kit &k, const std::string &id, V3 p, float skala) {
	static Ref<StandardMaterial3D> m; if (m.is_null()) { m.instantiate(); String f = "res://aset/benda/kemasan.jpg"; if (ResourceLoader::get_singleton()->exists(f)) m->set_texture(BaseMaterial3D::TEXTURE_ALBEDO, ResourceLoader::get_singleton()->load(f)); m->set_roughness(.5f); m->set_albedo(Color(.86f, .84f, .8f)); }
	Node3D *n = k.benda(id, p, 0, skala, false, false); tiap_mesh(n, [&](MeshInstance3D *g) { g->set_material_override(m); g->set_visibility_range_end(48); });
}
void rak(Kit &k, Acak &a, float x0, float x1, float z, int susun, float y0 = .12f, float jarak = .38f) {
	k.kotak("kayu", W(0x9a7450), x0, x1, y0 - .1f, y0 + susun * jarak, z - .02f, z, 0);
	for (int s = 0; s <= susun; s++) k.kotak("kayu", W(0x8a6644), x0, x1, y0 + s * jarak - .02f, y0 + s * jarak, z, z + .32f, .004f);
	int n = std::max(1, int(std::round((x1 - x0) / .72f))); float l = (x1 - x0) / n, sk = std::min(l / .71f, (jarak - .03f) / .29f); static const char *R[] = { "isi_rak_a", "isi_rak_b", "isi_rak_c", "isi_rak_d", "isi_rak_e", "isi_rak_f" };
	for (int s = 0; s < susun; s++) { int lama = -1; for (int i = 0; i < n; i++) { int j = a.i(6); if (j == lama) j = (j + 1) % 6; lama = j; kemasan(k, R[j], V3(x0 + i * l + a.r(0, std::max(0.f, l - .7f * sk)), y0 + s * jarak, z + .01f), sk); } }
}
void renceng(Kit &k, Acak &a, float x0, float x1, float y, float z) {
	k.silinder("besi", W(0x777777), V3(x0, y, z), V3(x1, y, z), .008f, .008f, 6);
	for (float x = x0 + .08f; x < x1; x += a.r(.11f, .17f)) kemasan(k, a.i(2) ? "renceng_a" : "renceng_b", V3(x, y, z), 1);
}
void neon(Kit &k, float x, float y, float z, float lebar, float terang = 2.2f, Color c = NEON, bool bayang = false, float kedip = 0) {
	k.kotak("plastik", W(0xdddddd), x - lebar / 2, x + lebar / 2, y, y + .03f, z - .03f, z + .03f, .004f);
	k.silinder("lampu", dengan(c, .75f), V3(x - lebar / 2 + .03f, y - .02f, z), V3(x + lebar / 2 - .03f, y - .02f, z), .016f, .016f, 8);
	if (terang > 0) k.lampu(V3(x, y - .25f, z), c, terang, 6.5f, bayang, kedip);
}
void ac(Kit &k, float x, float y, float z) {
	k.model("exterior_aircon_unit", V3(x, y, z + .02f), 0);
}
void jemuran(Kit &k, Acak &a, float x0, float x1, float y, float z) {
	k.pipa("besi", W(0xbbbbbb), { V3(x0, y, z), V3((x0 + x1) / 2, y - .06f, z), V3(x1, y, z) }, .006f, 5, 5);
	for (float x = x0 + .15f; x < x1 - .4f;) {
		float w = a.r(.35f, .6f), h = a.r(.5f, .85f); Color c = W(a.pilih(BARANG)); c = c.lerp(W(0x9a9a9a), .45f);
		int n = 7;
		for (int i = 0; i < n; i++) { auto P = [&](int j, float v) { return V3(x + w * j / n, y - .03f - h * v, z + std::sin(j * 1.9f + x * 5) * .035f * v); }; k.segi4("baju", kali(c, .85f + .3f * (i & 1)), P(i, 1), P(i + 1, 1), P(i + 1, 0), P(i, 0)); }
		x += w + a.r(.05f, .25f);
	}
}
void toren(Kit &k, float x, float y, float z, Color c) {
	for (float dx : { -.45f, .45f }) for (float dz : { -.45f, .45f }) k.kotak("besi", W(0x4d5a5e), x + dx - .03f, x + dx + .03f, y, y + 1.2f, z + dz - .03f, z + dz + .03f);
	k.kotak("besi", W(0x4d5a5e), x - .55f, x + .55f, y + 1.2f, y + 1.26f, z - .55f, z + .55f);
	k.silinder("plastik", c, V3(x, y + 1.26f, z), V3(x, y + 2.3f, z), .52f, .52f, 24); k.silinder("plastik", c, V3(x, y + 2.3f, z), V3(x, y + 2.55f, z), .52f, .2f, 24);
	for (int i = 1; i < 5; i++) k.cincin("plastik", c, V3(x, y + 1.26f + i * .21f, z), V3(0, 1, 0), .52f, .018f, 24);
}
void atap_genteng(Kit &k, float w, float d, float y, float tinggi_atap, Color dinding) {
	float m = -d / 2, o = .45f;
	k.lembar("genteng", W(0xffffff, .3f), -o * .4f, w + o * .4f, m, y + tinggi_atap, .55f, y - .12f, .07f);
	k.lembar("genteng", W(0xffffff, .3f), -o * .4f, w + o * .4f, -d - .4f, y - .1f, m, y + tinggi_atap, .07f);
	k.silinder("genteng", W(0xdddddd), V3(-o * .4f, y + tinggi_atap + .06f, m), V3(w + o * .4f, y + tinggi_atap + .06f, m), .1f, .1f, 10);
	for (float x : { .02f, w - .02f }) { k.segi3("plester", dinding, V3(x, y, 0), V3(x, y, -d), V3(x, y + tinggi_atap - .05f, m)); k.segi3("plester", dinding, V3(x, y, -d), V3(x, y, 0), V3(x, y + tinggi_atap - .05f, m)); }
	k.kotak("papan", W(0x6b4a30), -.15f, w + .15f, y - .2f, y - .04f, .5f, .56f);
	// Talang dan pipa turun.
	k.pipa("besi", W(0x8b8f8c), { V3(-.1f, y - .22f, .62f), V3(w / 2, y - .24f, .62f), V3(w + .1f, y - .27f, .62f) }, .05f, 8, 3);
}

void ruko(Kit &k, Dunia &d, const Ruko &r) {
	Acak a(r.benih * 97 + 13);
	const float W1 = r.w, H1 = 3.15f, H = 2.95f, B = .1f, dalam_toko = 3.1f;
	const Color cat = W(r.cat, .35f), cat_kotor = W(r.cat, .9f);
	const float puncak = H1 + (r.lantai - 1) * H;
	k.kotak("lantai_semen", W(0xa9a59c), 0, W1, -1.5f, B, -r.dalam, .0f, .01f);
	k.kotak("beton", W(0x9b978e, .8f), 0, W1, -1.5f, B - .015f, 0, .5f, .02f); // teras kecil
	k.lantai(0, W1, -r.dalam, .5f, B, B);
	// Dinding samping, belakang, dan badan atas.
	k.kotak(r.dinding, cat, 0, .16f, B, puncak, -r.dalam, 0, .01f); k.kotak(r.dinding, cat, W1 - .16f, W1, B, puncak, -r.dalam, 0, .01f);
	k.kotak(r.dinding, cat_kotor, 0, W1, B, puncak, -r.dalam, -r.dalam + .16f, .01f);
	k.padat(0, .16f, 0, puncak, -r.dalam, 0); k.padat(W1 - .16f, W1, 0, puncak, -r.dalam, 0);
	if (r.lantai > 1) { k.kotak(r.dinding, cat, .02f, W1 - .02f, H1, puncak, -r.dalam + .02f, -.02f, .01f); k.padat(0, W1, H1, puncak, -r.dalam, 0); }
	k.kotak("semen", W(0xbab4a6, .6f), -.03f, W1 + .03f, H1 - .12f, H1 + .08f, -.1f, .16f, .02f); // lis lantai
	// Tiang muka.
	for (float x : { .0f, W1 - .28f }) { k.kotak(r.dinding, cat, x, x + .28f, B, H1 - .1f, -.2f, .06f); k.kotak("keramik", W(0x7b4a3a, .5f), x - .015f, x + .295f, B, .75f, -.19f, .075f); }

	const float x0 = .28f, x1 = W1 - .28f, buka = 2.45f;
	const bool toko = r.jenis != TUTUP && r.jenis != RUMAH;
	k.kotak(r.dinding, cat, x0, x1, buka, H1 - .1f, -.18f, 0);
	if (toko) {
		// Ruang toko yang benar-benar ada: dinding, lantai, plafon.
		const float zb = -dalam_toko; Color dl = W(r.jenis == APOTEK ? 0xe9f2ea : r.jenis == WARKOP ? 0xc9a56b : 0xd9d2bd, .2f);
		k.kotak(r.jenis == APOTEK || r.jenis == LAUNDRY ? "keramik" : "plester", dl, .16f, W1 - .16f, B, H1 - .1f, zb - .1f, zb);
		k.kotak("plester", dl, .16f, .2f, B, H1 - .1f, zb, 0); k.kotak("plester", dl, W1 - .2f, W1 - .16f, B, H1 - .1f, zb, 0);
		k.kotak("cat", W(0xcfcabd), .16f, W1 - .16f, H1 - .2f, H1 - .12f, zb, -.18f);
		k.kotak("ubin", W(r.jenis == APOTEK ? 0xf0efe8 : 0xb9ad98), .16f, W1 - .16f, B, B + .015f, zb, -.02f, 0);
		k.padat(.16f, W1 - .16f, 0, H1, zb - .1f, zb);
		// Gulungan pintu di atas bukaan.
		k.silinder("rolling", W(0x8c9296), V3(x0, buka - .12f, -.28f), V3(x1, buka - .12f, -.28f), .16f, .16f, 14);
	}
	const float tengah = W1 / 2;
	switch (r.jenis) {
		case TUTUP: {
			Color c = W(a.pilih<uint32_t>({ 0x5d7f8c, 0x8b8f92, 0x7a6a45, 0x4c6b52 }), .8f); float pintu = W1 > 5 ? x0 + 1.0f : x0;
			if (pintu > x0) { k.kotak("papan", W(0x5b3b26), x0, pintu, B, 2.15f, -.14f, -.09f); k.kotak(r.dinding, cat, x0, pintu, 2.15f, buka, -.18f, 0); k.bola("krom", W(0xb08d3c), V3(pintu - .12f, 1.05f, -.05f), V3(.03f, .03f, .03f), 8); k.kotak(r.dinding, cat, pintu, pintu + .2f, B, buka, -.18f, .02f); pintu += .2f; }
			for (float y = B; y < buka - .01f; y += .09f) k.kotak("rolling", c, pintu, x1, y, y + .085f, -.13f - .012f, -.1f, .02f);
			k.kotak("besi", kali(c, .6f), pintu, x1, B, B + .07f, -.14f, -.07f);
			k.padat(0, W1, 0, H1, -.2f, 0);
			k.bohlam(V3(tengah, buka + .12f, .12f), HANGAT, .05f, a.i(3) ? 1.1f : 0, 5);
			// Selebaran di pintu.
			for (int i = 0; i < 3; i++) { float px = campur(pintu + .3f, x1 - .3f, a.f()), py = a.r(1.1f, 1.8f); k.balok("kertas", W(a.pilih<uint32_t>({ 0xe8e2d0, 0xf0d060, 0xd8e4ea })), V3(px, py, -.085f), V3(.22f, .3f, .004f), 0, 0); }
			break;
		}
		case RUMAH: {
			k.kotak(r.dinding, cat, x0, x1, B, buka, -.18f, -.02f); k.padat(0, W1, 0, H1, -.2f, 0);
			d.titik["rumah" + std::to_string(r.benih)] = k.dunia(V3(x0 + .98f, B + 1.1f, .06f)); float px = x0 + .5f; k.kotak("papan", W(0x6d3f22), px, px + .95f, B, 2.15f, -.03f, .02f); k.kotak("cat", W(0x3d2415), px - .07f, px + 1.02f, B, 2.23f, -.02f, .01f);
			for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) k.kotak("papan", W(0x7d4b2a), px + .1f + i * .4f, px + .43f + i * .4f, .3f + j * .62f, .8f + j * .62f, 0, .035f, .015f);
			k.jendela(px + 1.6f, .95f, .0f, std::min(2.2f, x1 - px - 2.f), 1.25f, HANGAT, 1.0f, true, W(0x4a2d1a));
			// Teras berpagar dan pot.
			for (float x = 0; x < W1 - .05f; x += .13f) if (x < px - .2f || x > px + 1.2f) k.silinder("besi", W(0x23312c), V3(x + .05f, B, .48f), V3(x + .05f, 1.0f, .48f), .009f, .009f, 6);
			for (float y : { .25f, .95f }) { k.kotak("besi", W(0x23312c), 0, px - .2f, y, y + .03f, .465f, .495f); k.kotak("besi", W(0x23312c), px + 1.2f, W1, y, y + .03f, .465f, .495f); }
			k.padat(0, px - .2f, 0, 1, .42f, .52f, false); k.padat(px + 1.2f, W1, 0, 1, .42f, .52f, false);
			k.model(a.i(2) ? "potted_plant_01" : "calathea_orbifolia_01", V3(W1 - .5f, B, .22f), a.f() * 6); k.model("anthurium_botany_01", V3(px + 1.9f, B, .24f), a.f() * 6);
			k.bohlam(V3(px + .48f, 2.38f, .12f), HANGAT, .055f, 1.6f, 6);
			break;
		}
		case KELONTONG: {
			rak(k, a, .3f, W1 - .3f, -dalam_toko + .02f, 6);
			{ Di z(k, V3(.2f, 0, -.5f), PI / 2); rak(k, a, .1f, 2.4f, .02f, 6); }
			// Kulkas minuman menyala.
			float fx = W1 - .95f; k.kotak("cat", W(0xb3171c), fx, fx + .7f, B, 2.05f, -1.3f, -.7f, .03f); k.kotak("lampu", dengan(NEON, .16f), fx + .05f, fx + .65f, .35f, 1.72f, -.72f, -.695f, 0);
			for (int s = 0; s < 5; s++) for (int i = 0; i < 8; i++) { Color c = W(a.pilih(BARANG)); k.silinder("plastik", c, V3(fx + .085f + i * .076f, .38f + s * .27f, -.665f), V3(fx + .085f + i * .076f, .57f + s * .27f, -.665f), .029f, .022f, 8); }
			k.kotak("kaca", W(0xffffff), fx + .04f, fx + .66f, .32f, 1.75f, -.625f, -.62f, 0); k.lampu(V3(fx + .35f, 1.2f, -.3f), NEON, .7f, 2.4f);
			// Meja depan berisi toples dan bensin eceran.
			k.kotak("kayu", W(0x8a5f3b), .5f, fx - .5f, B, .92f, -.55f, -.05f, .02f); k.padat(.5f, fx - .5f, 0, 1, -.6f, 0, false);
			for (float x = .65f; x < fx - .65f; x += .24f) { Color c = W(a.pilih(BARANG)); k.silinder("makanan", c, V3(x, .93f, -.22f), V3(x, 1.12f, -.22f), .088f, .088f, 12); k.silinder("kaca", c, V3(x, .92f, -.22f), V3(x, 1.18f, -.22f), .1f, .1f, 12); k.silinder("plastik", W(0xc8261d), V3(x, 1.18f, -.22f), V3(x, 1.22f, -.22f), .1f, .09f, 12); }
			renceng(k, a, .4f, fx - .1f, 2.3f, -.12f); renceng(k, a, .4f, fx - .6f, 2.28f, -.6f);
			neon(k, tengah, 2.75f, -1.3f, 1.2f, 2.4f, PUTIH_HANGAT, true);
			for (int i = 0; i < 3; i++) k.model("plastic_bottle_gallon", V3(W1 - .35f - i * .34f, B, .24f), a.f() * 6, 1);
			k.model("small_lpg_tank", V3(.3f, B, .28f), 0); k.model("small_lpg_tank", V3(.62f, B, .3f), 1);
			d.tambah(k, "jual", V3(fx * .5f + .2f, B, -1.05f), 0, "kelontong"); d.tambah(k, "beli", V3(fx * .5f, 0, .75f), PI, "kelontong");
			break;
		}
		case FOTOKOPI: {
			for (int m = 0; m < 2; m++) { float x = 1.0f + m * 1.5f, z = -2.2f; k.kotak("plastik", W(0xcfd0cc), x - .5f, x + .5f, B, 1.0f, z - .35f, z + .35f, .04f); k.kotak("plastik", W(0x35383b), x - .52f, x + .52f, 1.0f, 1.12f, z - .36f, z + .36f, .03f); k.kotak("lampu", Color(.3f, .9f, 1, .1f), x + .22f, x + .42f, 1.125f, 1.13f, z + .15f, z + .3f, 0); for (int i = 0; i < 3; i++) k.kotak("plastik", W(0x9a9c9a), x - .45f, x + .45f, .25f + i * .22f, .43f + i * .22f, z + .34f, z + .365f, .01f); }
			k.kotak("kayu", W(0xb08b5e), .5f, W1 - 1.4f, B, 1.0f, -.75f, -.3f, .02f); k.kotak("kaca", W(0xffffff), .5f, W1 - 1.4f, .9f, 1.005f, -.76f, -.29f, 0); k.padat(.5f, W1 - 1.4f, 0, 1, -.8f, -.25f, false);
			for (int i = 0; i < 9; i++) { float x = a.r(.7f, W1 - 1.7f); int n = 1 + a.i(4); for (int j = 0; j < n; j++) k.balok("kertas", W(j & 1 ? 0xeae6da : 0xf6f4ee), V3(x, 1.02f + j * .035f, -.52f), V3(.21f, .034f, .297f), a.r(-.2f, .2f), 0); }
			rak(k, a, .3f, W1 - .3f, -dalam_toko + .02f, 5, .9f, .34f);
			neon(k, tengah - .9f, 2.75f, -1.5f, 1.2f, 2.2f, NEON, true, .25f); neon(k, tengah + 1.2f, 2.75f, -1.5f, 1.2f, 0);
			k.tulis("PRINT  JILID  LAMINATING\nSCAN  CETAK FOTO", V3(tengah, 2.2f, -dalam_toko + .03f), 2.6f, .4f, W(0x1c4f8c));
			d.tambah(k, "jual", V3(1.7f, B, -1.2f), 0, "fotokopi"); d.tambah(k, "beli", V3(1.5f, 0, .2f), PI, "fotokopi");
			d.titik["fotokopi"] = k.dunia(V3(1.7f, 1.1f, -.5f));
			break;
		}
		case KONTER: {
			k.kotak("kayu", W(0x3a6ea8), .4f, W1 - 1.3f, B, .5f, -.7f, -.15f, .02f); k.kotak("alumunium", W(0xc9cdd0), .4f, W1 - 1.3f, .5f, .53f, -.7f, -.15f, 0); k.kotak("kaca", W(0xffffff), .42f, W1 - 1.32f, .53f, 1.02f, -.69f, -.16f, 0); k.kotak("alumunium", W(0xc9cdd0), .4f, W1 - 1.3f, 1.02f, 1.05f, -.7f, -.15f, 0); k.padat(.4f, W1 - 1.3f, 0, 1, -.75f, -.1f, false);
			for (int s = 0; s < 2; s++) for (float x = .5f; x < W1 - 1.4f; x += .11f) k.balok("plastik", W(a.i(3) ? 0x16181b : a.pilih(BARANG)), V3(x, .56f + s * .24f, -.4f), V3(.072f, .012f, .15f), a.r(-.1f, .1f), .003f);
			tempelan(k, a, .3f, 1.0f, -dalam_toko + .02f, 26, 9);
			neon(k, tengah, 2.75f, -1.2f, 1.2f, 2.3f, NEON, true); k.tulis("PULSA\nTOKEN LISTRIK", V3(tengah, 2.15f, -.6f), 1.4f, .42f, W(0xffdd33), "tebal", true);
			d.tambah(k, "jual", V3(tengah - .6f, B, -1.15f), 0, "konter"); d.tambah(k, "beli", V3(tengah - .2f, 0, .45f), PI, "konter");
			break;
		}
		case LAUNDRY: {
			for (int i = 0; i < 3; i++) { float x = .75f + i * .75f, z = -2.6f; for (int j = 0; j < 2; j++) { float y = B + j * .9f; k.kotak("cat", W(0xe8eaea), x - .32f, x + .32f, y, y + .87f, z - .32f, z + .32f, .02f); k.cincin("krom", W(0xaab0b4), V3(x, y + .42f, z + .33f), V3(0, 0, 1), .2f, .025f, 24); k.piring("kaca_gelap", W(0x1a2430), V3(x, y + .42f, z), 0, .19f, 0); k.silinder("kaca_gelap", W(0x18212b), V3(x, y + .42f, z + .31f), V3(x, y + .42f, z + .345f), .19f, .17f, 20); k.kotak("lampu", Color(.2f, 1, .5f, .2f), x + .16f, x + .26f, y + .77f, y + .8f, z + .32f, z + .326f, 0); } }
			jemuran(k, a, 2.9f, W1 - .3f, 2.25f, -1.1f); jemuran(k, a, 2.9f, W1 - .3f, 2.25f, -1.9f);
			k.kotak("kayu", W(0xc9b08a), 2.6f, W1 - .5f, B, .95f, -.6f, -.12f, .02f); k.padat(2.6f, W1 - .5f, 0, 1, -.6f, -.1f, false);
			for (int i = 0; i < 7; i++) k.balok("baju", W(a.pilih(BARANG)).lerp(W(0xbbbbbb), .4f), V3(2.9f + (i % 4) * .5f, 1.0f + (i / 4) * .1f, -.36f), V3(.4f, .09f, .32f), a.r(-.1f, .1f), .03f);
			neon(k, tengah, 2.75f, -1.4f, 1.2f, 2.4f, NEON, true);
			d.tambah(k, "jual", V3(W1 - 1.6f, B, -1.0f), 0, "laundry");
			break;
		}
		case WARKOP: case MAKAN: {
			const bool jono = std::string(r.nama).find("JONO") != std::string::npos; const std::string kt = r.jenis == WARKOP ? "warkop" : jono ? "jono" : "makan";
			rak(k, a, .3f, W1 * .45f, -dalam_toko + .02f, 4, 1.0f, .36f);
			k.kotak("papan", W(0x8f6440), .4f, W1 * .5f, B, 1.0f, -2.1f, -1.65f, .02f); k.kotak("kayu", W(0xb0855a), .35f, W1 * .5f + .05f, 1.0f, 1.05f, -2.15f, -1.6f, .01f); k.padat(.35f, W1 * .5f, 0, 1, -2.2f, -1.6f, false);
			if (r.jenis == MAKAN) etalase_lauk(k, .5f, W1 * .48f, -1.88f);
			else for (int i = 0; i < 6; i++) { float x = .6f + i * .32f; k.silinder("kaca", W(0xffffff), V3(x, 1.05f, -1.85f), V3(x, 1.17f, -1.85f), .036f, .042f, 12); k.silinder("makanan", W(0x23120a), V3(x, 1.055f, -1.85f), V3(x, 1.14f, -1.85f), .032f, .037f, 12); }
			k.model("vintage_oil_lamp", V3(.55f, 1.05f, -1.75f), 0); k.benda("tempat_kerupuk", V3(W1 * .5f - .16f, 1.05f, -1.98f), .3f, .72f);
			for (int m = 0; m * 2.1f + 1.4f < W1 - .6f; m++) {
				float x = 1.35f + m * 2.1f; k.kotak("kayu", W(0x9a6e45), x - .75f, x + .75f, .72f, .76f, -.95f, -.35f, .01f); for (float u : { -.65f, .65f }) for (float v : { -.85f, -.45f }) k.kotak("besi", W(0x333333), x + u - .02f, x + u + .02f, B, .72f, v - .02f, v + .02f);
				bumbu_meja(k, x - .02f, .76f, -.65f, m && r.jenis != MAKAN ? .6f : 0); k.padat(x - .75f, x + .75f, 0, .8f, -.95f, -.35f, false);
				for (float u : { -.38f, .42f }) { for (float v : { -1.3f, 0.02f }) { if (v < -1 && x < W1 * .5f) continue; k.model("plastic_monobloc_chair_01", V3(x + u, B, v), v < -1 ? 0 : PI); d.tambah(k, "meja", V3(x + u, B, v), v < -1 ? 0 : PI, kt); } }
			}
			k.bohlam(V3(W1 * .27f, 2.3f, -1.5f), PUTIH_HANGAT, .07f); k.lampu(V3(W1 * .27f, 2.2f, -1.4f), PUTIH_HANGAT, 2.2f, 6, true);
			k.bohlam(V3(W1 * .75f, 2.3f, -1.1f), PUTIH_HANGAT, .07f); k.lampu(V3(W1 * .75f, 2.2f, -1.1f), PUTIH_HANGAT, 1.9f, 6);
			k.model("wall_clock", V3(W1 * .7f, 2.0f, -dalam_toko + .02f), 0); k.model("television_02", V3(W1 - .9f, 1.75f, -dalam_toko + .35f), 0, 1);
			k.kotak("papan", W(0x6d4a30), W1 - 1.5f, W1 - .3f, 1.68f, 1.74f, -dalam_toko, -dalam_toko + .55f);
			d.tambah(k, "jual", V3(W1 * .25f, B, -2.45f), 0, kt); if (jono) d.titik["meja_jono"] = k.dunia(V3(7.65f, .76f, -.65f));
			break;
		}
		case CUKUR: {
			// Kursi kiri tidak dipakai lagi: cerminnya sudah ditutup kain. Kursi kanan punya cermin sungguhan (bab1_cukur.cpp).
			for (int i = 0; i < 2; i++) { float x = 1.3f + i * 1.9f; if (i) { k.kotak("cat", W(0x7d898f), x - .45f, x + .45f, 1.05f, 2.0f, -dalam_toko + .01f, -dalam_toko + .03f, 0); k.kotak("cat", W(0x23262a), x - .5f, x + .5f, 1.0f, 1.05f, -dalam_toko, -dalam_toko + .3f); k.kotak("lampu", dengan(NEON, .35f), x - .45f, x + .45f, 2.03f, 2.08f, -dalam_toko + .02f, -dalam_toko + .06f, 0); } else k.benda("kain_cermin", V3(x, .06f, -dalam_toko - .03f), 0, 1.06f);
				k.silinder("krom", W(0xb0b4b8), V3(x, B, -1.8f), V3(x, .45f, -1.8f), .05f, .05f, 12); k.silinder("krom", W(0xb0b4b8), V3(x, B, -1.8f), V3(x, B + .04f, -1.8f), .3f, .28f, 20); k.kotak("plastik", W(0x5a1416), x - .28f, x + .28f, .45f, .58f, -2.05f, -1.55f, .05f); k.kotak("plastik", W(0x5a1416), x - .26f, x + .26f, .58f, 1.2f, -1.62f, -1.5f, .05f);
				for (int g : { -1, 1 }) { k.pipa("krom", W(0xa0a4a8), { V3(x + g * .27f, .5f, -1.62f), V3(x + g * .31f, .74f, -1.66f), V3(x + g * .31f, .76f, -2.02f) }, .013f, 7, 5); k.kotak("karet", W(0x18181a), x + g * .31f - .025f, x + g * .31f + .025f, .765f, .795f, -2.03f, -1.7f, .012f); } k.pipa("krom", W(0xa0a4a8), { V3(x - .13f, .47f, -2.05f), V3(x - .13f, .22f, -2.26f), V3(x + .13f, .22f, -2.26f), V3(x + .13f, .47f, -2.05f) }, .011f, 6, 3); }
			// Dinding dua warna, seperti ruko lama: bawah cat minyak, garis tipis, atas kapur.
			for (int s = 0; s < 3; s++) { Color c = W(0x3d5c58); float z0 = -dalam_toko + .004f; if (s == 0) { k.kotak("cat", c, .2f, W1 - .2f, B, 1.0f, z0, z0 + .006f, 0); k.kotak("cat", W(0x24312f), .2f, W1 - .2f, 1.0f, 1.025f, z0, z0 + .009f, 0); } else { float x = s == 1 ? .202f : W1 - .210f; k.kotak("cat", c, x, x + .006f, B, 1.0f, z0, -.12f, 0); k.kotak("cat", W(0x24312f), x, x + .008f, 1.0f, 1.025f, z0, -.12f, 0); } }
			// Meja cermin kanan: botol air, minyak rambut, bedak, handuk terlipat. Tengahnya dibiarkan kosong untuk sisir.
			{ float z = -dalam_toko + .13f, y = 1.05f; k.silinder("kaca", Color(.35f, .55f, .6f, .5f), V3(2.78f, y, z), V3(2.78f, y + .13f, z), .034f, .032f, 14); k.silinder("plastik", W(0xc9c4b4), V3(2.78f, y + .13f, z), V3(2.78f, y + .185f, z), .013f, .011f, 10); k.kotak("plastik", W(0x8a2a22), 2.765f, 2.835f, y + .175f, y + .195f, z - .009f, z + .009f, .004f); k.silinder("plastik", W(0x2b4a7a), V3(2.87f, y, z - .03f), V3(2.87f, y + .055f, z - .03f), .036f, .036f, 16); k.silinder("krom", W(0xb0a070), V3(2.87f, y + .055f, z - .03f), V3(2.87f, y + .07f, z - .03f), .037f, .037f, 16); k.silinder("plastik", W(0xd8d2c0), V3(2.89f, y, z + .07f), V3(2.89f, y + .15f, z + .07f), .026f, .024f, 14); k.silinder("plastik", W(0x3a6a4a), V3(2.89f, y + .15f, z + .07f), V3(2.89f, y + .172f, z + .07f), .02f, .02f, 12); k.benda("handuk", V3(3.56f, y, z + .02f), .3f, .85f); }
			k.benda("kipas_berdiri", V3(.42f, B, -2.62f), .55f); k.benda("bangku_lobi", V3(4.92f, B, -dalam_toko + .02f), 0); k.benda("kalender", V3(4.45f, 1.72f, -dalam_toko + .02f), 0); k.benda("jam_dinding_tua", V3(5.25f, 1.9f, -dalam_toko + .02f), 0); k.benda("stopkontak", V3(2.25f, 1.22f, -dalam_toko + .02f), 0); k.pipa("karet", W(0x141416), { V3(2.25f, 1.21f, -dalam_toko + .05f), V3(2.32f, .95f, -dalam_toko + .1f), V3(2.55f, .98f, -dalam_toko + .16f), V3(2.72f, 1.062f, -dalam_toko + .2f) }, .004f, 5, 6); k.kotak("plastik", W(0x1a1b1e), 2.70f, 2.735f, 1.05f, 1.09f, -dalam_toko + .17f, -dalam_toko + .30f, .012f);
			for (int i = 0; i < 4; i++) k.balok("kertas", W(i & 1 ? 0x8a5a4a : 0x5a6a7a), V3(5.45f + i * .012f, .555f + i * .006f, -2.8f), V3(.2f, .005f, .27f), .2f + i * .17f, 0);
			k.padat(4.0f, 5.84f, 0, .9f, -dalam_toko, -2.5f, false); k.kotak("cat", W(0xd6cdb6), W1 - .224f, W1 - .200f, 1.35f, 2.0f, -2.35f, -1.35f, .004f); { Di z(k, V3(W1 - .228f, 1.68f, -1.85f), -PI / 2); k.tulis("TARIF\nPOTONG  12.000\nJENGGOT  5.000\nPIJAT  5.000", V3(), .84f, .56f, W(0x5a1416), "tebal"); }
			d.titik["cermin_cukur"] = k.dunia(V3(3.2f, 1.525f, -dalam_toko + .036f));
			// Tiang cukur berputar.
			k.silinder("lampu", Color(1, .95f, .9f, .12f), V3(x1 - .1f, 1.3f, .14f), V3(x1 - .1f, 1.9f, .14f), .07f, .07f, 16); for (int i = 0; i < 6; i++) k.pipa("plastik", i & 1 ? W(0xb3171c) : W(0x1d3f8a), { V3(x1 - .1f + .072f * std::cos(i * 1.05f), 1.3f, .14f + .072f * std::sin(i * 1.05f)), V3(x1 - .1f + .072f * std::cos(i * 1.05f + 2), 1.6f, .14f + .072f * std::sin(i * 1.05f + 2)), V3(x1 - .1f + .072f * std::cos(i * 1.05f + 4), 1.9f, .14f + .072f * std::sin(i * 1.05f + 4)) }, .012f, 5, 6);
			neon(k, tengah, 2.75f, -1.4f, 1.2f, 2.0f, PUTIH_HANGAT, true); d.tambah(k, "jual", V3(2.2f, B, -1.3f), .4f, "cukur");
			break;
		}
		case APOTEK: {
			rak(k, a, .3f, W1 - .3f, -dalam_toko + .02f, 7, .12f, .34f); k.kotak("cat", W(0xeef4ee), .5f, W1 - 1.3f, B, 1.0f, -1.2f, -.75f, .02f); k.kotak("cat", W(0x1d8a4a), .5f, W1 - 1.3f, .5f, .62f, -.76f, -.74f, 0); k.padat(.5f, W1 - 1.3f, 0, 1, -1.25f, -.7f, false);
			neon(k, tengah - 1, 2.75f, -1.2f, 1.2f, 2.8f, NEON, true); neon(k, tengah + 1, 2.75f, -1.2f, 1.2f, 0);
			d.tambah(k, "jual", V3(tengah, B, -1.7f), 0, "apotek");
			for (float s : { 0.f, PI / 2 }) { Di z(k, V3(W1 - .5f, 3.7f, .45f)); Color h = Color(.1f, 1, .4f, .35f); if (s == 0) k.kotak("lampu", h, -.28f, .28f, -.09f, .09f, -.04f, .04f); else k.kotak("lampu", h, -.09f, .09f, -.28f, .28f, -.04f, .04f); }
			k.lampu(V3(W1 - .5f, 3.6f, .8f), Color(.15f, 1, .45f), .5f, 4);
			break;
		}
	}
	// Papan nama dengan lampu sorot kecil.
	if (r.nama && *r.nama) {
		float py = H1 + .12f, ph = .62f, pw = std::min(W1 - .5f, 4.6f);
		k.kotak("besi", W(0x2b2d2e), tengah - pw / 2 - .04f, tengah + pw / 2 + .04f, py - .04f, py + ph + .04f, .05f, .2f); bool nyala = r.benih % 3 != 0;
		k.kotak(nyala ? "lampu" : "cat", dengan(W(r.papan), nyala ? .055f : .3f), tengah - pw / 2, tengah + pw / 2, py, py + ph, .1f, .215f, .004f);
		k.tulis(r.nama, V3(tengah, py + ph / 2, .222f), pw * .9f, ph * .62f, W(r.tinta), r.gaya, false);
		if (nyala) k.lampu(V3(tengah, py + ph / 2, .8f), W(r.papan).lerp(PUTIH_HANGAT, .5f), .55f, 3.5f);
		else for (float u : { -.3f, .3f }) { k.pipa("besi", W(0x222222), { V3(tengah + u * pw, py + ph + .04f, .1f), V3(tengah + u * pw, py + ph + .3f, .3f), V3(tengah + u * pw, py + ph + .2f, .55f) }, .012f, 6, 4); k.silinder("besi", W(0x222222), V3(tengah + u * pw, py + ph + .24f, .55f), V3(tengah + u * pw, py + ph + .12f, .5f), .03f, .08f, 12); if (u < 0) k.sorot(V3(tengah, py + ph + .4f, .9f), V3(tengah, py, 0), PUTIH_HANGAT, 1.6f, 3, 60, false); }
	}
	// Kanopi muka.
	if (r.kanopi) {
		Color c = W(r.kanopi, .4f); float o = 1.35f, ya = H1 - .28f, yb = 2.42f;
		if (r.benih & 1) { k.lembar("seng", c, .05f, W1 - .05f, .04f, ya, o, yb, .02f); for (float x = .3f; x < W1; x += 1.6f) k.pipa("besi", W(0x555a5c), { V3(x, 2.2f, .05f), V3(x, 2.45f, .7f), V3(x, yb + .06f, o - .05f) }, .014f, 6, 3); }
		else { int n = std::max(4, int(W1 / .45f)); Color c2 = W(0xe8e0cc); k.terpal(c, c2, V3(.05f, yb, o), V3(W1 - .05f, yb, o), V3(W1 - .05f, ya, .04f), V3(.05f, ya, .04f), .05f, n); for (int i = 0; i < n; i++) { float xa = .05f + (W1 - .1f) * i / n, xb = .05f + (W1 - .1f) * (i + 1) / n; k.segi4("terpal", i & 1 ? c2 : c, V3(xa, yb - .22f, o), V3(xb, yb - .22f, o), V3(xb, yb, o), V3(xa, yb, o)); } }
		for (int i = 0; i < 2; i++) d.tetes.push_back(k.dunia(V3(a.r(.4f, W1 - .4f), yb, o + .03f)));
	}
	// Lantai atas: jendela, balkon, AC, noda.
	for (int l = 1; l < r.lantai; l++) {
		float y = H1 + (l - 1) * H, bawah = y + 1.0f; int n = std::max(2, int(W1 / 2.4f)); bool balkon = (r.benih + l) % 3 == 0 && l > 0;
		if (l == 1) bawah = std::max(bawah, H1 + 1.05f);
		for (int i = 0; i < n; i++) {
			float ww = std::min(1.3f, W1 / n - .6f), x = W1 * (i + .5f) / n - ww / 2; bool nyala = a.i(100) < 62; Color c = a.i(4) ? HANGAT : NEON;
			k.jendela(x, bawah, .012f, ww, 1.25f, c, nyala ? a.r(.5f, 1.15f) : .015f, true, W(a.i(2) ? 0x4a3526 : 0xd8d4c8));
			k.kotak("semen", W(0xb8b2a2, .7f), x - .12f, x + ww + .12f, bawah - .14f, bawah - .06f, 0, .16f);
			if (!balkon && a.i(3) == 0) k.lembar("seng", W(0x9a9a92), x - .15f, x + ww + .15f, 0, bawah + 1.55f, .5f, bawah + 1.36f, .015f);
			if (l > 1 && !balkon && a.i(3) == 0) { ac(k, x + ww / 2, bawah - .85f, .2f); }
		}
		if (balkon) {
			k.kotak("beton", W(0xa9a396, .7f), .1f, W1 - .1f, y + .06f, y + .18f, 0, .95f, .02f);
			for (float x = .14f; x < W1 - .1f; x += .11f) k.silinder("besi", W(0x2d3a36), V3(x, y + .18f, .9f), V3(x, y + .95f, .9f), .008f, .008f, 5);
			k.kotak("besi", W(0x2d3a36), .1f, W1 - .1f, y + .95f, y + 1.0f, .87f, .93f); jemuran(k, a, .4f, W1 - .4f, y + 2.2f, .72f);
			k.model(a.i(2) ? "potted_plant_02" : "potted_plant_04", V3(W1 - .5f, y + .18f, .55f), a.f() * 6);
		}
	}
	// Atap.
	if (r.atap == 0) atap_genteng(k, W1, r.dalam, puncak, r.dalam * .26f, cat);
	else {
		k.kotak("beton_lumut", W(0xb0ab9e), 0, W1, puncak, puncak + .12f, -r.dalam, 0); k.kotak(r.dinding, cat, 0, W1, puncak + .1f, puncak + .8f, -.16f, .02f); k.kotak("semen", W(0xb8b2a4, .8f), -.03f, W1 + .03f, puncak + .8f, puncak + .88f, -.2f, .06f);
		toren(k, W1 * .7f, puncak + .1f, -2.2f, W(a.i(2) ? 0xd8641a : 0x2468a8));
		if (r.atap == 2) { k.lembar("seng_karat", W(0xffffff), .3f, W1 * .55f, -r.dalam + .5f, puncak + 2.3f, -1, puncak + 2.0f); for (float x : { .4f, W1 * .5f }) k.kotak("papan", W(0x6b4a30), x, x + .08f, puncak, puncak + 2.0f, -1.1f, -1.02f); jemuran(k, a, .5f, W1 * .5f, puncak + 1.8f, -1.2f); }
		k.pipa("besi", W(0x777777), { V3(W1 * .2f, puncak, -1.4f), V3(W1 * .2f, puncak + 2.6f, -1.4f) }, .02f, 6, 1); for (int i = 0; i < 5; i++) k.kotak("alumunium", W(0xaaaaaa), W1 * .2f - .3f + i * .03f, W1 * .2f + .3f - i * .03f, puncak + 2.5f, puncak + 2.515f, -1.4f + i * .14f - .3f, -1.385f + i * .14f - .3f, 0);
	}
	// Pernak-pernik muka: meteran, pipa, tong.
	k.kotak("plastik", W(0x2e3133), W1 - .24f, W1 - .06f, 1.5f, 1.78f, .06f, .16f, .02f); k.kotak("lampu", Color(1, .1f, .05f, .3f), W1 - .12f, W1 - .1f, 1.72f, 1.735f, .16f, .163f, 0);
	k.pipa("plastik", W(0x8f9290), { V3(.1f, puncak - .1f, .1f), V3(.1f, 2, .1f), V3(.1f, B, .1f) }, .038f, 8, 2);
	if (a.i(3) == 0) k.model("trashbag", V3(a.r(.5f, W1 - .5f), 0, .85f), a.f() * 6);
}

void selatan(Node3D *) {}
Transform3D muka_utara(float x0) { return Transform3D(Basis(), V3(x0, tinggi(x0 + 3.5f, 9), -4.6f)); }
Transform3D muka_selatan(float x1) { return Transform3D(Basis(V3(0, 1, 0), PI), V3(x1, tinggi(x1 - 3.5f, 9), 4.6f)); }
Transform3D muka_timur(float x, float z1) { return Transform3D(Basis(V3(0, 1, 0), PI / 2), V3(x, 0, z1)); }   // menghadap +x
Transform3D muka_barat(float x, float z0) { return Transform3D(Basis(V3(0, 1, 0), -PI / 2), V3(x, 0, z0)); }  // menghadap -x

void tanah(Kit &k) {
	Node3D *akar = k.akar;
	PackedVector3Array v, n; PackedColorArray c; PackedInt32Array ix;
	const float X0 = -70, X1 = 70, Z0 = -44, Z1 = 34, S = .5f; int nx = int((X1 - X0) / S) + 1, nz = int((Z1 - Z0) / S) + 1;
	auto H = [](float x, float z) { float t = tinggi(x, z); float a = std::abs(z); return t - .05f * std::exp(-std::pow((a - 3.25f) / .25f, 2.f)); };
	for (int j = 0; j < nz; j++) for (int i = 0; i < nx; i++) {
		float x = X0 + i * S, z = Z0 + j * S, a = std::abs(z); v.push_back(V3(x, H(x, z), z));
		n.push_back(V3(H(x - .3f, z) - H(x + .3f, z), .6f, H(x, z - .3f) - H(x, z + .3f)).normalized());
		bool lapangan = x > -7.5f && x < 17.5f && z < -4.2f, jalan = a < 3.3f;
		float paving = jalan ? 0 : 1, becek = 0, air = std::exp(-std::pow((a - 3.1f) / .55f, 2.f)) * .45f;
		if (lapangan) { paving = 1; air = .02f; float dp = std::hypot(x - 5, z + 15); becek = halus(3.4f, 1.8f, dp); }
		if (z > 4.8f) { paving = .3f; air = .3f; becek = .25f; }
		if (z > 23 || z < -28) becek = .8f;
		c.push_back(Color(paving, becek, air));
	}
	for (int j = 0; j < nz - 1; j++) for (int i = 0; i < nx - 1; i++) { int q = j * nx + i; for (int t : { q, q + 1, q + nx + 1, q, q + nx + 1, q + nx }) ix.push_back(t); }
	Array a; a.resize(Mesh::ARRAY_MAX); a[Mesh::ARRAY_VERTEX] = v; a[Mesh::ARRAY_NORMAL] = n; a[Mesh::ARRAY_COLOR] = c; a[Mesh::ARRAY_INDEX] = ix;
	Ref<ArrayMesh> m; m.instantiate(); m->add_surface_from_arrays(Mesh::PRIMITIVE_TRIANGLES, a); m->surface_set_material(0, bahan("tanah"));
	MeshInstance3D *mi = memnew(MeshInstance3D); mi->set_mesh(m); mi->set_cast_shadows_setting(GeometryInstance3D::SHADOW_CASTING_SETTING_OFF); akar->add_child(mi);
	// Kanstin dan tutup got.
	Acak r(5);
	for (int s : { -1, 1 }) for (float x = -54; x < 62; x += 1.0f) {
		if (s < 0 && x > -7.5f && x < 16.5f) continue;
		float y = tinggi(x + .5f, 9), y2 = tinggi(x + 1, 9) - tinggi(x, 9); if (std::abs(y2) > .02f) { k.kotak("beton_lumut", W(0xb0aca0), x + .01f, x + .99f, y - .3f, y + .1f, s * 3.42f, s * 3.6f, .02f); continue; }
		k.kotak("beton_lumut", W(0xc0bcb0), x + .01f, x + .99f, y - .2f, y + .1f + r.r(-.01f, .01f), s * 3.42f, s * 3.6f, .025f);
		k.kotak("beton", W(0xa8a498, .6f), x + .02f, x + .98f, y - .1f, y + .07f + r.r(-.012f, .012f), s * 3.62f, s * 4.08f, .02f);
	}
	k.model("water_manhole_cover", V3(-18, .015f, .6f), 0); k.model("water_manhole_cover", V3(12, .015f, -1.1f), 0);
}

void tiang(Kit &k, float x, float z, bool lampu, Dunia &) {
	float y = tinggi(x, z), H = 8.2f; int s = z > 0 ? 1 : -1;
	k.silinder("beton", W(0xb4afa2, .5f), V3(x, y - .2f, z), V3(x, y + H, z), .16f, .1f, 14); k.padat(x - .16f, x + .16f, y, y + 3, z - .16f, z + .16f, false);
	k.silinder("kertas", W(0xd9d2bc), V3(x, y + 1.25f, z), V3(x, y + 1.62f, z), .165f, .163f, 14, false); k.silinder("cat", W(0xe3b820), V3(x, y + .02f, z), V3(x, y + .5f, z), .172f, .17f, 14, false);
	for (int i = 0; i < 2; i++) { k.kotak("besi", W(0x5a5f60), x - .06f, x + .06f, y + H - .5f - i * .8f, y + H - .4f - i * .8f, z - .7f, z + .7f); for (float u : { -.6f, -.2f, .2f, .6f }) k.silinder("cat", W(0x6b3b28), V3(x, y + H - .4f - i * .8f, z + u), V3(x, y + H - .25f - i * .8f, z + u), .035f, .02f, 8); }
	if (!lampu) { k.silinder("besi", W(0x6b7376), V3(x + .35f, y + 5.8f, z), V3(x + .35f, y + 6.6f, z), .24f, .24f, 16); return; }
	V3 u(x, y + 5.6f, z - s * 1.5f); k.pipa("besi", W(0x4d5254), { V3(x, y + 5.0f, z), V3(x, y + 5.7f, z - s * .5f), u }, .03f, 8, 5); k.kotak("besi", W(0x3b4042), u.x - .14f, u.x + .14f, u.y - .02f, u.y + .08f, u.z - .32f, u.z + .2f, .03f);
	k.kotak("lampu", Color(1, .6f, .28f, 1.f), u.x - .1f, u.x + .1f, u.y - .045f, u.y - .02f, u.z - .26f, u.z + .1f, .005f);
	k.sorot(u - V3(0, .1f, 0), V3(u.x, 0, u.z - s * .6f), Color(1, .58f, .27f), 6.2f, 11, 62, true, x > 20 && x < 26 ? .5f : 0);
}
void kabel(Kit &k, V3 a, V3 b, float lendut, float r = .012f) { V3 m = (a + b) / 2 - V3(0, lendut, 0); k.pipa("karet", W(0x0b0b0c), { a, (a + m) / 2 - V3(0, lendut * .25f, 0), m, (b + m) / 2 - V3(0, lendut * .25f, 0), b }, r, 4, 5); }
} // namespace

void bangun_gang(Node3D *akar, Dunia &d) {
	Kit k(akar);
	tanah(k); k.jadi();
	struct Baris { Transform3D t; Ruko r; };
	const std::vector<Baris> baris = {
		// Sisi utara.
		{ muka_utara(-50), { 6, 9, 3, TUTUP, "plester_biru", 0xffffff, "KOS PUTRA BAROKAH", 0x1f3f63, 0xf0ead8, 0, 1, 1 } },
		{ muka_utara(-44), { 6.5f, 9, 2, LAUNDRY, "plester", 0xb9c9c4, "BERSIH JAYA LAUNDRY", 0x1b7fa8, 0xffffff, 0x2f7f9a, 0, 2 } },
		{ muka_utara(-37.5f), { 6.5f, 9, 3, FOTOKOPI, "plester_kuning", 0xf2ead2, "FOTOCOPY 24 JAM", 0xe9c62a, 0x16181c, 0x31506b, 2, 5, "tebal" } },
		{ muka_utara(-31), { 6, 9, 2, KONTER, "plester", 0x9fb18c, "KONTER ACEP CELL", 0xb52a1e, 0xffe9a0, 0x9a3328, 0, 4, "tebal" } },
		{ muka_utara(-25), { 10.8f, 9, 2, WARKOP, "bata", 0xffffff, "WARKOP TUBRUK", 0x2a1a10, 0xf2c76a, 0x5b3d24, 0, 9, "tangan" } },
		{ muka_utara(17), { 6.5f, 9, 3, KELONTONG, "plester_tua", 0xd8c6a0, "WARUNG BU EUIS", 0x23704a, 0xf5f0de, 0x3d7a55, 2, 8 } },
		{ muka_utara(23.5f), { 6, 9, 2, CUKUR, "plester", 0x8aa3ad, "PANGKAS RAMBUT ASGAR", 0x17233a, 0xf3e7c8, 0x7a2420, 0, 7 } },
		{ muka_utara(29.5f), { 7.6f, 9, 2, RUMAH, "plester_lumut", 0xe0d2b0, "", 0, 0, 0, 0, 10 } },
		{ muka_utara(37.1f), { 7.6f, 9, 3, TUTUP, "bata", 0xffffff, "KOS EXCLUSIVE", 0x3a2a1c, 0xe9cf95, 0x4b4b45, 1, 11 } },
		// Sisi selatan.
		{ muka_selatan(-43), { 7, 9, 2, TUTUP, "plester_tua", 0xcfc4a8, "TOKO BANGUNAN SUBUR", 0xd9c24a, 0x7c1d16, 0x55606a, 0, 13 } },
		{ muka_selatan(-34), { 9, 9, 2, MAKAN, "plester", 0xbfa988, "WARUNG MAKAN MAS JONO", 0xa52318, 0xffe38a, 0x9c2c22, 0, 14, "tebal" } },
		{ muka_selatan(-25), { 6.6f, 9, 3, RUMAH, "plester_kuning", 0xf0e6c8, "", 0, 0, 0, 1, 15 } },
		{ muka_selatan(-18), { 7, 9, 2, MAKAN, "plester", 0xb7bfa2, "GEPREK TETEH NENG", 0xe0711c, 0xfff3d8, 0x3f6b46, 0, 17, "tangan" } },
		{ muka_selatan(-10), { 8, 9, 3, RUMAH, "plester_biru", 0xffffff, "", 0, 0, 0, 2, 18 } },
		{ muka_selatan(-3), { 7, 9, 2, APOTEK, "plester", 0xe6e9e2, "APOTEK SEHAT", 0x118a4b, 0xffffff, 0x2f8f57, 0, 19 } },
		{ muka_selatan(7), { 7.6f, 9, 2, KELONTONG, "plester_tua", 0xb7a98d, "WARUNG MADURA 24 JAM", 0x1b3f8a, 0xfff27a, 0x2b4f8c, 0, 20, "tebal" } },
		{ muka_selatan(14), { 7, 9, 3, TUTUP, "bata", 0xffffff, "DIGITAL PRINTING", 0x1d1f24, 0x5fd3e6, 0x3c4248, 1, 22 } },
		{ muka_selatan(22), { 8, 9, 2, RUMAH, "plester", 0xc7a98a, "", 0, 0, 0, 0, 23 } },
		{ muka_selatan(30), { 8, 9, 3, TUTUP, "plester_lumut", 0xd0ccb0, "RENTAL PS & KOMIK", 0x4a2b6b, 0xffd45e, 0x5b5f63, 2, 24, "tebal" } },
		{ muka_selatan(38), { 8, 9, 2, RUMAH, "plester_tua", 0xd6c0a0, "", 0, 0, 0, 0, 25 } },
		{ muka_selatan(46), { 8, 9, 2, TUTUP, "bata", 0xffffff, "BENGKEL MOTOR", 0xb0341f, 0xf7efd8, 0x4c5257, 0, 26, "tebal" } },
		{ muka_selatan(54), { 8, 9, 3, RUMAH, "plester_kuning", 0xf2e4bf, "", 0, 0, 0, 1, 27 } },
		{ muka_selatan(62), { 8, 9, 2, RUMAH, "plester_lumut", 0xcfd0b8, "", 0, 0, 0, 0, 28 } },
		// Sisi barat dan timur lapangan.
		{ muka_timur(-7, -12.2f), { 7.4f, 7, 2, TUTUP, "plester_tua", 0xd9c39c, "KONVEKSI KAOS", 0x37424a, 0xf2e6c4, 0x6b3b2a, 0, 30 } },
		{ muka_timur(-7, -19.6f), { 8, 7, 3, RUMAH, "bata", 0xffffff, "", 0, 0, 0, 1, 31 } },
		{ muka_barat(17, -27.6f), { 7.6f, 7, 3, RUMAH, "plester_biru", 0xffffff, "", 0, 0, 0, 2, 33 } },
		{ muka_barat(17, -20), { 6.4f, 7, 2, TUTUP, "plester", 0xbfa27f, "WARNET LORONG", 0x2a1f4a, 0x9fe0ff, 0x42484d, 0, 34, "tebal" } },
	};
	for (const Baris &b : baris) { k.di = b.t; ruko(k, d, b.r); k.jadi(); }
	k.di = Transform3D();
	bangun_warteg(k, d); bangun_tanjakan(k, d);
	k.di = Transform3D(); bangun_lapak(k, d);

	// Deretan belakang gang kecil di selatan.
	Acak a(77);
	for (int i = 0; i < 6; i++) {
		float x0 = -37 + i * 6.6f; const char *m[] = { "plester_lumut", "bata", "plester_tua" }; Color c = W(i % 3 == 1 ? 0xffffff : 0xcabf9e, .8f);
		k.kotak(m[i % 3], c, x0, x0 + 6.6f, 0, 5.4f + (i % 2) * 1.6f, 16.4f, 20); k.padat(x0, x0 + 6.6f, 0, 5, 16.4f, 20);
		Di z(k, V3(x0 + 6.6f, 0, 16.4f), PI); k.jendela(1.0f, 1.4f, .01f, 1.1f, 1.0f, HANGAT, i % 2 ? .8f : .02f); k.kotak("papan", W(0x4f6a5a), 3.4f, 4.3f, .1f, 2.1f, 0, .05f); k.lembar("seng_karat", W(0xffffff), 3.0f, 4.8f, 0, 2.6f, .8f, 2.35f);
		if (i % 2) k.bohlam(V3(3.9f, 2.3f, .25f), HANGAT, .045f, 1.3f, 5);
	}
	for (float x : { -34.f, -3.f }) { // dinding gang kecil
		k.pipa("plastik", W(0x8b8d88), { V3(x + .12f, 3, 5), V3(x + .12f, 2.9f, 9), V3(x + .12f, 3, 13.5f) }, .035f, 7, 4); jemuran(k, a, x + .1f, x + 2.3f, 3.4f, 8); jemuran(k, a, x + .1f, x + 2.3f, 3.6f, 11.5f);
		k.bohlam(V3(x + 1.2f, 2.9f, 6.8f), HANGAT, .045f, 1.4f, 5); d.titik[x < -20 ? "gang_barat" : "gang_timur"] = V3(x + 1.2f, 0, 9);
	}
	k.kotak("bata", W(0xffffff, .8f), -37.2f, -37, 0, 3, 13, 20); k.padat(-37.4f, -37, 0, 3, 13, 20); k.kotak("bata", W(0xffffff, .8f), 2.4f, 2.6f, 0, 3, 13, 20); k.padat(2.4f, 2.8f, 0, 3, 13, 20);
	k.padat(-60, -36, 0, 4, 13.5f, 14.5f); k.padat(-.6f, 8, 0, 4, 13.5f, 14.5f);
	k.model("trashbag", V3(-33.5f, 0, 12.4f), 1); k.model("wooden_crate_01", V3(-32.1f, 0, 11), .4f, 1, true); k.model("old_tyre", V3(-2.6f, 0, 12.8f), 0); k.model("plastic_crate_01", V3(-1.0f, 0, 10), .3f, 1, true); k.model("cardboard_box_01", V3(-20, 0, 15.9f), .5f, 1, true); k.model("metal_trash_can", V3(-12, 0, 14.2f), 0, 1, true); k.model("covered_car", V3(-47, 0, 2.2f), PI / 2, 1, true);
	k.model("wooden_ladder", V3(-26, 0, 14.1f), 0);

	// Tiang, lampu jalan, dan kabel semrawut.
	std::vector<V3> tg; const float X[] = { -47, -33, -19.5f, -6.4f, 8, 22.8f, 37, 51 };
	for (int i = 0; i < 8; i++) { float z = i % 2 ? -3.85f : 3.85f; tiang(k, X[i], z, i != 3, d); tg.push_back(V3(X[i], tinggi(X[i], z), z)); }
	for (size_t i = 1; i < tg.size(); i++) for (int j = 0; j < 9; j++) { V3 p = tg[i - 1] + V3(0, 7.7f - (j / 4) * .8f - a.r(0, .25f), a.r(-.6f, .6f)), q = tg[i] + V3(0, 7.7f - (j / 4) * .8f - a.r(0, .25f), a.r(-.6f, .6f)); kabel(k, p, q, a.r(.5f, 1.5f), a.r(.007f, .017f)); }
	for (const V3 &t : tg) for (int j = 0; j < 5; j++) kabel(k, t + V3(0, 7.2f, 0), V3(t.x + a.r(-6, 6), tinggi(t.x, 9) + a.r(4.6f, 6), (j & 1 ? 4.6f : -4.6f)), a.r(.2f, .8f), .008f);
	for (const V3 &t : tg) for (int j = 0; j < 2; j++) k.cincin("karet", W(0x0b0b0c), t + V3(.12f, 6.2f + j * .1f, 0), V3(1, .1f, 0), .22f, .03f, 20, 1.6f);

	for (size_t i = 0; i < tg.size(); i++) if (i != 3) { // selebaran di tiang
		float s = tg[i].z > 0 ? -1.f : 1.f; Di z(k, tg[i] + V3(0, 1.62f, s * .172f), s < 0 ? PI : 0); k.kotak("kertas", W(0xe9e3d2, .3f), -.15f, .15f, -.21f, .21f, 0, .004f, 0); k.kotak("kertas", W(0x6f6a62), -.075f, .075f, -.06f, .1f, .0042f, .005f, 0); k.kotak("kertas", W(0xf6f3ea), -.12f, .12f, -.125f, -.085f, .0042f, .0052f, 0);
		k.tulis("MENGENANG 40 HARI", V3(0, .155f, .006f), .26f, .034f, W(0x201a18), "judul"); k.tulis("Doa bersama, Jumat malam", V3(0, -.16f, .006f), .22f, .02f, W(0x201a18), "judul"); d.titik["selebaran" + std::to_string(i)] = k.dunia(V3());
	}
	// Lampu seng tergantung di kawat melintang jalan, untuk ruas yang jauh dari tiang.
	for (float x : { -42.f, -26.5f, 30.f, 44.6f }) {
		float y = tinggi(x, 0); V3 p(x, y + 4.3f, 0); kabel(k, V3(x, y + 5.0f, -4.7f), p, .12f, .008f); kabel(k, p, V3(x, y + 5.0f, 4.7f), .12f, .008f);
		k.silinder("seng", W(0x3b4a44), p + V3(0, -.2f, 0), p + V3(0, -.02f, 0), .2f, .05f, 14); k.bohlam(p + V3(0, -.24f, 0), HANGAT, .05f, 2.0f, 9);
	}
	// Pos ronda tempat Pak Udin berjaga.
	{ float x = 47.7f, y = tinggi(47.7f, 3.9f); Di z(k, V3(x, y, 3.95f), PI); Color bambu = W(0xa8854e);
		k.kotak("kayu", W(0x7d5c3a), -.95f, .95f, .4f, .47f, -.55f, .55f); for (float sx : { -.9f, .9f }) for (float sz : { -.5f, .5f }) k.silinder("kayu", bambu, V3(sx, 0, sz), V3(sx, sz < 0 ? 2.1f : 2.4f, sz), .045f, .04f, 9);
		for (int i = 0; i < 15; i++) { float bx = -.85f + i * .1215f; k.silinder("kayu", i % 2 ? bambu : W(0x94733f), V3(bx, .47f, -.52f), V3(bx, 1.35f, -.52f), .03f, .03f, 7); }
		k.lembar("seng_karat", W(0xb9b2a8), -1.15f, 1.15f, -.8f, 2.12f, .85f, 2.48f, .03f); k.kotak("cat", W(0x1f5b3a), -.6f, .6f, 2.08f, 2.34f, .5f, .53f); k.tulis("POS RONDA", V3(0, 2.21f, .54f), 1.05f, .17f, W(0xf3e9c8));
		k.bohlam(V3(.2f, 1.95f, .1f), HANGAT, .045f, 2.4f, 6); k.silinder("kayu", W(0x6d4b2a), V3(-.72f, 1.3f, .5f), V3(-.72f, 1.75f, .5f), .055f, .055f, 10); k.silinder("plastik", W(0xc23b2e), V3(.55f, .47f, -.2f), V3(.55f, .74f, -.2f), .055f, .05f, 12); k.silinder("kaca", W(0xffffff), V3(.38f, .47f, -.05f), V3(.38f, .56f, -.05f), .03f, .035f, 10);
		k.padat(-1, 1, 0, 2.4f, -.6f, .6f, false); }
	// Gapura masuk gang.
	for (int s : { -1, 1 }) { k.kotak("bata", W(0xffffff), -53.2f, -52.2f, 0, 4.6f, s * 4.0f - .5f, s * 4.0f + .5f); k.kotak("semen", W(0xd8d2c0, .5f), -53.35f, -52.05f, 4.6f, 4.8f, s * 4.0f - .65f, s * 4.0f + .65f); k.kotak("semen", W(0xd8d2c0, .5f), -53.35f, -52.05f, 0, .5f, s * 4.0f - .65f, s * 4.0f + .65f); k.padat(-53.3f, -52, 0, 5, s * 4.f - .6f, s * 4.f + .6f); k.lembar("genteng", W(0xffffff), -53.8f, -51.6f, s * 4.f - .9f, 4.8f, s * 4.f, 5.5f, .06f); k.lembar("genteng", W(0xffffff), -53.8f, -51.6f, s * 4.f, 5.5f, s * 4.f + .9f, 4.8f, .06f);
		k.padat(-62, -52, 0, 4, s * 4.4f, s * 5.4f); }
	k.kotak("semen", W(0x7a2a20, .3f), -52.9f, -52.5f, 4.5f, 5.3f, -3.6f, 3.6f, .03f); { Di z(k, V3(-52.48f, 4.9f, 0), PI / 2); k.tulis("GANG SUKABIRUS", V3(0, 0, .02f), 5.4f, .5f, W(0xf0dca0), "judul"); } { Di z(k, V3(-52.92f, 4.9f, 0), -PI / 2); k.tulis("SELAMAT DATANG DI GANG SUKABIRUS", V3(0, 0, .02f), 6.2f, .42f, W(0xf0dca0), "judul"); }
	k.sorot(V3(-49.8f, 5.6f, 0), V3(-52.4f, 4.6f, 0), PUTIH_HANGAT, 2.5f, 5, 60, false);
	// Bendera kecil melintang jalan.
	for (float x : { -40.f, -27.f, -12.f, 21.f }) { V3 p(x, 5.6f, -4.5f), q(x + 1.5f, 5.5f, 4.5f); kabel(k, p, q, .5f, .006f); for (int i = 1; i < 18; i++) { float t = i / 18.f; V3 o = p.lerp(q, t) - V3(0, .5f * 4 * t * (1 - t) * .82f, 0); Color c = W(BARANG[i * 5 % 10]).lerp(W(0x888888), .3f); k.segi3("terpal", c, o + V3(0, 0, -.1f), o + V3(.03f, -.26f, 0), o + V3(0, 0, .1f)); } }
	// Motor parkir.
	k.jadi();
	Node3D *contoh[5]; for (int i = 0; i < 5; i++) contoh[i] = motor_warga(i);
	const float P[][3] = { { -45.5f, -3.95f, .2f }, { -36.6f, -3.9f, -.2f }, { -34.7f, -3.9f, .1f }, { -29.8f, -3.9f, .15f }, { -23.9f, -3.9f, -.1f }, { -23.0f, -3.9f, .05f }, { -22.1f, -3.9f, .1f }, { -15.0f, -3.9f, 0 }, { -40.5f, 3.9f, 3.0f }, { -39.4f, 3.9f, 3.2f }, { -23.f, 3.9f, 3.1f }, { -17.f, 3.9f, 3.3f }, { 1, 3.9f, 3 }, { 9.f, 3.9f, 3.2f }, { 17, 3.9f, 3.1f }, { 18.6f, -3.9f, .1f }, { 26, -3.9f, 0 }, { 24, 3.9f, 3 }, { -32.9f, 7.4f, .1f }, { 15.6f, -25.6f, -1.2f }, { 15.6f, -24.5f, -1.4f }, { -5.6f, -25.5f, 1.4f } };
	int no = 0;
	for (auto &p : P) { Node3D *m = Object::cast_to<Node3D>(contoh[no++ % 5]->duplicate()); m->set_transform(Transform3D(Basis(V3(0, 1, 0), p[2]) * Basis(V3(0, 0, 1), -.12f), V3(p[0], tinggi(p[0], 9) + (std::abs(p[1]) < 4.2f ? .06f : 0), p[1]))); akar->add_child(m); k.padat_putar(V3(p[0], .6f, p[1]), V3(.6f, 1.2f, 1.7f), p[2]); }
	for (Node3D *m : contoh) memdelete(m);
	// Batas dunia.
	k.padat(-60, -53.6f, 0, 5, -5, 5, false); k.padat(62, 63, 0, 9, -14, 6); k.padat(44.8f, 46, 0, 9, -14, -4.6f);
	bangun_kejauhan(k); k.jadi(false);
}
