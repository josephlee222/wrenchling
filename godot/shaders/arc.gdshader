shader_type spatial; // lightning: plain vertex colours, drawn over whatever is behind it
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, blend_mix;
#include "res://shaders/colour.gdshaderinc"
void fragment() {
	ALBEDO = to_screen(linear(COLOR.rgb));
	ALPHA = 1.0;
	FOG = vec4(0.0);
}
