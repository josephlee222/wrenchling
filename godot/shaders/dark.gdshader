shader_type canvas_item; // a place without light: only a small round of it is left to see. Volt eyes see all of it, in green stripes
uniform vec2 room = vec2(412.0, 780.0); // the size of the screen, and where he stands on it
uniform vec2 at = vec2(200.0);
uniform float power = 0.0;
uniform bool sees = false;
void fragment() {
	if (sees) {
		COLOR = mix(vec4(0.173, 0.227, 0.063, 0.85), vec4(0.078, 0.122, 0.122, 0.85), step(3.0, mod(UV.y * room.y, 6.0)));
	} else {
		float far = distance(UV * room, at);
		COLOR = vec4(0.043, 0.039, 0.11, far < 128.0 ? 0.55 * smoothstep(74.0, 128.0, far) : mix(0.55, 0.96, clamp((far - 128.0) / 87.0, 0.0, 1.0)));
	}
	COLOR.a *= power;
}
