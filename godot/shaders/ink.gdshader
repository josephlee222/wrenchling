shader_type spatial; // the ink line: the same shape, a little bigger, seen from the inside
render_mode unshaded, cull_front, shadows_disabled, skip_vertex_transform;
#include "res://shaders/colour.gdshaderinc"
uniform float thick = 0.022;
varying float far;
void vertex() {
	vec3 p = (MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	far = -p.z;
	NORMAL = normalize(MODELVIEW_NORMAL_MATRIX * NORMAL);
	VERTEX = p + NORMAL * thick * clamp(far * 0.13, 0.7, 5.0);
}
void fragment() {
	ALBEDO = to_screen(mix(vec3(0.0116, 0.0103, 0.0242), HAZE, smoothstep(30.0, 120.0, far) * 0.85));
	FOG = vec4(0.0);
}
