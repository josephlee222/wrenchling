shader_type spatial; // the ink line round him and the robots, with the mark of toon_front
render_mode unshaded, cull_front, shadows_disabled, skip_vertex_transform;
stencil_mode write, compare_always, 1;
#include "res://shaders/ink.gdshaderinc"
