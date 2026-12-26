shader_type spatial;
#include "kucing.gdshaderinc"
uniform float kedip = 0.0;
uniform float cahaya = 0.12; // pantulan selaput belakang mata saat disorot
uniform float lebar = 0.62; // pupil
varying vec3 asal;
void vertex() { asal = VERTEX; float sisi = VERTEX.x > 0.0 ? 1.0 : -1.0; vec3 pusat = vec3(sisi * 0.0170, 0.2912, 0.2322), p = pusat + (VERTEX - pusat) * 0.90 + vec3(-sisi * 0.0010, 0.0, -0.0014), n = NORMAL; gerak_kucing(p, n, 0.0); VERTEX = p; NORMAL = n; }
void fragment() {
	float s = asal.x > 0.0 ? 1.0 : -1.0; vec3 d = normalize(asal - vec3(s * 0.0170, 0.2912, 0.2322)); vec3 g = normalize(vec3(s * 0.24, 0.04, 1.0)); vec3 kn = normalize(cross(vec3(0.0, 1.0, 0.0), g)), at = cross(g, kn); vec2 q = vec2(dot(d, kn), dot(d, at)); float r = length(q), depan = dot(d, g);
	float serat = 0.75 + 0.25 * sin(atan(q.y, q.x) * 46.0) * sin(r * 40.0 + atan(q.y, q.x) * 9.0); vec3 w = mix(vec3(0.34, 0.33, 0.06), vec3(0.42, 0.235, 0.045), smoothstep(0.25, 0.7, r)) * serat; w = mix(w, vec3(0.02, 0.015, 0.01), smoothstep(0.70, 0.86, r));
	float pupil = smoothstep(1.08, 0.94, length(q / vec2(mix(0.10, 0.56, lebar), 0.62))); w = mix(w, vec3(0.004), pupil); if (depan < 0.0) w = vec3(0.01);
	float kel = step(mix(1.05, -0.1, kedip), q.y) + step(q.y, mix(-1.05, -0.05, kedip)); if (kel > 0.5) { ALBEDO = vec3(0.30, 0.15, 0.065); ROUGHNESS = 0.9; }
	else { ALBEDO = w; ROUGHNESS = 0.04; SPECULAR = 0.7; float pantul = pow(clamp(dot(normalize(NORMAL), VIEW), 0.0, 1.0), 3.0); EMISSION = vec3(0.62, 0.95, 0.30) * pupil * pantul * cahaya * 1.1 + w * 0.02; }
}
