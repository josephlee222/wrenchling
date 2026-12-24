class_name Robot
extends Node3D
## Runs any robot described in data/game.json and knows nothing about a particular one.
## A port of site/robot.js: same states, same timing, same numbers. Giants change parts of it in giant.gd.

const HOME := Vector3(0, 0, 12)   ## the arena of the practice fights: x and z of the middle, and how far from it a robot goes
const RED := Color(0.898, 0.196, 0.231, 0.34)
const ZAP := "#ffe14d"           ## the colour of electric sound words
const HOT := Color(1.0, 0.231, 0.122, 0.34)

var type := ""
var d: Dictionary                ## its entry in the data
var joints := {}                 ## name -> Node3D
var rot := {}                    ## name -> Vector3, how far each joint is turned
var limbs: Array = []
var arm_names: Array = []
var limb_of := {}                ## root joint -> limb
var paint := {}                  ## body, head, armL, armR, leg -> its own material, so that it can flash
var eye: ShaderMaterial
var warnings := {}               ## one red shape on the ground per attack

var px := 0.0
var py := 0.0
var pz := 0.0
var yaw := 0.0
var fall_speed := 0.0
var push_x := 0.0
var push_z := 0.0
var state := "drop"
var t := 0.0
var wait := 0.0
var cool := 0.0
var rest_time := 0.0
var attack := ""
var a: Dictionary = {}
var side := "L"
var hit_at: Variant = null       ## Vector2 where a round attack lands
var struck := false
var hp := {}
var max_hp := {}
var loose := {}
var gone := {}
var flash := {}
var poise := 0.0
var walk := 0.0
var stun := 0.0
var alive := false
var lame := false
var blind := false
var heard := {"t": 0.0, "x": 0.0, "z": 0.0}
var level := 1
var orbit_way := 1.0             ## which way round it circles
var orbit_time := 0.0
var hop_way := 0.0
var frozen := 0.0                ## seconds it stays frozen by electricity
var proof := 0.0                 ## seconds until it can be frozen again
var weak := ""                   ## its weak spot, for eyes that can find one. See senses.gd
var glow: Array = []             ## what is seen of it through walls
var weak_time := 0.0
var clean := 0.0                 ## until when tearing a limb off it counts as a clean tear
var open := {}                   ## part -> until when its wires are bare. See setups.gd
var cuts := {}                   ## part -> the blade hits it took so far
var brief := 0.0                 ## seconds of a shorter stagger, after a pull by the Magnet arm
var tugged := 0.0                ## seconds until it can be pulled off balance again
var pulled := 0.0                ## until when it is off balance from a pull, and until when it can't be thrown again. See setups.gd
var flung := 0.0
var air := {}                    ## where it flies to while it is thrown
var phase := 1                   ## giants go through several. See giant.gd
var hips_at := 0.0               ## how high its hips are when it stands
var shown := {}                  ## which set-ups were already named, and until when
var home := HOME                 ## the yard it belongs to
var group := ""                  ## the robots it stands with there. See yard.gd
var awake := true                ## it has seen him
var watch := 0.0                 ## which way it looks as long as it hasn't
var warned := false              ## his ears have already heard this attack
var fast := 1.0
var strength := 1.0
var _rest: Array = []            ## where every joint belongs, to put a torn robot back together


func setup(robot_type: String, model: Node3D) -> void:
	type = robot_type
	d = Data.robots[type]
	add_child(model)
	limbs = d.limbs.keys()
	arm_names = limbs.filter(func(n: String) -> bool: return not d.limbs[n].get("leg", false) and not d.limbs[n].get("head", false))
	for n in limbs: limb_of[d.limbs[n].root] = n
	hips_at = d.stand
	for n in d.joints + d.debris + limb_of.keys() + d.gait.get("wheels", []) + ["hips", "core", "tipL", "tipR"]:
		var o: Node3D = null if joints.has(n) else model.find_child(n, true, false)
		if not o: continue
		joints[n] = o
		_rest.append([joints[n], joints[n].get_parent(), joints[n].transform])
	for m in model.find_children("paint_*", "MeshInstance3D", true, false):
		if m.name.ends_with("ink"): continue
		var key: String = m.name.split("_")[1]
		if not paint.has(key): paint[key] = m.mesh.surface_get_material(0).duplicate()
		m.set_surface_override_material(0, paint[key])
	var lens: MeshInstance3D = model.find_child("eye", true, false)
	eye = lens.mesh.surface_get_material(0).duplicate()
	lens.set_surface_override_material(0, eye)
	for n in d.attacks:
		var atk: Dictionary = d.attacks[n]
		var mesh := Shapes.strip(atk.width) if atk.has("length") else Shapes.sector(1.0, atk.angle if atk.shape == "fan" else PI, atk.get("inner", 0.0) / atk.radius)
		var base := Shapes.mark(mesh, RED)
		var fill := Shapes.mark(mesh, HOT)
		fill.position.y = 0.01
		var holder := Node3D.new()
		holder.add_child(base)
		holder.add_child(fill)
		holder.visible = false
		holder.top_level = true
		add_child(holder)
		warnings[n] = {"node": holder, "fill": fill}


