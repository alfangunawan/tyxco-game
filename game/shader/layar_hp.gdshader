shader_type spatial;
render_mode specular_disabled;
// Layar HP di tangan: halaman baru menggeser halaman lama, bilah atasnya tetap di tempat.
uniform sampler2D kini : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D lama : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float geser = 0.0;  // 1 atau -1 saat mulai, 0 saat selesai
uniform float kuat = 0.8;
uniform float batas = 0.112; // di atas ini bilah jam dan nama halaman
void fragment() {
	vec2 u = UV; vec3 c;
	if (u.y < batas || abs(geser) < 0.002) c = texture(kini, u).rgb;
	else {
		float x = u.x - geser; vec2 a = vec2(x, u.y), b = vec2(x + sign(geser), u.y);
		c = (x >= 0.0 && x <= 1.0) ? texture(kini, a).rgb : texture(lama, b).rgb;
	}
	ALBEDO = vec3(0.008); ROUGHNESS = 0.16; SPECULAR = 0.5; EMISSION = c * kuat;
}
