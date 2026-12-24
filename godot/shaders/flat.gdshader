shader_type spatial; // lamps, the sky and the sea: no light or shade
render_mode unshaded, cull_disabled, shadows_disabled;
#include "res://shaders/colour.gdshaderinc"
uniform vec3 tint : source_color = vec3(1.0);
uniform float glow = 1.0; // lamps shine brighter than white, where the renderer can show it
uniform bool painted = false; // colours painted on the corners of the model
uniform bool has_map = false;
uniform sampler2D map : source_color, filter_linear_mipmap, repeat_enable;
uniform vec2 repeat = vec2(1.0);
uniform vec2 drift = vec2(0.0); // how fast the picture moves, for the sea
uniform bool haze = true;
void fragment() {
	vec3 c = from_colour(tint);
	if (painted) { c *= linear(COLOR.rgb); }
	if (has_map) { c *= from_colour(texture(map, UV * repeat + drift * TIME).rgb); }
#if CURRENT_RENDERER != RENDERER_COMPATIBILITY
	c *= glow;
#endif
	ALBEDO = to_screen(haze ? mix(c, HAZE, haze_at(-VERTEX.z)) : c);
	FOG = vec4(0.0);
}
