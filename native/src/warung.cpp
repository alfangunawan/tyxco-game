#include "gang.h"

// Bentuk dan warna mengikuti versi web: Warteg Danis berkusen hijau, Tanjakan kuning-merah berpagar belang.

void etalase_lauk(Kit &k, float x0, float x1, float z) {
	const float B = .1f; const Color baja = W(0xb4b9bc);
	k.kotak("cat", W(0xe9e5da, .4f), x0, x1, B, B + .85f, z - .32f, z + .32f, .02f); k.kotak("alumunium", baja, x0 - .03f, x1 + .03f, B + .85f, B + .89f, z - .35f, z + .35f, .006f);
	for (float h : { 1.2f, 1.62f }) k.kotak("alumunium", baja, x0, x1, B + h, B + h + .025f, z - .3f, z + .3f, .004f);
	for (float x : { x0 + .02f, (x0 + x1) / 2, x1 - .02f }) for (float s : { -.3f, .3f }) k.kotak("alumunium", baja, x - .015f, x + .015f, B + .89f, B + 1.62f, z + s - .015f, z + s + .015f, .003f);
	k.kotak("kaca", W(0xffffff), x0, x1, B + .89f, B + 1.62f, z + .3f, z + .305f, 0);
	k.silinder("lampu", dengan(PUTIH_HANGAT, .6f), V3(x0 + .1f, B + 1.6f, z + .1f), V3(x1 - .1f, B + 1.6f, z + .1f), .012f, .012f, 6);
	k.lampu(V3((x0 + x1) / 2, B + 1.5f, z + .2f), PUTIH_HANGAT, .9f, 2.2f);
	const uint32_t lauk[] = { 0xb8772e, 0xb5331a, 0x4f7a2e, 0x7a4320, 0xa35a24, 0x8f1d14, 0xd9b24c, 0xc98a3a }; Acak a(int(x0 * 100) + 3);
	int n = int((x1 - x0) / .36f);
	for (int s = 0; s < 2; s++) for (int i = 0; i < n; i++) {
		float y = B + .9f + s * .325f, cx = x0 + .2f + i * ((x1 - x0 - .06f) / n); int j = (i * 3 + s * 2) % 8; Color c = W(lauk[j]);
		k.silinder("alumunium", baja, V3(cx, y, z), V3(cx, y + .05f, z), .13f, .16f, 20); k.silinder("makanan", kali(c, .55f), V3(cx, y + .03f, z), V3(cx, y + .042f, z), .148f, .148f, 18);
		int m = j == 1 ? 7 : 16;
		for (int q = 0; q < m; q++) { float w = q * 2.4f, r = .036f * std::sqrt(float(q)), u = (j == 1 ? .042f : .026f) * a.r(.8f, 1.25f); Color cc = kali(c, a.r(.7f, 1.25f)); V3 p(cx + std::cos(w) * r, y + .055f + a.r(0, .015f), z + std::sin(w) * r); if (j == 2) k.balok("makanan", cc, p, V3(.06f, .008f, .025f), w, .003f); else if (j == 0 || j == 3) k.balok("makanan", cc, p, V3(.055f, .025f, .04f), w, .01f); else k.bola("makanan", cc, p, V3(u, u * .75f, u * 1.15f), 8); }
	}
	k.padat(x0, x1, 0, 1.7f, z - .35f, z + .35f, false);
}

