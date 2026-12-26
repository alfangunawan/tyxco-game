#pragma once
#include "ruang.h"
#include <godot_cpp/classes/world3d.hpp>

class Bab3;
/** Satu tempat di bab 3: kamarnya, orangnya, dan ketakutannya sendiri. */
struct Tempat3 {
	Bab3 &b; Cerita &c; std::unique_ptr<Ruang> r; int fase = 0, no; float t = 0, tf = 0; std::string id, nama; V3 muka /* letak pintunya di gang */; std::vector<Sosok *> sosok;
	Tempat3(Bab3 &bb, int n, const std::string &i, const std::string &nm); virtual ~Tempat3() { for (Sosok *s : sosok) delete s; }
	virtual void masuk() = 0; virtual void maju(float dt) = 0; virtual std::string tujuan() = 0; virtual Bab::Saran saran() = 0; virtual void suara(float dt) = 0; virtual void langkah(float) {} virtual void lempar() {} virtual void adegan(const std::string &) {}
	void ke(int f); V3 di(V3 p) const { return r->di(p); } Pelaku &P(const std::string &n) { return c.P(n); } bool ya(const std::string &s) { return c.ya(s); } void tandai(const std::string &s) { c.tandai(s); }
	void ucap(const std::string &siapa, const std::string &teks); void selesai(bool temani); void taruh(const std::string &n, V3 p, float h, const std::string &klip); V3 lk() { return r->lokal(c.p.pos()); }
	Bab::Saran S(V3 ke, const std::string &titik = "") { Bab::Saran s; s.ke = di(ke); s.titik = titik; return s; } Bab::Saran diam() { Bab::Saran s; s.diam = true; s.ke = c.p.pos(); return s; }
};
class Bab3 : public Bab {
public:
	enum { LUAR = 30, ARIO, FADHLAN, ALIFIO, DANIS, WARUNG };
	explicit Bab3(Cerita &c); ~Bab3();
	void mulai(int tahap) override; void bersih() override; void maju(float dt) override; std::string tujuan() override; void suara(float dt, bool main) override; void adegan(const std::string &n) override; void langkah(float keras) override; Saran saran() override; void lempar() override;
	void masuk(int tempat); void pulang(); void jatuh(V3 arah, std::function<void()> bangun); void warung(); int sudah_uji() const; int sudah_selesai() const;
	void ucap(const std::string &siapa, const std::string &teks); Tempat3 *kini() { return c.tahap >= ARIO && c.tahap <= DANIS ? tempat[c.tahap - ARIO].get() : nullptr; }
	std::unique_ptr<Tempat3> tempat[4]; Sosok *dia; bool pilih_ganti = false; Ref<Environment> env() { return c.akar->get_world_3d()->get_environment(); }
private:
	void kursi_gang(); void tunjuk(); void ditunjuk(int k); void sesudah_tunjuk(); void ke_pintu(int n); float t = 0; int n_ucap = 0; Node3D *kursi[4] = {}, *meja_ = nullptr; std::vector<Sosok *> murid; float lihat_murid = 0; int jalan_bot = 0; std::vector<V3> rute_bot; int fase_w = 0; OmniLight3D *lilin_ = nullptr; float kunci_t = 0;
};
std::unique_ptr<Tempat3> buat_ario(Bab3 &b); std::unique_ptr<Tempat3> buat_fadhlan(Bab3 &b); std::unique_ptr<Tempat3> buat_alifio(Bab3 &b); std::unique_ptr<Tempat3> buat_danis(Bab3 &b);
