shader_type spatial; // him and the robots: they leave a mark where they are drawn, so that what glows through walls never covers them. See glow.gdshader
render_mode ambient_light_disabled, specular_disabled;
stencil_mode write, compare_always, 1;
#include "res://shaders/toon.gdshaderinc"
