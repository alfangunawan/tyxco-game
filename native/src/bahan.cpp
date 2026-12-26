#include "bahan.h"
#include <godot_cpp/classes/image.hpp>
#include <godot_cpp/classes/shader.hpp>
#include <godot_cpp/classes/shader_material.hpp>
#include <godot_cpp/classes/standard_material3d.hpp>
#include <godot_cpp/classes/system_font.hpp>

namespace {
std::map<std::string, Ref<Material>> simpan;
std::map<std::string, Ref<Font>> font;

struct Rupa { const char *tex; float skala; float cat; float basah; float kuat; float kasar; float logam; };
const std::map<std::string, Rupa> RUPA = {
	{ "plester", { "painted_plaster_wall", .45f, 1, .35f, .9f, 1, 0 } },
	{ "plester_tua", { "damaged_plaster", .4f, .75f, .4f, 1.1f, 1, 0 } },
	{ "plester_biru", { "blue_plaster_weathered", .4f, .35f, .4f, 1, 1, 0 } },
	{ "plester_kuning", { "yellow_plaster_02", .4f, .5f, .4f, 1, 1, 0 } },
	{ "plester_lumut", { "worn_mossy_plasterwall", .4f, .45f, .6f, 1.1f, 1, 0 } },
	{ "semen", { "plastered_wall_04", .4f, .5f, .45f, 1, 1, 0 } },
	{ "beton", { "concrete_wall_006", .4f, .6f, .5f, 1, 1, 0 } },
	{ "beton_lumut", { "concrete_moss", .4f, .3f, .7f, 1.1f, 1, 0 } },
	{ "lantai_semen", { "concrete_floor_worn_001", .4f, .4f, .75f, 1, .9f, 0 } },
	{ "bata", { "red_brick_03", .55f, .15f, .4f, 1.3f, 1, 0 } },
	{ "genteng", { "clay_roof_tiles_02", .55f, .2f, .75f, 1.3f, .9f, 0 } },
	{ "seng", { "corrugated_iron_02", .5f, .5f, .8f, 1.2f, .8f, .4f } },
	{ "seng_karat", { "rusty_corrugated_iron", .5f, .2f, .7f, 1.2f, .9f, .2f } },
	{ "aspal", { "asphalt_04", .4f, .5f, .5f, 1.1f, .85f, 0 } },
	{ "paving", { "interlocking_concrete_pavers", .5f, .5f, .5f, 1.1f, .85f, 0 } },
	{ "becek", { "asphalt_04", .4f, .3f, .2f, .35f, .12f, 0 } },
	{ "ubin", { "floor_tiles_06", .6f, .5f, .1f, .8f, .55f, 0 } },
	{ "ubin_kotor", { "dirty_tiles", .6f, .4f, .2f, .9f, .7f, 0 } },
	{ "keramik", { "square_tiled_wall", .8f, .7f, .1f, .8f, .5f, 0 } },
	{ "papan", { "weathered_planks", .7f, .5f, .5f, 1.1f, 1, 0 } },
	{ "kayu", { "wood_table_worn", .8f, .45f, .2f, .8f, .85f, 0 } },
	{ "rolling", { "painted_metal_shutter", .5f, .8f, .4f, 1.2f, .8f, .3f } },
	{ "besi", { "green_metal_rust", .8f, .8f, .4f, .8f, .7f, .5f } },
	{ "karat", { "rusty_metal_02", .8f, .3f, .4f, .9f, .9f, .4f } },
	{ "kain", { "cotton_jersey", 1.6f, 1, .2f, .9f, 1, 0 } },
	{ "batang", { "bark_brown_02", .6f, .1f, .5f, 1.4f, 1, 0 } },
};

Vector3 rata_rata(const Ref<Texture2D> &t) {
	Ref<Image> g = t->get_image();
	if (g.is_null()) return V3(.5f, .5f, .5f);
	if (g->is_compressed()) g->decompress();
	g->resize(4, 4, Image::INTERPOLATE_TRILINEAR);
	V3 s;
	for (int i = 0; i < 16; i++) { Color c = g->get_pixel(i % 4, i / 4).srgb_to_linear(); s += V3(c.r, c.g, c.b); }
	s /= 16;
	return V3(std::max(s.x, .02f), std::max(s.y, .02f), std::max(s.z, .02f));
}

Ref<Material> buat(const std::string &nama) {
	auto *muat = ResourceLoader::get_singleton();
	const Rupa *rupa = nullptr; if (auto it = RUPA.find(nama); it != RUPA.end()) rupa = &it->second;
	else if (muat->exists(String("res://aset/tekstur/") + nama.c_str() + "_diff.jpg")) { static std::map<std::string, Rupa> lain; auto q = lain.emplace(nama, RUPA.at("semen")).first; q->second.tex = q->first.c_str(); rupa = &q->second; } // nama berkas tekstur langsung juga boleh
	if (rupa) {
		const Rupa &r = *rupa;
		Ref<ShaderMaterial> m; m.instantiate();
		m->set_shader(muat->load("res://shader/permukaan.gdshader"));
		String dasar = String("res://aset/tekstur/") + r.tex;
		Ref<Texture2D> w = tekstur(dasar + "_diff.jpg");
		m->set_shader_parameter("warna", w);
		m->set_shader_parameter("normalnya", tekstur(dasar + "_nor.jpg"));
		m->set_shader_parameter("arm", tekstur(dasar + "_arm.jpg"));
		m->set_shader_parameter("derau", tekstur("res://aset/tekstur/derau.png"));
		m->set_shader_parameter("skala", r.skala);
		m->set_shader_parameter("cat", r.cat);
		m->set_shader_parameter("rata", rata_rata(w));
		m->set_shader_parameter("basah", r.basah);
		m->set_shader_parameter("kuat", r.kuat);
		m->set_shader_parameter("kasar", r.kasar);
		m->set_shader_parameter("logam", r.logam);
		return m;
	}
	if (nama == "tanah" || nama == "jendela" || nama == "lampu" || nama == "gedung") {
		Ref<ShaderMaterial> m; m.instantiate();
		m->set_shader(muat->load(String("res://shader/") + nama.c_str() + ".gdshader"));
		m->set_shader_parameter("derau", tekstur("res://aset/tekstur/derau.png"));
		if (nama == "tanah") {
			const char *isi[][2] = { { "aspal", "asphalt_04" }, { "paving", "interlocking_concrete_pavers" }, { "becek", "brown_mud_leaves_01" } };
			for (auto &p : isi) {
				String d = String("res://aset/tekstur/") + p[1];
				m->set_shader_parameter(String(p[0]) + "_w", tekstur(d + "_diff.jpg"));
				m->set_shader_parameter(String(p[0]) + "_n", tekstur(d + "_nor.jpg"));
				if (String(p[0]) != "becek") m->set_shader_parameter(String(p[0]) + "_a", tekstur(d + "_arm.jpg"));
			}
		}
		return m;
	}
	// Bahan polos berwarna cat vertex.
	Ref<StandardMaterial3D> m; m.instantiate();
	m->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, true);
	auto sifat = [&](float kasar, float logam) { m->set_roughness(kasar); m->set_metallic(logam); };
	if (nama == "plastik") sifat(.38f, 0);
	else if (nama == "cat") sifat(.55f, 0);
	else if (nama == "karet") sifat(.85f, 0);
	else if (nama == "krom") sifat(.22f, 1);
	else if (nama == "alumunium") sifat(.42f, .85f);
	else if (nama == "makanan") sifat(.42f, 0);
	else if (nama == "kertas") sifat(.9f, 0);
	else if (nama == "bodi") { sifat(.35f, .1f); m->set_feature(BaseMaterial3D::FEATURE_CLEARCOAT, true); m->set_clearcoat(1); m->set_clearcoat_roughness(.06f); }
	else if (nama == "bunga") { sifat(.75f, 0); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); m->set_feature(BaseMaterial3D::FEATURE_BACKLIGHT, true); m->set_backlight(Color(.25f, .2f, .15f)); }
	else if (nama == "terpal") { sifat(.55f, 0); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); m->set_feature(BaseMaterial3D::FEATURE_BACKLIGHT, true); m->set_backlight(Color(.3f, .28f, .25f)); }
	else if (nama == "baju") { sifat(.95f, 0); m->set_cull_mode(BaseMaterial3D::CULL_DISABLED); }
	else if (nama == "kaca") {
		m->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, false);
		m->set_transparency(BaseMaterial3D::TRANSPARENCY_ALPHA); m->set_albedo(Color(.5f, .6f, .6f, .1f)); sifat(.05f, 0); m->set_specular(.8f); m->set_specular_mode(BaseMaterial3D::SPECULAR_DISABLED); // cukup pantulan sekitar, tanpa titik silau
		m->set_cull_mode(BaseMaterial3D::CULL_DISABLED);
	} else if (nama == "bintang") { m->set_shading_mode(BaseMaterial3D::SHADING_MODE_UNSHADED); m->set_albedo(Color(9, 9.4f, 10)); m->set_flag(BaseMaterial3D::FLAG_ALBEDO_FROM_VERTEX_COLOR, false);
	} else if (nama == "kaca_gelap") { sifat(.07f, .5f); m->set_specular_mode(BaseMaterial3D::SPECULAR_DISABLED); }
	else UtilityFunctions::push_error(String("bahan tidak dikenal: ") + nama.c_str());
	return m;
}
} // namespace

