#include "pelaku.h"
#include "gang.h"

Pelaku::Pelaku(Node3D *n, const std::string &id, const std::string &nm, float skala) : nama(nm) { o = new Orang(n, id, skala); if (o->wanita()) diam = "f_idle_breathe_01"; o->gerak(diam, 1, 0, .3f); o->tampil(false); }
Pelaku::~Pelaku() { delete o; }
void Pelaku::taruh(V3 p, float h, const std::string &k, bool y) { rute.clear(); tiba = nullptr; pos = p; hadap = mau_hadap = h; if (!k.empty()) o->gerak(k, 1, 0, .37f); lihat_titik = false; ada = y; o->tampil(y); o->akar->set_transform(baring ? letak(p, h) * Transform3D(Basis(V3(1, 0, 0), -PI / 2), V3()) : letak(p, h)); o->maju(.01f); }
void Pelaku::jalan(std::vector<V3> r, float l, std::function<void()> f) { rute = r; i = 0; laju = l; tiba = f; std::string g = o->wanita() ? "f_" : "m_"; if (l > 2.4f) o->gerak("m_run_neutral", l / 3.6f, .3f); else o->gerak(l < .9f ? g + "walk_slow_01" : g + "walk_neutral", l < .9f ? l / .8f : l / 1.35f, .35f); }
void Pelaku::maju(float dt, V3 mata) {
	if (!ada) return; float jauh = (mata - pos).length();
	if (!rute.empty()) { V3 d = rute[i] - pos; d.y = 0; float j = d.length(); if (j < .18f) { if (++i >= rute.size()) { rute.clear(); mau_hadap = hadap; o->gerak(diam, 1, .35f, .2f); auto f = tiba; tiba = nullptr; if (f) f(); if (!ada) return; } } else { hadap = mau_hadap = sudut_dekat(hadap, std::atan2(d.x, d.z), 7, dt); pos += d / j * std::min(j, laju * dt); } if (ikut_tanah && pos.x < 200) pos.y = pijak(pos.x, pos.z); }
	else hadap = sudut_dekat(hadap, mau_hadap, 4, dt);
	V3 t = lihat_titik ? lihat : mata; float s = std::abs(std::remainder(std::atan2(t.x - pos.x, t.z - pos.z) - hadap, 2 * PI)); o->toleh(t, tatap > 0 && jauh < 9 && s < 1.6f && !berjalan() ? tatap : 0);
	o->akar->set_transform(baring ? letak(pos, hadap) * Transform3D(Basis(V3(1, 0, 0), -PI / 2), V3()) : letak(pos, hadap)); o->maju(dt);
}
