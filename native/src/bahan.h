#pragma once
#include "umum.h"
#include <godot_cpp/classes/font.hpp>
#include <godot_cpp/classes/texture2d.hpp>

/** Bahan bersama menurut nama; lihat daftar di bahan.cpp. */
Ref<Material> bahan(const std::string &nama);
Ref<Texture2D> tekstur(const String &jalur);
Ref<Font> huruf(const std::string &gaya);
void lepas_bahan();
