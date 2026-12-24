shader_type spatial; // what robotic eyes see through walls: only drawn where something else is in front of it, in thin stripes
render_mode unshaded, shadows_disabled, depth_draw_never, depth_test_inverted, blend_mix;
stencil_mode read, compare_not_equal, 1;
#include "res://shaders/colour.gdshaderinc"
uniform vec3 tint : source_color = vec3(1.0);
uniform float stripe = 4.0; // in dots of the screen
void fragment() {
	if (mod(FRAGCOORD.y, stripe) < stripe * 0.34) { discard; }
	ALBEDO = to_screen(from_colour(tint));
	ALPHA = 1.0;
	FOG = vec4(0.0);
}
