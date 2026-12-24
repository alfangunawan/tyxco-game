shader_type spatial;
// Permukaan dunia: tekstur diproyeksikan dari koordinat dunia, jadi bentuk apa pun tidak perlu UV.
uniform sampler2D warna : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normalnya : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D arm : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
uniform float skala = 0.5;
uniform float cat = 0.0; // 1: warna dari cat, tekstur tinggal detailnya
uniform vec3 rata = vec3(0.5);
uniform float basah = 0.5;
uniform float kuat = 1.0;
uniform float logam = 0.0;
uniform float kasar = 1.0;
varying vec3 wp;
varying vec3 wn;

void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}

void fragment() {
	vec3 n = normalize(wn), a = abs(n), t, b;
	vec2 uv;
	if (a.y > a.x && a.y > a.z) { uv = wp.xz; t = vec3(1, 0, 0); b = vec3(0, 0, -1); }
	else if (a.x > a.z) { uv = vec2(-wp.z * sign(n.x), -wp.y); t = vec3(0, 0, -sign(n.x)); b = vec3(0, 1, 0); }
	else { uv = vec2(wp.x * sign(n.z), -wp.y); t = vec3(sign(n.z), 0, 0); b = vec3(0, 1, 0); }
	vec2 s = uv * skala;
	vec3 tex = texture(warna, s).rgb;
	vec3 m = texture(arm, s).rgb;
	vec2 nm = (texture(normalnya, s).rg * 2.0 - 1.0) * kuat;
	vec3 col = mix(tex * COLOR.rgb, clamp(tex / rata, 0.0, 1.8) * COLOR.rgb, cat);
	// Noda besar, lumut, dan bekas aliran air dari atas.
	float besar = texture(derau, uv * 0.07).r;
	float alir = texture(derau, vec2(uv.x * 0.55, uv.y * 0.03)).g;
	float tegak = 1.0 - smoothstep(0.4, 0.8, a.y);
	float kotor = clamp(COLOR.a, 0.0, 1.0);
	col *= mix(1.0, 0.62 + 0.62 * besar, 0.75);
	col *= mix(1.0, smoothstep(0.18, 0.62, alir) * 0.55 + 0.45, tegak * (0.35 + 0.5 * kotor));
	col = mix(col, col * vec3(0.42, 0.43, 0.36), kotor * kotor * smoothstep(0.25, 0.75, besar + kotor * 0.35));
	float r = clamp(m.g * kasar, 0.04, 1.0);
	float air = basah * smoothstep(0.55, 0.9, n.y) + basah * 0.3 * tegak * smoothstep(0.45, 0.75, alir);
	col *= mix(1.0, 0.55, clamp(air, 0.0, 1.0));
	r = mix(r, 0.16 + 0.25 * besar, clamp(air, 0.0, 1.0));
	ALBEDO = col;
	ROUGHNESS = r;
	METALLIC = max(logam, m.b * step(0.5, m.b));
	AO = m.r;
	AO_LIGHT_AFFECT = 0.4;
	vec3 wnm = normalize(t * nm.x + b * nm.y + n * sqrt(max(0.05, 1.0 - dot(nm, nm))));
	NORMAL = normalize((VIEW_MATRIX * vec4(wnm, 0.0)).xyz);
}