Ref<Texture2D> tekstur(const String &jalur) { return ResourceLoader::get_singleton()->load(jalur); }

Ref<Material> bahan(const std::string &nama) {
	auto it = simpan.find(nama);
	if (it != simpan.end()) return it->second;
	Ref<Material> m = buat(nama);
	simpan[nama] = m;
	return m;
}

Ref<Font> huruf(const std::string &gaya) {
	auto it = font.find(gaya);
	if (it != font.end()) return it->second;
	Ref<SystemFont> f; f.instantiate();
	PackedStringArray n;
	int tebal = 400; bool miring = false;
	if (gaya == "tebal") { n.append("Impact"); n.append("Arial Black"); }
	else if (gaya == "papan") { n.append("Arial"); n.append("Segoe UI"); tebal = 700; }
	else if (gaya == "tangan") { n.append("Segoe Print"); n.append("Comic Sans MS"); tebal = 700; }
	else if (gaya == "sambung") { n.append("Segoe Script"); n.append("Brush Script MT"); tebal = 700; }
	else if (gaya == "judul") { n.append("Constantia"); n.append("Georgia"); n.append("Times New Roman"); }
	else if (gaya == "judul_miring") { n.append("Constantia"); n.append("Georgia"); miring = true; }
	else { n.append("Segoe UI"); n.append("Arial"); }
	f->set_font_names(n);
	f->set_font_weight(tebal);
	f->set_font_italic(miring);
	f->set_antialiasing(TextServer::FONT_ANTIALIASING_GRAY);
	f->set_generate_mipmaps(true);
	Ref<Font> h = f;
	font[gaya] = h;
	return h;
}

void lepas_bahan() { simpan.clear(); font.clear(); }
