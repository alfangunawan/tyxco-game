shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;
// Mulut, tali, lakban, dan staples DAFTAR. COLOR = (AO, kotoran, acak, -). Mulut: daging = 1; UV.y 0..0.495 = kulit luar ke rongga mulut.
uniform sampler2D warna : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D peta_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D orm : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float daging : hint_range(0.0, 1.0) = 0.0;
uniform float koyak : hint_range(0.0, 1.0) = 1.0; // tepi kulit mulut sobek dan menghitam
uniform vec3 kalikan = vec3(1.0);
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float derau(vec2 p, float ulang) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, ulang), b = mod(i.x + 1.0, ulang); return mix(mix(hash(vec2(a, i.y)), hash(vec2(b, i.y)), f.x), mix(hash(vec2(a, i.y + 1.0)), hash(vec2(b, i.y + 1.0)), f.x), f.y); }
void fragment() {
	vec3 w = texture(warna, UV).rgb * kalikan, o = texture(orm, UV).rgb; float ao = COLOR.r;
	if (daging > 0.5 && UV.y < 0.495) {
		float q = UV.y / 0.495, s = floor(COLOR.b * 37.0) * 7.0;
		float n = derau(vec2(UV.x * 7.0, s), 7.0) * 0.55 + derau(vec2(UV.x * 19.0, s + 3.0), 19.0) * 0.30 + derau(vec2(UV.x * 53.0, s + 5.0 + q * 6.0), 53.0) * 0.15;
		float batas = clamp(0.02 + 0.95 * n * n + 0.10 * n, 0.0, 0.45) * koyak; if (q < batas) discard;
		float dalam = q - batas; // kulit makin gelap ke tepi sobekan, seperti kertas basah yang menempel di daging
		w *= mix(vec3(0.36, 0.30, 0.29), vec3(1.0), smoothstep(0.34, 0.56, q)); // kulit memar, hanya bibir yang masih merah
		w = mix(w, w * vec3(0.62, 0.42, 0.50), smoothstep(0.35, 0.75, derau(vec2(UV.x * 11.0, s + q * 9.0), 11.0)) * 0.8);
		w *= 1.0 - smoothstep(0.76, 0.93, q); // tenggorokan hilang dalam gelap
		w = mix(w, w * vec3(0.34, 0.25, 0.20), smoothstep(0.26, 0.02, dalam) * 0.9);
		w = mix(w, vec3(0.045, 0.012, 0.010), smoothstep(0.035, 0.0, dalam) * 0.9);
		ao *= mix(0.55, 1.0, smoothstep(0.0, 0.25, dalam)); o.g = mix(o.g, 0.35, smoothstep(0.05, 0.0, dalam));
	}
	w *= mix(vec3(1.0), vec3(0.20, 0.15, 0.12), COLOR.g * 0.85) * (0.88 + 0.2 * COLOR.b);
	ALBEDO = w * mix(0.40, 1.0, COLOR.r);
	AO = ao * o.r; AO_LIGHT_AFFECT = 0.5;
	ROUGHNESS = clamp(o.g - daging * 0.10, 0.08, 1.0); METALLIC = o.b * (1.0 - daging); SPECULAR = 0.5 * (1.0 - daging * step(UV.y, 0.495) * smoothstep(0.80, 0.93, UV.y / 0.495));
	NORMAL_MAP = texture(peta_normal, UV).rgb;
	SSS_STRENGTH = daging * 0.14;
}