func reset(round_no: int, x: float, z: float, delay: float, place_ := HOME) -> void:
	level = round_no
	home = place_; awake = true; group = ""
	for r in _rest:
		var j: Node3D = r[0]
		if j.get_parent() != r[1]: j.reparent(r[1], false)
		j.transform = r[2]
		j.visible = true
	for n in joints: rot[n] = Vector3.ZERO
	var n1 := round_no - 1
	var g: Dictionary = d.grow
	for k in d.hp:
		max_hp[k] = floorf(d.hp[k] * (1.0 + n1 * g.hp) + 0.5)
		hp[k] = max_hp[k]
		flash[k] = 0.0
	loose = {}; gone = {}
	fast = maxf(g.fastest, 1.0 - n1 * g.haste)
	strength = 1.0 + n1 * g.power
	stun = 0.0; lame = false; blind = false; heard.t = 0.0
	px = x; pz = z; py = 13.0; fall_speed = 0.0
	yaw = atan2(Game.boy.px - x, Game.boy.pz - z)
	wait = delay; cool = 0.8; poise = 0.0; walk = 0.0; push_x = 0.0; push_z = 0.0
	attack = ""; a = {}; hit_at = null; alive = true
	frozen = 0.0; proof = 0.0; weak = ""; weak_time = 0.0; warned = false
	clean = 0.0; open = {}; cuts = {}; shown = {}
	brief = 0.0; tugged = 0.0; pulled = 0.0; flung = 0.0; air = {}; phase = 1
	orbit_way = -1.0 if d.has("orbit") and Data.dice() < 0.5 else 1.0
	orbit_time = 0.0
	enter("drop")
	visible = true
	hide_warnings()
	place()


func hide_warnings() -> void:
	for k in warnings: warnings[k].node.visible = false


func place() -> void:
	position = Vector3(px, py, pz)
	rotation.y = yaw


func enter(next: String) -> void:
	state = next
	t = 0.0


func dist() -> float: return Vector2(Game.boy.px - px, Game.boy.pz - pz).length()
func gap_to(r: Robot) -> float: return Vector2(px - r.px, pz - r.pz).length()
func out() -> float: return Vector2(px - home.x, pz - home.y).length() ## how far it is from the middle of its yard
func crown() -> Node3D: return joints.core if blind else joints.head


func part_at(part: String) -> Vector3: ## where to aim to hit a part
	if part == "body": return joints[d.core].global_position
	var l: Dictionary = d.limbs[part]
	return joints[l.tip].global_position + Vector3(0, l.get("lift", 0.0), 0)


# Where to stand to hit a part, what blocks his way, and what can be hit. The same for the whole robot here, but not for a giant
func at(_part: String) -> Vector3: return Vector3(px, pz, d.radius) ## x, z, and how far its surface is from there
func solids() -> Array: return [Vector3(px, pz, d.block)] ## the same, for each thing he can't walk through
func shut(_part: String) -> bool: return false ## can't be hit right now
func aim_part(part: String) -> String: return "body" if part != "body" and gone.get(part, false) else part ## what he hits when he goes for a part
func reach_to(_limb: String) -> float: return dist() ## how far he is from a loose limb
func low() -> bool: return false
func guide() -> String: return "" ## what the player should do now


func label_of(part: String) -> String: ## what the screen calls it
	if part != "body": return d.limbs[part].label
	return d.shutLabel if shut(part) else d.get("bodyLabel", "Body")


