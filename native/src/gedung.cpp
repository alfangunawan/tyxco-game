#include "gang.h"

// Siluet kampus di kejauhan. Bentuk TULT dan Tokong Nanas mengikuti versi web.
namespace {
const Color PUTIH = W(0xb9b7b0, .3f), MERAH = W(0x8a2822, .2f), ABU = W(0x7a7a77);
void tult(Kit &k) {
	const float R = 28, r = R - 5, B = 13, F = 3.45f, drum = 8; const int LS = 16, LU = 13; const float KACA = 1, DIND = 1.33f; const Color kaca = Color(.02f, .06f, .055f, 1);
	k.busur("gedung", kaca, V3(), R - 4.2f, 0, 4); for (int i = 0; i < 28; i++) { float a = (i + .5f) / 28 * 2 * PI; k.balok("cat", MERAH, V3(std::sin(a) * (R - 2.2f), 2, std::cos(a) * (R - 2.2f)), V3(.8f, 4, .8f), a); }
	auto gelang = [&](float rr, float y0, float y1) { k.busur("cat", PUTIH, V3(), rr, y0, y1, 0, 2 * PI, 72); k.piring("cat", PUTIH, V3(), r - 6, rr, y1, 0, 2 * PI, false, 72); k.piring("cat", PUTIH, V3(), r - 6, rr, y0, 0, 2 * PI, true, 72); };
	gelang(R, 4, 5.4f); k.busur("gedung", kaca, V3(), R - 1.4f, 5.4f, 8.2f); gelang(R, 8.2f, 9); k.busur("gedung", kaca, V3(), R - 2.6f, 9, 11.4f); gelang(R - 1, 11.4f, B);
	for (int i = 0; i < 110; i++) { auto P = [&](float q, float y) { float a = q / 110 * 2 * PI; return V3(std::sin(a) * (R - .5f), y, std::cos(a) * (R - .5f)); }; k.silinder("cat", PUTIH, P(i, 8.2f), P(i + .5f, 6.3f), .1f, .1f, 4, false); k.silinder("cat", PUTIH, P(i + .5f, 6.3f), P(i + 1, 8.2f), .1f, .1f, 4, false); }
	for (int h = 0; h < 2; h++) {
		float m = h ? PI : 0; int n = h ? LU : LS; float top = B + n * F; k.busur("gedung", kaca, V3(), r, B, top, m - KACA, KACA * 2, 90);
		for (int f = 0; f <= n; f++) k.busur("cat", ABU, V3(), r + .08f, B + f * F - .12f, B + f * F + .12f, m - KACA, KACA * 2, 90);
		for (int s : { -1, 1 }) { float in = m + s * KACA, ou = m + s * DIND, dari = std::min(in, ou); k.busur("cat", PUTIH, V3(), r + .35f, B, top + 1.4f, dari, DIND - KACA); for (int f = 0; f < n; f++) { float a = (in + ou) / 2, y = B + f * F + 2; k.balok("gedung", kaca, V3(std::sin(a) * (r + .36f), y, std::cos(a) * (r + .36f)), V3(3.6f, .75f, .12f), a); k.balok("cat", MERAH, V3(std::sin(a) * (r + .55f), y + .5f, std::cos(a) * (r + .55f)), V3(4, .22f, .7f), a); } float pj = r + .35f - drum - 1; k.balok("cat", PUTIH, V3(std::sin(ou) * (drum + 1 + pj / 2), (B + top + 1.4f) / 2, std::cos(ou) * (drum + 1 + pj / 2)), V3(.8f, top + 1.4f - B, pj), ou); }
		k.piring("cat", ABU, V3(), drum, r, top, m - DIND, DIND * 2); k.busur("cat", PUTIH, V3(), r + .35f, top, top + 1.4f, m - KACA, KACA * 2, 90);
	}
	for (int s : { -1, 1 }) { float a = s * PI / 2, half = PI / 2 - DIND; for (int f = 0; f < LU; f++) { float y = B + f * F; k.busur("cat", PUTIH, V3(), r - 7, y - .15f, y + 1.1f, a - half, half * 2); } k.balok("cat", MERAH, V3(std::sin(a) * (r - 7.6f), B + LU * F / 2, 0), V3(.9f, LU * F, .9f), 0); }
	k.busur("cat", PUTIH, V3(), drum, B, 78.5f); k.bola("cat", PUTIH, V3(0, 78.5f, 0), V3(drum, 2.5f, drum), 28); k.bola("lampu", Color(1, .05f, .03f, 1), V3(0, 81.6f, 0), V3(.35f, .35f, .35f), 8);
	{ Di z(k, V3(), PI / 2); k.tulis("TULT", V3(0, 58, r + 1), 12, 4, Color(1, .85f, .8f), "papan", true)->set_visibility_range_end(0); }
}
void nanas(Kit &k) {
	const float w = 52, dl = 52, F = 3.5f, C = 12.5f; const int L = 10; const float H = L * F; const Color kaca = Color(.02f, .05f, .09f, 1);
	k.kotak("cat", PUTIH, -w / 2 + 2.5f, w / 2 - 2.5f, 0, H, -dl / 2 + 2.5f, dl / 2 - 2.5f, 0); for (int a : { -1, 1 }) for (int b : { -1, 1 }) k.balok("cat", PUTIH, V3(a * (w - C) / 2, H / 2 + .75f, b * (dl - C) / 2), V3(C, H + 1.5f, C), 0, .1f);
	for (int s = 0; s < 4; s++) { Di z(k, V3(), s * PI / 2); float o = w / 2; float m = w - C * 2; k.segi4("gedung", kaca, V3(-m / 2, 0, o - 2.4f), V3(m / 2, 0, o - 2.4f), V3(m / 2, H, o - 2.4f), V3(-m / 2, H, o - 2.4f), V2(m, H)); for (int e : { -1, 1 }) for (int f = 0; f < L; f++) { float u = e * (w - C) / 2; k.segi4("gedung", kaca, V3(u - 5.5f, f * F + 1.5f, o + .02f), V3(u + 5.5f, f * F + 1.5f, o + .02f), V3(u + 5.5f, f * F + 2.6f, o + .02f), V3(u - 5.5f, f * F + 2.6f, o + .02f), V2(11, 1.1f)); }
		for (int f = 0; f < L; f++) k.kotak("cat", PUTIH, -m / 2, m / 2, f * F + 3.1f, f * F + 3.5f, o - 2.5f, o - 1.4f, 0); for (int i = 0; i <= 5; i++) { float u = -m / 2 + m * i / 5; if ((s & 1) && std::abs(u) < 6) continue; k.kotak("cat", MERAH, u - .3f, u + .3f, 0, H, o - 2.5f, o - 1.2f, 0); } k.kotak("cat", MERAH, -m / 2, m / 2, H - .5f, H + .8f, o - 2.5f, o - 1.0f, 0); if (s & 1) { k.busur("gedung", Color(.02f, .07f, .16f, 1), V3(0, 0, o - 6), 6, 4, 38.5f); k.busur("cat", PUTIH, V3(0, 0, o - 6), 6.1f, 38.5f, 40.2f); } }
}
} // namespace

