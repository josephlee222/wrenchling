class_name Senses
extends Node3D
## What robotic eyes and ears let him notice in a fight: weak spots, and attacks about to land. Which part does what is data.
## A port of the fight half of site/senses.js. Everything here shows on the screen, so none of it needs sound.

var _arrows: Array = []


func update(dt: float) -> void:
	_weak_spots(Game.sense("weak"), dt)
	_warnings(Game.sense("warns"))


func rest() -> void: ## at the workbench and on the title screen
	for a in _arrows: a.visible = false


func _weak_spots(w: Variant, dt: float) -> void:
	for r: Robot in Game.robots:
		if not w or not r.ready_to_hit() or r.dist() > w.far:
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
	var n := 0
	var boy: Boy = Game.boy
	if w and Game.mode == "fight":
		for r: Robot in Game.robots:
			if not r.alive or r.state != "windup":
				r.warned = false
				continue
			if r.dist() > _reach(r.a) + 2.0: continue
			var u := clampf(r.t / (r.a.windup * r.fast), 0.0, 1.0)
			_point(n, r, Color("ff3b1f") if u > 0.68 else Color("ffc928"), 0.85 + u * 0.5, 1.55 - u * 0.35)
			n += 1
			if u > 0.72 and not r.warned:
				r.warned = true
				Game.slow = w.slow
				Game.slow_time = w.time
				Sound.play("ping")
				Game.fx.word("ピキーン", boy.joints.head, "#8ffff0", 1.15)
	for i in range(n, _arrows.size()): _arrows[i].visible = false


func _reach(a: Dictionary) -> float: ## how far away an attack can hit
	return a.length if a.has("length") else a.get("radius", a.get("reach", 4.0)) + (a.aim[1] if a.get("aim") is Array else a.get("far", 0.0))


func _point(i: int, r: Robot, color: Color, size: float, far: float) -> void: ## an arrow on the ground round him
	if i >= _arrows.size():
		var o := Node3D.new()
		o.add_child(Shapes.mark(Shapes.arrow(1.35), Color("1c1a2b")))
		o.add_child(Shapes.mark(Shapes.arrow(1.0), Color.WHITE))
		o.get_child(1).position.y = 0.012
		o.get_child(1).material_override.render_priority = 3
		add_child(o)
		_arrows.append(o)
	var boy: Boy = Game.boy
	var way := atan2(r.px - boy.px, r.pz - boy.pz)
	var a: Node3D = _arrows[i]
	a.visible = true
	a.position = Vector3(boy.px + sin(way) * far, boy.py + 0.07, boy.pz + cos(way) * far)
	a.rotation.y = way
	a.scale = Vector3.ONE * size
	a.get_child(1).material_override.set_shader_parameter("tint", color)
