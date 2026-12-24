class_name Fx
extends Node3D
## Sparks, dust, impact stars, rings, blade trails and the manga sound words.

class Swarm extends MultiMeshInstance3D: ## many small tumbling pieces drawn in one go
	var list: Array = []
	var next := 0
	var shrink := false

	func _init(mesh: Mesh, mat: Material, n: int, shrinks: bool) -> void:
		multimesh = MultiMesh.new()
		multimesh.transform_format = MultiMesh.TRANSFORM_3D
		multimesh.use_colors = true
		multimesh.mesh = mesh
		multimesh.instance_count = n
		material_override = mat
		shrink = shrinks
		cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		custom_aabb = AABB(Vector3(-200, -5, -200), Vector3(400, 80, 400))
		for i in n:
			list.append({"life": 0.0})
			multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))

	func add(p: Vector3, v: Vector3, color: Color, size: float, life: float, g := 14.0, home := false) -> void:
		list[next] = {"p": p, "v": v, "life": life, "max": life, "s": size, "g": g, "home": home, "r": Vector3(randf(), randf(), randf()) * 6.0}
		multimesh.set_instance_color(next, color)
		next = (next + 1) % list.size()

	func update(dt: float, hero: Vector3) -> int: ## returns how many pieces reached the boy
		var got := 0
		for i in list.size():
			var q: Dictionary = list[i]
			if q.life <= 0.0: continue
			q.life -= dt
			q.v.y -= q.g * dt
			if q.home and q.max - q.life > 0.7:
				var d: Vector3 = hero - q.p
				if d.length() < 0.5:
					q.life = 0.0
					got += 1
				else: q.v = q.v.lerp(d.normalized() * 13.0, minf(1.0, dt * 7.0))
			q.p += q.v * dt
			if q.p.y < q.s * 0.5 and q.g > 0.0:
				q.p.y = q.s * 0.5
				q.v = Vector3(q.v.x * 0.7, q.v.y * -0.42, q.v.z * 0.7)
			var u: float = q.life / q.max
			var size: float = 0.0
			if q.life > 0.0: size = q.s * (sin(minf(1.0, u * 1.05) * PI * 0.5) * (1.6 - u * 0.6) if shrink else minf(1.0, u * 3.0))
			multimesh.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(q.r.x + q.life * 9.0, q.r.y + q.life * 7.0, q.r.z)).scaled(Vector3.ONE * size), q.p))
		return got

const FONT := preload("res://fonts/DelaGothicOne-Regular.woff2")

var shake := 0.0
var words: Control                ## the layer the sound words go on
var _bits: Swarm
var _arcs := Arcs.new()
var _dust: Swarm
var _live: Array = []
var _stars := {}
var _ring := Shapes.sector(1.0, PI, 0.8)
var _arc := Shapes.sector(1.0, 1.25, 0.45, 24)
var _pool: Array[Label] = []
var _next := 0
var _hook: Mesh                  ## the hand of the Magnet arm


func _ready() -> void:
	_hook = load("res://models/horseshoe.glb").instantiate().find_child("hook", true, false).mesh
	var spark := StandardMaterial3D.new()
	spark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	spark.vertex_color_use_as_albedo = true
	spark.vertex_color_is_srgb = true
	spark.albedo_color = Color(1.7, 1.7, 1.7)
	_bits = Swarm.new(BoxMesh.new(), spark, 150, false)
	add_child(_bits)
	var ball: Mesh = load("res://models/puff.glb").instantiate().find_child("ball", true, false).mesh
	var dust := Look.material("toon painted")
	_dust = Swarm.new(ball, dust, 60, true)
	add_child(_dust)
	add_child(_arcs)
	for k in ["hit", "heavy", "hurt", "cut", "volt"]: _stars[k] = load("res://textures/star_%s.png" % k)


func use_layer(layer: Control) -> void:
	words = layer
	for i in 9:
		var l := Label.new()
		l.add_theme_font_override("font", FONT)
		l.add_theme_color_override("font_outline_color", Color("1c1a2b"))
		l.add_theme_constant_override("outline_size", 10)
		l.modulate.a = 0.0
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		words.add_child(l)
		_pool.append(l)


