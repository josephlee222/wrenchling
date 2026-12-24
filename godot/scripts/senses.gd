class_name Senses
extends Node3D
## What robotic eyes and ears let him notice in a fight: weak spots, and attacks about to land. Which part does what is data.
## In the scrapyard also: what glows through walls, buried things, and places without light.
## A port of site/senses.js. Everything here shows on the screen, so none of it needs sound.

var _arrows: Array = []
var _next := 0                   ## the first arrow that is still free
var _hum := 0.0                  ## seconds until the next buried thing hums
var _dark := 0.0
var _seen := {"awake": _glow("#ff4a30"), "asleep": _glow("#ffc928"), "hidden": _glow("#4dffb8")}


func update(dt: float) -> void:
	_weak_spots(Game.sense("weak"), dt)
	_next = 0
	_warnings(Game.sense("warns"))
	_listen(Game.sense("hears"), dt)
	for i in range(_next, _arrows.size()): _arrows[i].visible = false
	_look_through(Game.sense("sees"))
	_darkness(dt)


func rest() -> void: ## at the workbench and on the title screen
	for a in _arrows: a.visible = false
	_dark = 0.0
	Game.hud.darkness(0.0, false, Vector3.ZERO)


# ---------- seeing through walls ----------
static func _glow(color: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = preload("res://shaders/glow.gdshader")
	m.render_priority = -5
	m.set_shader_parameter("tint", Color(color))
	return m


func _glow_of(root: Node) -> Array: ## a second skin for all its solid shapes
	var all: Array = []
	for m: MeshInstance3D in root.find_children("*", "MeshInstance3D", true, false):
		if not m.mesh or m.name.ends_with("ink"): continue
		var look := m.mesh.surface_get_material(0)
		if not look or not look.resource_name.begins_with("toon") or look.resource_name.contains("sticker"): continue
		var g := MeshInstance3D.new()
		g.mesh = m.mesh
		g.material_override = _seen.hidden
		g.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.add_child(g)
		all.append(g)
	return all


func _light_up(glow: Array, on: bool, kind: String) -> void:
	if glow.is_empty() or (glow[0].visible == on and glow[0].material_override == _seen[kind]): return
	for g: MeshInstance3D in glow:
		g.visible = on
		g.material_override = _seen[kind]


func _look_through(far: Variant) -> void:
	for m: ShaderMaterial in _seen.values(): m.set_shader_parameter("stripe", 4.0 * get_window().content_scale_factor)
	for r: Robot in Game.robots:
		if far and not r.glow: r.glow = _glow_of(r.get_child(0))
		_light_up(r.glow, far and r.ready_to_hit() and r.dist() < far, "awake" if r.awake else "asleep")
	if not Game.yard: return
	for p in Game.yard.picks:
		if far and not p.glow: p.glow = _glow_of(p.model)
		_light_up(p.glow, far and Vector2(p.node.position.x - Game.boy.px, p.node.position.z - Game.boy.pz).length() < far, "hidden")
	for q in Game.yard.things: # what a crate or a wall hides
		if not q.hides or q.needs: continue
		if far and not q.glow:
			var f := Game.yard.find_of(q.hides)
			var inside := Game.yard.model_of("find_" + f.get("gives", f.kind))
			inside.scale = Vector3.ONE * 0.8
			inside.position.y = 0.2
			q.glow = _glow_of(inside)
			for g: MeshInstance3D in q.glow: # only the second skin is left of it
				g.get_parent().layers = 0
			for m: MeshInstance3D in inside.find_children("*", "MeshInstance3D", true, false):
				if m not in q.glow: m.layers = 0
			q.add_child(inside)
		_light_up(q.glow, far and q.alive and not Game.yard.found.has(q.hides) and Vector2(q.px - Game.boy.px, q.pz - Game.boy.pz).length() < far, "hidden")


# ---------- places without light ----------
func _darkness(dt: float) -> void:
	var here: bool = Game.yard != null and Game.yard.dark_here()
	var sees := Game.sense("dark") != null
	_dark = Data.damp(_dark, 1.0 if here else 0.0, 3.5, dt)
	var boy: Boy = Game.boy
	Game.hud.darkness(_dark, sees, Vector3(boy.px, boy.py + 0.9, boy.pz))
	if not here or sees: return
	var k: String = Data.parts.keys().filter(func(n: String) -> bool: return Data.parts[n].has("dark"))[0]
	var what: String = Data.full_name(k)
	Game.hud.tell("dark", "Too dark to see much. " + ("Your %s would help. Fit them at a workbench." % what if Game.owned[k] else "The %s has eyes that could help." % Data.droppers(k)[0]), 5)


func _weak_spots(w: Variant, dt: float) -> void:
	for r: Robot in Game.robots:
		if not w or not r.ready_to_hit() or not r.awake or r.dist() > w.far:
			r.weak = ""
			continue
		var ok := func(n: String) -> bool: return not r.gone.get(n, false) and not r.shut(n) and not r.is_loose(n)
		r.weak_time -= dt
		if r.weak and ok.call(r.weak) and r.weak_time > 0.0: continue
		var spots: Array = (["body"] + r.limbs).filter(func(n: String) -> bool: return ok.call(n) and n != r.weak)
		if spots.size():
			r.weak = spots[int(Data.dice() * spots.size())]
			r.weak_time = w.every


func _warnings(w: Variant) -> void:
	var boy: Boy = Game.boy
	if w and Game.mode == "fight":
		for r: Robot in Game.robots:
			if not r.alive or r.state != "windup":
				r.warned = false
				continue
			if r.dist() > _reach(r.a) + 2.0: continue
			var u := clampf(r.t / (r.a.windup * r.fast), 0.0, 1.0)
			_point(r.px, r.pz, Color("ff3b1f") if u > 0.68 else Color("ffc928"), 0.85 + u * 0.5, 1.55 - u * 0.35)
			if u > 0.72 and not r.warned:
				r.warned = true
				Game.slow = w.slow
				Game.slow_time = w.time
				Sound.play("ping")
				Game.fx.word("ピキーン", boy.joints.head, "#8ffff0", 1.15)


func _listen(far: Variant, dt: float) -> void: ## buried things hum, and he sees where from
	if not Game.yard: return
	var boy: Boy = Game.boy
	if Game.yard.hot or boy.py >= 1.0: far = null
	var best: Thing = null
	for q in Game.yard.things:
		if q.needs != "hears": continue
		q.found = far and q.alive and q.dist() < far
		q.visible = not q.alive or (q.found and q.dist() < 7.0)
		if q.found and (not best or q.dist() < best.dist()): best = q
	if not best or Game.mode != "fight": return
	Game.hud.tell("hears", "Something hums under the ground. Follow the green arrow and hit the spot.", 6)
	var green := Color("4dffb8")
	if best.dist() > 2.0: _point(best.px, best.pz, green, 0.95, 1.9)
	_hum -= dt
	if _hum > 0.0: return
	_hum = lerpf(0.4, 1.5, best.dist() / far)
	Game.fx.ring(Vector3(best.px, 0.05, best.pz), 1.5, green, 0.7)
	Game.fx.ring(Vector3(boy.px, 0.05, boy.pz), 0.9, green)
	Sound.play("ping", lerpf(1.5, 0.7, best.dist() / far))


func _reach(a: Dictionary) -> float: ## how far away an attack can hit
	return a.length if a.has("length") else a.get("radius", a.get("reach", 4.0)) + (a.aim[1] if a.get("aim") is Array else a.get("far", 0.0))


func _point(x: float, z: float, color: Color, size: float, far: float) -> void: ## an arrow on the ground round him
	if _next >= _arrows.size():
		var o := Node3D.new()
		o.add_child(Shapes.mark(Shapes.arrow(1.35), Color("1c1a2b")))
		o.add_child(Shapes.mark(Shapes.arrow(1.0), Color.WHITE))
		o.get_child(1).position.y = 0.012
		o.get_child(1).material_override.render_priority = 3
		add_child(o)
		_arrows.append(o)
	var boy: Boy = Game.boy
	var way := atan2(x - boy.px, z - boy.pz)
	var a: Node3D = _arrows[_next]
	_next += 1
	a.visible = true
	a.position = Vector3(boy.px + sin(way) * far, boy.py + 0.07, boy.pz + cos(way) * far)
	a.rotation.y = way
	a.scale = Vector3.ONE * size
	a.get_child(1).material_override.set_shader_parameter("tint", color)
