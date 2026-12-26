#pragma once
#include <godot_cpp/classes/engine.hpp>
#include <godot_cpp/classes/geometry_instance3d.hpp>
#include <godot_cpp/classes/input.hpp>
#include <godot_cpp/classes/material.hpp>
#include <godot_cpp/classes/mesh_instance3d.hpp>
#include <godot_cpp/classes/node3d.hpp>
#include <godot_cpp/classes/packed_scene.hpp>
#include <godot_cpp/classes/resource_loader.hpp>
#include <godot_cpp/variant/utility_functions.hpp>
#include <algorithm>
#include <cmath>
#include <functional>
#include <map>
#include <set>
#include <string>
#include <vector>

using namespace godot;
using V2 = Vector2;
using V3 = Vector3;
using Titik = std::vector<V3>;
constexpr float PI = 3.14159265f;

/** Teks UTF-8 dari kode sumber. */
inline String U(const char *s) { return String::utf8(s); }
inline String U(const std::string &s) { return String::utf8(s.c_str()); }

/** Warna dari heks sRGB; `a` berarti kadar kotor pada permukaan, atau terang pada lampu. */
inline Color W(uint32_t hex, float a = 0) {
	Color c = Color(((hex >> 16) & 255) / 255.f, ((hex >> 8) & 255) / 255.f, (hex & 255) / 255.f).srgb_to_linear();
	c.a = a;
	return c;
}
inline Color kali(Color c, float k) { return Color(c.r * k, c.g * k, c.b * k, c.a); }
inline Color dengan(Color c, float a) { c.a = a; return c; }

/** Bilangan acak berbenih, supaya dunia selalu sama. */
struct Acak {
	uint32_t s;
	explicit Acak(uint32_t benih = 1) : s(benih * 2654435761u + 1013904223u) {}
	uint32_t bulat() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
	float f() { return (bulat() >> 8) / 16777216.f; }
	float r(float a, float b) { return a + (b - a) * f(); }
	int i(int n) { return int(bulat() % uint32_t(n)); }
	template <class T> const T &pilih(const std::vector<T> &v) { return v[i(int(v.size()))]; }
};

inline float jepit(float x, float a = 0, float b = 1) { return x < a ? a : x > b ? b : x; }
inline float halus(float a, float b, float x) { x = jepit((x - a) / (b - a)); return x * x * (3 - 2 * x); }
inline float campur(float a, float b, float t) { return a + (b - a) * t; }
/** Mendekati sasaran dengan laju yang tidak bergantung pada fps. */
inline float dekati(float a, float b, float laju, float dt) { return b + (a - b) * std::exp(-laju * dt); }
inline float sudut_dekat(float a, float b, float laju, float dt) {
	float d = std::remainder(b - a, 2 * PI);
	return a + d * (1 - std::exp(-laju * dt));
}
inline Transform3D letak(V3 p, float putar = 0, float skala = 1) { return Transform3D(Basis(V3(0, 1, 0), putar).scaled(V3(skala, skala, skala)), p); }