void bangun_kejauhan(Kit &k) {
	k.di = letak(V3(-205, -1, -6)); tult(k);
	k.di = letak(V3(-150, -1, -78)); nanas(k);
	k.di = Transform3D(); Acak a(9);
	// Atap-atap perkampungan di sekeliling.
	for (int i = 0; i < 90; i++) {
		float w = a.f() * 6.28f, r = a.r(46, 130), x = std::cos(w) * r, z = std::sin(w) * r * .8f; if (std::abs(z) < 32 && x > -56 && x < 80) z = (z < 0 ? -1 : 1) * a.r(42, 80); if (x < -50 && std::abs(z) < 22) continue;
		Di t(k, V3(x, 0, z), a.i(4) * PI / 2); float p = a.r(7, 12), h = a.r(3.4f, 9.5f); k.kotak("plester_tua", kali(W(0xb8a988, .5f), a.r(.5f, 1)), -p / 2, p / 2, 0, h, -4, 4, 0); for (float s : { -1.f, 1.f }) { k.segi3("plester_tua", W(0x8a7c64, .6f), V3(s * p / 2, h, s * 4), V3(s * p / 2, h, -s * 4), V3(s * p / 2, h + 1.75f, 0)); } k.lembar("genteng", W(0xffffff), -p / 2 - .3f, p / 2 + .3f, 0, h + 1.8f, 4.5f, h - .1f); k.lembar("genteng", W(0xffffff), -p / 2 - .3f, p / 2 + .3f, -4.5f, h - .1f, 0, h + 1.8f); for (int j = 0; j < 3; j++) if (a.i(3) == 0) k.segi4("gedung", Color(.02f, .02f, .02f, 1), V3(-p / 2 + 1 + j * 2.2f, h - 2, 4.02f), V3(-p / 2 + 2.2f + j * 2.2f, h - 2, 4.02f), V3(-p / 2 + 2.2f + j * 2.2f, h - .9f, 4.02f), V3(-p / 2 + 1 + j * 2.2f, h - .9f, 4.02f), V2(3, 3.4f));
	}
	// Jalan kampus di luar gapura.
	for (int s : { -1, 1 }) for (float x = -60; x > -170; x -= 16) { k.silinder("besi", W(0x555a5c), V3(x, 0, s * 5.5f), V3(x, 7, s * 5.5f), .08f, .05f, 8); k.bola("lampu", Color(1, .62f, .3f, 1), V3(x, 7, s * 4.6f), V3(.22f, .12f, .3f), 8); for (int j = 0; j < 40; j++) k.bola("bunga", kali(W(0x1f3018), a.r(.5f, 1.1f)), V3(x + 8 + a.r(-2.4f, 2.4f), 4.5f + a.r(-1.5f, 2.2f), s * 10 + a.r(-2.4f, 2.4f)), V3(.7f, .55f, .7f), 6); k.silinder("batang", W(0xffffff), V3(x + 8, 0, s * 10.f), V3(x + 8, 4, s * 10.f), .22f, .15f, 8); }
	k.kotak("beton", W(0x55534e), -240, -60, -.12f, -.04f, -30, 30, 0);
	for (float x : { -62.f, -78.f, -94.f }) k.lampu(V3(x, 6.4f, 0), Color(1, .6f, .3f), 5, 14);
}