func is_loose(n: String) -> bool: return loose.get(n, 0.0) > 0.0 and not gone.get(n, false)
func ready_to_hit() -> bool: return alive and state != "drop"


func sides() -> Array: ## the sides that still have an arm
	return ["L", "R"].filter(func(s: String) -> bool:
		return arm_names.any(func(n: String) -> bool: return not gone.get(n, false) and (d.limbs[n].side > 0) == (s == "L")))


func start(name_of: String, on_side: String) -> void:
	attack = name_of
	a = d.attacks[name_of]
	side = on_side
	hit_at = null
	enter("windup")
	Sound.play("warn")


func choose() -> void: ## picks an attack that suits the distance, then the arm to use
	var armed := arm_names.any(func(n: String) -> bool: return not gone.get(n, false))
	var far := dist()
	var ok: Array = d.attacks.keys().filter(func(n: String) -> bool:
		var q: Dictionary = d.attacks[n]
		if q.has("needs") and gone.get(q.needs, false): return false
		return q.when.any(func(w: Dictionary) -> bool:
			return (not w.has("limbs") or w.limbs == armed) and (not w.has("phase") or w.phase.any(func(p: float) -> bool: return int(p) == phase)) and far >= w.get("min", 0.0) and far < w.get("max", 99.0)))
	if ok.is_empty(): return
	var pick: String = ok[-1]
	if ok.size() > 1:
		var roll: float = Data.dice() * ok.reduce(func(sum: float, n: String) -> float: return sum + d.attacks[n].weight, 0.0)
		for n in ok:
			roll -= d.attacks[n].weight
			if roll < 0.0:
				pick = n
				break
	var s := sides()
	start(pick, s[int(floorf(Data.dice() * s.size()))] if s.size() else "L")
	Game.fx.word("！", crown(), "#ffc928", 1.4)


func attack_pose(which: String) -> Dictionary: ## a pose from the data, turned round if the right side is attacking
	var p: Variant = a.poses.get(which)
	if p == null: return {}
	if p is Array:
		for step in p:
			if t < step[0]:
				p = step[1]
				break
	var o := 1.0 if side == "L" else -1.0
	var opposite := "R" if side == "L" else "L"
	var out_pose := {}
	for k in p:
		match k:
			"arm": out_pose["arm" + side] = Data.flip(p[k], o)
			"fore": out_pose["fore" + side] = Data.flip(p[k], o)
			"other": out_pose["arm" + opposite] = Data.flip(p[k], o)
			"body": out_pose[k] = Data.flip(p[k], o)
			_: out_pose[k] = p[k]
	return out_pose


func aim(u: float, near: float) -> void: ## places and fills the warning on the ground. It stops following you at 62%
	var w: Dictionary = warnings[attack]
	var node: Node3D = w.node
	if a.shape == "circle":
		if a.aim is String and a.aim == "self": hit_at = Vector2(px, pz)
		elif a.aim is String: # it follows you, but no further than it can reach
			if u <= 0.62 or hit_at == null:
				var to := Vector2(Game.boy.px - px, Game.boy.pz - pz)
				hit_at = Vector2(px, pz) + to * minf(1.0, a.far / (to.length() if to.length() > 0.0 else 1.0))
		elif u <= 0.62 or hit_at == null:
			var r := clampf(near, a.aim[0], a.aim[1])
			hit_at = Vector2(px + sin(yaw) * r, pz + cos(yaw) * r)
		node.position = Vector3(hit_at.x, 0.05, hit_at.y)
		node.scale = Vector3(a.radius, 1, a.radius)
	else:
		node.position = Vector3(px, 0.05, pz)
		node.rotation = Vector3(0, yaw, 0)
		node.scale = Vector3(1, 1, a.length) if a.has("length") else Vector3(a.radius, 1, a.radius)
	node.visible = true
	w.fill.scale = Vector3(1, 1, maxf(u, 0.001)) if a.has("length") else Vector3(maxf(u, 0.001), 1, maxf(u, 0.001))


