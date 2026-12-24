shader_type canvas_item;
render_mode unshaded;
// Sentuhan akhir gambar: pinggir gelap, butiran film, warna meleset tipis, dan silau putih.
uniform sampler2D layar : hint_screen_texture, repeat_disable, filter_linear;
uniform float putih = 0.0;
uniform float hitam = 0.0;
uniform float takut = 0.0;
uniform float hp = 0.0;
float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void fragment() {
	vec2 u = SCREEN_UV, d = u - 0.5;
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
	COLOR = vec4(c * (1.0 - hitam), 1.0);
}
