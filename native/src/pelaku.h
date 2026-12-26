#pragma once
#include "orang.h"
#include <functional>

/** Tokoh cerita yang bisa ditaruh, berjalan menyusuri titik, duduk, dan menatap pemain. */
class Pelaku {
public:
	Pelaku(Node3D *induk, const std::string &id, const std::string &nama, float skala = 1);
	~Pelaku();
	void taruh(V3 p, float hadap, const std::string &klip = "", bool tampil = true);
	/** Berjalan melewati `r`, lalu `tiba`. Laju di atas 2.4 berlari. */
	void jalan(std::vector<V3> r, float laju, std::function<void()> tiba = nullptr);
	void menghadap(V3 q) { V3 d = q - pos; hadap = mau_hadap = std::atan2(d.x, d.z); } void balik(V3 q) { V3 d = q - pos; mau_hadap = std::atan2(d.x, d.z); }
	void klip(const std::string &k, float laju = 1, float lebur = .4f) { if (o->klip != k) o->gerak(k, laju, lebur); }
	void maju(float dt, V3 mata); void tampil(bool y) { ada = y; o->tampil(y); if (!y) rute.clear(); }
	V3 muka() const { return o->tulang("Head") + V3(0, .06f, 0); } bool berjalan() const { return !rute.empty(); }
	Orang *o; V3 pos; float hadap = 0, mau_hadap = 0, tatap = .85f; std::string nama, diam = "m_idle_breathe_01"; bool ada = false, ikut_tanah = true, baring = false /* telentang, kepala ke belakang arah hadapnya */; V3 lihat; bool lihat_titik = false;
private:
	std::vector<V3> rute; size_t i = 0; float laju = 1; std::function<void()> tiba;
};