func strike(near: float, want: float) -> void:
	var fx: Fx = Game.fx
	var boy: Boy = Game.boy
	var light: bool = a.get("light", false)
	var zap: bool = a.get("zap", false)
	var hit_him := false
	fx.kick(0.1 if light else 0.32)
	Sound.play("shock" if zap else "cutair" if light else "boom")
	if zap: lightning()
	match a.shape:
		"strip":
			var ahead: float = (boy.px - px) * sin(yaw) + (boy.pz - pz) * cos(yaw)
			var aside: float = (boy.px - px) * cos(yaw) - (boy.pz - pz) * sin(yaw)
			fx.word(a.word, joints.core, ZAP, 1.2)
			hit_him = ahead > 0.0 and ahead < a.length + 0.2 and absf(aside) < a.width / 2.0 + 0.2
		"fan":
			hit_him = near < a.reach and absf(Data.turn(yaw, want)) < a.angle
			if not light: Sound.play("swing")
			slash()
			fx.word(a.word, joints.core, "#ffffff", 1.2)
		_:
			var here := Vector3(hit_at.x, 0, hit_at.y)
			fx.puff(here, 12, a.radius * 0.5, 4)
			fx.ring(here, a.radius * 1.25, Color("fff0d0"))
			fx.word(a.word, joints.core, ZAP if zap else "#ff7f1f", 1.4)
			hit_him = Vector2(boy.px - hit_at.x, boy.pz - hit_at.y).length() < a.radius + 0.25
	if hit_him: boy.hurt(a.dmg * strength, Vector2(px, pz), a.push, a.get("numb", 0.0))
	finish(a.rest)


func tips() -> Array: return sides().map(func(s: String) -> Vector3: return joints["tip" + s].global_position)


func lightning() -> void: ## what an electric attack looks like when it goes off
	if a.shape == "circle": return Game.fx.shockwave(Vector3(hit_at.x, 0, hit_at.y), a.radius, tips())
	var tip: Vector3 = joints["tip" + side].global_position
	var long: bool = a.has("length")
	var ahead: Vector3 = Vector3(sin(yaw), 0, cos(yaw)) * (a.length if long else a.reach)
	for i in 3:
		var aside: Vector3 = Vector3(cos(yaw), 0, -sin(yaw)) * (i - 1) * a.get("width", 1.0) * 0.3
		Game.fx.arc(tip, Vector3(px, 0.1 if long else 1.0, pz) + ahead + aside, 0.16 if i == 1 else 0.09, 0.26 + i * 0.04, 0.45 if long else 0.22)


func shock(seconds: float) -> void: ## a stun from electricity. Afterwards it can't be frozen again for a few seconds
	if not alive or state in ["held", "drop"] or stun or air: return
	if d.get("grounded", false): return Game.hud.tell("grounded-" + type, "Electricity can't freeze the %s." % d.name, 3)
	if proof > 0.0: return
	cancel()
	poise = 0.0
	frozen = seconds
	proof = seconds + 4.0
	clean = Game.time + seconds + Data.clean.frozen
	enter("frozen")
	Game.fx.word("ビリビリ", crown(), ZAP, 1.3)
	Sound.play("shock")


func tug(hold: float) -> void: ## pulled off balance by the Magnet arm: a short stagger, but not again for a few seconds
	if not alive or stun or air or tugged > 0.0 or state in ["held", "drop", "stagger", "frozen"]: return
	cancel()
	tugged = 3.5
	brief = 0.55 + hold
	enter("stagger")
	Game.fx.word("グイッ", crown(), "#ff8a7a", 1.2)


func slash() -> void:
	if not a.has("slash"): return
	var s: Dictionary = a.slash
	Game.fx.slash(Vector3(px, s.y, pz), yaw, s.get("tilt", 0.0) * (1.0 if side == "L" else -1.0), Data.colour(s.color), s.size, 0.2)


func hop() -> void: ## jumps away from you, or to the side if the fence is behind it
	var h: Dictionary = d.hop
	var far := func(way: float) -> float: return Vector2(px - home.x + sin(way) * h.speed * h.time, pz - home.y + cos(way) * h.speed * h.time).length()
	hop_way = yaw + PI
	for turned in [0.8, -0.8, 1.5, -1.5]:
		var way: float = yaw + PI + turned
		if far.call(hop_way) >= home.z - 1.0 and far.call(way) < far.call(hop_way): hop_way = way
	enter("hop")
	Sound.play("dodge")
	if h.has("word"): Game.fx.word(h.word, crown(), "#ffffff", 0.9)