func update(dt: float, hero: Vector3) -> int:
	_dust.update(dt, hero)
	_arcs.update(dt, Game.view.global_position)
	for f in _live.duplicate():
		f.t += dt
		var u: float = f.t / f.life
		if u >= 1.0:
			f.o.queue_free()
			_live.erase(f)
		else: f.step.call(u)
	return _bits.update(dt, hero)


func _play(o: Node3D, life: float, step: Callable) -> void:
	add_child(o)
	step.call(0.0)
	_live.append({"o": o, "t": 0.0, "life": life, "step": step})


func star(p: Vector3, kind: String, size: float) -> void:
	var s := Sprite3D.new()
	s.texture = _stars[kind]
	s.pixel_size = 1.0 / 256.0
	s.no_depth_test = true
	s.render_priority = 9
	s.shaded = false
	s.modulate = Color(1.25, 1.25, 1.25)
	var turned := randf() * TAU
	_play(s, 0.16, func(u: float) -> void:
		var big := maxf(0.001, size * (0.55 + 0.6 * sqrt(u)) * ((1.0 - u) / 0.3 if u > 0.7 else 1.0))
		s.transform = Transform3D(Game.view.global_basis.orthonormalized() * Basis(Vector3.BACK, turned) * Basis.from_scale(Vector3.ONE * big), p))


func ring(p: Vector3, r: float, color: Color, life := 0.4) -> void:
	var m := Shapes.mark(_ring, color)
	m.position = Vector3(p.x, 0.07, p.z)
	_play(m, life, func(u: float) -> void:
		m.scale = Vector3.ONE * (r * (1.0 - pow(1.0 - u, 3.0)) + 0.01)
		m.material_override.set_shader_parameter("tint", Color(color, 1.0 - u)))


func slash(p: Vector3, yaw: float, tilt: float, color: Color, r := 1.7, life := 0.13) -> void: ## a blade trail
	var g := Node3D.new()
	g.position = p
	g.rotation = Vector3(0, yaw, tilt)
	var m := Shapes.mark(_arc, color)
	g.add_child(m)
	_play(g, life, func(u: float) -> void:
		g.scale = Vector3.ONE * r * (0.8 + 0.3 * u)
		m.scale = Vector3(1.0 - u * 0.5, 1, 1)
		m.material_override.set_shader_parameter("tint", Color(color, 1.0 - u * u)))


func sparks(p: Vector3, n: int, colors: Array, speed := 6.0) -> void:
	for i in n:
		var c: Variant = colors[i % colors.size()]
		_bits.add(p, Vector3(randf() - 0.5, randf() * 0.8, randf() - 0.5) * speed * 2.0 * (0.4 + randf()), Data.colour(c), 0.05 + randf() * 0.07, 0.3 + randf() * 0.4)


func puff(p: Vector3, n: int, r: float, speed := 3.0) -> void:
	for i in n:
		var a := float(i) / n * TAU + randf()
		_dust.add(Vector3(p.x + cos(a) * r, 0.2 + maxf(p.y, 0.0), p.z + sin(a) * r), Vector3(cos(a) * speed, 0.8 + randf(), sin(a) * speed), Color("f5dcc0"), 0.35 + randf() * 0.4, 0.45 + randf() * 0.25, 0.0)


func arc(a: Vector3, b: Vector3, wide := 0.07, life := 0.15, sway := -1.0) -> void: _arcs.add(a, b, wide, life, sway)


func crackle(p: Vector3, r: float, wide := 0.03) -> void: ## one small spark around a point
	_arcs.add(p, p + Vector3(randf_range(-r, r), randf_range(-r, r), randf_range(-r, r)), wide, 0.1)