void bumbu_meja(Kit &k, float x, float y, float z) {
	auto b = [&](float dx, float dz, float r, float h, uint32_t c, const char *m = "plastik") { k.silinder(m, W(c), V3(x + dx, y, z + dz), V3(x + dx, y + h, z + dz), r, r * .9f, 12); };
	b(0, 0, .03f, .16f, 0x2a120b); b(0, 0, .013f, .22f, 0xb3322b); b(.09f, .03f, .032f, .15f, 0xb52318); b(.09f, .03f, .012f, .2f, 0xe8e2d0); b(-.12f, .02f, .045f, .11f, 0x9da2a5, "alumunium");
	for (int i = 0; i < 5; i++) b(-.12f + (i - 2) * .014f, .02f + ((i * 3) % 5 - 2) * .01f, .0045f, .19f, 0xc7cbce, "krom");
	k.kotak("plastik", W(0x3c8a58), x - .33f, x - .21f, y, y + .07f, z - .05f, z + .05f, .01f); k.kotak("kertas", W(0xf2f0ea), x - .31f, x - .23f, y + .05f, y + .1f, z - .03f, z + .03f, .01f);
	b(.2f, -.04f, .05f, .13f, 0xe4e0d0, "makanan"); for (int i = 0; i < 6; i++) k.cincin("makanan", W(0xe0b878), V3(x + .2f + std::cos(i * 1.f) * .025f, y + .07f + i * .013f, z - .04f + std::sin(i * 1.f) * .025f), V3(.2f, 1, .1f * i), .022f, .008f, 10);
}

static void piring_nasi(Kit &k, float x, float y, float z, bool penuh = true) {
	k.silinder("cat", W(0xf1efe8), V3(x, y, z), V3(x, y + .02f, z), .08f, .125f, 22); if (!penuh) return;
	k.bola("makanan", W(0xf4f0e4), V3(x - .02f, y + .03f, z), V3(.065f, .035f, .06f), 14); for (int i = 0; i < 4; i++) k.balok("makanan", W(0x7a4320), V3(x + .06f, y + .035f, z - .03f + i * .022f), V3(.04f, .018f, .018f), i * .5f, .005f); k.bola("makanan", W(0xb5331a), V3(x + .03f, y + .04f, z + .065f), V3(.032f, .026f, .03f), 10);
	for (int i = 0; i < 6; i++) k.balok("makanan", W(0x4f7a2e), V3(x - .06f + i * .012f, y + .035f, z - .07f), V3(.04f, .006f, .016f), i * 1.3f, .002f);
}

