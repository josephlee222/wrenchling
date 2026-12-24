shader_type spatial; // toon_front, seen from both sides
render_mode ambient_light_disabled, specular_disabled, cull_disabled;
stencil_mode write, compare_always, 1;
#include "res://shaders/toon.gdshaderinc"
