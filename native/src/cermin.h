#pragma once
#include "umum.h"
#include <godot_cpp/classes/camera3d.hpp>
#include <godot_cpp/classes/environment.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/sub_viewport.hpp>

/** Yang hanya tampak di pantulan. Kamera pemain tidak menggambar lapis ini. */
constexpr uint32_t LAPIS_PANTUL = 1u << 5;

/** Cermin datar sungguhan: dunia digambar lagi dari mata yang dibalik. Muka cermin menghadap +z lokal. */
class Cermin {
public:
	Cermin(Node3D *induk, Transform3D letak, V2 ukuran, int lebar_piksel, const Ref<Environment> &env);
	~Cermin();
	/** `mata` kamera pemain. Tidak digambar bila jauh, di belakang, atau `nyala` salah. */
	void maju(const Transform3D &mata, bool nyala, float jauh = 9);
	void letakkan(Transform3D t) { simpul->set_transform(t); }
	void kotor(float buram, float gelap); bool terlihat = false;
	Node3D *simpul; MeshInstance3D *kaca; SubViewport *v; Camera3D *kamera; V2 ukuran; Ref<ShaderMaterial> bahan_; Ref<Environment> asal, punya; float lebar = 1; // > 1: kaca cembung, melihat lebih luas
	/** 0 kotak, 1 lonjong, 2 kaca spion. */
	void bentuk(int b, float cembung = 0) { bahan_->set_shader_parameter("bentuk", b); bahan_->set_shader_parameter("cembung", cembung); }
};