func shockwave(at: Vector3, r: float, from: Array) -> void: ## lightning running out over the ground in every direction
	var t := randf() * TAU
	for i in 9:
		var a := t + i / 9.0 * TAU
		var way := Vector3(cos(a), 0, sin(a))
		_arcs.add(at + way * 0.3 + Vector3.UP * 0.12, at + way * r * randf_range(0.82, 1.02) + Vector3.UP * 0.1, 0.13, randf_range(0.3, 0.46), 0.3)
	for f: Vector3 in from: _arcs.add(f, Vector3(f.x, 0.06, f.z), 0.12, 0.3)
	ring(at, r * 1.12, Color("fff38a"))


func hookshot(from: Node3D, to: Vector3) -> void: ## the hand of the Magnet arm on its cable, out and back
	var o := Node3D.new()
	var line := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 0.022; c.bottom_radius = 0.022; c.height = 1.0; c.radial_segments = 5; c.rings = 0
	line.mesh = c
	line.material_override = Look.material("flat color=1c1a2b")
	line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var hand := MeshInstance3D.new()
	hand.mesh = _hook
	o.add_child(line)
	o.add_child(hand)
	_play(o, 0.3, func(u: float) -> void:
		var a := from.global_position
		var b := a.lerp(to, u / 0.3 if u < 0.3 else 1.0 - (u - 0.3) / 0.7)
		var far := maxf(0.01, a.distance_to(b))
		var way := (to - a).normalized() if a.distance_to(to) > 0.01 else Vector3.DOWN
		line.transform = Transform3D(Basis(Quaternion(Vector3.UP, way)) * Basis.from_scale(Vector3(1, far, 1)), (a + b) / 2.0)
		hand.transform = Transform3D(Basis(Quaternion(Vector3.DOWN, way)), b))


func steam(p: Vector3) -> void:
	_dust.add(p + Vector3(randf_range(-0.35, 0.35), 0.3, randf_range(-0.35, 0.35)), Vector3(randf_range(-0.4, 0.4), 2.4 + randf(), randf_range(-0.4, 0.4)), Color.WHITE, 0.2 + randf() * 0.22, 0.5 + randf() * 0.3, 0.0)


func scrap(p: Vector3, n: int) -> void:
	for i in n: _bits.add(p, Vector3(randf() - 0.5, 0.7 + randf() * 0.6, randf() - 0.5) * 8.0, Color(["#ffc928", "#ff7f1f", "#a9b4c0"][i % 3]), 0.16, 5.0, 16.0, Game.trying.is_empty())


func kick(strength: float) -> void:
	shake = maxf(shake, strength)


func word(text: String, on: Node3D, color: String, size: float) -> void:
	word_at(text, on.global_position, color, size)


func word_at(text: String, p: Vector3, color: String, size: float) -> void: ## a manga sound word, so every sound is also seen
	var cam: Camera3D = Game.view
	if not words or not cam.is_inside_tree() or cam.is_position_behind(p): return
	var room := words.get_viewport_rect().size
	var at := cam.unproject_position(p)
	at.x = clampf(at.x + randf_range(-30, 30), 50, maxf(50, room.x - 60))
	at.y = clampf(at.y - 40 - randf() * 30, 70, maxf(70, room.y - 120))
	var l := _pool[_next]
	_next = (_next + 1) % _pool.size()
	l.text = text
	l.add_theme_font_size_override("font_size", int(30 * size))
	l.add_theme_color_override("font_color", Color(color))
	l.reset_size()
	l.pivot_offset = l.size / 2.0
	l.position = at - l.size / 2.0
	l.rotation_degrees = randf_range(-14, 10)
	if l.has_meta("tween") and l.get_meta("tween"): l.get_meta("tween").kill()
	l.modulate.a = 0.0
	l.scale = Vector2.ONE * 2.0
	var tw := l.create_tween().set_ignore_time_scale(true)
	l.set_meta("tween", tw)
	tw.tween_property(l, "modulate:a", 1.0, 0.08)
	tw.parallel().tween_property(l, "scale", Vector2.ONE * 0.94, 0.08)
	tw.tween_property(l, "scale", Vector2.ONE, 0.05)
	tw.tween_interval(0.3)
	tw.tween_property(l, "modulate:a", 0.0, 0.17)
	tw.parallel().tween_property(l, "position:y", l.position.y - l.size.y * 0.4, 0.17)
