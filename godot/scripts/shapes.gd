class_name Shapes
## Small flat meshes that lie on the ground or hang in the air, and the see-through material they share.

const MARK := preload("res://shaders/mark.gdshader")


static func _mesh(points: PackedVector3Array) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return m


static func sector(radius: float, half: float, inner := 0.0, steps := 40) -> ArrayMesh: ## part of a disc or a ring, facing +z
	var p := PackedVector3Array()
	var at := func(i: int, r: float) -> Vector3:
		var w := lerpf(-half, half, float(i) / steps)
		return Vector3(sin(w) * r, 0, cos(w) * r)
	for i in steps:
		p.append_array([at.call(i, inner), at.call(i, radius), at.call(i + 1, radius)])
		if inner > 0.0: p.append_array([at.call(i, inner), at.call(i + 1, radius), at.call(i + 1, inner)])
	return _mesh(p)


static func arrow(size: float) -> ArrayMesh: ## a chunky pointer that lies on the ground and points towards +z
	var p := PackedVector3Array()
	var c := [Vector2(0, 0.42), Vector2(0.4, -0.1), Vector2(0.17, -0.05), Vector2(0, 0.1), Vector2(-0.17, -0.05), Vector2(-0.4, -0.1)]
	for t in [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]:
		for i in t: p.append(Vector3(c[i].x, 0, c[i].y) * size)
	return _mesh(p)


static func dart(size: float) -> ArrayMesh: ## a slimmer pointer, for the way to go
	var c := [Vector2(0, 0.34), Vector2(0.26, -0.12), Vector2(0, 0), Vector2(-0.26, -0.12)]
	var p := PackedVector3Array()
	for i in [0, 1, 2, 0, 2, 3]: p.append(Vector3(c[i].x, 0, c[i].y) * size)
	return _mesh(p)


static func strip(width: float) -> ArrayMesh: ## one metre long, from here towards +z
	var w := width / 2.0
	return _mesh(PackedVector3Array([Vector3(-w, 0, 0), Vector3(w, 0, 0), Vector3(w, 0, 1), Vector3(-w, 0, 0), Vector3(w, 0, 1), Vector3(-w, 0, 1)]))


static func mark(mesh: Mesh, color: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	m.mesh = mesh
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := ShaderMaterial.new()
	mat.shader = MARK
	mat.render_priority = 2
	mat.set_shader_parameter("tint", color)
	m.material_override = mat
	return m
