shader_type spatial;
render_mode unshaded, fog_disabled;
// Pantulan digambar dari belakang kaca, jadi dibalik kiri-kanan di sini.
uniform sampler2D gambar : source_color, filter_linear, repeat_disable;
uniform float buram = .25;
uniform float gelap = .12;
uniform int bentuk = 0; // 0 kotak, 1 lonjong, 2 spion
uniform float cembung = 0.;
uniform sampler2D sapuan : filter_linear, repeat_disable, hint_default_black; // 1 = embunnya sudah terusap
uniform float embun = 0.;
uniform vec3 rona : source_color = vec3(.93, .97, .95);
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bising(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void fragment() {
	vec2 pq = abs(UV - .5) * 2.;
	float luar = bentuk == 1 ? length(pq) : bentuk == 2 ? pow(pow(pq.x, 3.4) + pow(pq.y + max(0., pq.x - .6) * .25, 3.4), 1. / 3.4) : max(pq.x, pq.y);
	if (bentuk > 0 && luar > 1.) discard;
	vec2 us = .5 + (UV - .5) * mix(1., .55 + .45 * dot(pq, pq), cembung);
	vec2 u = vec2(1. - us.x, us.y);
	float n = bising(UV * 9.) * .6 + bising(UV * 31.) * .4;
	float noda = smoothstep(.52, .95, n) * buram;
	vec2 g = vec2(bising(UV * 60.) - .5, bising(UV * 60. + 7.) - .5) * .004 * buram * 4.;
	vec3 c = texture(gambar, u + g).rgb;
	float tepi = smoothstep(.86, 1., luar);
	c *= rona * (1. - gelap) * (1. - tepi * .55);
	c = mix(c, vec3(.05, .055, .05), noda * .5);
	if (embun > 0.) {
		float bersih = texture(sapuan, UV).r;
		bersih = smoothstep(.12, .62, bersih + (bising(UV * 48.) - .5) * .22 * (1. - abs(bersih * 2. - 1.)));
		vec3 b = vec3(0.);
		for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = .012 + .0065 * float(i); b += min(texture(gambar, u + vec2(cos(a), sin(a)) * r).rgb, vec3(.42)); }
		b /= 12.;
		float butir = smoothstep(.62, .9, bising(UV * 210.)) * .5 + smoothstep(.70, .95, bising(UV * 95. + 3.)) * .5;
		float lelehan = smoothstep(.80, .97, bising(vec2(UV.x * 70., UV.y * 2.2))) * smoothstep(.1, .5, UV.y);
		vec3 k = b * .62 + vec3(.052, .058, .062) + b * butir * .35;
		k = mix(k, c * .8 + b * .2, lelehan * .55);
		c = mix(c, k, embun * (1. - bersih));
		c += b * .10 * bersih * (1. - bersih) * 4.; // bibir usapan menahan air
	}
	ALBEDO = c;
}
