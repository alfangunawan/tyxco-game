shader_type canvas_item;
render_mode unshaded;
// Sentuhan akhir gambar: pinggir gelap, butiran film, warna meleset tipis, dan silau putih.
uniform sampler2D layar : hint_screen_texture, repeat_disable, filter_linear;
uniform float putih = 0.0;
uniform float hitam = 0.0;
uniform float takut = 0.0;
uniform float hp = 0.0;
uniform float celah = 0.0; // 1 dari dalam lemari, 2 dari kolong ranjang
uniform float rusak = 0.0; // gangguan kamera HP
float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void fragment() {
	vec2 u = SCREEN_UV, d = u - 0.5;
	if (rusak > 0.01) {
		float baris = floor(u.y * 90.0), waktu = floor(TIME * 18.0);
		float loncat = step(1.0 - rusak * 0.35, acak(vec2(baris * 0.13, waktu)));
		u.x += (acak(vec2(waktu, baris)) - 0.5) * 0.16 * loncat * rusak + sin(u.y * 40.0 + TIME * 30.0) * 0.003 * rusak;
	}
	float r = dot(d, d);
	vec2 g = d * r * (0.004 + takut * 0.03);
	vec3 c = vec3(texture(layar, u + g).r, texture(layar, u).g, texture(layar, u - g).b);
	float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
	c = mix(c, vec3(l), takut * 0.45);
	c *= mix(1.0, 0.45, smoothstep(0.16, 0.62, r * (1.0 + takut * 0.8)));
	c += (acak(u * 913.0 + fract(TIME) * 7.0) - 0.5) * (0.028 + takut * 0.05) * (1.0 - l * 0.6);
	if (hp > 0.5) c = mix(c, vec3(l) * vec3(0.95, 1.0, 1.02), 0.25);
	float s = smoothstep(1.15 - putih * 1.3, 1.45 - putih * 1.0, 1.0 - sqrt(r) + l * 0.5 + putih * 0.2);
	c = mix(c, vec3(1.0, 0.985, 0.95), clamp(s * putih * 1.4 + max(putih - 0.75, 0.0) * 4.0, 0.0, 1.0) * step(0.001, putih));
	if (rusak > 0.01) { float n = acak(floor(SCREEN_UV * vec2(480.0, 270.0)) + floor(TIME * 24.0)); c = mix(c, vec3(n * 0.55), rusak * 0.42); c *= 0.85 + 0.15 * sin(SCREEN_UV.y * 900.0); }
	if (celah > 0.5 && celah < 1.5) { // kisi pintu lemari
		float g = abs(fract((SCREEN_UV.y + d.x * 0.02) * 9.0) - 0.5); float buka = smoothstep(0.17, 0.24, g) ; float tepi = 1.0 - smoothstep(0.33, 0.42, abs(d.x));
		c = mix(vec3(0.004, 0.0035, 0.003), c, buka * tepi);
	}
	if (celah > 1.5) { float y = SCREEN_UV.y; float buka = smoothstep(0.2, 0.27, y + sin(SCREEN_UV.x * 22.0) * 0.008) * (1.0 - smoothstep(0.86, 0.98, y)); c = mix(vec3(0.004, 0.0035, 0.003), c, buka); }
	COLOR = vec4(c * (1.0 - hitam), 1.0);
}
