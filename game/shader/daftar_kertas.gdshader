shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
// Kafan DAFTAR: lembar absen. UV = atlas 3 x 2 lembar (boleh berulang), UV2 = letak di dalam satu lembar 0..1 (untuk tepi sobek),
// COLOR = (AO, kotoran, b, ketipisan); b * 8 = bagian bulat acak per lembar, bagian pecahan (0.1..0.9) jumlah tinta yang tumpah dari rongga.
// Tanda tangan bawaan disimpan di kanal biru lembar_orm supaya bisa diganti.
uniform sampler2D lembar : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D lembar_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D lembar_orm : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable; // AO, kasar, tinta tanda tangan bawaan
uniform sampler2D tanda : hint_default_white, filter_linear_mipmap, repeat_disable; // tanda tangan pemain: hitam = tinta, putih atau transparan = kosong
uniform float isi_tanda : hint_range(0.0, 1.0) = 0.0; // bagian kotak yang diganti tanda tangan pemain
uniform vec3 warna_tinta : source_color = vec3(0.03, 0.035, 0.10);
uniform float sobek : hint_range(0.0, 1.0) = 1.0;
uniform float tembus : hint_range(0.0, 2.0) = 0.9; // cahaya dari belakang lembar
uniform float getar = 0.006; // meter, tepi bebas lembar bergetar
uniform float basah : hint_range(0.0, 1.0) = 0.35;
uniform float kuat_normal = 0.75;
uniform float kecerahan = 0.62; // kertas diredupkan supaya senter dekat tidak membakar warnanya

// ---- Rumus kisi (sama dengan pembuat tekstur). Koordinat dalam lembar: s ke kanan, t ke bawah, 0..1.
const vec2 ATLAS = vec2(3.0, 2.0);
const float BARIS = 14.0, T0 = 0.225, T1 = 0.945;      // tabel: baris r = floor((t - T0) / (T1 - T0) * BARIS)
const float S_NAMA = 0.13, S_TANDA = 0.55, S_AKHIR = 0.945; // kolom No | Nama | Tanda tangan
const float RASIO_LEMBAR = 0.7;                         // lebar / tinggi lembar

varying flat float v_acak;
varying float v_tumpah;
uniform float tumpah : hint_range(0.0, 1.5) = 1.0; // tinta hitam yang mengalir dari rongga ke dada

float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(vec3(i, 1.0)), hash(vec3(i + vec2(1.0, 0.0), 1.0)), f.x), mix(hash(vec3(i + vec2(0.0, 1.0), 1.0)), hash(vec3(i + vec2(1.0, 1.0), 1.0)), f.x), f.y); }

// Kotak tanda tangan baris r pada satu lembar: terpilih bila hash-nya di bawah isi_tanda.
bool terpilih(vec2 petak, float r, float acak) { return hash(vec3(petak * 7.0 + acak * 91.0, r + 3.0)) < isi_tanda; }

// Tinta tanda tangan pemain di titik st, untuk baris r (kotak ganjil condong ke kiri, genap ke kanan).
float cap(vec2 st, vec2 petak, float r, float acak, vec2 dx, vec2 dy) {
	float h1 = hash(vec3(petak + r, acak * 57.0)), h2 = hash(vec3(petak - r, acak * 31.0 + 5.0));
	float rh = (T1 - T0) / BARIS;
	vec2 pusat = vec2(S_TANDA + 0.105 + 0.165 * mod(r, 2.0) + (h1 - 0.5) * 0.03, T0 + rh * (r + 0.5) + (h2 - 0.5) * rh * 0.25);
	vec2 uk = vec2(textureSize(tanda, 0)); float aspek = uk.x / max(uk.y, 1.0);
	float tinggi = rh * (1.45 + 0.35 * h2), lebar = tinggi / RASIO_LEMBAR * aspek;
	float k = min(1.0, 0.23 / lebar); tinggi *= k; lebar *= k;                 // muat di kotaknya
	float a = (h1 - 0.5) * 0.30, c = cos(a), s = sin(a);
	mat2 m = mat2(vec2(c, s), vec2(-s, c)); vec2 skala = vec2(1.0, 1.0 / RASIO_LEMBAR);
	vec2 q = m * ((st - pusat) * skala) / vec2(lebar, tinggi / RASIO_LEMBAR) + 0.5;
	if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) return 0.0;
	vec4 g = textureGrad(tanda, q, m * (dx * skala) / vec2(lebar, tinggi / RASIO_LEMBAR), m * (dy * skala) / vec2(lebar, tinggi / RASIO_LEMBAR));
	return clamp((1.0 - dot(g.rgb, vec3(0.333))) * g.a * 1.5, 0.0, 1.0);
}

void vertex() {
	v_acak = (floor(COLOR.b * 8.0) + 0.5) / 8.0; v_tumpah = clamp((fract(COLOR.b * 8.0) - 0.12) / 0.76, 0.0, 1.0);
	float bebas = UV2.y * UV2.y * COLOR.a;
	VERTEX += NORMAL * getar * bebas * (sin(TIME * (5.0 + 7.0 * v_acak) + v_acak * 60.0 + UV2.x * 3.0) + 0.6 * sin(TIME * 17.0 * (0.6 + v_acak) + UV2.x * 7.0));
}

