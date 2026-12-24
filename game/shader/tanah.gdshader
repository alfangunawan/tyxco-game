shader_type spatial;
// Jalan basah: COLOR.r aspal ke paving, COLOR.g tanah becek, COLOR.b tempat air berkumpul.
uniform sampler2D aspal_w : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D aspal_n : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D aspal_a : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_w : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_n : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D paving_a : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D becek_w : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D becek_n : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
global uniform float hujan;
varying vec3 wp;

vec2 riak(vec2 p, float w) {
	vec2 n = vec2(0.0);
	for (int i = 0; i < 2; i++) {
		vec2 q = p * (3.0 + float(i) * 1.7) + float(i) * 7.3, c = floor(q);
		vec4 h = texture(derau, (c + 0.5) / 64.0);
		vec2 d = fract(q) - 0.25 - h.rg * 0.5;
		float f = fract(w * (0.9 + h.b * 0.6) + h.a * 5.0 + h.r * 3.0), l = length(d);
		n += normalize(d + 1e-4) * sin((l - f * 0.45) * 55.0) * smoothstep(0.09, 0.0, abs(l - f * 0.45)) * (1.0 - f);
	}
	return n;
}

void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }

void fragment() {
	vec2 p = wp.xz;
	float d1 = texture(derau, p * 0.043).r, d2 = texture(derau, p * 0.19 + 0.3).g, d3 = texture(derau, p * 0.011).b;
	vec3 aw = texture(aspal_w, p * 0.33).rgb, pw = texture(paving_w, p * 0.5).rgb, bw = texture(becek_w, p * 0.4).rgb;
	vec3 am = texture(aspal_a, p * 0.33).rgb, pm = texture(paving_a, p * 0.5).rgb;
	vec2 an = texture(aspal_n, p * 0.33).rg, pn = texture(paving_n, p * 0.5).rg, bn = texture(becek_n, p * 0.4).rg;
	float kp = smoothstep(0.42, 0.58, COLOR.r + (d2 - 0.5) * 0.12);
	float kb = smoothstep(0.35, 0.65, COLOR.g + (d2 - 0.5) * 0.7);
	vec3 col = mix(mix(aw * 0.62, pw * vec3(0.62, 0.55, 0.5), kp), bw * 0.5, kb);
	vec3 m = mix(am, pm, kp);
	vec2 nm = (mix(mix(an, pn, kp), bn, kb) * 2.0 - 1.0) * 1.1;
	float air = smoothstep(0.585, 0.655, d1 * 0.62 + d2 * 0.16 + d3 * 0.2 + COLOR.b * 0.34 - (1.0 - m.r) * -0.12);
	float lembap = smoothstep(0.34, 0.70, d1 * 0.7 + COLOR.b * 0.4 + d3 * 0.25);
	col *= mix(0.8, 0.42, lembap);
	col *= mix(1.0, 0.45, air);
	ROUGHNESS = max(mix(mix(0.5, 0.2, lembap) * (0.75 + 0.5 * m.g), 0.025, air), 0.075);
	nm = mix(nm * mix(1.0, 0.6, lembap), riak(p, TIME) * 0.22 * hujan + (texture(derau, p * 0.4 + TIME * 0.012).rg - 0.5) * 0.02, air);
	ALBEDO = col;
	SPECULAR = 0.55;
	AO = mix(m.r, 1.0, air);
	vec3 n = normalize(vec3(nm.x, 1.0, -nm.y) );
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
}
