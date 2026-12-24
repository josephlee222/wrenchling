@tool
extends EditorScenePostImport
## Runs when Godot imports a .glb file: gives every part the material its name asks for.

const WALK := ["boy", "loader", "courier", "welder", "foreman"] ## these stay in front of what glows through walls
var made := {}
var _walks := false


func _post_import(scene: Node) -> Object:
	_walks = get_source_file().get_file().get_basename() in WALK
	_dress(scene)
	return scene


func _dress(node: Node) -> void:
	if node is MeshInstance3D and node.mesh:
		for i in node.mesh.get_surface_count():
			var look: String = node.mesh.surface_get_material(i).resource_name
			if not made.has(look):
				made[look] = Look.in_front(Look.material(look)) if _walks else Look.material(look)
			node.mesh.surface_set_material(i, made[look])
			if not look.begins_with("toon") or look.contains("sticker") or node.name.begins_with("far") or node.name.begins_with("town"):
				node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for child in node.get_children():
		_dress(child)
