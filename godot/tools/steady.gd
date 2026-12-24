extends SceneTree
## Godot gives the parts of an imported model random names, so the same model comes out a little different every time. Then a new build of an
## unchanged game would be offered as an update, 18 MB for nothing. This numbers the parts instead. tools/build.sh runs it after an import:
## godot --headless --path godot --script res://tools/steady.gd

const DIR := "res://.godot/imported/"
var _met := {}
var _all: Array[Resource] = []


func _initialize() -> void:
	for f in DirAccess.get_files_at(DIR):
		if not f.ends_with(".scn"): continue
		var scene: PackedScene = ResourceLoader.load(DIR + f, "", ResourceLoader.CACHE_MODE_IGNORE)
		var b: Dictionary = scene._bundled
		if b.has("node_ids") and b.node_ids.size() and b.node_ids[0] == 1: continue # done before
		_met = {}; _all = []
		_look(b.variants)
		for i in _all.size(): _all[i].set_scene_unique_id("part%d" % (i + 1))
		if b.has("node_ids"):
			b.node_ids = PackedInt32Array(range(1, b.node_count + 1))
			scene._bundled = b
		var bad := ResourceSaver.save(scene, DIR + f, ResourceSaver.FLAG_COMPRESS)
		if bad: return stop("%s: %s" % [f, error_string(bad)])
		_sign(f)
	quit()


func stop(why: String) -> void:
	printerr(why)
	quit(1)


func _look(v: Variant) -> void: ## collects the resources that live inside this scene, always in the same order
	if v is Array: for x: Variant in v: _look(x)
	elif v is Dictionary: for k: Variant in v: _look(v[k])
	elif v is Resource and not _met.has(v) and (v.resource_path.is_empty() or "::" in v.resource_path):
		_met[v] = true
		_all.append(v)
		for p in v.get_property_list():
			if p.usage & PROPERTY_USAGE_STORAGE: _look(v.get(p.name))


func _sign(f: String) -> void: ## Godot imports a model again if its file is not the one that it wrote down
	var note := DIR + f.trim_suffix(".scn") + ".md5"
	var lines := FileAccess.get_file_as_string(note).split("\n")
	for i in lines.size():
		if lines[i].begins_with("dest_md5"): lines[i] = "dest_md5=\"%s\"" % FileAccess.get_md5(DIR + f)
	FileAccess.open(note, FileAccess.WRITE).store_string("\n".join(lines))
