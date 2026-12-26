#include "gang.h"

namespace {
void roda(Kit &k, float x, float z, float r = .28f) { k.cincin("karet", W(0x121212), V3(x, r, z), V3(1, 0, 0), r - .03f, .03f, 26); for (int i = 0; i < 6; i++) { float a = i * PI / 3; k.silinder("krom", W(0x9a9ea0), V3(x, r, z), V3(x, r + std::cos(a) * (r - .04f), z + std::sin(a) * (r - .04f)), .007f, .007f, 5); } }

/** Gerobak dorong berlampu; muka pembeli di +z. */
void gerobak(Kit &k, Dunia &d, Acak &a, const char *nama, Color cat, uint32_t tinta, const std::string &isi) {
	const float w = .85f, z0 = -.38f, z1 = .38f;
	k.kotak("kayu", cat, -w, w, .42f, .92f, z0, z1, .015f); k.kotak("alumunium", W(0xc2c6c8), -w - .04f, w + .04f, .92f, .95f, z0 - .04f, z1 + .06f, .006f); k.kotak("papan", kali(cat, .6f), -w + .02f, w - .02f, .34f, .42f, z0 + .02f, z1 - .02f);
	roda(k, -w + .2f, z1 - .02f); roda(k, -w + .2f, z0 + .02f); k.kotak("papan", kali(cat, .6f), w - .15f, w - .07f, 0, .42f, z1 - .1f, z1 - .02f); k.kotak("papan", kali(cat, .6f), w - .15f, w - .07f, 0, .42f, z0 + .02f, z0 + .1f); for (float z : { z0 + .05f, z1 - .05f }) k.pipa("papan", kali(cat, .7f), { V3(w, .82f, z), V3(w + .25f, .86f, z), V3(w + .48f, .9f, z) }, .02f, 6, 3);
	for (float x : { -w + .03f, w - .03f }) for (float z : { z0 + .03f, z1 - .03f }) k.kotak("papan", cat, x - .025f, x + .025f, .92f, 2.05f, z - .025f, z + .025f);
	k.lembar("seng", cat, -w - .16f, w + .16f, z0 - .2f, 2.02f, z1 + .35f, 2.16f); k.kotak("cat", dengan(cat, .1f), -w - .05f, w + .05f, 1.72f, 2.04f, z1 + .01f, z1 + .035f); k.tulis(nama, V3(0, 1.88f, z1 + .04f), 1.55f, .22f, W(tinta), "tebal");
	k.kotak("kaca", W(0xffffff), -w + .05f, w - .05f, .95f, 1.42f, z1 - .035f, z1 - .03f, 0); k.kotak("alumunium", W(0xc2c6c8), -w + .03f, w - .03f, 1.42f, 1.445f, z1 - .3f, z1 - .02f, .004f);
	const float y = .955f;
	if (isi == "bakso") { k.silinder("alumunium", W(0xc4c8ca), V3(-.4f, y, -.05f), V3(-.4f, y + .34f, -.05f), .27f, .27f, 28); k.silinder("makanan", W(0x9a6a35), V3(-.4f, y + .3f, -.05f), V3(-.4f, y + .315f, -.05f), .255f, .255f, 24); for (int i = 0; i < 14; i++) k.bola("makanan", kali(W(0x9b8672), a.r(.8f, 1.2f)), V3(-.4f + std::cos(i * 2.4f) * .058f * std::sqrt(float(i)), y + .32f, -.05f + std::sin(i * 2.4f) * .058f * std::sqrt(float(i))), V3(.032f, .032f, .032f), 9); for (int i = 0; i < 30; i++) k.bola("makanan", W(0xa08b76), V3(.1f + (i % 6) * .11f, y + .03f + (i / 18) * .04f, .05f + (i / 6 % 3) * .08f), V3(.034f, .032f, .034f), 8); d.asap.push_back(k.dunia(V3(-.4f, y + .4f, -.05f))); for (int i = 0; i < 6; i++) k.silinder("cat", W(0xe8e4d8), V3(.55f, y + .3f + i * .025f, -.2f), V3(.55f, y + .34f + i * .025f, -.2f), .05f, .085f, 16); }
	else if (isi == "goreng") { k.silinder("besi", W(0x1c1c1c), V3(-.4f, y + .08f, -.05f), V3(-.4f, y + .2f, -.05f), .12f, .3f, 26, false); k.silinder("makanan", W(0x7a4c12), V3(-.4f, y + .14f, -.05f), V3(-.4f, y + .15f, -.05f), .22f, .22f, 22); for (int i = 0; i < 60; i++) k.balok("makanan", kali(W(a.i(2) ? 0xc27a26 : 0xa8601c), a.r(.8f, 1.2f)), V3(a.r(.02f, .75f), y + .04f + a.r(0, .12f), a.r(-.12f, .28f)), V3(a.r(.07f, .12f), .035f, a.r(.05f, .08f)), a.f() * 6, .014f); for (int i = 0; i < 9; i++) k.balok("makanan", W(0xd0862c), V3(-.4f + a.r(-.16f, .16f), y + .16f, -.05f + a.r(-.16f, .16f)), V3(.09f, .03f, .06f), a.f() * 6, .012f); d.asap.push_back(k.dunia(V3(-.4f, y + .25f, -.05f))); }
	else if (isi == "martabak") { for (int i = 0; i < 2; i++) { float x = -.5f + i * .5f; k.silinder("besi", W(0x202020), V3(x, y + .02f, -.03f), V3(x, y + .09f, -.03f), .2f, .22f, 26); k.silinder("makanan", W(i ? 0xd9a043 : 0xe8c878), V3(x, y + .06f, -.03f), V3(x, y + .085f, -.03f), .19f, .19f, 24); for (int j = 0; j < 40; j++) k.balok("makanan", W(i ? 0x3a1d0e : 0xf0dca0), V3(x + a.r(-.13f, .13f), y + .09f, -.03f + a.r(-.13f, .13f)), V3(.02f, .008f, .008f), a.f() * 6, 0); } for (int i = 0; i < 10; i++) k.kotak("kertas", W(i & 1 ? 0xf1ead8 : 0xe0b83a), .35f, .72f, y + i * .045f, y + .043f + i * .045f, -.2f, .05f, .004f); for (int i = 0; i < 5; i++) k.silinder("alumunium", W(0xd8b832), V3(.28f + i * .1f, y, .22f), V3(.28f + i * .1f, y + .13f, .22f), .04f, .04f, 12); }
	else if (isi == "es") { const uint32_t E[] = { 0xe84a6a, 0x5fc26a, 0xf2ead6, 0x8a4a22, 0xf0b030, 0xb06ad0 }; for (int i = 0; i < 6; i++) { float x = -.66f + i * .265f; k.silinder("makanan", W(E[i]), V3(x, y, .1f), V3(x, y + .3f, .1f), .098f, .098f, 18); k.silinder("kaca", W(0xffffff), V3(x, y, .1f), V3(x, y + .38f, .1f), .108f, .108f, 18); k.silinder("plastik", W(0xc8261d), V3(x, y + .38f, .1f), V3(x, y + .41f, .1f), .112f, .1f, 18); } for (int i = 0; i < 14; i++) k.silinder("plastik", W(0xe8eef0), V3(-.6f + (i % 7) * .09f, y, -.2f), V3(-.6f + (i % 7) * .09f, y + .3f + (i / 7) * .03f, -.2f), .035f, .045f, 10); }
	else if (isi == "jagung") { k.kotak("besi", W(0x1c1c1c), -.75f, .1f, y, y + .16f, -.22f, .16f); k.kotak("lampu", Color(1, .22f, .04f, .28f), -.72f, .07f, y + .1f, y + .12f, -.19f, .13f, 0); for (int i = 0; i < 6; i++) { float x = -.66f + i * .13f; k.silinder("makanan", W(i & 1 ? 0xe0a828 : 0xb87a1a), V3(x, y + .19f, -.18f), V3(x, y + .19f, .1f), .03f, .022f, 12); k.silinder("papan", W(0xd8c8a0), V3(x, y + .19f, .1f), V3(x, y + .19f, .3f), .005f, .005f, 5); } for (int i = 0; i < 12; i++) k.silinder("makanan", W(0xe8c040), V3(.25f + (i % 4) * .13f, y + .03f + (i / 4) * .05f, -.15f), V3(.25f + (i % 4) * .13f, y + .03f + (i / 4) * .05f, .12f), .032f, .024f, 10); k.lampu(V3(-.3f, y + .35f, 0), Color(1, .3f, .08f), 1.2f, 2.2f, false, .3f); d.asap.push_back(k.dunia(V3(-.3f, y + .3f, 0))); }
	k.bohlam(V3(.1f, 1.62f, 0), PUTIH_HANGAT, .05f); k.lampu(V3(.1f, 1.5f, .1f), PUTIH_HANGAT, 1.9f, 4.6f);
	k.model("small_lpg_tank", V3(w + .3f, 0, -.45f), 0); if (a.i(2)) k.model("pot_enamel_01", V3(-w - .35f, 0, -.3f), 0);
	k.padat(-w, w + .1f, 0, 2.1f, z0, z1, false);
	d.tambah(k, "jual", V3(-.15f, 0, -.8f), 0, isi); d.tambah(k, "beli", V3(-.35f, 0, 1.05f), PI, isi); d.tambah(k, "beli", V3(.55f, 0, 1.15f), PI + .3f, isi);
}

/** Tenda terpal empat tiang. */
void tenda(Kit &k, float w, float dlm, Color c, Color c2, float h = 2.45f) {
	for (float x : { -w / 2, w / 2 }) for (float z : { -dlm / 2, dlm / 2 }) { k.silinder("besi", W(0x8d9294), V3(x, 0, z), V3(x, h - (z > 0 ? .25f : 0), z), .022f, .022f, 8); k.padat(x - .04f, x + .04f, 0, 2, z - .04f, z + .04f, false); k.pipa("kain", W(0xd9d2b8), { V3(x, h - .3f, z), V3(x * 1.12f, 1, z * 1.25f), V3(x * 1.2f, 0, z * 1.4f) }, .005f, 4, 1); }
	float o = .25f; k.terpal(c, c2, V3(-w / 2 - o, h - .28f, dlm / 2 + o), V3(w / 2 + o, h - .28f, dlm / 2 + o), V3(w / 2 + o, h, -dlm / 2 - o), V3(-w / 2 - o, h, -dlm / 2 - o), .14f, 12);
}

void sate(Kit &k, Dunia &d, Acak &a) {
	tenda(k, 3.4f, 2.6f, W(0x9c2a1e), W(0xd8cfb8)); k.kotak("kayu", W(0x8a5c36), -1.4f, .9f, 0, .78f, .2f, .75f); k.kotak("alumunium", W(0xb8bcbe), -1.44f, .94f, .78f, .81f, .16f, .79f); k.padat(-1.4f, .9f, 0, 1, .15f, .8f, false);
	k.kotak("besi", W(0x1e1c1a), -1.3f, .1f, .81f, .98f, .32f, .56f); k.kotak("lampu", Color(1, .2f, .03f, .42f), -1.27f, .07f, .92f, .945f, .345f, .535f, 0); for (int i = 0; i < 80; i++) k.balok("besi", W(a.i(3) ? 0x181412 : 0x8a4020), V3(a.r(-1.25f, .05f), .95f, a.r(.35f, .53f)), V3(.04f, .025f, .03f), a.f() * 6, .006f);
	for (int i = 0; i < 17; i++) { float x = -1.24f + i * .078f; k.silinder("papan", W(0xcfae7a), V3(x, .995f, .22f), V3(x, .995f, .68f), .003f, .003f, 4); for (int j = 0; j < 5; j++) k.bola("makanan", kali(W(0x7a3818), a.r(.7f, 1.3f)), V3(x, .998f, .35f + j * .042f), V3(.014f, .012f, .02f), 7); }
	for (int i = 0; i < 3; i++) { k.silinder("cat", W(0xf0ede2), V3(.35f + i * .22f, .81f, .5f), V3(.35f + i * .22f, .83f, .5f), .07f, .1f, 18); for (int j = 0; j < 6; j++) k.silinder("makanan", W(0x7a3818), V3(.3f + i * .22f + j * .017f, .84f, .43f), V3(.3f + i * .22f + j * .017f, .84f, .57f), .008f, .008f, 5); }
	k.lampu(V3(-.6f, 1.2f, .5f), Color(1, .28f, .07f), 2.0f, 2.8f, false, .35f); k.bohlam(V3(.2f, 2.05f, .3f), PUTIH_HANGAT, .06f); k.lampu(V3(.2f, 1.9f, .3f), PUTIH_HANGAT, 2.2f, 5.2f, true); d.asap.push_back(k.dunia(V3(-.6f, 1.05f, .45f))); d.asap.push_back(k.dunia(V3(-.1f, 1.05f, .45f)));
	k.kotak("cat", dengan(W(0xe9dfc2), .3f), -1.5f, 1.5f, 1.85f, 2.17f, 1.52f, 1.535f); k.tulis("SATE MADURA CAK ROHMAN", V3(0, 2.01f, 1.54f), 2.7f, .24f, W(0x9c1f16), "tebal"); d.tambah(k, "jual", V3(-.6f, 0, -.25f), 0, "sate"); d.tambah(k, "beli", V3(-.4f, 0, 1.4f), PI, "sate"); d.tambah(k, "beli", V3(.6f, 0, 1.5f), PI, "sate");
}

void bunga(Kit &k, Dunia &d, Acak &a) {
	// Kelopak bertingkat: tiap kelopak dua ruas, pangkal gelap dan ujung terang, sebagian mulai layu.
	const uint32_t B[] = { 0x8f1f26, 0xcfc8b6, 0xb98a2e, 0xb05a72, 0x4c3a6e, 0xa8562c, 0x7e2142 }; auto kuntum = [&](V3 o, V3 atas, Color c, float r) {
		atas.normalize(); V3 u = std::abs(atas.y) > .9f ? V3(1, 0, 0) : V3(0, 1, 0).cross(atas).normalized(), v = atas.cross(u); float putar = a.f() * 6.3f, layu = a.i(6) ? 0.f : a.r(.25f, .6f); c = kali(c, 1 - layu * .4f);
		for (int l = 0; l < 3; l++) { int n = 6 - l; float buka = .30f + l * .42f - layu * .5f, pj = r * (1 - l * .24f); for (int i = 0; i < n; i++) { float w = putar + l * .5f + i * 6.283f / n + a.r(-.12f, .12f); V3 f = u * std::cos(w) + v * std::sin(w), z = atas.cross(f); float b1 = buka + a.r(-.1f, .1f); V3 p0 = o + f * r * .08f + atas * l * r * .1f, p1 = p0 + (f * std::cos(b1) + atas * std::sin(b1)) * pj * .55f, p2 = p1 + (f * std::cos(b1 - .55f) + atas * std::sin(b1 - .55f)) * pj * .45f; float t = pj * .36f; k.segi4("bunga", kali(c, .5f), p0 - z * t * .3f, p0 + z * t * .3f, p1 + z * t, p1 - z * t); k.segi4("bunga", kali(c, a.r(.85f, 1.2f)), p1 - z * t, p1 + z * t, p2 + z * t * .55f, p2 - z * t * .55f); } }
	};
	auto rumpun = [&](V3 p, float r, int n) { Color c = W(B[a.i(7)]);
		for (int i = 0; i < n * 2; i++) { float w = a.f() * 6.3f, u = a.r(.045f, .08f), q = r * a.r(.3f, 1.05f); V3 o = p + V3(std::cos(w) * q, a.r(-.07f, .05f), std::sin(w) * q), f(std::cos(w), a.r(-.7f, .5f), std::sin(w)), z(-std::sin(w), a.r(-.3f, .3f), std::cos(w)); f = f * u; z = z * u * .34f; Color d = kali(W(a.i(9) ? 0x2c4a22 : 0x6b6528), a.r(.45f, 1.05f)); k.segi4("bunga", d, o - f * .2f, o + f * .35f + z, o + f, o + f * .35f - z); }
		for (int i = 0; i < n; i++) { float w = i * 2.4f, q = r * std::sqrt((i + .5f) / n), h = (1 - q * q / (r * r)) * r * .7f; V3 o = p + V3(std::cos(w) * q, h + a.r(-.015f, .02f), std::sin(w) * q); kuntum(o, V3(std::cos(w) * q / r * .9f, 1, std::sin(w) * q / r * .9f + .25f), kali(c, a.r(.7f, 1.15f)), a.r(.036f, .05f)); } };
	for (int t = 0; t < 3; t++) { float y = .25f + t * .32f, z = .7f - t * .42f; k.kotak("papan", W(0x6f7f78), -1.7f, 1.7f, y - .05f, y, z - .2f, z + .2f); k.kotak("papan", W(0x55625c), -1.7f, 1.7f, 0, y - .05f, z - .2f, z - .16f); for (int i = 0; i < 9; i++) { float x = -1.5f + i * .375f + a.r(-.03f, .03f); Color pot = W(a.pilih<uint32_t>({ 0xa35a3a, 0x3f6a5a, 0xb8b4a8, 0x8a3a2a })); k.silinder("plastik", pot, V3(x, y, z), V3(x, y + .16f, z), .062f, .085f, 14); rumpun(V3(x, y + .22f, z), a.r(.12f, .16f), 15); } } k.padat(-1.7f, 1.7f, 0, 1.2f, -.4f, .95f, false);
	// Lengkung bunga berlampu.
	Titik t; for (int i = 0; i <= 14; i++) { float w = PI * i / 14; t.push_back(V3(-std::cos(w) * 1.95f, 1.1f + std::sin(w) * 1.25f, .55f)); } k.pipa("besi", W(0x26302a), t, .02f, 6, 2); for (int s : { -1, 1 }) k.silinder("besi", W(0x26302a), V3(s * 1.95f, 0, .55f), V3(s * 1.95f, 1.12f, .55f), .02f, .02f, 6); for (int i = 0; i < 40; i++) { float w = PI * i / 39; rumpun(V3(-std::cos(w) * 1.95f + a.r(-.05f, .05f), 1.06f + std::sin(w) * 1.25f, .55f + a.r(-.07f, .07f)), .11f, 8); }
	k.model("wooden_lantern_01", V3(0, 1.12f, -.05f), 0); k.bohlam(V3(0, 2.05f, .45f), PUTIH_HANGAT, .07f); k.lampu(V3(0, 1.85f, .9f), PUTIH_HANGAT, 3.0f, 5.5f, true); k.model("wicker_basket_01", V3(-2.3f, 0, 1.0f), .4f); rumpun(V3(-2.3f, .3f, 1.0f), .2f, 24); k.model("pot_enamel_01", V3(2.2f, 0, .9f), 0); rumpun(V3(2.2f, .42f, .9f), .18f, 22); d.tambah(k, "jual", V3(2.3f, 0, .1f), -.5f, "bunga"); d.tambah(k, "beli", V3(-.6f, 0, 1.9f), PI, "bunga");
}

void baju(Kit &k, Dunia &d, Acak &a) {
	tenda(k, 3.2f, 2.4f, W(0x2c5a8c), W(0x2c5a8c)); for (float z : { -.7f, .3f }) { k.silinder("krom", W(0xaeb2b4), V3(-1.4f, 1.6f, z), V3(1.4f, 1.6f, z), .014f, .014f, 8); for (float x : { -1.4f, 1.4f }) k.silinder("krom", W(0xaeb2b4), V3(x, 0, z), V3(x, 1.6f, z), .016f, .016f, 8); for (float x = -1.3f; x < 1.3f; x += a.r(.07f, .11f)) { Color c = W(a.pilih<uint32_t>({ 0x3a4a6a, 0x8a2a2a, 0xd8d0c0, 0x2a2a2e, 0x5a7a5a, 0xc8a050, 0x7a5a8a, 0xb0b8c0 })); float h = a.r(.55f, .8f); for (int s : { -1, 1 }) k.segi4("baju", c, V3(x + s * .012f, 1.5f - h, z - .23f * s), V3(x + s * .015f, 1.5f - h, z + .23f * s), V3(x, 1.5f, z + .2f * s), V3(x, 1.5f, z - .2f * s)); k.pipa("krom", W(0x999999), { V3(x, 1.5f, z - .19f), V3(x, 1.57f, z), V3(x, 1.5f, z + .19f) }, .004f, 4, 2); } k.padat(-1.4f, 1.4f, 0, 1.6f, z - .2f, z + .2f, false); }
	k.kotak("cat", W(0xf0e8d0), -1.0f, 1.0f, 1.86f, 2.12f, 1.42f, 1.435f); k.tulis("THRIFT 35 RIBUAN", V3(0, 1.99f, 1.44f), 1.8f, .2f, W(0x1f3f63), "tangan"); k.bohlam(V3(0, 2.1f, .6f), NEON, .06f); k.lampu(V3(0, 1.95f, .7f), NEON, 2.0f, 4.6f); d.tambah(k, "beli", V3(-.6f, 0, 1.0f), PI, "baju"); d.tambah(k, "jual", V3(1.9f, 0, .6f), -.4f, "baju");
}
void buah(Kit &k, Dunia &d, Acak &a) {
	tenda(k, 3.0f, 2.2f, W(0xd8b43a), W(0x2c6b8c)); const uint32_t F[] = { 0xd97a1a, 0xb02a1e, 0x8fae3a, 0xe8c83a, 0x6a2a4a, 0xc9a24a, 0x3f7a2e, 0xd8402a };
	for (int r = 0; r < 2; r++) for (int i = 0; i < 4; i++) { float x = -1.05f + i * .7f, y = .55f + (1 - r) * .28f, z = -.05f + r * .55f; k.kotak("papan", W(0x9a7348), x - .32f, x + .32f, 0, y, z - .25f, z + .25f); k.kotak("papan", W(0x8a6238), x - .33f, x + .33f, y - .1f, y + .06f, z + .23f, z + .26f); Color c = W(F[r * 4 + i]); float u = i == 2 ? .045f : .052f; for (int l = 0; l < 3; l++) for (int p = 0; p < 5 - l; p++) for (int q = 0; q < 4 - l; q++) k.bola("makanan", kali(c, a.r(.75f, 1.2f)), V3(x - .24f + (p + l * .5f) * .115f, y + .04f + l * .078f, z - .17f + (q + l * .5f) * .115f), V3(u, u * .95f, u), 9); k.balok("kertas", W(0xf0e8d0), V3(x + .2f, y + .2f, z + .25f), V3(.18f, .12f, .004f), 0, 0); }
	k.padat(-1.4f, 1.4f, 0, 1.2f, -.3f, .8f, false); k.model("bananas", V3(-.7f, 1.55f, -.2f), 0); k.bohlam(V3(0, 1.98f, .5f), PUTIH_HANGAT, .06f); k.lampu(V3(0, 1.85f, .65f), PUTIH_HANGAT, 2.2f, 4.6f); d.tambah(k, "jual", V3(0, 0, -.75f), 0, "buah"); d.tambah(k, "beli", V3(.4f, 0, 1.45f), PI, "buah"); d.tambah(k, "beli", V3(-.7f, 0, 1.4f), PI, "buah");
}
void balon(Kit &k, Dunia &d, Acak &a) {
	for (int i = 0; i < 22; i++) { float w = a.f() * 6.3f, r = a.r(.05f, .5f); V3 p(std::cos(w) * r, 2.1f + a.r(0, .85f), std::sin(w) * r); Color c = W(a.pilih<uint32_t>({ 0xe03a3a, 0x3a7ae0, 0xf0c030, 0x4ab85a, 0xe070b0, 0xf0f0f0 })); k.bola("bodi", c, p, V3(.13f, .16f, .13f), 14); k.pipa("kertas", W(0xdddddd), { p - V3(0, .16f, 0), p * .5f + V3(0, .6f, 0), V3(0, 1.0f, 0) }, .0015f, 3, 3); }
	k.kotak("papan", W(0x7a5a3a), -.3f, .3f, 0, .5f, -.3f, .3f); k.silinder("papan", W(0x9a7a4a), V3(0, .5f, 0), V3(0, 1.7f, 0), .02f, .02f, 6); for (int i = 0; i < 12; i++) k.balok("plastik", W(a.pilih<uint32_t>({ 0xe03a3a, 0x3a7ae0, 0xf0c030, 0x4ab85a })), V3(a.r(-.25f, .25f), .54f, a.r(-.25f, .25f)), V3(.08f, .08f, .08f), a.f() * 3, .02f); k.padat(-.3f, .3f, 0, 1, -.3f, .3f, false); d.tambah(k, "jual", V3(.6f, 0, 0), 0, "balon");
}
void pohon(Kit &k, float x, float z) {
	Acak a(41); Di o(k, V3(x, 0, z)); k.silinder("bata", W(0xffffff), V3(0, 0, 0), V3(0, .45f, 0), 1.75f, 1.75f, 28); k.silinder("semen", W(0xb8b2a4), V3(0, .45f, 0), V3(0, .53f, 0), 1.85f, 1.85f, 28); k.silinder("papan", W(0x2a2018), V3(0, .53f, 0), V3(0, .55f, 0), 1.35f, 1.3f, 24); k.padat(-1.6f, 1.6f, 0, .5f, -1.6f, 1.6f, false); k.padat(-.5f, .5f, 0, 6, -.5f, .5f);
	std::function<void(V3, V3, float, int)> cabang = [&](V3 p, V3 arah, float r, int l) {
		float pj = (l == 0 ? 2.6f : 2.1f) * std::pow(.8f, float(l)) * a.r(.85f, 1.15f); V3 m = p + arah * pj * .5f + V3(a.r(-.15f, .15f), 0, a.r(-.15f, .15f)), q = p + arah * pj; k.silinder("batang", W(0xffffff), p, m, r, r * .88f, l < 2 ? 12 : 7, false); k.silinder("batang", W(0xffffff), m, q, r * .88f, r * .74f, l < 2 ? 12 : 7, false);
		if (l >= 4) { int n = 34; for (int i = 0; i < n; i++) { V3 c = q + V3(a.r(-1, 1), a.r(-.55f, .6f), a.r(-1, 1)) * 1.0f; float w = a.f() * 6.3f, u = a.r(.17f, .27f); V3 f(std::cos(w), a.r(-.5f, .3f), std::sin(w)), s = V3(-std::sin(w), a.r(-.35f, .35f), std::cos(w)) * u * .42f; f = f * u; Color cc = kali(W(a.i(6) ? 0x47692c : 0x7a7a30), a.r(.55f, 1.25f)); k.segi4("bunga", cc, c - f, c + s, c + f, c - s); } return; }
		int n = l == 0 ? 4 : 3; for (int i = 0; i < n; i++) { float w = i * 2 * PI / n + a.r(-.5f, .5f) + l; V3 b = (arah * a.r(.7f, 1.0f) + V3(std::cos(w), a.r(-.05f, .4f), std::sin(w)) * a.r(.6f, .95f)).normalized(); cabang(q, b, r * .66f, l + 1); } };
	cabang(V3(0, .4f, 0), V3(.06f, 1, .03f).normalized(), .42f, 0);
	for (int i = 0; i < 9; i++) { float w = i * .7f; k.pipa("batang", W(0xffffff), { V3(std::cos(w) * .3f, 1.0f, std::sin(w) * .3f), V3(std::cos(w) * .55f, .62f, std::sin(w) * .55f), V3(std::cos(w) * 1.1f, .52f, std::sin(w) * 1.1f) }, .09f, 7, 3); }
	k.model("fern_02", V3(.9f, .52f, .4f), 0); k.model("weed_plant_02", V3(-.8f, .52f, .6f), 0);
}
void untai(Kit &k, Acak &a, V3 p, V3 q, float lendut, int tiap = 5) {
	Titik t; int n = int((q - p).length() / .55f); for (int i = 0; i <= n; i++) { float u = float(i) / n; V3 o = p.lerp(q, u) - V3(0, lendut * 4 * u * (1 - u), 0); t.push_back(o); if (i && i < n) { k.bola("lampu", dengan(PUTIH_HANGAT, .55f), o - V3(0, .07f, 0), V3(.026f, .034f, .026f), 7); k.silinder("karet", W(0x111111), o, o - V3(0, .045f, 0), .012f, .012f, 5); if (i % tiap == tiap / 2 && u > .17f && u < .83f) k.lampu(o - V3(0, .15f, 0), HANGAT, .85f, 5.0f); } } k.pipa("karet", W(0x0c0c0c), t, .006f, 4, 1);
}
} // namespace