func listen(dt: float) -> float: ## without a head it only knows roughly where you were a moment ago
	heard.t -= dt
	if heard.t <= 0.0:
		heard = {"t": 0.9 + Data.dice() * 0.8, "x": Game.boy.px + (Data.dice() - 0.5) * 3.6, "z": Game.boy.pz + (Data.dice() - 0.5) * 3.6}
	return atan2(heard.x - px, heard.z - pz)


func finish(rest: float) -> void: ## rests, or goes straight into the follow-up attack
	hide_warnings()
	hit_at = null
	if a.get("then") and Game.mode == "fight" and dist() < a.thenWithin:
		var o := "R" if side == "L" else "L"
		return start(a.then, o if o in sides() else side)
	rest_time = rest
	enter("recover")


func cancel() -> void:
	hide_warnings()
	hit_at = null


func update(dt: float) -> void:
	t += dt
	var fx: Fx = Game.fx
	for k in flash:
		flash[k] = maxf(0.0, flash[k] - dt)
		var lit: bool = flash[k] > 0.0
		var blink: bool = is_loose(k) and sin(Game.time * 22.0) > 0.2
		paint[k].set_shader_parameter("flash", Color.WHITE if lit else Color("8a5a00") if blink else Color.BLACK)
		paint[k].set_shader_parameter("flash_power", 0.55 if lit else 1.0)
	if not alive:
		if t > 2.6: visible = false
		return
	var near := dist()
	var truth := atan2(Game.boy.px - px, Game.boy.pz - pz)
	var want := listen(dt) if blind else truth
	var fighting: bool = Game.mode == "fight" and Game.boy.hp > 0.0 and awake
	var pose := {}
	var k := 9.0
	var speed := 0.0
	var way := 0.0               # which way it walks, measured from where it faces
	poise = maxf(0.0, poise - dt * 14.0)
	cool -= dt
	proof -= dt
	tugged -= dt
	push_x = Data.damp(push_x, 0, 6, dt); push_z = Data.damp(push_z, 0, 6, dt)
	px += push_x * dt; pz += push_z * dt
	if py != 0.0 and state not in ["drop", "hop"] and not air: py = Data.damp(py, 0, 18, dt)

	match state:
		"drop":
			if t > wait:
				fall_speed -= 34.0 * dt
				py += fall_speed * dt
			if py <= 0.0:
				py = 0.0
				enter("idle")
				cool = 1.0
				var l: Dictionary = d.landing
				fx.puff(Vector3(px, 0, pz), int(l.dust), l.dust / 10.0, 5)
				fx.kick(l.shake)
				Sound.play(l.sound)
				fx.word(l.word, joints.core, l.color, 1.5)
				if d.has("intro"): Game.hud.tell("met-" + type, d.intro, 5)
			pose = d.poses.drop.duplicate()
			k = 20.0
		"idle":
			yaw += Data.turn(yaw, want if awake else watch + sin(Game.time * 0.5 + px) * 0.8) * minf(1.0, dt * (d.turn if awake else 1.0))
			var pace: float = (d.speed + level * d.grow.speed) * (d.lame if lame else 1.0)
			if d.has("orbit") and not lame and fighting: # circles round you at arm's length instead of walking straight in
				var o: Dictionary = d.orbit
				var wall := out() > home.z - 1.0
				orbit_time -= dt
				if orbit_time <= 0.0 or (wall and orbit_time < o.swap[0]):
					if wall or Data.dice() < 0.5: orbit_way *= -1.0
					orbit_time = o.swap[0] + Data.dice() * o.swap[1] + (0.6 if wall else 0.0)
				speed = pace
				if near <= o.far:
					speed = pace * o.pace
					way = orbit_way * (2.2 if near < o.near else PI / 2.0)
			elif near > (d.stop * 0.8 if lame else d.stop) and fighting: speed = pace
			if cool <= 0.0 and fighting and Game.boy.doing() != "tear" and not Game.robots.any(func(r: Robot) -> bool: return r != self and r.alive and r.state in ["windup", "strike"]) and (near < d.engage[0] or near > d.engage[1]):
				choose()
			pose = d.poses.idle.duplicate()
			if speed and not way and d.poses.has("run"): pose.merge(d.poses.run, true)
		"windup":
			var u: float = minf(1.0, t / (a.windup * fast))
			if u <= 0.62: yaw += Data.turn(yaw, want) * minf(1.0, dt * d.get("aimTurn", 5.0))
			aim(u, near)
			pose = attack_pose("windup")
			if pose.has("body"): pose.body[2] = sin(Game.time * 60.0) * 0.03 * u
			if a.get("zap", false) and randf() < dt * (8.0 + u * 16.0):
				for q in tips(): fx.crackle(q, 0.3 + u * 0.3, 0.035 + u * 0.03)
			if a.get("smoke", false) and randf() < dt * 20.0: fx.puff(Vector3(px - sin(yaw), 0, pz - cos(yaw)), 1, 0.4, 1)
			if u >= 1.0:
				enter("strike")
				struck = false
				if hit_at == null: hit_at = Vector2(px, pz)
				if a.has("go"):
					Sound.play("cutair")
					fx.word(a.go, crown(), "#ffffff", 1.2)
		"strike":
			k = 30.0
			pose = attack_pose("strike")
			if a.shape == "line":
				speed = a.speed * strength
				if not struck and near < a.reach:
					struck = true
					slash()
					Game.boy.hurt(a.dmg * strength, Vector2(px, pz), a.push)
				if randf() < dt * 30.0: fx.puff(Vector3(px, 0, pz), 1, 0.5, 1)
				if a.has("trail"): fx.sparks(Vector3(px, 1.1, pz), 1, a.trail, 1.5)
				var wall := out() > home.z - 0.1
				if t > a.time or wall:
					if wall and a.has("wallWord"):
						fx.kick(0.4)
						Sound.play("boom")
						fx.word(a.wallWord, joints.core, "#ff7f1f", 1.3)
					finish(a.wallRest if wall and a.has("wallRest") else a.rest)
			elif t >= a.at and not struck:
				struck = true
				strike(near, truth)
		"recover":
			pose = attack_pose("rest")
			if a.get("steam", false) and randf() < dt * 16.0: fx.steam(joints.core.global_position)
			if a.get("dizzy", false):
				pose.body = [0.3, 0.0, sin(Game.time * 5.0) * 0.12]
				pose.head = [0.2, sin(Game.time * 6.0) * 0.5, 0.0]
			if t / rest_time >= 1.0:
				if a.get("hop", false) and not lame: hop()
				else: _calm()
		"hop":
			var h: Dictionary = d.hop
			var u: float = minf(1.0, t / h.time)
			px += sin(hop_way) * h.speed * dt
			pz += cos(hop_way) * h.speed * dt
			py = sin(u * PI) * h.height
			yaw += Data.turn(yaw, want) * minf(1.0, dt * d.turn)
			pose = d.poses.hop.duplicate()
			k = 18.0
			if u >= 1.0:
				py = 0.0
				_calm()
				fx.puff(Vector3(px, 0, pz), 5, 0.4, 2)
		"stagger":
			pose = (d.poses.fall if stun else d.poses.stagger).duplicate()
			if t > (stun if stun else brief if brief else float(d.stagger)):
				stun = 0.0
				brief = 0.0
				if d.has("hop") and not lame: hop()
				else:
					enter("idle")
					cool = 0.5
		"frozen":
			pose = d.poses.stagger.duplicate()
			pose.body = [Data.at(pose.get("body"), 0) * 0.5, 0.0, sin(Game.time * 75.0) * 0.07]
			pose.head = [-0.2, sin(Game.time * 60.0) * 0.15, 0.0]
			k = 26.0
			if randf() < dt * 22.0: fx.crackle(joints.core.global_position, 0.9, 0.07)
			if t > frozen:
				enter("idle")
				cool = 0.5
		"thrown": # by the Magnet arm. It lands against the other one, not inside it
			var u: float = minf(1.0, t / air.f.time)
			if air.to and air.to.alive:
				var to: Vector2 = Vector2(air.to.px, air.to.pz) - air.from
				var far: float = to.length() if to.length() > 0.0 else 1.0
				air.goal = air.from + to * maxf(0.0, far - air.to.d.radius) / far
			push_x = 0.0; push_z = 0.0
			px = lerpf(air.from.x, air.goal.x, u)
			pz = lerpf(air.from.y, air.goal.y, u)
			py = sin(u * PI) * air.high
			pose = d.poses.stagger.duplicate()
			pose.body = [-0.9 * sin(u * PI), 0.0, 0.5]
			k = 20.0
			if randf() < dt * 30.0: fx.sparks(joints.core.global_position, 1, ["#ff8a7a", "#ffffff"], 2)
			if u >= 1.0:
				Setups.crash(self)
				if not alive: return
		"held":
			pose.body = [-0.1, 0.0, sin(Game.time * 45.0) * 0.05]
			k = 20.0

	if speed:
		var w: Dictionary = d.gait
		var running := state == "strike"
		px += sin(yaw + way) * speed * dt
		pz += cos(yaw + way) * speed * dt
		var before := walk
		walk += dt * (w.run if running else w.walk)
		var s := sin(walk)
		var c := cos(walk)
		pose.legL = [s * w.swing]; pose.legR = [-s * w.swing]
		pose.shinL = [maxf(0, c) * w.swing + w.bend]; pose.shinR = [maxf(0, -c) * w.swing + w.bend]
		pose.hipY = absf(s) * w.get("bob", 0.1) - 0.05
		if not pose.has("body"): pose.body = [0.08, 0.0, s * 0.05]
		if way: pose.body = [pose.body[0], 0.0, -sin(way) * 0.16]
		for n in w.get("wheels", []):
			rot[n].x += speed * dt / w.size
			joints[n].rotation = rot[n]
		if not running and floorf(before / PI) != floorf(walk / PI):
			fx.puff(Vector3(px, 0, pz), int(w.dust), w.dust * 0.23, 1.2)
			if near < 7.0 and w.shake: fx.kick(w.shake)
	if lame and not stun:
		var b: Variant = pose.get("body")
		pose.body = [Data.at(b, 0), Data.at(b, 1), Data.at(b, 2) - 0.13]
		if not pose.has("legL"): pose.legL = [-0.1, 0.0, -0.1]
	var o := out()
	if o > home.z:
		px = home.x + (px - home.x) * home.z / o
		pz = home.y + (pz - home.y) * home.z / o
	for r: Robot in Game.robots:
		if r == self or not r.alive or air or r.air: continue
		var gap := Vector2(px - r.px, pz - r.pz)
		var len_ := gap.length() if gap.length() > 0.0 else 1.0
		var room: float = (d.spacing + r.d.spacing) / 2.0
		if len_ < room:
			px += gap.x / len_ * (room - len_) * 0.5
			pz += gap.y / len_ * (room - len_) * 0.5
	for n in d.joints:
		var g: Variant = pose.get(n, [sin(Game.time * 2.0) * 0.02] if n == "body" else [0.0])
		var limb: String = limb_of.get(n, "")
		var q := 0.0 if gone.get(limb, false) else k
		var jitter := sin(Game.time * 40.0) * 0.07 if loose.get(limb, 0.0) else 0.0
		var r: Vector3 = rot[n]
		if gone.get(limb, false): continue # it is flying through the air on its own
		rot[n] = Vector3(Data.damp(r.x, Data.at(g, 0), q, dt), Data.damp(r.y, Data.at(g, 1), q, dt), Data.damp(r.z, Data.at(g, 2) + jitter, q, dt))
		joints[n].rotation = rot[n]
	joints.hips.position.y = Data.damp(joints.hips.position.y, hips_at + pose.get("hipY", 0.0), k * 1.3, dt)
	eye.set_shader_parameter("tint", Color("ff2a1f") if state in ["windup", "strike"] else Color("9fb8c8") if state in ["recover", "stagger", "frozen"] else Data.colour(d.eye))
	eye.set_shader_parameter("glow", 1.0 if state in ["recover", "stagger", "frozen"] else 3.0)
	for n in limbs:
		if is_loose(n) and randf() < dt * 14.0: fx.sparks(joints[d.limbs[n].root].global_position, 2, ["#ffc928", "#ffffff"], 2.4)
	place()


