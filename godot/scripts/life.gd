class_name Life
extends Node3D
## Small things that move by themselves and never get in the way: gulls, smoke, red lamps, washing on a line, wind turbines.
## Where they are is data ("life" and "quayLife" in data/yard.json). A port of the class Life in site/art-world.js.

const WING := [[0, 0, .16], [0, 0, -.16], [.5, .12, -.02], [.5, .12, -.02], [0, 0, -.16], [.5, .12, -.14], [.5, .12, -.02], [.5, .12, -.14], [1.05, .02, -.2]]
const BIRDS := 6
const PUFFS := 7                 ## in the air above each chimney

var _d: Dictionary
var _gulls: MultiMesh
var _smoke: MultiMesh
var _lamps: MultiMeshInstance3D
var _cloth: Array[Node3D] = []
var _blades: Array[Node3D] = []


func _init(d: Dictionary, model: Node3D = null) -> void: ## model: where the washing and the turbines are, if there are any
	_d = d
	if d.has("gulls"):
		var wing := SurfaceTool.new()
		wing.begin(Mesh.PRIMITIVE_TRIANGLES)
		for v in WING: wing.add_vertex(Vector3(v[0], v[1], v[2]))
		_gulls = _many(wing.commit(), Look.material("flat"), BIRDS * 2).multimesh
	if d.has("smoke"):
		var ball: Mesh = load("res://models/puff.glb").instantiate().find_child("ball", true, false).mesh
		_smoke = _many(ball, Look.material("toon color=f6e4d6"), d.smoke.size() * PUFFS).multimesh
	if d.has("blink"):
		var bulb := SphereMesh.new()
		bulb.radius = 0.24; bulb.height = 0.48; bulb.radial_segments = 8; bulb.rings = 5
		var red := Look.material("flat color=ff3b30")
		red.set_shader_parameter("haze", false)
		_lamps = _many(bulb, red, d.blink.size())
		for i in d.blink.size(): _lamps.multimesh.set_instance_transform(i, Transform3D(Basis(), Vector3(d.blink[i][0], d.blink[i][1], d.blink[i][2])))
	if not model: return
	for i in d.get("cloth", []).size(): _cloth.append(model.find_child("cloth_%d" % i, true, false))
	for i in d.get("turbine", []).size(): _blades.append(model.find_child("blades_%d" % i, true, false))


func _many(mesh: Mesh, look: Material, n: int) -> MultiMeshInstance3D:
	var o := MultiMeshInstance3D.new()
	o.multimesh = MultiMesh.new()
	o.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	o.multimesh.mesh = mesh
	o.multimesh.instance_count = n
	o.material_override = look
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-200, -5, -200), Vector3(400, 80, 400))
	add_child(o)
	return o


func update(t: float) -> void:
	if _gulls:
		for i in BIRDS:
			var w := i * 1.1 + t * (0.16 + (i % 2) * 0.05)
			var r := 9.0 + i * 2.6
			var at := Vector3(_d.gulls[0] + cos(w) * r, _d.gulls[1] + (i % 3) * 1.8 + sin(t * 0.5 + i), _d.gulls[2] + sin(w) * r * 0.6)
			var flap := sin(t * 5.0 + i * 7.0) * maxf(0.0, sin(t * 0.7 + i * 2.0)) * 0.5
			var c := cos(-w) * 1.3
			var s := sin(-w) * 1.3
			for side in 2:
				var o := 1.0 if side else -1.0
				_gulls.set_instance_transform(i * 2 + side, Transform3D(Basis(Vector3(c * o, flap, -s * o), Vector3.UP, Vector3(s, 0, c)), at))
	if _smoke:
		for j in _d.smoke.size():
			var q: Array = _d.smoke[j]
			var big: float = q[3] if q.size() > 3 else 1.0
			var wide: float = q[4] if q.size() > 4 else 0.35
			for n in PUFFS:
				var u := fmod(t * 0.09 + float(n) / PUFFS + j * 0.37, 1.0)
				var size := (wide + u * 1.7) * big * minf(1.0, (1.0 - u) * 3.0) + 0.001
				_smoke.set_instance_transform(j * PUFFS + n, Transform3D(Basis.from_scale(Vector3.ONE * size * 2.0), Vector3(q[0] + u * u * 6.0 * big, q[1] + u * 7.0 * big, q[2] + sin(u * 5.0 + j) * 0.5)))
	if _lamps: _lamps.visible = fmod(t, 1.8) < 0.9
	for i in _cloth.size(): _cloth[i].rotation.x = sin(t * 1.7 + i * 0.8) * 0.22 + 0.1
	for i in _blades.size(): _blades[i].rotation.z = t * (0.5 + i * 0.12)


static func lines(points: Array) -> MeshInstance3D: ## wires that hang between poles: x, y, z of both ends of every piece
	var p := PackedVector3Array()
	for i in range(0, points.size(), 3): p.append(Vector3(points[i], points[i + 1], points[i + 2]))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = p
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_LINES, arrays)
	var o := MeshInstance3D.new()
	o.mesh = m
	o.material_override = Look.material("flat color=1c1a2b")
	o.material_override.set_shader_parameter("glow", 1.0)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o
