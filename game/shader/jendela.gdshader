shader_type spatial;
render_mode specular_disabled;
// Kamar palsu di balik kaca. UV dalam meter, UV2 = ukuran jendela, COLOR = cahaya kamar, COLOR.a = nyala.
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
global uniform float listrik;
global uniform float gelap_x;
varying vec3 wp;
varying flat vec3 acak;
varying vec3 mata;

void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 c = floor((MODEL_MATRIX * vec4(VERTEX - TANGENT * UV.x + vec3(0.0, UV.y, 0.0), 1.0)).xyz * 3.0);
	acak = fract(sin(vec3(dot(c, vec3(12.98, 78.2, 37.7)), dot(c, vec3(39.3, 11.1, 83.1)), dot(c, vec3(73.1, 52.2, 9.1)))) * 4375.85);
}

void fragment() {
	vec3 vd = normalize((INV_VIEW_MATRIX * vec4(-VIEW, 0.0)).xyz);
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz), wt = normalize((INV_VIEW_MATRIX * vec4(TANGENT, 0.0)).xyz);
	vec3 d = vec3(dot(vd, wt), -vd.y, dot(vd, wn));
	vec3 ruang = vec3(max(UV2.x, 2.2), 2.3, 2.6);
	vec3 o = vec3(UV.x + (ruang.x - UV2.x) * acak.x, UV.y + 0.45, 0.0);
	vec3 dd = vec3(d.x, d.y, min(d.z, -0.02));
	vec3 k = vec3((step(0.0, dd.x) * ruang.x - o.x) / (abs(dd.x) < 1e-4 ? 1e-4 : dd.x), (step(0.0, dd.y) * ruang.y - o.y) / (abs(dd.y) < 1e-4 ? 1e-4 : dd.y), (-ruang.z) / dd.z);
	float h = min(k.x, min(k.y, k.z));
	vec3 q = o + dd * h;
	vec3 dinding = mix(vec3(0.78, 0.66, 0.48), vec3(0.55, 0.66, 0.6), acak.y);
	vec3 c = dinding;
	if (h == k.y) c = dd.y > 0.0 ? vec3(0.3, 0.2, 0.13) : vec3(0.85);
	else if (h == k.z) {
		// Lemari, poster, dan rak di dinding belakang.
		vec2 g = vec2(q.x - ruang.x * acak.z * 0.6, q.y);
		if (g.x > 0.1 && g.x < 1.0 && g.y > 0.7) c = vec3(0.25, 0.14, 0.08) * (0.7 + 0.3 * step(0.03, abs(g.x - 0.55)));
		if (g.x > 1.2 && g.x < 1.7 && g.y > 0.6 && g.y < 1.25) c = mix(vec3(0.6, 0.1, 0.08), vec3(0.1, 0.25, 0.5), acak.x);
	}
	vec3 lampu = vec3(ruang.x * 0.5, 0.15, -ruang.z * 0.5);
	float jauh = length(q - lampu);
	vec3 isi = c * 1.5 / (0.6 + jauh * jauh);
	// Gorden kiri kanan.
	float lebar = UV2.x * (acak.z < 0.3 ? 0.52 : 0.12 + 0.24 * acak.y);
	float tepi = min(UV.x, UV2.x - UV.x) + sin(UV.y * 2.1 + acak.x * 6.0) * 0.03;
	float lipat = 0.62 + 0.38 * sin(UV.x * 46.0 + sin(UV.y * 3.0) * 0.8);
	vec3 kain = mix(vec3(0.85, 0.5, 0.25), mix(vec3(0.8, 0.75, 0.6), vec3(0.35, 0.5, 0.4), acak.z), acak.y);
	float gorden = 1.0 - smoothstep(lebar - 0.02, lebar, tepi);
	isi = mix(isi, kain * lipat * 0.55, gorden);
	float debu = texture(derau, wp.xy * 0.3 + wp.zz * 0.3).r;
	ALBEDO = vec3(0.012, 0.014, 0.016) + debu * 0.02;
	ROUGHNESS = 0.1 + debu * 0.15;
	METALLIC = 0.0;
	SPECULAR = 0.3;
	EMISSION = isi * COLOR.rgb * COLOR.a * listrik * step(gelap_x, wp.x) * (0.8 + 0.3 * debu);
}