void bangun_warteg(Kit &k, Dunia &d) {
	k.di = letak(V3(-10.5f, 0, -4.6f));
	const float half = 3.15f, back = -7.2f, B = .1f, top = 2.95f, T = .16f; const float p0 = -half + .4f, p1 = p0 + 1.35f, tp = (p0 + p1) / 2;
	const Color KREM = W(0xe6d3a4, .4f), HIJAU = W(0x2c6b45, .3f), KAYU = W(0x8a5f3b);
	k.kotak("lantai_semen", W(0xaaa598), -half - .1f, half + .1f, -1, B - .012f, back, 1.35f); k.kotak("ubin", W(0xc9bba0), -half + .1f, half - .1f, B - .01f, B + .002f, back + .1f, 0, 0); k.lantai(-half - .1f, half + .1f, back, 1.35f, B, B);
	auto dinding = [&](float x0, float x1, float y0, float y1, float z0, float z1) { k.kotak("plester", KREM, x0, x1, y0, y1, z0, z1); };
	dinding(-half, half, B, top, back, back + T); dinding(-half, -half + T, B, top, back, 0); dinding(half - T, half, B, top, back, 0);
	k.padat(-half, half, 0, top, back, back + T); k.padat(-half, -half + T, 0, top, back, 0); k.padat(half - T, half, 0, top, back, 0);
	dinding(-half, p0, B, top, -T, 0); k.padat(-half, p0, 0, top, -T, 0); dinding(p1, half, B, B + .95f, -T, 0); k.padat(p1, half, 0, top, -T, 0); dinding(-half, half, B + 2.2f, top, -T, 0);
	for (float x : { p0, p1, (p1 + half) / 2, half - .12f }) k.kotak("besi", HIJAU, x - .05f, x + .05f, B + (x == p0 || x == p1 ? 0 : .95f), B + 2.2f, -T - .02f, .03f);
	k.kotak("besi", HIJAU, p0, half - .08f, B + 2.13f, B + 2.22f, -T - .02f, .03f); k.kotak("besi", HIJAU, p1, half - .08f, B + .93f, B + 1.01f, -T - .08f, .16f);
	k.kotak("papan", HIJAU, -half + T, -half + T + .05f, B, B + 2.1f, -1.35f, -T);
	// Keramik setinggi pinggang di dalam, plafon tripleks, dan noda.
	for (int s = 0; s < 2; s++) k.kotak("keramik", W(0xdfe6d6, .3f), s ? half - T - .015f : -half + T, s ? half - T : -half + T + .015f, B, 1.25f, back + T, -T, 0);
	k.kotak("keramik", W(0xdfe6d6, .3f), -half + T, half - T, B, 1.6f, back + T, back + T + .015f, 0); k.kotak("cat", W(0xcbbf9f), -half, half, top, top + .05f, back, 0);
	// Atap pelana genteng, puncaknya tegak lurus jalan.
	const float rise = 1.35f, o = half + .5f; Color g = W(0xffffff, .4f);
	for (int s : { -1, 1 }) { V3 a(0, top + rise, .45f), b(0, top + rise, back - .4f), c(s * o, top - .1f, back - .4f), e(s * o, top - .1f, .45f), t(0, .07f, 0); if (s > 0) { k.segi4("genteng", g, a + t, e + t, c + t, b + t); k.segi4("papan", KAYU, a, b, c, e); } else { k.segi4("genteng", g, a + t, b + t, c + t, e + t); k.segi4("papan", KAYU, a, e, c, b); } k.pipa("papan", KAYU, { a, (a + e) / 2, e }, .05f, 4, 1); }
	k.silinder("genteng", W(0xdddddd), V3(0, top + rise + .07f, .5f), V3(0, top + rise + .07f, back - .45f), .1f, .1f, 10);
	k.segi3("plester", KREM, V3(-half, top, 0), V3(half, top, 0), V3(0, top + rise - .08f, 0)); k.segi3("plester_tua", KREM, V3(half, top, back), V3(-half, top, back), V3(0, top + rise - .08f, back));
	k.lembar("seng", W(0xa9aba5, .6f), -half - .25f, half + .25f, -.05f, B + 2.82f, 1.6f, B + 2.38f); for (float x : { -half + .05f, half - .05f }) { k.kotak("besi", HIJAU, x - .04f, x + .04f, 0, B + 2.42f, 1.3f, 1.38f); k.padat(x - .06f, x + .06f, 0, 2.4f, 1.28f, 1.4f, false); }
	// Papan nama.
	k.kotak("cat", W(0xefece2, .25f), -half + .45f, half - .45f, B + 2.42f, B + 3.02f, 1.62f, 1.67f); k.kotak("besi", HIJAU, -half + .42f, half - .42f, B + 2.39f, B + 2.43f, 1.61f, 1.69f, 0); k.kotak("besi", HIJAU, -half + .42f, half - .42f, B + 3.01f, B + 3.05f, 1.61f, 1.69f, 0);
	k.tulis("Warteg Danis", V3(0, B + 2.79f, 1.68f), 4.6f, .36f, W(0xb3261c), "papan"); k.tulis("masakan rumahan  -  buka sampai larut", V3(0, B + 2.49f, 1.68f), 3.4f, .1f, W(0x2c6b45), "papan");
	for (float x : { -1.4f, 1.4f }) { k.pipa("besi", W(0x23292a), { V3(x, B + 3.0f, 1.6f), V3(x, B + 3.3f, 1.85f), V3(x, B + 3.22f, 2.1f) }, .012f, 6, 4); k.silinder("besi", W(0x23292a), V3(x, B + 3.26f, 2.12f), V3(x, B + 3.12f, 2.06f), .03f, .085f, 12); } k.sorot(V3(0, B + 3.7f, 2.9f), V3(0, B + 2.6f, 1.6f), PUTIH_HANGAT, 2.4f, 3.2f, 65, false);

	// Meja putih panjang dan bangku kayu.
	const float tx = half - 1.4f, z0 = -.9f, z1 = -3.5f, y = B + .76f;
	k.kotak("kayu", W(0xe9e2cf), tx - .4f, tx + .4f, y - .035f, y, z1, z0, .012f); for (float z : { z0 - .15f, z1 + .15f }) for (float u : { -.32f, .32f }) k.kotak("papan", KAYU, tx + u - .03f, tx + u + .03f, B, y - .03f, z - .03f, z + .03f);
	for (int s : { -1, 1 }) { float x = tx + s * .72f; k.kotak("kayu", KAYU, x - .15f, x + .15f, B + .4f, B + .44f, z1, z0); for (float z : { z0 - .2f, z1 + .2f }) k.kotak("papan", KAYU, x - .12f, x + .12f, B, B + .4f, z - .025f, z + .025f); for (float u : { .35f, 1.15f, 1.95f }) d.tambah(k, "meja", V3(x, B, z0 - u - .1f), s > 0 ? -PI / 2 : PI / 2, "warteg"); }
	k.padat(tx - .88f, tx + .88f, 0, .9f, z1, z0, false); bumbu_meja(k, tx, y, -1.5f); bumbu_meja(k, tx, y, -2.9f);
	for (float z : { -1.25f, -2.05f }) { piring_nasi(k, tx - .2f, y, z); piring_nasi(k, tx + .22f, y, z + .05f); k.silinder("kaca", W(0xffffff), V3(tx - .05f, y, z - .16f), V3(tx - .05f, y + .12f, z - .16f), .032f, .038f, 12); k.silinder("makanan", W(0x9a4e12), V3(tx - .05f, y + .004f, z - .16f), V3(tx - .05f, y + .1f, z - .16f), .029f, .034f, 12); }
	// Meja pojok: dua piring, satu tidak pernah disentuh.
	const float px = -half + .95f, pz = -3.0f; k.kotak("kayu", W(0xdcd2ba), px - .36f, px + .36f, y - .035f, y, pz - .36f, pz + .36f); for (float u : { -.28f, .28f }) for (float v : { -.28f, .28f }) k.kotak("papan", KAYU, px + u - .025f, px + u + .025f, B, y - .03f, pz + v - .025f, pz + v + .025f);
	piring_nasi(k, px, y, pz + .18f, false); piring_nasi(k, px, y, pz - .18f); k.silinder("kaca", W(0xffffff), V3(px + .22f, y, pz - .1f), V3(px + .22f, y + .12f, pz - .1f), .032f, .038f, 12); k.silinder("makanan", W(0x9a4e12), V3(px + .22f, y + .004f, pz - .1f), V3(px + .22f, y + .105f, pz - .1f), .029f, .034f, 12); k.model("wooden_stool_01", V3(px, B, pz + .62f), 0); k.model("wooden_stool_01", V3(px, B, pz - .62f), .3f); k.padat(px - .36f, px + .36f, 0, .9f, pz - .36f, pz + .36f, false);
	d.titik["dua_piring"] = k.dunia(V3(px, y, pz));
	etalase_lauk(k, -half + T + .75f, half - T, -4.6f);
	// Dapur.
	k.kotak("kayu", W(0xa98b63), -half + T, half - T, B + .8f, B + .85f, back + T, back + .8f); k.kotak("keramik", W(0xc9d0c0, .6f), -half + T, half - T, B, B + .8f, back + T, back + .72f); k.padat(-half + T, half - T, 0, 1, back + T, back + .8f, false); k.kotak("kayu", W(0x8f6d48), -half + T, half - T, B + 1.6f, B + 1.63f, back + T, back + .45f);
	for (int i = 0; i < 6; i++) { float x = -half + .6f + i * .95f, r = .13f + (i % 3) * .035f; k.silinder("alumunium", W(0xaeb2b4), V3(x, B + .86f, back + .48f), V3(x, B + 1.1f, back + .48f), r, r * 1.05f, 22); k.silinder("alumunium", W(0xbfc3c5), V3(x, B + 1.1f, back + .48f), V3(x, B + 1.13f, back + .48f), r * 1.08f, r * .5f, 22); for (int j = 0; j < 5; j++) k.silinder("cat", W(j & 1 ? 0xf1efe8 : 0xcfe0d4), V3(x, B + 1.63f + j * .022f, back + .32f), V3(x, B + 1.65f + j * .022f, back + .32f), .075f, .11f, 18); }
	k.model("small_lpg_tank", V3(half - .5f, B, back + 1.05f), 0); d.asap.push_back(k.dunia(V3(.4f, B + 1.2f, back + .5f)));
	d.tambah(k, "jual", V3(.3f, B, -5.35f), 0, "warteg"); d.titik["bu_danis"] = k.dunia(V3(.3f, B, -5.35f));
	d.tambah(k, "beli", V3(-1.1f, B, -3.95f), PI - .5f, "warteg");
	k.bohlam(V3(tx - .3f, top - .35f, -2.2f), PUTIH_HANGAT, .065f); k.pipa("karet", W(0x111111), { V3(tx - .3f, top, -2.2f), V3(tx - .3f, top - .22f, -2.2f) }, .006f, 4, 1); k.lampu(V3(tx - .3f, top - .5f, -2.2f), PUTIH_HANGAT, 2.4f, 6.5f, true);
	k.bohlam(V3(-.6f, top - .35f, -5.6f), PUTIH_HANGAT, .06f); k.lampu(V3(-.6f, top - .5f, -5.4f), PUTIH_HANGAT, 1.8f, 5); k.bohlam(V3(tp, B + 2.3f, .7f), HANGAT, .055f); k.lampu(V3(tp, B + 2.15f, .75f), HANGAT, 1.8f, 5.5f, false);
	k.tulis("NASI + LAUK 12.000\nTELUR BALADO 4.000\nTEMPE OREK 3.000\nSAYUR ASEM 3.000\nES TEH 3.000", V3(-1.6f, B + 2.1f, back + T + .03f), 1.6f, .7f, W(0x7c1d16), "tangan"); k.model("wall_clock", V3(1.9f, B + 2.3f, back + T + .02f), 0);
	d.titik["jam"] = k.dunia(V3(1.9f, B + 2.3f, back + T));
	k.model("potted_plant_02", V3(-half - .02f, B, 1.0f), 0); k.model("plastic_bottle_gallon", V3(half - .35f, B, .35f), 1); k.model("plastic_bottle_gallon", V3(half - .7f, B, .33f), 2); k.model("plastic_broom", V3(half + .1f, B, -.4f), .2f);
	k.jadi();
}