func _calm() -> void: ## done with an attack, and waits a little before the next
	enter("idle")
	cool = (d.rest[0] + Data.dice() * d.rest[1]) * fast


func hit(part: String, dmg: float, by: String, shove: float) -> void: ## by: which of his parts landed it
	if not alive: return
	if not awake: # it didn't see him coming
		var sneak: Variant = Game.sense("sneak")
		dmg *= 2.0 + (float(sneak) if sneak else 0.0)
		Game.fx.word("！？", crown(), "#ffffff", 1.6)
		Game.yard.wake(group)
	if gone.get(part, false): part = "body"
	var bonus: Dictionary = Game.tuned(by).get("bonus", {})
	if state == "recover" and a.has("open"): dmg *= a.open
	if weak == part and Game.sense("weak"): # you hit its weak spot
		var w: Dictionary = Game.sense("weak")
		dmg *= w.bonus
		Game.hints[w.from] = true
		Game.fx.star(part_at(part), "hit", 2.3)
		Game.fx.sparks(part_at(part), 8, ["#b6ffca", "#ffffff"], 6)
	if blind: heard = {"t": 0.7, "x": Game.boy.px, "z": Game.boy.pz} # a hit tells it where you are
	poise += shove
	flash[part] = 0.07
	if part == "body":
		hp.body -= dmg * bonus.get("body", 1.0)
		if hp.body <= 0.0: return die()
	else:
		var l: Dictionary = d.limbs[part]
		dmg *= bonus.get("limb", 1.0)
		if state == "recover" and a.has("stuck") and not l.get("leg", false) and (l.side > 0) == (side == "L"): dmg *= a.stuck
		if loose.get(part, 0.0):
			loose[part] -= dmg
			if loose[part] <= 0.0: smash(part)
		else:
			hp[part] -= dmg
			if hp[part] <= 0.0:
				hp[part] = 0.0
				loose[part] = d.looseHp
				Sound.play("loose")
				Game.fx.word("ガタガタ", joints[l.tip], "#ffc928", 1.1)
				Game.fx.sparks(part_at(part), 16, ["#ffc928", "#ffffff"], 5)
				if Game.foe == self and Game.part == part: Game.part = "body"
				Game.hud.tell("loose", "The %s is loose. Get close and press [Tear|<tear>]!" % l.label.to_lower(), 6)
	if poise > d.poise and state != "held" and not air:
		poise = 0.0
		brief = 0.0
		cancel()
		enter("stagger")
		Game.fx.word("グラッ", crown(), "#ffffff", 1.1)


