class_name Arcs
extends MeshInstance3D
## Jagged lightning. Every bolt is a ribbon that faces the camera: an ink edge, a yellow body and a white core.

const MOST := 20                 ## bolts at the same time
const STEPS := 9                 ## corners in each
const COLORS := [Color("1c1a2b"), Color("ffe14d"), Color("ffffff")]
const WIDE := [1.0, 0.62, 0.26]

var _live: Array = []
var _mesh := ImmediateMesh.new()


func _ready() -> void:
	mesh = _mesh
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	custom_aabb = AABB(Vector3(-200, -5, -200), Vector3(400, 80, 400))
	var m := ShaderMaterial.new()
	m.shader = preload("res://shaders/arc.gdshader")
	m.render_priority = 3
	material_override = m


func add(a: Vector3, b: Vector3, wide: float, life: float, sway := -1.0) -> void:
	if _live.size() >= MOST: _live.pop_front()
	_live.append({"a": a, "b": b, "w": wide, "life": life, "t": 0.0, "tick": 0.0, "off": [], "sway": sway if sway >= 0.0 else 0.06 + a.distance_to(b) * 0.07})


func update(dt: float, eye: Vector3) -> void:
	_mesh.clear_surfaces()
	for q in _live: q.t += dt
	_live = _live.filter(func(q: Dictionary) -> bool: return q.t < q.life)
	if _live.is_empty(): return
	_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for q in _live:
		q.tick -= dt
		if q.tick <= 0.0: # a new zigzag about 20 times a second
			q.tick = 0.045
			q.off = [Vector2.ZERO]
			for i in STEPS: q.off.append(Vector2(randf_range(-1, 1), randf_range(-1, 1)))
			q.off[-1] = Vector2.ZERO
		var d: Vector3 = q.b - q.a
		var across: Vector3 = (eye - q.a).cross(d).normalized()
		var up: Vector3 = d.cross(across).normalized()
		var spots := []
		for i in STEPS + 1:
			var u := float(i) / STEPS
			var e: float = q.sway * sin(PI * minf(1.0, u * 1.6 + 0.12))
			var p: Vector3 = q.a + d * u + across * q.off[i].x * e + up * q.off[i].y * e
			spots.append(Vector3(p.x, maxf(0.05, p.y), p.z))
		var wide: float = q.w * (1.0 - pow(q.t / q.life, 3.0))
		for l in 3:
			_mesh.surface_set_color(COLORS[l])
			for i in STEPS:
				var r0: Vector3 = across * wide * (1.0 - float(i) / STEPS * 0.45) * WIDE[l]
				var r1: Vector3 = across * wide * (1.0 - float(i + 1) / STEPS * 0.45) * WIDE[l]
				for v in [spots[i] + r0, spots[i] - r0, spots[i + 1] + r1, spots[i] - r0, spots[i + 1] - r1, spots[i + 1] + r1]: _mesh.surface_add_vertex(v)
	_mesh.surface_end()
