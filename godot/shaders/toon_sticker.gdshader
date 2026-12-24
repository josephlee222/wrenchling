shader_type spatial; // signs, faces and stains: they lie on another surface, so they are drawn a hair closer to the camera
render_mode ambient_light_disabled, specular_disabled, cull_disabled, depth_draw_never, skip_vertex_transform, blend_mix;
#define CLEAR
#include "res://shaders/toon.gdshaderinc"
void vertex() {
	VERTEX = (MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * 0.9985;
	NORMAL = normalize(MODELVIEW_NORMAL_MATRIX * NORMAL);
}
