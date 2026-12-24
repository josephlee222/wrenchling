class_name Thing
extends Robot
## Something in the scrapyard that he can hit: a crate, a gate, a drinks machine, a steel plate to climb to.
## It answers the same questions as a robot, so every attack works on it. What each kind does is data: "kinds" in data/yard.json.

var kind := ""
var id := ""                     ## how the saved game remembers it. Crates have none: they are back after a rest
var k: Dictionary                ## its kind, with what is different for this one
var width := 0.0                 ## of a gate. Anything else is round
var side_box := 0.0              ## how far to the side its fuse box hangs
var block := 0.0                 ## how thick it is when he bumps into it
var arm := {}                    ## part -> how well it works on it. Empty: everything works
var hides := ""                  ## the find that comes out of it
var needs := ""                  ## only there for someone with this sense
var ledge: Terrain.Ledge         ## where a steel plate takes him
var found := false               ## he hears it
var shut_now := false            ## closed again for as long as a fight lasts
var left := 0.0
var cans := 0
var shake := 0.0
var _yard: Yard
var _pieces: Array[Node3D] = []
var _lamp: ShaderMaterial


func build(yard: Yard, o: Dictionary, model: Node3D) -> void:
	_yard = yard
	k = yard.d.kinds[o.kind].merged(o, true)
	kind = k.kind; id = k.get("id", ""); type = kind
	width = k.get("width", 0.0); side_box = k.get("side", 0.0); block = k.get("block", 0.55)
	hides = k.get("hides", ""); needs = k.get("needs", ""); ledge = k.get("ledge")
	var works_with: Variant = k.get("arm")
	arm = works_with if works_with is Dictionary else {works_with: 1.0} if works_with else {}
	d = {"radius": k.r, "limbs": {}, "name": "", "thing": true}
	if k.has("road"): # right across it
		var q: Array = yard.d.roads[k.road]
		px = lerpf(q[0], q[2], k.t); pz = lerpf(q[1], q[3], k.t)
		yaw = atan2(q[0] - q[2], q[1] - q[3])
	elif ledge:
		var front := ledge.outer(0.0, ledge.d / 2.0)
		px = front.x; pz = front.y; yaw = ledge.turn
	else:
		px = k.at[0]; pz = k.at[1]
		yaw = atan2(yard.d.places[k.face].x - px, yard.d.places[k.face].z - pz) if k.has("face") else fmod(px * 7.0, 1.0)
	add_child(model)
	place()
	for i in 9:
		var p := model.find_child("*_part%d" % i, true, false)
		if not p: break
		_pieces.append(p)
		_rest.append([p, null, p.transform])
	var bulb: MeshInstance3D = model.find_child("*_lamp", true, false)
	if bulb:
		_lamp = bulb.mesh.surface_get_material(0).duplicate()
		bulb.material_override = _lamp
	restore()


func restore() -> void: ## as it was when he first came here, unless the saved game says that it is open
	alive = true; found = false; shut_now = false; shake = 0.0
	left = k.hp; cans = int(k.get("cans", 0))
	for i in _pieces.size():
		_pieces[i].transform = _rest[i][2]
		_pieces[i].visible = true
	if k.get("falls") == "dug":
		visible = false
		move(0.0)
	if _lamp: _lamp.set_shader_parameter("tint", Color("5a4b5c"))
	if id and _yard.open.has(id): open_up(true)


# ---------- what the fight code asks a robot ----------
func at(_part: String) -> Vector3:
	if not side_box: return Vector3(px, pz, 0.4 if width else float(k.r))
	return Vector3(px + side_box * cos(yaw) + 0.6 * sin(yaw), pz - side_box * sin(yaw) + 0.6 * cos(yaw), k.r)


func dist() -> float:
	var q := at("")
	return Vector2(Game.boy.px - q.x, Game.boy.pz - q.y).length()


func part_at(_part: String) -> Vector3:
	var q := at("")
	return Vector3(q.x, k.top, q.y)


func ready_to_hit() -> bool: return alive and (needs == "" or found) ## buried things are only there for someone who hears them
func aim_part(_part: String) -> String: return "body"
func is_loose(_n: String) -> bool: return false
func reach_to(_limb: String) -> float: return 99.0
func low() -> bool: return true
func shock(_seconds: float) -> void: pass
func tug(_hold: float) -> void: pass


# ---------- what the yard asks ----------
func blocks() -> bool: return alive or shut_now
func works(part: String) -> bool: return arm.is_empty() or arm.has(part)


func along(x: float, z: float) -> Vector2: ## the closest point of a gate
	var c := cos(yaw) * width / 2.0
	var s := sin(yaw) * width / 2.0
	return Terrain.near_line(x, z, px - c, pz + s, px + c, pz - s)


