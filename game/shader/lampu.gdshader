shader_type spatial;
// Bola lampu, neon, dan papan menyala. COLOR.rgb = warna, COLOR.a = terang / 10.
global uniform float listrik;
global uniform float gelap_x;
varying float wx;
void vertex() { wx = (MODEL_MATRIX * vec4(VERTEX, 1.0)).x; }
void fragment() {
	ALBEDO = COLOR.rgb * 0.5;
	ROUGHNESS = 0.3;
	EMISSION = COLOR.rgb * COLOR.a * 10.0 * listrik * step(gelap_x, wx);
}
