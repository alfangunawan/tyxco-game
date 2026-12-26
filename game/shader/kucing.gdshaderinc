// Gerak kucing tanpa tulang: titik dibengkokkan menurut letaknya di pose berdiri (muka ke +z, telapak di y = 0).
uniform float fase = 0.0;
uniform float jalan = 0.0;
uniform vec3 kepala = vec3(0.0); // tengok, angguk, miring
uniform vec2 ekor = vec2(0.0); // ayun, turun
uniform float lengkung = 0.0; // punggung melengkung saat mendesis
uniform float duduk = 0.0;
uniform float telinga = 0.0; // rebah ke belakang
uniform float waktu = 0.0;
void putar_yz(inout vec3 p, inout vec3 n, vec2 pusat, float a) { float s = sin(a), c = cos(a); vec2 d = p.yz - pusat; p.yz = pusat + vec2(d.x * c - d.y * s, d.x * s + d.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
void putar_xz(inout vec3 p, inout vec3 n, vec2 pusat, float a) { float s = sin(a), c = cos(a); vec2 d = p.xz - pusat; p.xz = pusat + vec2(d.x * c + d.y * s, -d.x * s + d.y * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); }
void putar_xy(inout vec3 p, inout vec3 n, vec2 pusat, float a) { float s = sin(a), c = cos(a); vec2 d = p.xy - pusat; p.xy = pusat + vec2(d.x * c - d.y * s, d.x * s + d.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
void gerak_kucing(inout vec3 p, inout vec3 n, float e) {
	vec3 r = p; float kiri = r.x > 0.0 ? 1.0 : 0.0;
	if (e < 0.004) {
		// Telinga rebah.
		float wt = smoothstep(0.312, 0.345, r.y) * step(r.z, 0.200) * step(0.16, r.z); if (wt > 0.0) { putar_yz(p, n, vec2(0.312, 0.186), -telinga * 1.05 * wt); p.x += sign(r.x) * telinga * 0.016 * wt; }
		// Kaki: melangkah satu per satu, lutut menekuk saat terangkat.
		float depan = smoothstep(0.0, 0.03, r.z), w = smoothstep(0.190, 0.118, r.y) * mix(smoothstep(0.006, 0.022, abs(r.x)), 1.0, step(r.y, 0.112)) * step(r.z, 0.150);
		float f = fase + (depan > 0.5 ? 1.571 : 0.0) + kiri * 3.1416; float ayun = sin(f) * jalan, angkat = max(0.0, cos(f)) * jalan;
		if (w > 0.0 && duduk < 0.5) {
			if (r.z > 0.0) { float k = smoothstep(0.122, 0.096, r.y); putar_yz(p, n, vec2(0.118, 0.080), angkat * 0.95 * k); putar_yz(p, n, vec2(0.176, 0.086), -ayun * 0.40 * w); }
			else { float k = smoothstep(0.086, 0.056, r.y); putar_yz(p, n, vec2(0.066, -0.146), angkat * 0.55 * k); putar_yz(p, n, vec2(0.118, -0.078), angkat * 0.55 * smoothstep(0.126, 0.09, r.y)); putar_yz(p, n, vec2(0.180, -0.110), -ayun * 0.42 * w); }
		}
		p.y += abs(sin(fase)) * 0.004 * jalan * smoothstep(0.10, 0.17, r.y); p.x += sin(fase + r.z * 7.0) * 0.005 * jalan * smoothstep(0.10, 0.17, r.y);
		// Napas dan punggung.
		p += n * sin(waktu * 2.3) * 0.0016 * smoothstep(0.13, 0.17, r.y) * (1.0 - smoothstep(0.05, 0.12, abs(r.z + 0.02)));
		float g = 1.0 - clamp(pow((r.z + 0.02) / 0.15, 2.0), 0.0, 1.0); p.y += lengkung * 0.055 * g * smoothstep(0.10, 0.18, r.y);
	} else {
		float a = ekor.x * (0.35 + e * 0.9) + sin(waktu * 1.7 - e * 3.2) * 0.12 * e; putar_xz(p, n, vec2(0.0, -0.170), a * e * 0.9); putar_xy(p, n, vec2(0.0, 0.215), a * e * 0.7); putar_yz(p, n, vec2(0.215, -0.170), -ekor.y * smoothstep(0.0, 0.35, e)); putar_yz(p, n, vec2(0.30, -0.258), -ekor.y * 0.5 * smoothstep(0.35, 0.9, e));
	}
	// Duduk: pinggul turun, kaki belakang terlipat rata, dada tegak.
	if (duduk > 0.0) { float b = smoothstep(0.075, -0.115, r.z); float t = duduk * 0.092 * b; p.y -= t * smoothstep(0.0, 0.18, r.y); p.z += duduk * 0.045 * b * smoothstep(0.02, 0.10, r.y); p.x += sign(r.x) * duduk * 0.012 * b * smoothstep(0.18, 0.08, r.y) * step(e, 0.004); float dd = smoothstep(-0.02, 0.12, r.z) * smoothstep(0.12, 0.2, r.y); p.y += duduk * 0.012 * dd; p.z -= duduk * 0.020 * dd; if (e > 0.004) { p.y = max(p.y - duduk * 0.10 * e * 1.6, 0.016); } }
	// Kepala.
	float wk = smoothstep(0.02, 0.075, dot(r - vec3(0.0, 0.215, 0.120), vec3(0.0, 0.62, 0.78))) * step(0.09, r.z) * step(0.2, r.y);
	if (wk > 0.0) { vec3 o = vec3(0.0, 0.252 + duduk * 0.012, 0.158 - duduk * 0.020); putar_xy(p, n, o.xy, kepala.z * wk); putar_yz(p, n, o.yz, kepala.y * wk); putar_xz(p, n, o.xz, kepala.x * wk); }
}
