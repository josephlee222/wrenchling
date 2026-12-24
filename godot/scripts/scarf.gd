class_name Scarf
extends MeshInstance3D
## One tail of his scarf. It trails behind him, with an ink edge.

const N := 8

var side := 1.0
var gap := 0.13
var _pts: Array[Vector3] = []
var _t := 0.0
var _mesh := ImmediateMesh.new()
var _cloth: ShaderMaterial
var _line: ShaderMaterial


func _init(which := 1.0, length := 1.05) -> void:
	side = which
	gap = length / N
	_t = which * 9.0
	mesh = _mesh
	top_level = true
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	custom_aabb = AABB(Vector3(-40, -5, -40), Vector3(80, 40, 80))
	_cloth = Look.material("flat color=" + ("e5323b" if which > 0.0 else "b71f33"))
	_line = Look.material("flat color=1c1a2b")
	for m in [_cloth, _line]: m.set_shader_parameter("glow", 1.0)
	_pts.resize(N)


func reset(p: Vector3) -> void: _pts.fill(p)


func update(dt: float, anchor: Vector3, back: Vector3, eye: Vector3) -> void:
	_t += dt
	var across := Vector3(back.z, 0, -back.x)
	_pts[0] = anchor + across * side * 0.08
	for i in range(1, N):
		var w := sin(_t * 6.0 - i * 0.8) * 0.5
		var p := _pts[i] + Vector3(back.x * 1.7 + across.x * w, -1.1 + sin(_t * 5.0 - i) * 0.7, back.z * 1.7 + across.z * w) * dt
		var d := p - _pts[i - 1]
		p = _pts[i - 1] + d.normalized() * gap
		p.y = maxf(p.y, 0.06)
		_pts[i] = p
	_mesh.clear_surfaces()
	var tip := (_pts[N - 1] - _pts[N - 2]).normalized()
	for layer in [[_line, 0.017], [_cloth, 0.0]]:
		_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP, layer[0])
		for i in N:
			var w: float = 0.05 + i * 0.008 + layer[1]
			var p: Vector3 = _pts[i] + tip * (layer[1] if i == N - 1 else 0.0)
			if layer[1] > 0.0: p += (p - eye).normalized() * 0.03 # the ink lies behind the cloth
			var o := Vector3(across.x * w * 0.5, w, across.z * w * 0.5)
			_mesh.surface_add_vertex(p + o)
			_mesh.surface_add_vertex(p - o)
		_mesh.surface_end()
