// The browser renderer (Compatibility) takes screen colours, the Android and Windows ones take linear light.
// All sums in these shaders are in linear light: from_colour() turns a colour or a picture into it, to_screen() turns
// the result into what the renderer wants.
const vec3 HAZE = vec3(0.896, 0.434, 0.246); // far things fade into the evening sky

vec3 linear(vec3 c) { return mix(c / 12.92, pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
vec3 from_colour(vec3 c) { return linear(c); }
vec3 to_screen(vec3 c) { return encode(min(c, vec3(1.0))); }
#else
vec3 from_colour(vec3 c) { return c; }
vec3 to_screen(vec3 c) { return c; }
#endif
float haze_at(float far) { return clamp((far - 34.0) / 101.0, 0.0, 1.0); }
