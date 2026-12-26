// Oren, kucing gang. Setelah mau makan dari tangan, ia menggeram kalau ada yang datang.
#include "bab1_kucing.h"
#include "cerita.h"
#include "kit.h"

void suapi_kucing(Cerita &c) {
	struct O { float dekat = 0, kaget = 0, w = 0, elus = 0, bunyi = 0, sx = 0, laju = 0; int fase = 0, usap = 0; float arah = 1; V3 dr, m; Node3D *tempe = nullptr; }; auto u = std::make_shared<O>(); Kucing &k = c.k.kucing;
	u->dr = k.pos - c.p.pos(); u->dr.y = 0; u->dr = u->dr.length() > .1f ? u->dr.normalized() : V3(0, 0, -1); V3 kaki = c.p.pos(); u->m = kaki + u->dr * .10f + V3(0, .70f, 0); c.p.fokus(u->m, k.pos + V3(0, .2f, 0), 60, 2.4f, .05f);
	Node3D *n = memnew(Node3D); { Kit t(n); t.balok("kertas", W(0x8a5a26), V3(0, .008f, 0), V3(.052f, .014f, .034f), .1f, .004f); for (int i = 0; i < 9; i++) { float x = -.02f + (i % 3) * .02f, z = -.011f + (i / 3) * .011f; t.bola("kertas", W(i & 1 ? 0xc9a366 : 0xb98a48), V3(x, .0145f, z), V3(.0062f, .0026f, .0045f), 6); } t.jadi(); } u->tempe = n; c.p.tangan->pegang(KANAN, n, Transform3D(Basis(), V3(0, .004f, 0)));
	Tugas q; q.id = "suapi"; q.petunjuk = "Tahan klik kiri      ulurkan tempenya. Jangan bergerak tiba-tiba";
	q.maju = [&c, u, kaki](Tugas &t, float dt) {
		Kucing &k = c.k.kucing; Tangan &tg = *c.p.tangan; V3 kep = k.pos + V3(std::sin(k.hadap), 0, std::cos(k.hadap)) * .20f + V3(0, .285f, 0); Basis kam = c.p.kamera->get_global_transform().basis; float g = V2(t.geser.x, t.geser.y).length() / std::max(dt, .001f); u->laju = dekati(u->laju, g, 8, dt);
		V3 r = k.pos - kaki; r.y = 0; V3 dr = r.length() > .1f ? r.normalized() : u->dr; u->dr = dekati(u->dr.x, dr.x, 3, dt) * V3(1, 0, 0) + dekati(u->dr.z, dr.z, 3, dt) * V3(0, 0, 1); u->dr.normalize(); c.p.fokus(u->m, k.pos.lerp(kep, .7f) - V3(0, .03f, 0), u->fase == 2 ? 50 : campur(42, 56, u->dekat), 2.6f, .05f); k.manja = std::max(k.manja, .1f); k.lama_diam = 0;
		Sikap a; a.g = "telapak"; V3 sm = V3(u->dr.z, 0, -u->dr.x);
		if (u->fase == 0) {
			// Mendekat selangkah-selangkah. Kaget kalau tangan bergerak cepat atau ditarik.
			bool ul = t.tekan && t.t > .6f; if (u->kaget > 0) { u->kaget -= dt; k.desis = .1f; } else if (ul && u->laju > .55f && u->dekat > .05f) { u->kaget = 1.1f; u->dekat = std::max(0.f, u->dekat - .35f); c.s.di("kucing_desis", k.pos, .8f, 9); c.a.celetuk("Pelan, pelan."); } else if (ul) { float henti = std::sin(t.t * 1.9f) > -.35f ? 1.f : .1f; u->dekat = jepit(u->dekat + dt * .20f * henti); } else u->dekat = std::max(0.f, u->dekat - dt * .12f);
			k.undang = campur(1.9f, .66f, u->dekat); float f = halus(.4f, 1.3f, t.t) * (ul ? 1.f : .55f); float dk = halus(.45f, 1, u->dekat); V3 tp = kaki + u->dr * campur(.30f, campur(.50f, .47f, dk), f) + V3(0, campur(.40f, campur(.44f, .17f, dk), f), 0); a.jari = kam.xform_inv((u->dr * .92f - V3(0, .28f, 0)).normalized()); a.telapak = kam.xform_inv((V3(0, 1, 0) + u->dr * .25f).normalized()); tg.titik_ke(KANAN, tg.ke_kamera(tp), a, 7);
			if ((u->bunyi -= dt) < 0) { u->bunyi = c.nasib.r(2.6f, 4.2f); c.s.di("meong", k.pos, .5f, 7, c.nasib.r(1.05f, 1.25f)); k.ngeong = .76f; } if (u->dekat >= .999f && r.length() < .95f) { u->fase = 1; u->w = 0; k.makan = 4.6f; t.petunjuk = "Diam"; u->bunyi = .5f; }
		} else if (u->fase == 1) {
			u->w += dt; V3 tp = kaki + u->dr * .47f + V3(0, .17f + std::sin(u->w * 11) * .002f, 0); a.jari = kam.xform_inv((u->dr * .92f - V3(0, .28f, 0)).normalized()); a.telapak = kam.xform_inv((V3(0, 1, 0) + u->dr * .25f).normalized()); tg.titik_ke(KANAN, tg.ke_kamera(tp), a, 9); float s = 1 - halus(.8f, 4.0f, u->w) * .93f; if (u->tempe) u->tempe->set_scale(V3(s, s, s)); if ((u->bunyi -= dt) < 0) { u->bunyi = .62f; c.s.di("makan_kunyah", k.pos, .35f, 4, 1.35f); }
			if (u->w > 4.4f) { u->fase = 2; u->w = 0; tg.pegang(KANAN, nullptr); u->tempe = nullptr; t.petunjuk = "Geser tetikus kiri dan kanan pelan-pelan      elus kepalanya"; }
		} else {
			// Mengelus dari dahi ke tengkuk mengikuti tetikus.
			u->w += dt; u->sx = jepit(u->sx + t.geser.x * 1.1f, -1, 1); if (u->sx * u->arah > .55f) { u->arah = -u->arah; if (++u->usap == 1) c.s.di("kucing_dengkur", k.pos, .7f, 5); } k.manja = 2; k.elus = u->sx; V3 maju_(std::sin(k.hadap), 0, std::cos(k.hadap)); V3 tp = kep + V3(0, .050f + .008f * std::cos(u->sx * 1.6f), 0) - maju_ * (.035f + u->sx * .045f) + sm * .004f; tp = tp.lerp(tp + V3(0, .12f, 0) - u->dr * .1f, 1 - halus(0, .8f, u->w)); a.g = "terbuka"; a.jari = kam.xform_inv((u->dr * .95f - V3(0, .34f, 0)).normalized()); a.telapak = kam.xform_inv((V3(0, -1, 0) + u->dr * .1f).normalized()); tg.titik_ke(KANAN, tg.ke_kamera(tp), a, 9); t.n = std::min(.99f, u->usap / 6.f); if (u->usap >= 6 && u->w > 3) t.n = 1;
		}
	};
	q.bot = [u](Tugas &t, float dt) { if (u->fase == 2) t.geser = V2(std::sin(t.t * 3.2f) * dt * 3.4f, 0); else t.tekan = true; };
	auto beres = [&c]() { Kucing &k = c.k.kucing; k.undang = 0; k.elus = 0; c.p.tangan->pegang(KANAN, nullptr); c.p.tangan->lepas(KANAN); };
	q.batal = beres; q.selesai = [&c, beres]() { beres(); c.tandai("kucing_makan"); c.sudah.erase("tempe"); c.k.kucing.manja = 12; V3 m = c.k.kucing.pos + V3(0, .25f, 0); c.kata({ { "Aku", "Dia makan dari tanganku. Matanya nggak lepas dari mukaku.", nullptr }, { "Aku", "Baru kali ini dia mau.", [&c]() { c.a.kabar("Oren", "Ia akan menggeram kalau ada yang datang."); c.s.putar("berhasil", .3f); } } }, &m); };
	c.beri_tugas(std::move(q));
}