func smash(part: String) -> void: ## hit a loose limb too hard and all you get is scrap
	var l: Dictionary = d.limbs[part]
	gone[part] = true
	loose[part] = 0.0
	var p := part_at(part)
	joints[l.root].visible = false
	Game.fx.sparks(p, 26, ["#ff7f1f", "#3c4152", "#ffc928"], 7)
	Game.fx.scrap(p, int(d.smashedScrap))
	Game.fx.star(p, "heavy", 3)
	Sound.play("boom")
	Game.fx.word("グシャッ", joints.core, "#ffffff", 1.4)
	Game.smashed = l.label.to_lower()
	if l.get("head", false): blind = true
	fall(l)
	Game.hud.say("Smashed! That %s is only scrap now." % l.label.to_lower(), 3)


func fall(l: Dictionary) -> void:
	if not l.get("leg", false): return
	lame = true
	stun = l.fall
	cancel()
	enter("stagger")
	Game.fx.word("ドサッ", joints.core, "#ff7f1f", 1.4)


func detach(part: String) -> Node3D: ## tears a limb off and sends it flying to the boy
	gone[part] = true
	loose[part] = 0.0
	if d.limbs[part].get("head", false): blind = true
	var j: Node3D = joints[d.limbs[part].root]
	j.reparent(Game.loose_parts, true)
	Game.fly(j, d.limbs[part].shrink)
	return j


func die() -> void:
	alive = false
	cancel()
	enter("dead")
	var p := part_at("body")
	var fx: Fx = Game.fx
	fx.star(p, "heavy", 6.5)
	fx.puff(Vector3(p.x, 0, p.z), 18, 1, 6)
	fx.ring(p, 5.5, Color("ffe0a0"), 0.5)
	fx.sparks(p, 40, ["#ff7f1f", "#ffc928", "#ffffff"], 9)
	fx.scrap(p, int(d.scrap))
	fx.kick(0.8)
	Sound.play("boom"); Sound.play("snap")
	Game.hud.lines(); Game.hud.flash()
	fx.word("ドカーン", joints.core, "#ff7f1f", 1.8)
	for n in d.debris:
		if joints[n].visible and not gone.get(limb_of.get(n, ""), false): Game.scatter(joints[n])
	Game.slow_time = 0.55
	Game.slow = 0.22
	if Game.foe == self: Game.foe = null
	if Game.yard: Game.yard.beaten(self)
	elif not Game.robots.any(func(r: Robot) -> bool: return r.alive):
		Game.mode = "won"
		Game.end_time = 0.0