void bangun_motor(Kit &k, Color cat) {
	const Color hitam = W(0x15161a), gelap = W(0x2b2d31), krom = W(0xb8bcc2);
	k.irisan("bodi", cat, 'y', { { .27f, .38f, .13f, .05f }, { .42f, .41f, .19f, .075f }, { .6f, .43f, .2f, .09f }, { .77f, .4f, .17f, .085f }, { .88f, .35f, .1f, .05f } });
	k.irisan("bodi", cat, 'z', { { .02f, .5f, .1f, .15f }, { -.12f, .54f, .145f, .17f }, { -.35f, .6f, .17f, .13f }, { -.6f, .68f, .155f, .095f }, { -.82f, .75f, .1f, .06f }, { -.96f, .79f, .045f, .028f } });
	k.irisan("plastik", hitam, 'z', { { .36f, .28f, .13f, .035f, 0, 5 }, { .2f, .27f, .17f, .035f, 0, 5 }, { -.12f, .28f, .17f, .04f, 0, 5 } });
	k.irisan("plastik", hitam, 'y', { { .29f, .33f, .12f, .04f }, { .5f, .35f, .17f, .06f }, { .72f, .33f, .15f, .06f }, { .85f, .32f, .08f, .035f } });
	k.irisan("plastik", hitam, 'z', { { .3f, .22f, .08f, .05f }, { 0, .23f, .11f, .06f }, { -.2f, .3f, .1f, .1f } }); k.irisan("plastik", hitam, 'z', { { -.8f, .66f, .06f, .03f }, { -.93f, .56f, .07f, .03f }, { -1.02f, .42f, .07f, .022f } });
	k.irisan("karet", W(0x1b1a1a), 'z', { { 0, .71f, .07f, .03f }, { -.1f, .735f, .115f, .05f }, { -.32f, .755f, .145f, .055f }, { -.52f, .8f, .14f, .055f }, { -.74f, .835f, .105f, .04f }, { -.82f, .84f, .06f, .02f } });
	k.irisan("besi", gelap, 'z', { { -.12f, .33f, .045f, .07f, .12f }, { -.24f, .33f, .06f, .1f, .125f }, { -.5f, .31f, .055f, .085f, .125f }, { -.66f, .29f, .05f, .095f, .12f }, { -.76f, .29f, .03f, .05f, .11f } }); k.irisan("besi", gelap, 'z', { { .02f, .33f, .08f, .08f }, { -.3f, .34f, .1f, .11f }, { -.42f, .34f, .07f, .08f } });
	k.pipa("besi", gelap, { V3(.1f, .24f, -.15f), V3(.16f, .1f, -.2f), V3(.21f, .015f, -.24f) }, .011f); k.pipa("besi", gelap, { V3(.1f, .8f, -.62f), V3(.13f, .87f, -.76f), V3(.07f, .9f, -.93f), V3(-.07f, .9f, -.93f), V3(-.13f, .87f, -.76f), V3(-.1f, .8f, -.62f) }, .013f);
	k.irisan("krom", W(0x55585c), 'z', { { -.3f, .25f, .02f, .02f, -.15f }, { -.42f, .27f, .055f, .06f, -.16f }, { -.8f, .35f, .058f, .066f, -.17f }, { -.9f, .37f, .04f, .045f, -.17f } });
	k.bola("krom", W(0xdfe5ea), V3(.075f, .6f, .505f), V3(.075f, .045f, .022f)); k.bola("krom", W(0xdfe5ea), V3(-.075f, .6f, .505f), V3(.075f, .045f, .022f)); k.bola("plastik", W(0x9c0d10), V3(0, .765f, -.945f), V3(.065f, .028f, .03f)); for (int s : { -1, 1 }) k.bola("plastik", W(0xd9780f), V3(s * .14f, .72f, .445f), V3(.035f, .018f, .02f)); k.balok("cat", W(0x15161a), V3(0, .6f, -.95f), V3(.2f, .1f, .006f), 0, 0);
	// Garpu, setang, spion.
	const V3 as(0, .29f, .64f); for (int s : { -1, 1 }) { k.pipa("krom", krom, { as + V3(s * .095f, 0, 0), as + V3(s * .095f, .2f, -.08f), V3(s * .08f, .62f, .47f) }, .019f, 8); k.pipa("karet", hitam, { V3(s * .24f, 1.01f, .24f), V3(s * .37f, 1.0f, .18f) }, .018f, 8, 1); k.pipa("plastik", hitam, { V3(s * .16f, 1.02f, .27f), V3(s * .2f, 1.13f, .26f), V3(s * .27f, 1.18f, .24f) }, .006f); k.bola("plastik", hitam, V3(s * .29f, 1.21f, .24f), V3(.065f, .042f, .02f)); k.bola("krom", krom, V3(s * .29f, 1.21f, .23f), V3(.056f, .034f, .016f)); } k.pipa("krom", krom, { V3(0, .6f, .46f), V3(0, .98f, .29f) }, .022f, 8, 1); k.pipa("krom", krom, { V3(-.36f, 1.0f, .19f), V3(-.12f, 1.0f, .28f), V3(.12f, 1.0f, .28f), V3(.36f, 1.0f, .19f) }, .011f); k.irisan("bodi", cat, 'z', { { .4f, .94f, .06f, .04f }, { .33f, .97f, .12f, .06f }, { .24f, .98f, .13f, .055f }, { .18f, .98f, .08f, .03f } });
	for (float z : { .64f, -.64f }) { k.cincin("karet", W(0x111111), V3(0, .29f, z), V3(1, 0, 0), .245f, .045f, 36, 1.05f); k.cincin("besi", gelap, V3(0, .29f, z), V3(1, 0, 0), .2f, .016f, 30, 2.2f); k.silinder("besi", gelap, V3(-.055f, .29f, z), V3(.055f, .29f, z), .045f, .045f, 14); for (int i = 0; i < 5; i++) { float a = i * 2 * PI / 5; k.pipa("besi", gelap, { V3(0, .29f, z), V3(0, .29f + std::cos(a) * .1f, z + std::sin(a) * .1f), V3(0, .29f + std::cos(a + .25f) * .2f, z + std::sin(a + .25f) * .2f) }, .012f, 6, 2); } }
	Titik s; for (int i = 0; i <= 8; i++) { float a = -.3f + i * .26f; s.push_back(V3(0, .29f + std::sin(a) * .32f, .64f + std::cos(a) * .32f)); } k.pipa("bodi", cat, s, .05f, 8, 2);
}
