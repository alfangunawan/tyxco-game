shader_type spatial;
render_mode depth_draw_opaque, cull_back;
// Air bak yang lama tidak diganti: keruh menurut tebalnya, beriak dari tempat yang disentuh.
uniform sampler2D kedalaman : hint_depth_texture, filter_nearest, repeat_disable;
uniform vec4 riak[4]; // x, z, umur (detik), kuat
uniform float waktu = 0.0;
varying vec3 lokal;
void vertex() { lokal = VERTEX; }
void fragment() {
	float d = texture(kedalaman, SCREEN_UV).r; vec4 v = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, d, 1.0); v.xyz /= v.w;
	vec2 p = lokal.xz; vec2 g = vec2(cos(p.x * 31.0 + waktu * 1.1) + cos(p.y * 23.0 - waktu * 0.8), cos(p.y * 27.0 + waktu * 0.9) + cos(p.x * 19.0 + waktu * 1.3)) * 0.006;
	for (int i = 0; i < 4; i++) { vec2 q = p - riak[i].xy; float r = max(length(q), 0.001), u = riak[i].z, x = r - u * 0.32; g += q / r * sin(x * 95.0) * exp(-x * x * 160.0) * exp(-u * 1.7) * riak[i].w; }
	float tebal = max(0.0, length(v.xyz) - length(VERTEX));
	ALBEDO = vec3(0.010, 0.020, 0.017); ALPHA = clamp(1.0 - exp(-tebal * 7.5) * 0.86, 0.0, 1.0); ROUGHNESS = 0.05; SPECULAR = 0.55;
	NORMAL = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz);
}