void bangun_lapak(Kit &k, Dunia &d) {
	Acak a(311);
	pohon(k, 5, -15);
	{ Di z(k, V3(-4.9f, 0, -8.2f), PI / 2); sate(k, d, a); }
	{ Di z(k, V3(-5.3f, 0, -13), PI / 2); gerobak(k, d, a, "BAKSO URAT PAK KUMIS", W(0x2f6aa0, .3f), 0xffffff, "bakso"); }
	{ Di z(k, V3(-5.2f, 0, -17.6f), PI / 2); baju(k, d, a); }
	{ Di z(k, V3(-5.2f, 0, -22.2f), PI / 2); gerobak(k, d, a, "ES CENDOL ELIZA", W(0x3f8a5a, .3f), 0xfff2c8, "es"); }
	{ Di z(k, V3(15.2f, 0, -8), -PI / 2); buah(k, d, a); }
	{ Di z(k, V3(15.4f, 0, -12.2f), -PI / 2); gerobak(k, d, a, "MARTABAK BANGKA", W(0xa8281e, .3f), 0xffe070, "martabak"); }
	{ Di z(k, V3(15.4f, 0, -16.4f), -PI / 2); gerobak(k, d, a, "GORENGAN MANG UJANG", W(0xc98a2a, .3f), 0x5a1510, "goreng"); }
	{ Di z(k, V3(15.3f, 0, -20.6f), -PI / 2); gerobak(k, d, a, "JAGUNG BAKAR DAGO", W(0x4a6a3a, .3f), 0xffe9a0, "jagung"); }
	{ Di z(k, V3(5, 0, -8.6f)); bunga(k, d, a); }
	{ Di z(k, V3(10.6f, 0, -6.2f)); balon(k, d, a); }
	// Gerobak di tepi jalan.
	{ Di z(k, V3(-27.5f, 0, 2.55f), PI); gerobak(k, d, a, "NASI GORENG GILA", W(0x8a2420, .3f), 0xffe27a, "goreng"); }
	{ Di z(k, V3(20.5f, 0, -2.6f)); gerobak(k, d, a, "CILOK KUAH", W(0x3a5a8a, .3f), 0xffffff, "bakso"); }
	// Meja makan lesehan di belakang pohon.
	for (int i = 0; i < 4; i++) { float x = 1.2f + i * 2.6f, z = -21.6f + (i & 1) * 1.2f; k.kotak("kayu", W(0x9a7048), x - .5f, x + .5f, .7f, .74f, z - .36f, z + .36f); for (float u : { -.42f, .42f }) for (float v : { -.28f, .28f }) k.kotak("besi", W(0x2d3032), x + u - .015f, x + u + .015f, 0, .7f, z + v - .015f, z + v + .015f); bumbu_meja(k, x, .74f, z); k.padat(x - .5f, x + .5f, 0, .9f, z - .36f, z + .36f, false); for (int s : { -1, 1 }) { k.model("plastic_monobloc_chair_01", V3(x + .02f * s, 0, z + s * .72f), s < 0 ? 0 : PI); d.tambah(k, "meja", V3(x + .02f * s, 0, z + s * .72f), s < 0 ? 0 : PI, "lapangan"); } }
	// Bangku melingkari pohon.
	for (int i = 0; i < 7; i++) { float w = .4f + i * .9f; d.tambah(k, "duduk", V3(5 + std::sin(w) * 1.72f, .06f, -15 + std::cos(w) * 1.72f), w, "pohon"); }
	// Tiang lampu pasar malam.
	for (V3 p : { V3(-2.6f, 0, -11.2f), V3(11.9f, 0, -10.6f), V3(-2.4f, 0, -21.f), V3(12.2f, 0, -22.5f), V3(1.4f, 0, -4.9f) }) {
		k.silinder("besi", W(0x23302c), p, p + V3(0, .5f, 0), .09f, .06f, 12); k.silinder("besi", W(0x23302c), p, p + V3(0, 3.3f, 0), .038f, .032f, 10); k.silinder("besi", W(0x23302c), p + V3(0, 3.62f, 0), p + V3(0, 3.8f, 0), .19f, .02f, 6); k.silinder("lampu", dengan(HANGAT, .42f), p + V3(0, 3.32f, 0), p + V3(0, 3.62f, 0), .085f, .14f, 6); for (int i = 0; i < 6; i++) { float w = i * PI / 3; k.silinder("besi", W(0x23302c), p + V3(std::sin(w) * .09f, 3.3f, std::cos(w) * .09f), p + V3(std::sin(w) * .155f, 3.63f, std::cos(w) * .155f), .008f, .008f, 5); }
		k.lampu(p + V3(0, 3.45f, 0), HANGAT, 3.4f, 9.5f, p.x > 0 && p.z < -8); k.padat(p.x - .08f, p.x + .08f, 0, 3, p.z - .08f, p.z + .08f, false); }
	// Untaian lampu dari pohon ke segala arah.
	const V3 pusat(5, 5.2f, -15); for (V3 q : { V3(-7, 4.4f, -7), V3(-7, 4.6f, -17), V3(-6.6f, 4.8f, -26), V3(17, 4.8f, -26), V3(17, 4.5f, -16), V3(17, 4.6f, -6) }) untai(k, a, pusat, q, .75f);
	untai(k, a, V3(-7, 4.4f, -5), V3(17, 4.6f, -5), .9f, 7); untai(k, a, V3(-25, 4.6f, -4.5f), V3(-14, 4.5f, 4.5f), .7f, 7); untai(k, a, V3(-31, 4.8f, 4.5f), V3(-22, 4.7f, -4.5f), .7f, 7); untai(k, a, V3(17, 4.7f, -4.5f), V3(27, 4.9f, 4.5f), .7f, 7);
	k.jadi();
	// Gerbang kos Naya.
	const float gz = -27.4f; const Color besi = W(0x1f2a28, .4f), tembok = W(0xb9b29c, .9f);
	k.kotak("plester_lumut", tembok, -7, 3.1f, 0, 2.7f, gz - .2f, gz); k.kotak("plester_lumut", tembok, 6.9f, 17, 0, 2.7f, gz - .2f, gz); k.padat(-7, 17, 0, 3, gz - .2f, gz); for (float x : { 3.0f, 7.0f }) { k.kotak("semen", W(0xc9c2ae, .6f), x - .28f, x + .28f, 0, 3.1f, gz - .4f, gz + .2f, .03f); k.kotak("semen", W(0xc9c2ae, .6f), x - .36f, x + .36f, 3.1f, 3.22f, gz - .48f, gz + .28f); k.bola("lampu", Color(1, .72f, .42f, .5f), V3(x, 3.4f, gz - .1f), V3(.15f, .17f, .15f), 14); }
	k.lampu(V3(5, 3.1f, gz + .8f), HANGAT, 2.2f, 7, true, .4f); for (float x = 3.35f; x < 6.7f; x += .14f) { k.silinder("besi", besi, V3(x, .1f, gz - .08f), V3(x, 2.35f + .25f * std::sin((x - 3.3f) / 3.4f * PI), gz - .08f), .012f, .012f, 6); k.silinder("besi", besi, V3(x, 2.35f + .25f * std::sin((x - 3.3f) / 3.4f * PI), gz - .08f), V3(x, 2.5f + .25f * std::sin((x - 3.3f) / 3.4f * PI), gz - .08f), .02f, .001f, 6); } for (float y : { .2f, 1.2f, 2.2f }) k.kotak("besi", besi, 3.3f, 6.7f, y, y + .05f, gz - .11f, gz - .05f); k.kotak("besi", besi, 4.96f, 5.04f, .1f, 2.5f, gz - .12f, gz - .04f); k.kotak("cat", W(0xe4dcc2, .7f), 7.4f, 9.6f, 1.4f, 2.1f, gz + .005f, gz + .03f); k.tulis("KOS PUTRI SERUNI\ntamu dilarang menginap", V3(8.5f, 1.75f, gz + .035f), 2.0f, .5f, W(0x4a1f1a), "papan");
	d.titik["gerbang"] = V3(5, 0, gz + 1.1f);
	{ Di z(k, V3(-3, 0, gz - 4)); k.kotak("plester_lumut", W(0xc9c1a8, .9f), 0, 16, 0, 9.4f, -8, 0); for (int l = 0; l < 3; l++) for (int i = 0; i < 5; i++) { bool tiga = l == 2 && i == 3; k.jendela(1.1f + i * 3.0f, 1.0f + l * 3.05f, .012f, 1.3f, 1.3f, tiga ? Color(1, .25f, .15f) : HANGAT, tiga ? .9f : (i + l * 2) % 4 == 0 ? .5f : .01f, true, W(0x3f2d20)); } k.kotak("semen", W(0xb8b2a2), -.3f, 16.3f, 3.0f, 3.12f, 0, .5f); k.kotak("semen", W(0xb8b2a2), -.3f, 16.3f, 6.05f, 6.17f, 0, .5f); k.lembar("seng_karat", W(0xffffff), -.5f, 16.5f, -8.3f, 9.4f, .7f, 9.9f); }
	k.model("shrub_02", V3(1, 0, gz - 1.5f), 0); k.model("shrub_02", V3(9, 0, gz - 1.6f), 2); k.model("potted_plant_04", V3(2.4f, 0, gz + .4f), 0); k.model("potted_plant_01", V3(7.7f, 0, gz + .35f), 0); k.model("metal_trash_can", V3(10.8f, 0, gz + .5f), 0, 1, true);
	for (int i = 0; i < 5; i++) k.model(i & 1 ? "plastic_crate_01" : "plastic_crate_02", V3(-6.3f + (i / 3) * .1f, (i % 3) * .3f, -10.6f - (i / 3) * .7f), a.r(-.2f, .2f)); k.model("utility_box_01", V3(16.6f, 0, -23.6f), -PI / 2, 1, true);
	k.jadi();
}
