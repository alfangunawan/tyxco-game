shader_type spatial;
render_mode cull_back, diffuse_burley;
#include "kucing.gdshaderinc"
// Bulu berlapis: tiap contoh MultiMesh satu lapis, makin luar makin jarang.
uniform float lapis = 16.0;
uniform float panjang = 0.0105;
uniform float tegak = 0.0; // bulu berdiri
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
varying vec3 asal; varying vec3 arah_n; varying float l; varying vec4 tanda;
void vertex() {
	asal = VERTEX; arah_n = NORMAL; tanda = COLOR; l = lapis > 1.5 ? float(INSTANCE_ID) / (lapis - 1.0) : 0.0; vec3 p = VERTEX, n = NORMAL; float e = COLOR.b;
	float muka = smoothstep(0.17, 0.22, p.z) * step(0.23, p.y); vec3 sisir = mix(vec3(0.0, -0.35, -1.0), normalize(p - vec3(0.0, 0.276, 0.262)), muka); if (p.y < 0.13 && e < 0.004) sisir = vec3(0.0, -1.0, -0.2); if (e > 0.004) sisir = normalize(vec3(0.0, 0.75, -0.5)) * (1.0 - e * 0.5); sisir -= n * dot(sisir, n);
	gerak_kucing(p, n, e); float pj = panjang * COLOR.r * (1.0 + tegak * (e > 0.004 ? 1.7 : 0.9)); vec3 rebah = sisir * l * l * mix(1.15, 0.15, tegak);
	VERTEX = p + (n * l + rebah * 0.9 + vec3(0.0, -0.22, 0.0) * l * l * (1.0 - tegak)) * pj; NORMAL = normalize(n + rebah * 0.35);
}
float acak3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void fragment() {
	vec3 p = asal; float n1 = texture(derau, p.xz * 5.0 + p.y * 3.0).r, n2 = texture(derau, vec2(p.z * 21.0 + p.x * 9.0, p.y * 24.0)).r;
	if (l > 0.0) { vec3 q = p * 1050.0 + vec3(n2 * 1.5); vec3 c = floor(q); float h = acak3(c), d = length(fract(q) - 0.5 - (vec3(acak3(c + 7.0), acak3(c + 13.0), acak3(c + 29.0)) - 0.5) * 0.35); if (h * 1.02 + 0.06 < l || d > mix(0.78, 0.24, l) || tanda.r < 0.04) discard; }
	// Belang: melintang di badan, gelang di kaki dan ekor, huruf M di dahi.
	float goyang = (n1 - 0.5) * 2.4 + (n2 - 0.5) * 0.5; float s;
	if (tanda.b > 0.004) s = sin(tanda.b * 40.0 + goyang); else if (p.y < 0.125) s = sin(p.y * 165.0 + goyang * 1.3); else if (p.z > 0.165 && p.y > 0.235) s = p.y > 0.300 ? sin(abs(p.x) * 520.0 + 1.0 + goyang * 0.8) : sin((p.y - abs(p.x) * 0.45) * 330.0 + goyang) * smoothstep(0.018, 0.032, abs(p.x)); else s = sin(p.z * 118.0 + (p.y - 0.2) * 20.0 + goyang * 1.6);
	float belang = smoothstep(0.10, 0.62, s) * 0.85; float punggung = smoothstep(0.75, 0.98, arah_n.y) * step(p.z, 0.13) * step(0.004, 1.0 - tanda.b);
	vec3 oren = mix(vec3(0.36, 0.205, 0.105), vec3(0.47, 0.305, 0.18), smoothstep(0.3, 0.75, n1)), tua = vec3(0.185, 0.080, 0.036), putih = vec3(0.68, 0.63, 0.55); vec3 w = mix(oren, tua, max(belang, punggung * 0.55));
	float pt = 0.0; if (tanda.b < 0.004) { pt = max(pt, smoothstep(0.052, 0.036, p.y + (n1 - 0.5) * 0.03)); pt = max(pt, smoothstep(-0.15, -0.75, arah_n.y) * step(0.125, p.y) * step(p.z, 0.2)); pt = max(pt, smoothstep(0.35, 0.8, arah_n.z) * step(0.1, p.z) * step(p.y, 0.232) * step(0.13, p.y)); pt = max(pt, smoothstep(0.034, 0.020, length((p - vec3(0.0, 0.266, 0.244)) * vec3(0.95, 1.0, 1.0)) + (n1 - 0.5) * 0.008)); }
	w = mix(w, putih, pt * 0.94); w = mix(w, w * vec3(0.62, 0.58, 0.53), smoothstep(0.52, 0.8, n1) * 0.55); // kotor jalanan
	float dm = min(length(p - vec3(0.0172, 0.2912, 0.2405)), length(p - vec3(-0.0172, 0.2912, 0.2405))); w = mix(w, vec3(0.018, 0.013, 0.011), smoothstep(0.0150, 0.0122, dm)); w = mix(w, putih, smoothstep(0.0215, 0.0180, dm) * smoothstep(0.0150, 0.0172, dm) * 0.5);
	vec3 kulit = mix(vec3(0.40, 0.195, 0.165), vec3(0.42, 0.17, 0.14), n2); w = mix(w, kulit, clamp(tanda.g * 1.25, 0.0, 1.0));
	if (p.z > 0.235 && p.y < 0.283) { float g = abs(p.x) * 0.55 + 0.2692; float mulut = max(smoothstep(0.0011, 0.0003, abs(p.x)) * step(0.2690, p.y) * step(p.y, 0.2775), smoothstep(0.0013, 0.0004, abs(p.y - g + 0.0035)) * step(abs(p.x), 0.013)); w = mix(w, vec3(0.03, 0.012, 0.01), mulut * 0.85); float lubang = length((vec2(abs(p.x), p.y) - vec2(0.0034, 0.2805)) * vec2(1.0, 1.5)); w = mix(w, vec3(0.02, 0.008, 0.008), smoothstep(0.0016, 0.0009, lubang)); }
	float akar = tanda.g > 0.3 ? 1.0 : mix(0.30, 1.12, l); ALBEDO = w * akar; ROUGHNESS = mix(0.86, 0.42, tanda.g * step(0.24, p.z)); SPECULAR = 0.22; AO = mix(0.45, 1.0, l); AO_LIGHT_AFFECT = 0.35; BACKLIGHT = w * 0.18 * l;
}
