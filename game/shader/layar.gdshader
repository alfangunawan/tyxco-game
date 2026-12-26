shader_type canvas_item;
render_mode unshaded;
// Sentuhan akhir gambar: pinggir gelap, butiran film, warna meleset tipis, dan silau putih.
uniform sampler2D layar : hint_screen_texture, repeat_disable, filter_linear;
uniform float putih = 0.0;
uniform float hitam = 0.0;
uniform float takut = 0.0;
uniform float hp = 0.0;
uniform vec4 lubang = vec4(0.0); // layar HP saat memotret: x0 y0 x1 y1
uniform float potret = 0.0;
uniform float cermin = 0.0; // kamera depan: di luar layar HP hanya gelap
uniform float celah = 0.0; // 1 dari dalam lemari, 2 dari kolong ranjang
uniform float buka_celah = 0.0; // kedua daun lemari terbuka dari tengah
uniform float terang = 0.0; // pilihan pemain, -1 sampai 1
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
	// Mata manusia hampir buta warna di tempat gelap: biru malam memudar jadi kelabu dingin.
	c = mix(c, vec3(l) * vec3(0.9, 1.0, 1.08), (1.0 - smoothstep(0.015, 0.2, l)) * 0.42);
	c = mix(c, vec3(l), takut * 0.45);
	c = pow(max(c, vec3(0.0)), vec3(1.0 - 0.22 * terang - 0.05));
	c *= mix(1.0, 0.45, smoothstep(0.16, 0.62, r * (1.0 + takut * 0.8)));
	c += (acak(u * 913.0 + fract(TIME) * 7.0) - 0.5) * (0.028 + takut * 0.05) * (1.0 - l * 0.6);
	float jauh = -1.0;
	if (potret > 0.01) {
		vec2 tepi = max(lubang.xy - SCREEN_UV, SCREEN_UV - lubang.zw); float nis = SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x; jauh = max(tepi.x * nis, tepi.y);
		float kabur = smoothstep(0.035, mix(0.11, 0.075, cermin), jauh) * potret;
		if (kabur > 0.01) { // mata menatap layar, sekelilingnya kabur
			vec3 j = vec3(0.0); for (int i = 0; i < 14; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / 14.0) * 0.016 * kabur; j += texture(layar, u + vec2(cos(a) / nis, sin(a)) * q).rgb; }
			c = mix(c, j / 14.0 * mix(0.72, 0.10, cermin), kabur); l = dot(c, vec3(0.2126, 0.7152, 0.0722));
		}
	}
	if (hp > 0.01 && jauh < 0.0) { // sensor kecil: warna pudar, gelapnya berbintik
		vec3 k = mix(c, vec3(l) * vec3(0.93, 1.0, 1.04), 0.32); k = pow(max(k, vec3(0.0)), vec3(0.9)) * 1.06; float b = acak(floor(SCREEN_UV * vec2(960.0, 540.0)) + floor(TIME * 20.0)); k += (b - 0.5) * 0.055 * (1.0 - smoothstep(0.0, 0.5, l)); c = mix(c, k, hp);
	}
	float s = smoothstep(1.15 - putih * 1.3, 1.45 - putih * 1.0, 1.0 - sqrt(r) + l * 0.5 + putih * 0.2);
	c = mix(c, vec3(1.0, 0.985, 0.95), clamp(s * putih * 1.4 + max(putih - 0.75, 0.0) * 4.0, 0.0, 1.0) * step(0.001, putih));
	if (rusak > 0.01) { float n = acak(floor(SCREEN_UV * vec2(480.0, 270.0)) + floor(TIME * 24.0)); c = mix(c, vec3(n * 0.55), rusak * 0.42); c *= 0.85 + 0.15 * sin(SCREEN_UV.y * 900.0); }
	if (celah > 0.5 && celah < 1.5) { // kisi pintu lemari
		float g = abs(fract((SCREEN_UV.y + d.x * 0.02) * 9.0) - 0.5); float buka = smoothstep(0.17, 0.24, g) ; float tepi = 1.0 - smoothstep(0.33, 0.42, abs(d.x));
		float daun = smoothstep(buka_celah * 0.5 - 0.012, buka_celah * 0.5 + 0.006, abs(d.x)) ; if (buka_celah < 0.01) daun = 1.0;
		c = mix(c, mix(vec3(0.004, 0.0035, 0.003), c * 1.4, buka * tepi), daun); // mata terbiasa gelap
	}
	if (celah > 2.5) { // jendela bidik kamera film
		vec2 e = vec2(d.x * 1.7778, d.y); float w = length(e); float buka = 1.0 - smoothstep(0.455, 0.475, w); float cincin = 1.0 - smoothstep(0.0015, 0.0035, abs(w - 0.075)); c = mix(c, vec3(l) * vec3(1.02, 1.0, 0.94), 0.35) * (1.0 - smoothstep(0.3, 0.47, w) * 0.7) + cincin * 0.12; c = mix(vec3(0.0), c, buka);
	} else if (celah > 1.5) { float y = SCREEN_UV.y; float buka = smoothstep(0.2, 0.27, y + sin(SCREEN_UV.x * 22.0) * 0.008) * (1.0 - smoothstep(0.86, 0.98, y)); c = mix(vec3(0.004, 0.0035, 0.003), c, buka); }
	COLOR = vec4(c * (1.0 - hitam), 1.0);
}