func near() -> float: ## how far he is from the edge of it
	if width and not side_box: return along(Game.boy.px, Game.boy.pz).distance_to(Vector2(Game.boy.px, Game.boy.pz)) - 0.4
	return dist() - at("").z


# ---------- hitting it ----------
func hit(_part: String, dmg: float, by: String, _shove: float) -> void:
	if not alive: return
	if not works(by):
		Sound.play("clang")
		if k.has("say"): Game.hud.say(k.say, 3)
		return
	if kind == "plate": return
	left -= dmg * arm.get(by, 1.0)
	shake = 0.2
	if kind == "drinks": return _thump()
	if arm.size():
		Game.fx.word("ビリビリ" if kind == "fuse" else "ピシッ", self, "#ffffff", 1.1)
		Game.fx.sparks(part_at(""), 8, [_yard.d.gateColours[kind], "#ffffff"], 5)
	if left > 0.0: return
	open_up()
	if not id: return
	_yard.open[id] = true
	Game.save()
	_yard.after(id)


func _thump() -> void: ## the drinks machine lets go of a can
	if left > 0.0: return
	left = k.hp
	if cans <= 0: return Game.hud.say("Empty. It fills up when you use a workbench.", 2.5)
	cans -= 1
	Sound.play("clang")
	Game.fx.word("ガコン", self, "#8ffff0", 1.2)
	_yard.drop("can", px + sin(yaw) * 1.3, pz + cos(yaw) * 1.3)


func open_up(quiet := false) -> void: ## quiet: it was already open when he got here
	alive = false
	var fx: Fx = Game.fx
	var p := part_at("")
	var here := Vector3(px, 0, pz)
	var falls: String = k.get("falls", "")
	if _lamp: _lamp.set_shader_parameter("tint", Color("5dff9a"))
	if kind == "crate" or falls == "burst":
		for q in _pieces: q.visible = false
		if quiet: return
		var box := kind == "crate"
		_let_out()
		fx.puff(here, 14, 0.9, 5)
		fx.sparks(p, 22, ["#b98452", "#8a5a34", "#ffc928"] if box else ["#d9cfc6", "#9aa3ab", "#ff7f1f"], 7)
		fx.star(p, "heavy", 2.2 if box else 4.5)
		Sound.play("boom")
		fx.word_at("バキッ" if box else "ドガァン", p, "#ffc928", 1.1 if box else 1.8)
		fx.scrap(p, int(k.get("scrap", 8)))
		fx.kick(0.15 if box else 0.6)
	elif falls == "dug":
		move(1.0)
		visible = true
		if quiet: return
		_let_out()
		fx.puff(here, 16, 0.8, 5)
		fx.star(p, "heavy", 2.4)
		fx.kick(0.2)
		Sound.play("fit")
		fx.word_at("ザクッ", p, "#ffc928", 1.4)
		fx.scrap(p, int(k.scrap))
	elif quiet: move(1.0)
	else:
		var slides := falls == "slide"
		fx.star(p, "heavy", 3.4)
		fx.kick(0.4)
		Sound.play("shock" if slides else "cut")
		fx.word_at("ウィーン" if slides else "スパッ", p, "#ffc928", 1.6)
		_yard.animate(1.1 if slides else 0.55, move, func() -> void:
			if slides: return
			fx.puff(here, 16, 1.6, 4)
			fx.kick(0.4)
			Sound.play("boom"))


func _let_out() -> void: ## what was inside
	if hides and not _yard.found.has(hides) and not _yard.lying(hides): _yard.drop(_yard.find_of(hides).kind, px, pz, 0.0, hides)


func move(u: float) -> void: ## how far open it is, 0 to 1
	match k.get("falls", ""):
		"dug":
			_pieces[0].visible = u < 1.0
			_pieces[1].visible = u >= 1.0
		"flat":
			_pieces[0].rotation.x = -PI / 2.0 * u * u * 0.97
			_pieces[0].position.y = u * 0.12
		"slide":
			for i in _pieces.size(): _pieces[i].position.x = _rest[i][2].origin.x + (1.0 if i else -1.0) * width * 0.47 * Data.ease_in_out(u)


func pull(x: Boy.Act) -> void: ## the Magnet arm on a steel plate: up he goes
	if kind == "plate": Game.boy.climb(ledge, x.side)


func update(dt: float) -> void:
	if shake > 0.0:
		shake -= dt
		position.x = px + (sin(Game.time * 70.0) * 0.05 if shake > 0.0 else 0.0)
	if kind == "plate": _pieces[0].scale = Vector3.ONE * (1.0 + maxf(0.0, sin(Game.time * 4.0)) * 0.07)
