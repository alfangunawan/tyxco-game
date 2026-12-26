// Ujung yang jatuh di bawah lantai dibentangkan di atasnya. lantai = tinggi telapak kaki di ruang model.
#ifndef SERET
#define SERET 0.55
#endif
uniform float lantai = 0.004;
vec3 bentang(vec3 v, vec3 n, float acak) {
	float d = lantai + acak * 0.012 - v.y;
	if (d > 0.0) { vec2 a = n.xz + vec2(sin(acak * 40.0), cos(acak * 27.0)) * 0.6; v.y += d; float s = sin(d * 7.0) * step(0.8, SERET); a += vec2(-a.y, a.x) * s; v.xz += normalize(a + vec2(1e-4)) * d * SERET; }
	return v;
}
