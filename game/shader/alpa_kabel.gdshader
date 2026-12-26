shader_type spatial;
#define SERET 0.92
#include "res://shader/alpa_lantai.gdshaderinc"
void vertex() { VERTEX = bentang(VERTEX, vec3(0.0), 0.1); }
void fragment() { ALBEDO = vec3(0.012, 0.012, 0.013); ROUGHNESS = 0.38; SPECULAR = 0.5; }
