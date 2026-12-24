class_name Look
## Turns the name of a material in a .glb file into a real one. tools/export.js writes names such as
## "toon warm painted", "ink 0.022" or "flat color=ffe08a", so a model says how it wants to be drawn.

const TOON := preload("res://shaders/toon.gdshader")
const TOON_BOTH := preload("res://shaders/toon_both.gdshader")
const STICKER := preload("res://shaders/toon_sticker.gdshader")
const FLAT := preload("res://shaders/flat.gdshader")
const INK := preload("res://shaders/ink.gdshader")
const FRONT := {TOON: preload("res://shaders/toon_front.gdshader"), TOON_BOTH: preload("res://shaders/toon_both_front.gdshader"), INK: preload("res://shaders/ink_front.gdshader")}


static func in_front(m: ShaderMaterial) -> ShaderMaterial: ## for him and the robots. See glow.gdshader
	m.shader = FRONT.get(m.shader, m.shader)
	return m


static func material(look: String) -> ShaderMaterial:
	var words := look.split(" ")
	var m := ShaderMaterial.new()
	m.resource_name = look
	if words[0] == "ink":
		m.shader = INK
		m.set_shader_parameter("thick", float(words[1]))
		return m
	if words[0] == "flat":
		m.shader = FLAT
	elif "sticker" in words:
		m.shader = STICKER
		m.render_priority = 1
	else:
		m.shader = TOON_BOTH if "both" in words else TOON
	for w in words:
		if w == "painted":
			m.set_shader_parameter("painted", true)
		elif w == "warm":
			m.set_shader_parameter("warm", 1.0)
		elif w.begins_with("color="):
			m.set_shader_parameter("tint", Color(w.substr(6)))
			m.set_shader_parameter("glow", 1.6)
		elif w.begins_with("map="):
			m.set_shader_parameter("has_map", true)
			m.set_shader_parameter("map", load("res://textures/%s.png" % w.substr(4)))
	if look == "flat map=sea":
		m.set_shader_parameter("repeat", Vector2(26, 34))
		m.set_shader_parameter("drift", Vector2(0, -0.012))
	elif look == "flat map=sky":
		m.set_shader_parameter("haze", false)
	return m
