shader_type spatial;
// Lembar rambut: normal cangkang tidak dibalik di sisi belakang, kilau memanjang mengikuti helai.
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
#include "res://shader/alpa_lantai.gdshaderinc"
uniform sampler2D helai : source_color, filter_linear_mipmap_anisotropic;
uniform vec3 warna : source_color = vec3(0.105, 0.086, 0.074);
uniform float kasar = 0.46;
uniform float batas = 0.30;
void vertex() { VERTEX = bentang(VERTEX, NORMAL, fract(UV.x * 8.0)); }
void fragment() {
	vec4 t = texture(helai, UV);
	if (!FRONT_FACING) NORMAL = -NORMAL;
	ALBEDO = warna * mix(0.35, 1.5, t.r);
	ROUGHNESS = kasar + (0.5 - t.g) * 0.2;
	SPECULAR = 0.42 * t.r + 0.08;
	ANISOTROPY = -0.6;
	AO = mix(0.35, 1.0, t.r);
	ALPHA = t.a;
#ifdef HASH
	ALPHA_HASH_SCALE = 1.0;
#else
	ALPHA_SCISSOR_THRESHOLD = batas;
#endif
}
