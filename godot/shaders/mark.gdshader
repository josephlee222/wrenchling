shader_type spatial; // see-through shapes: warnings on the ground, rings and blade trails
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, blend_mix;
uniform vec4 tint : source_color = vec4(1.0);
void fragment() {
	ALBEDO = tint.rgb;
	ALPHA = tint.a;
	FOG = vec4(0.0);
}