void fragment() {
	// Tepi sobek: jarak ke tepi lembar dibandingkan derau.
	vec2 e = min(UV2, 1.0 - UV2); float tepi = min(e.x, e.y);
	float gigi = derau(UV2 * vec2(9.0, 13.0) + v_acak * 71.0) * 0.65 + derau(UV2 * vec2(41.0, 57.0) + v_acak * 13.0) * 0.35;
	float batas = pow(gigi, 2.6) * 0.11 * (0.3 + v_acak);
	if (tepi < batas * sobek) discard;

	vec2 g = UV * ATLAS, petak = floor(g), st = fract(g), dx = dFdx(g), dy = dFdy(g);
	// Tulisan di sisi depan selalu terbaca: UV yang tercermin di layar dibalik di dalam petaknya sendiri. Sisi belakang tetap terbalik (tembus).
	bool balik = (dx.x * dy.y - dx.y * dy.x < 0.0) == FRONT_FACING;
	if (balik) { st.x = 1.0 - st.x; dx.x = -dx.x; dy.x = -dy.x; }
	vec2 uv = (petak + st) / ATLAS, ux = dx / ATLAS, uy = dy / ATLAS;
	vec3 w = textureGrad(lembar, uv, ux, uy).rgb; vec3 orm = textureGrad(lembar_orm, uv, ux, uy).rgb;
	float kolom = smoothstep(S_TANDA - 0.01, S_TANDA + 0.01, st.x), tinta = orm.b, segar = 0.0;
	if (isi_tanda > 0.0 && kolom > 0.0 && st.y > T0 - 0.03 && st.y < T1 + 0.03) {
		float r = floor((st.y - T0) / (T1 - T0) * BARIS);
		if (terpilih(petak, clamp(r, 0.0, BARIS - 1.0), v_acak)) tinta *= 0.0;
		for (float k = -1.0; k < 1.5; k += 1.0) { float q = r + k; if (q >= 0.0 && q < BARIS && terpilih(petak, q, v_acak)) segar = max(segar, cap(st, petak, q, v_acak, dx, dy)); }
	}
	w = mix(w, warna_tinta * vec3(1.6, 1.7, 2.2), tinta * 0.88);
	w = mix(w, warna_tinta * 0.55, segar * 0.96);

	float kotor = clamp(COLOR.g + (derau(UV * 23.0 + v_acak * 9.0) - 0.5) * 0.35 * smoothstep(0.02, 0.3, COLOR.g), 0.0, 1.0);
	w *= mix(vec3(1.0), vec3(0.15, 0.125, 0.10), kotor * 0.92);
	w = mix(vec3(dot(w, vec3(0.3, 0.55, 0.15))), w, 0.82) * kecerahan * (0.86 + 0.22 * v_acak);                                           // tiap lembar menua berbeda
	w = mix(w, w * vec3(0.55, 0.42, 0.28), smoothstep(0.035, 0.0, tepi - batas) * 0.75 * step(tepi, 0.45)); // serat gelap di sobekan
	if (!FRONT_FACING) w = mix(w, vec3(dot(w, vec3(0.33))) * vec3(1.0, 0.95, 0.85), 0.55) * 0.72; // sisi belakang: cetakan hanya membayang
	// Tinta tumpah: pekat dan basah di tengah aliran, merembes cokelat di tepinya.
	float luap = v_tumpah * tumpah + (derau(UV * vec2(61.0, 47.0)) - 0.5) * 0.30 * smoothstep(0.05, 0.3, v_tumpah) + (derau(UV * 211.0) - 0.5) * 0.12 * smoothstep(0.05, 0.3, v_tumpah);
	float rembes = smoothstep(0.16, 0.42, luap), pekat = smoothstep(0.40, 0.56, luap);
	w = mix(w, w * vec3(0.42, 0.33, 0.30), rembes); w = mix(w, vec3(0.006, 0.005, 0.007), pekat * 0.97);
	float ao = COLOR.r * orm.r;
	ALBEDO = w * mix(0.35, 1.0, COLOR.r);
	AO = ao; AO_LIGHT_AFFECT = 0.35;
	float air = clamp(kotor * 1.2 - 0.25, 0.0, 1.0) * basah;
	ROUGHNESS = mix(clamp(orm.g - air * 0.75 - segar * 0.35 - tinta * 0.12, 0.12, 1.0), 0.20 + 0.25 * orm.g, pekat);
	SPECULAR = 0.42; METALLIC = 0.0;
	vec3 nn = textureGrad(lembar_normal, uv, ux, uy).rgb; if (balik) nn.x = 1.0 - nn.x; NORMAL_MAP = nn; NORMAL_MAP_DEPTH = kuat_normal * (1.0 - 0.75 * pekat);
	BACKLIGHT = w * vec3(1.0, 0.86, 0.66) * tembus * COLOR.a * (1.0 - kotor * 0.7) * (1.0 - segar) * (1.0 - pekat);
}