void bangun_tanjakan(Kit &k, Dunia &d) {
	const float dasar = tinggi(52, 9); k.di = letak(V3(52, dasar, -4.6f));
	const float half = 6.0f, back = -8.4f, base = .5f, hall = -3, top = base + 3, ramp = 2.6f, rl = 1.15f, gate = .95f;
	const Color KUNING = W(0xdca62a, .35f), MERAH = W(0x9c241c, .35f), HITAM = W(0x1d1d1d), BAJA = W(0x9da2a5), MEJA = W(0x3c8a58);
	k.kotak("beton_lumut", W(0xaaa59a), -half, half, -1.5f, base - .01f, back, 0); k.kotak("ubin", W(0xcfc8b6), -half + .1f, half - .1f, base - .012f, base + .002f, back, hall, 0); k.lantai(-half, half, back, 0, base, base); k.lantai(-ramp, ramp, 0, rl, base, 0);
	k.segi4("beton", W(0x97938a, .4f), V3(-ramp, 0, rl), V3(ramp, 0, rl), V3(ramp, base, 0), V3(-ramp, base, 0)); for (int i = 1; i < 7; i++) k.kotak("beton", W(0x7d7a73), -ramp, ramp, base * (1 - i / 7.f) + .002f, base * (1 - i / 7.f) + .02f, rl * i / 7 - .02f, rl * i / 7 + .02f);
	auto dinding = [&](float x0, float x1, float z0, float z1, float y1) { k.kotak("plester", MERAH, x0, x1, base, base + 1.1f, z0, z1); k.kotak("plester", KUNING, x0, x1, base + 1.1f, y1, z0, z1); k.padat(x0, x1, 0, y1, z0, z1); };
	dinding(-half, half, back, back + .16f, top);
	for (int s : { -1, 1 }) {
		float x = s < 0 ? -half : half - .16f; dinding(x, x + .16f, back, hall, top); float a = s < 0 ? -half : gate, b = s < 0 ? -gate : half;
		k.kotak("plester", MERAH, a, b, base, base + .95f, hall - .16f, hall); k.kotak("cat", KUNING, a, b, base + .95f, base + 1.02f, hall - .2f, hall + .04f); k.kotak("plester", KUNING, a, b, top - .5f, top, hall - .16f, hall); k.padat(a, b, 0, top, hall - .16f, hall);
		for (int i = 0; i <= 30; i++) { float q = a + (b - a) * i / 30; k.kotak("besi", i & 1 ? KUNING : MERAH, q - .013f, q + .013f, base + 1.02f, top - .5f, hall - .1f, hall - .075f, .004f); } for (float h : { 1.4f, 1.95f }) k.kotak("besi", MERAH, a, b, base + h, base + h + .035f, hall - .11f, hall - .065f, .004f); k.kotak("cat", KUNING, s * gate - .08f, s * gate + .08f, base, top, hall - .18f, hall + .02f);
	}
	k.kotak("cat", W(0xd9d2c0), -half, half, top, top + .06f, back, hall);
	// Tiang dan pagar belang kuning hitam.
	auto belang = [&](float x, float z, float h, float r, float b0) { for (int i = 0; i < h / .25f; i++) k.kotak("cat", dengan(i & 1 ? HITAM : W(0xdca62a), .3f), x - r, x + r, b0 + i * .25f, b0 + std::min(h, (i + 1) * .25f), z - r, z + r, .006f); };
	for (float x : { -half + .1f, -ramp - .1f, ramp + .1f, half - .1f }) { belang(x, -.12f, 2.35f, .08f, base); k.padat(x - .1f, x + .1f, 0, 3, -.22f, 0, false); }
	auto pagar = [&](V3 a, V3 b) { int n = int((b - a).length() / .5f + .5f); for (int i = 0; i <= n; i++) { V3 p = a.lerp(b, float(i) / n); k.silinder("besi", i & 1 ? HITAM : W(0xdca62a), p, p + V3(0, .85f, 0), .025f, .025f, 8); if (i) { V3 q = a.lerp(b, float(i - 1) / n); for (float h : { .45f, .85f }) k.silinder("besi", i & 1 ? W(0xdca62a) : HITAM, q + V3(0, h, 0), p + V3(0, h, 0), .022f, .022f, 8); } } };
	for (int s : { -1, 1 }) { pagar(V3(s * (ramp + .15f), base, -.06f), V3(s * half, base, -.06f)); k.padat(s * (ramp + .1f), s * half, 0, 1.4f, -.12f, 0, false); pagar(V3(s * (half - .05f), base, hall), V3(s * (half - .05f), base, -.06f)); k.padat(s * (half - .1f), s * half, 0, 1.4f, hall, 0, false); pagar(V3(s * (ramp + .08f), base, 0), V3(s * (ramp + .08f), 0, rl)); k.padat(s * (ramp + .03f), s * (ramp + .13f), 0, 1.4f, 0, rl, false); }
	k.lembar("seng", W(0xb5b1a8, .6f), -half - .3f, half + .3f, hall - .3f, base + 3.3f, .9f, base + 2.45f); k.lembar("seng_karat", W(0xffffff), -half - .3f, half + .3f, back - .4f, base + 3.15f, hall + .1f, base + 3.95f); k.kotak("plester", KUNING, -half, half, top, base + 3.9f, hall - .16f, hall);
	// Spanduk menu.
	k.kotak("cat", dengan(MERAH, .2f), -half + .2f, half - .2f, base + 2.32f, base + 3.05f, .86f, .9f); k.tulis("TANJAKAN", V3(-3.7f, base + 2.69f, .91f), 3.6f, .5f, W(0xffd86a), "tebal"); k.tulis("Ayam Geprek  .  Nasi Goreng  .  Soto  .  Es Teh", V3(2.0f, base + 2.69f, .91f), 6.6f, .4f, W(0xf4eedd), "papan");
	k.sorot(V3(-3, base + 3.7f, 2.6f), V3(-3, base + 2.6f, .8f), PUTIH_HANGAT, 3, 4, 70, false); k.sorot(V3(3, base + 3.7f, 2.6f), V3(3, base + 2.6f, .8f), PUTIH_HANGAT, 3, 4, 70, false);
	for (float x : { -3.7f, 3.3f }) {
		float z = -5.6f; k.kotak("kayu", MEJA, x - 1.35f, x + 1.35f, base + .72f, base + .76f, z - .36f, z + .36f); for (float u : { -1.2f, 1.2f }) for (float v : { -.28f, .28f }) k.kotak("besi", BAJA, x + u - .02f, x + u + .02f, base, base + .72f, z + v - .02f, z + v + .02f);
		bumbu_meja(k, x - .3f, base + .76f, z); bumbu_meja(k, x + .8f, base + .76f, z); k.padat(x - 1.35f, x + 1.35f, 0, 1.3f, z - .4f, z + .4f, false); for (float u : { -.8f, 0.f, .7f }) piring_nasi(k, x + u, base + .76f, z + .2f, u > -.5f);
		for (int s : { -1, 1 }) for (float u : { -.85f, 0.f, .85f }) { k.model("plastic_monobloc_chair_01", V3(x + u, base, z + s * .72f), s < 0 ? 0 : PI); d.tambah(k, "meja", V3(x + u, base, z + s * .72f), s < 0 ? 0 : PI, "tanjakan"); }
		k.bohlam(V3(x, top - .3f, z), PUTIH_HANGAT, .065f); k.lampu(V3(x, top - .5f, z), PUTIH_HANGAT, 2.6f, 7, x < 0);
	}
	k.kotak("kayu", MERAH, 4.1f, half - .2f, base, base + 1, back + .9f, back + 1.45f); k.kotak("kayu", W(0xe6dfcc), 4.05f, half - .2f, base + 1, base + 1.05f, back + .85f, back + 1.5f); k.model("CashRegister_01", V3(4.8f, base + 1.05f, back + 1.2f), 0); k.padat(4.05f, half, 0, 1.6f, back + .85f, back + 1.5f, false);
	{ Di z(k, V3(0, base - .1f, 0)); etalase_lauk(k, -1.8f, 1.8f, back + 1.6f); } d.tambah(k, "jual", V3(.2f, base, back + .85f), 0, "tanjakan");
	k.tulis("PESAN DULU, BARU NONGKRONG", V3(0, base + 2.2f, back + .18f), 3.2f, .24f, W(0x7c1d16), "tangan"); k.bohlam(V3(0, base + 2.6f, -1.2f), HANGAT, .06f); k.lampu(V3(0, base + 2.45f, -1.1f), HANGAT, 2.4f, 7, true); d.titik["tanjakan"] = k.dunia(V3(0, base, -1.4f)); d.asap.push_back(k.dunia(V3(-1, base + 1.4f, back + .7f)));
	// Pagar ujung jalan: dari sini seluruh gang dan TULT terlihat.
	k.di = letak(V3(61.8f, dasar, 0)); k.kotak("bata", W(0xffffff, .8f), 0, .3f, -.5f, 2.4f, -4.6f, 4.6f); k.model("pachira_aquatica_01", V3(-.8f, 0, 2.8f), 1, 1.0f); k.model("modular_street_seating", V3(-1.0f, 0, -1.5f), -PI / 2);
	k.di = letak(V3(52, dasar, -4.6f)); for (float x : { -5.2f, -4.4f, 3.6f, 4.5f }) d.tambah(k, "motor", V3(x, base, -1.4f), 0);
	k.jadi();
}
