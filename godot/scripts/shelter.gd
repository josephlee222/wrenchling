class_name Shelter
extends Node3D
## The tin roof over a workbench. Its roof and its posts turn to glass, each by itself, only while they really stand between
## the camera and him, or the robot he is fighting. A port of seeThrough() in site/yard.js.

const GLASS := preload("res://shaders/toon_glass.gdshader")
const FAINT := 0.16

class Pane: ## a part of it that fades by itself
	var see := 1.0
	var solid: Array = []        ## [mesh, its own look, the same as glass]
	var ink: Array = []          ## outlines, gone as soon as it fades
	var edge: MeshInstance3D     ## shows where the roof is while you look through it

	func add(o: Node3D) -> void:
		for m: MeshInstance3D in ([o] if o is MeshInstance3D else []) + o.find_children("*", "MeshInstance3D", true, false):
			var look: ShaderMaterial = m.mesh.surface_get_material(0)
			if look.resource_name.begins_with("ink"):
				ink.append(m)
				continue
			var glass: ShaderMaterial = look.duplicate()
			if not look.resource_name.contains("clear"): glass.shader = GLASS
			solid.append([m, look, glass])

	func fade(on: bool, dt: float) -> void:
		var to := Data.damp(see, FAINT if on else 1.0, 9, dt)
		if to > 0.99 and not on: to = 1.0
		if to == see: return
		see = to
		for q in solid:
			q[0].material_override = q[2] if see < 1.0 else null
			q[2].set_shader_parameter("see", see)
		for m in ink: m.visible = see > 0.97
		if edge: edge.visible = see <= 0.97

var _lid: Node3D
var _half := Vector3.ZERO
var _x := 0.0
var _z := 0.0
var _posts: Array = []           ## whatever stands up straight: it hides him too
var _panes: Array[Pane] = [Pane.new(), Pane.new()]


func setup(model: Node3D, d: Dictionary, lid: Vector2) -> void:
	_x = d.x; _z = d.z; _posts = d.veil
	_half = Vector3(lid.x / 2.0 + 0.3, 0.25, lid.y / 2.0 + 0.3)
	_lid = model.find_child("*_lid", true, false)
	_panes[0].add(_lid)
	_panes[0].add(model.find_child("*_board", true, false))
	_panes[1].add(model.find_child("*_legs", true, false))
	var c := []
	for i in 8: c.append(Vector3(lid.x / 2.0 * (1 if i & 1 else -1), 0.06 * (1 if i & 2 else -1), lid.y / 2.0 * (1 if i & 4 else -1)))
	var p := []
	for i in 8:
		for bit in [1, 2, 4]:
			if i & bit: continue
			for v in [c[i], c[i | bit]]: p.append_array([v.x, v.y, v.z])
	_panes[0].edge = Life.lines(p)
	_panes[0].edge.visible = false
	_lid.add_child(_panes[0].edge)


func update(dt: float, eye: Vector3, sight: Array) -> void: ## sight: what has to stay in sight
	var hides := [false, false]
	if Vector2(Game.boy.px - _x, Game.boy.pz - _z).length() < 16.0:
		var to_lid := _lid.global_transform.affine_inverse()
		for p: Vector3 in sight:
			hides[0] = hides[0] or Terrain.through_box(to_lid * eye, to_lid * p, _half)
			for q: Array in _posts:
				if hides[1]: break
				var near := Terrain.near_line(q[0], q[1], eye.x, eye.z, p.x, p.z)
				hides[1] = near.distance_to(Vector2(q[0], q[1])) < 0.34 and near.distance_to(Vector2(p.x, p.z)) > 0.7
	for i in 2: _panes[i].fade(hides[i], dt)
