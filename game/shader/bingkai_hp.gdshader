shader_type spatial;
// Badan HP saat memotret: bagian layarnya bolong, jadi yang terlihat di situ dunia sungguhan.
uniform sampler2D warna : source_color, filter_linear_mipmap_anisotropic;
uniform vec3 kali : source_color = vec3(1.0);
uniform vec2 lubang = vec2(0.0335, 0.0742);
varying vec3 l;
void vertex() { l = VERTEX; }
void fragment() {
	if (abs(l.x) < lubang.x && abs(l.y) < lubang.y) discard;
	ALBEDO = texture(warna, UV).rgb * kali; ROUGHNESS = 0.34; SPECULAR = 0.5;
	// Tepi dalam kena cahaya layar.
	vec2 d = max(abs(l.xy) - lubang, vec2(0.0)); EMISSION = vec3(0.35, 0.42, 0.5) * exp(-length(d) * 1400.0) * 0.12;
}
