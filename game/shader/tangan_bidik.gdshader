shader_type spatial;
// Kulit dan lengan baju saat memotret: bagian yang berada di balik layar HP tidak digambar, karena layar menampilkan dunia.
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D warna : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D normalnya : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D orm : hint_default_white, filter_linear_mipmap;
uniform vec4 kali : source_color = vec4(1.0);
uniform float sss = 0.0;
uniform float dalam_normal = 1.0;
uniform mat4 ke_hp;
uniform vec2 lubang = vec2(0.0335, 0.0742);
uniform float muka = 0.0043;
void fragment() {
	vec3 q = (ke_hp * vec4(VERTEX, 1.0)).xyz, e = (ke_hp * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	if (q.z < muka) { vec3 h = e + (q - e) * ((muka - e.z) / (q.z - e.z)); if (abs(h.x) < lubang.x && abs(h.y) < lubang.y) discard; }
	vec4 t = texture(warna, UV) * kali; vec3 o = texture(orm, UV).rgb;
	ALBEDO = t.rgb; AO = o.r; ROUGHNESS = o.g; METALLIC = 0.0; SPECULAR = 0.4; NORMAL_MAP = texture(normalnya, UV).rgb; NORMAL_MAP_DEPTH = dalam_normal; SSS_STRENGTH = sss;
}
