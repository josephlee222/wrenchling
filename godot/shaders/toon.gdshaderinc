// The flat, two-tone look of the browser game. The sun lights in steps, the sky and ground fill in the rest,
// and a warm edge runs round every shape.
#include "res://shaders/colour.gdshaderinc"
uniform vec3 tint : source_color = vec3(1.0);
uniform bool painted = false;        // colours painted on the corners of the model
uniform bool has_map = false;
uniform sampler2D map : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float warm = 0.0;            // softer, warmer shade, for skin and clothes
uniform vec3 flash : source_color = vec3(0.0); // added when it is hit
uniform float flash_power = 1.0;
#ifdef CLEAR
uniform float see = 1.0;             // how much of it is left while you look through it
#endif

const vec3 SKY = vec3(1.0, 0.815, 0.671);        // light from above, and from below
const vec3 GROUND = vec3(0.254, 0.174, 0.392);
const float FILL = 0.6366;

varying vec3 paint;   // the colour of the surface
varying vec3 already; // all its light but the sun's
varying float hazy;

float steps(float side) { // how much of the sun a surface gets, from how far it is turned towards it
	float edge = 0.012;
	return 0.078 + 0.157 * smoothstep(-edge, edge, side) + 0.686 * smoothstep(0.25 - edge, 0.25 + edge, side) + 0.079 * smoothstep(0.5 - edge, 0.5 + edge, side);
}
vec3 fill_light(vec3 up) { return mix(GROUND, SKY, up.y * 0.5 + 0.5) * FILL; }

void fragment() {
	paint = from_colour(tint);
	if (painted) { paint *= linear(COLOR.rgb); }
	if (has_map) {
		vec4 dot_ = texture(map, UV);
		paint *= from_colour(dot_.rgb);
#ifdef CLEAR
		ALPHA = dot_.a * see;
#endif
	}
#ifdef CLEAR
	else { ALPHA = see; }
#endif
	float rim = 1.0 - abs(dot(normalize(VIEW), NORMAL));
	vec3 world_normal = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	already = paint * fill_light(world_normal) + smoothstep(0.70, 0.74, rim) * paint * vec3(0.55, 0.34, 0.2) + from_colour(flash) * flash_power;
	hazy = haze_at(-VERTEX.z);
	already = mix(already, HAZE, hazy);
	ALBEDO = vec3(1.0);
	EMISSION = to_screen(already);
	FOG = vec4(0.0);
}

void light() {
	float sun = steps(dot(NORMAL, LIGHT)) * ATTENUATION;
	vec3 add = paint * (1.0 - hazy) * (sun * LIGHT_COLOR / PI + warm * vec3(0.2, 0.11, 0.13) * (1.0 - smoothstep(0.5, 0.85, sun * 0.8 + 0.42)));
	// The browser renderer adds the sun as screen colours, so there this asks for the step from "already" to the right sum.
	// In the other renderers it is simply "add"
	DIFFUSE_LIGHT += from_colour(max(to_screen(already + add) - to_screen(already), vec3(0.0)));
}
