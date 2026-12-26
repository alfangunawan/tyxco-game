shader_type spatial;
render_mode cull_disabled;
#include "kucing.gdshaderinc"
void vertex() { vec3 p = VERTEX, n = NORMAL; gerak_kucing(p, n, 0.0); VERTEX = p; NORMAL = n; }
void fragment() { ALBEDO = vec3(0.72, 0.70, 0.66); ROUGHNESS = 0.5; }
