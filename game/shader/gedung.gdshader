shader_type spatial;
// Kaca gedung tinggi di kejauhan. UV dalam meter; sebagian ruangan masih menyala.
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
global uniform float listrik;
global uniform float gelap_x;
varying float wx;
void vertex() { wx = (MODEL_MATRIX * vec4(VERTEX, 1.0)).x; }
void fragment() {
	vec2 sel = vec2(3.0, 3.45), k = floor(UV / sel), f = fract(UV / sel);
	vec4 h = texture(derau, (k + 0.5) / vec2(61.0, 37.0));
	float lantai = texture(derau, vec2(0.13, k.y * 0.171)).g;
	float nyala = step(0.60 - 0.12 * step(0.6, lantai), h.r) * step(0.08, f.x) * step(f.x, 0.92) * step(0.12, f.y) * step(f.y, 0.62);
	// Lantai 13 tidak pernah gelap.
	float tiga_belas = step(12.5, k.y) * step(k.y, 13.5) * step(0.05, f.x) * step(f.x, 0.95) * step(0.12, f.y) * step(f.y, 0.7);
	vec3 c = mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.9, 1.0), step(0.55, h.g));
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 0.12;
	METALLIC = 0.55;
	EMISSION = c * nyala * (0.25 + h.b * 0.7) * listrik * step(gelap_x, wx) * COLOR.a + vec3(1.0, 0.12, 0.05) * tiga_belas * 0.9 * COLOR.a;
}
