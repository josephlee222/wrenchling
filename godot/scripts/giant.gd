class_name Giant
extends Robot
## Runs giant robots: feet that stay planted while they walk, legs that break, and a crane that reaches anywhere.
## Like robot.gd it only does what the data describes (site/data/foreman.js explains it). A port of site/giant.js.

const SEA := 30.0                ## further out than this it stands in the sea

class Foot:
	var d: Dictionary            ## its entry in the data
	var name := ""               ## FL, FR, BL, BR
	var limb := ""               ## the leg you can break, if this is one
	var hip := Vector2.ZERO
	var home := Vector2.ZERO
	var p := Vector3.ZERO        ## where it is now
	var a := Vector3.ZERO        ## where its step starts and ends
	var b := Vector3.ZERO
	var t := 1.0
	var time := 0.3
	var to := Vector3.ZERO       ## where it would like to stand
	var off := 0.0

var feet: Array[Foot] = []
var hook := [0.0, 0.0, 0.0]      ## where the magnet hangs: angle from straight ahead, distance, height
var magnet := Vector3.ZERO       ## the same in the yard
var tilt := Vector2.ZERO
var opened := 0                  ## the last phase that has shown its first attack
var bang := 0.0                  ## seconds until it blows up
var stamp: Foot                  ## the foot it stamps with
var landed := false
var from: Array = []             ## where it walks in from
var _wreck: Node3D
var _throw_from := Vector3.ZERO
var _swing_from := [0.0, 0.0, 0.0]
var _mark := Vector2.ZERO
var _was := Vector2.ZERO
var _pop := 0.0


func setup(robot_type: String, model: Node3D) -> void:
	super(robot_type, model)
	for e: Dictionary in d.feet:
		var f := Foot.new()
		f.d = e
		f.name = e.n
		f.limb = e.get("limb", "")
		f.hip = Vector2(e.hip[0], e.hip[1])
		f.home = Vector2(e.home[0], e.home[1])
		feet.append(f)
	var load_ := "res://models/%s_wreck.glb" % type
	if ResourceLoader.exists(load_):
		_wreck = load(load_).instantiate()
		_wreck.top_level = true
		add_child(_wreck)


func reset(round_no: int, x: float, z: float, delay: float, place_ := HOME) -> void:
	super(round_no, x, z, delay, place_)
	var e: Dictionary = d.enter
	from = e.near if Game.hints.has("met-" + type) else e.from # it walks in all the way only the first time
	opened = 0; bang = 0.0; stamp = null; landed = false
	py = 0.0; px = from[0]; pz = from[1]
	yaw = atan2(e.to[0] - from[0], e.to[1] - from[1])
	_wake()


func sleep() -> void: ## stands far away and looks at the yard
	reset(1, 0, 0, 0)
	yaw = atan2(-px, -pz)
	_wake()


func _wake() -> void: ## puts its feet, deck and crane where they belong at once
	hips_at = d.posture.up[0]
	tilt = Vector2.ZERO
	hook = d.hook.idle.duplicate()
	for f in feet:
		f.p = _spot(f.home)
		f.p.y = _floor(f.p)
		f.t = 1.0
	_was = Vector2(px, pz)
	place()
	_rig(0.0)


func hide_warnings() -> void:
	super()
	if _wreck: _wreck.visible = false


# ---------- places ----------
func _spot(v: Vector2) -> Vector3: ## from its own axes to the yard
	var c := cos(yaw)
	var s := sin(yaw)
	return Vector3(px + v.x * c + v.y * s, 0, pz - v.x * s + v.y * c)


func _floor(p: Vector3) -> float: return -1.4 if Vector2(p.x, p.z).length() > SEA else 0.0


func _foot_of(part: String) -> Foot:
	for f in feet:
		if f.limb == part and part != "": return f
	return null


func _last() -> String: ## the limb that ends the fight
	for n: String in limbs:
		if d.limbs[n].get("last", false): return n
	return ""


func low() -> bool: return phase > 2 or state in ["down", "beaten", "held"]


func shut(part: String) -> bool:
	if part == "body": return not low()
	return d.limbs[part].get("last", false) and not is_loose(part)


func at(part: String) -> Vector3:
	var f := _foot_of(part)
	if f: return Vector3(f.p.x, f.p.z, 0.5)
	if part != "body": return Vector3(magnet.x, magnet.z, 0.8)
	var c: Vector3 = joints.core.global_position
	return Vector3(c.x, c.z, 0.75)


func part_at(part: String) -> Vector3:
	var f := _foot_of(part)
	return joints["lo" + f.name].global_position.lerp(f.p, 0.55) if f else super(part)


func solids() -> Array:
	var l: Array = []
	for f in feet:
		if not gone.get(f.limb, false) and f.p.y < 1.0: l.append(Vector3(f.p.x, f.p.z, 0.95))
	if low():
		l.append(Vector3(px, pz, 2.0))
		var c := at("body")
		l.append(Vector3(c.x, c.y, 1.15))
	return l


func reach_to(_limb: String) -> float: return Vector2(Game.boy.px - magnet.x, Game.boy.pz - magnet.z).length()
func sides() -> Array: return ["L", "R"]


func aim_part(part: String) -> String: ## the closest leg he can break, unless the player picked the other one a moment ago
	if state in ["beaten", "held"]: return _last()
	if low(): return "body"
	if part == "body" and Game.aimed > Game.time - 0.1: Game.hud.say(d.guide.high, 2.5)
	if part != "body" and not gone.get(part, false) and not shut(part) and Game.aimed > Game.time - 4.0: return part
	var best := "body"
	var least := INF
	for f in feet:
		if f.limb == "" or gone.get(f.limb, false): continue
		var far := Vector2(f.p.x - Game.boy.px, f.p.z - Game.boy.pz).length() - (0.8 if f.limb == part else 0.0)
		if far < least:
			least = far
			best = f.limb
	return best


func choose() -> void:
	var first: Variant = d.opens.get(str(phase))
	if first == null or opened == phase: return super()
	opened = phase
	start(first, "L" if Data.dice() < 0.5 else "R")
	Game.fx.word("！", joints.head, "#ffc928", 1.4)


func guide() -> String: ## once he has broken a leg the player knows how that goes
	var g: Dictionary = d.guide
	if state == "drop": return ""
	if state == "beaten": return g.beaten
	if phase > 2: return ""
	if state == "down": return g.down
	return "" if Game.hints.has("leg-" + type) else g.up


# ---------- being hit ----------
func hit(part: String, dmg: float, by: String, _shove: float) -> void:
	if not alive or state in ["drop", "beaten"] or bang: return
	if gone.get(part, false) or shut(part): part = aim_part("body")
	var bonus: Dictionary = Game.tuned(by).get("bonus", {})
	flash[part] = 0.07
	if part == "body":
		var least: float = max_hp.body * d.guard if phase < 3 else 0.0
		hp.body -= dmg * bonus.get("body", 1.0)
		if hp.body <= least:
			hp.body = least
			if least: _get_up()
			else: _give_out()
		return
	hp[part] -= dmg * bonus.get("limb", 1.0) * (a.stuck if state == "recover" and a.has("stuck") and stamp and stamp.limb == part else 1.0)
	if hp[part] <= 0.0: _buckle(part)


func _buckle(part: String) -> void: ## a leg breaks and the cab comes crashing down
	var f := _foot_of(part)
	var p := part_at(part)
	var fx: Fx = Game.fx
	hp[part] = 0.0
	gone[part] = true
	phase += 1
	cancel()
	stamp = null
	side = "L" if f.hip.x > 0.0 else "R"
	enter("down")
	landed = false
	lame = phase > 2
	Game.hints["leg-" + type] = true
	if lame: Game.hud.say(d.guide.fallen, 4)
	for n in ["lo", "foot"]:
		Game.scatter(joints[n + f.name], Vector3(randf_range(-3.5, 3.5) + (f.p.x - px) * 1.5, randf_range(6, 9), randf_range(-3.5, 3.5) + (f.p.z - pz) * 1.5))
	fx.star(p, "heavy", 5)
	fx.sparks(p, 36, ["#ffc928", "#ffffff", "#ff7f1f"], 9)
	fx.scrap(p, 8)
	fx.kick(0.7)
	Game.hud.lines(); Game.hud.flash()
	Sound.play("snap"); Sound.play("boom")
	fx.word_at("バキィン！！", p, "#ffc928", 1.8)
	Game.stop = 0.14; Game.slow = 0.3; Game.slow_time = 0.5
	Game.boy.combo = minf(100.0, Game.boy.combo + 25.0)


func _get_up() -> void:
	if state != "down": return
	enter("rise")
	Game.fx.word("ギギギ", joints.head, "#ffffff", 1.4)
	Sound.play("creak"); Sound.play("horn")
	Game.hud.say(d.guide.rise, 3)


func _give_out() -> void: ## only the magnet still holds it together
	var fx: Fx = Game.fx
	hp.body = 0.0
	cancel()
	stamp = null
	enter("beaten")
	loose[_last()] = 1.0
	Game.foe = self
	Game.part = _last()
	Game.aimed = -9.0
	var p := part_at("body")
	fx.star(p, "heavy", 6)
	fx.sparks(p, 40, ["#ffc928", "#ffffff", "#ff7f1f"], 9)
	fx.kick(0.7)
	Game.hud.flash()
	Sound.play("boom"); Sound.play("loose")
	fx.word("グラァッ", joints.head, "#ffc928", 1.8)
	Game.slow = 0.3; Game.slow_time = 0.6
	Game.hud.say(d.guide.beaten, 4)


func detach(part: String) -> Node3D:
	joints.cable.visible = false
	bang = 1.5
	_pop = 0.0
	Sound.play("horn")
	return super(part)


func die() -> void:
	super()
	for f in feet: Game.fx.puff(f.p, 6, 0.8, 5)
	Game.fx.kick(1.0)


# ---------- every frame ----------
func _walk_in(dt: float) -> void: ## from where it was standing asleep
	var e: Dictionary = d.enter
	t += dt
	var u := minf(1.0, t / (e.time if from == e.from else e.quick))
	var k := 1.0 - pow(1.0 - u, 1.25)
	px = lerpf(from[0], e.to[0], k)
	pz = lerpf(from[1], e.to[1], k)
	if u > 0.7: yaw += Data.turn(yaw, atan2(Game.boy.px - px, Game.boy.pz - pz)) * minf(1.0, dt * 4.0)
	if u < 1.0: return
	enter("idle")
	cool = 1.0
	Sound.play("horn")
	Game.fx.kick(0.5)
	Game.fx.word("ブオオオオ", joints.head, "#ffffff", 1.8)
	Game.hud.banner("The " + d.name)
	Game.hud.tell("met-" + type, d.intro, 5)


func update(dt: float) -> void:
	var fx: Fx = Game.fx
	if state == "drop":
		_walk_in(dt)
		place()
		_rig(dt)
		return
	push_x = 0.0; push_z = 0.0
	super(dt)
	if not alive: # what is left of it drops to the ground
		var h: Node3D = joints.hips
		h.position.y = Data.damp(h.position.y, 0.5, 7, dt)
		h.rotation.x = Data.damp(h.rotation.x, 0.12, 7, dt)
		return
	var far := out()
	if far > d.leash:
		px *= d.leash / far
		pz *= d.leash / far
		place()
	match state:
		"down":
			if phase < 3 and t > d.downTime: _get_up()
			elif phase > 2 and t > 2.0:
				enter("idle")
				cool = 0.6
		"rise":
			if t > 1.2:
				enter("idle")
				cool = 0.3
	if low() and randf() < dt * (18.0 if state == "beaten" else 7.0): fx.steam(joints.core.global_position)
	if state == "beaten" and randf() < dt * 9.0: fx.sparks(joints.core.global_position, 4, ["#ffc928", "#ffffff"], 4)
	if bang:
		bang -= dt
		_pop -= dt
		if _pop <= 0.0:
			_pop = 0.16
			var p: Vector3 = joints.hips.global_position + Vector3(randf_range(-1.5, 1.5), randf_range(0, 2), randf_range(-1.5, 1.5))
			fx.star(p, "heavy", randf_range(2.4, 4.4))
			fx.sparks(p, 8, ["#ff7f1f", "#ffc928"], 6)
			fx.kick(0.35)
			Sound.play("punch")
		if bang <= 0.0:
			bang = 0.0
			return die()
	if Game.foe == self: Game.part = aim_part(Game.part)
	if state == "windup" and a.has("pull") and hit_at != null: _drag(dt)
	if state not in ["windup", "strike", "recover"]: stamp = null
	_rig(dt)


func _drag(dt: float) -> void: ## the magnet only pulls on robotic parts, so a human body feels nothing
	var boy: Boy = Game.boy
	var n: int = Game.worn.values().filter(func(k: String) -> bool: return not Data.parts[k].get("starter", false)).size()
	var to := Vector2(hit_at.x - boy.px, hit_at.y - boy.pz)
	if fmod(t, 0.3) < dt:
		Game.fx.ring(Vector3(hit_at.x, 0, hit_at.y), a.radius * 1.5, Color("ff8a7a"), 0.5)
		Sound.play("hum")
	if not n: return
	Game.hud.tell("magnet-pull", "The magnet drags you in by your robotic parts. Run!", 3)
	if to.length() > 0.5 and boy.doing() != "dodge":
		var v := to.normalized() * float(a.pull) * n * dt
		boy.px += v.x
		boy.pz += v.y
	if randf() < dt * 14.0: Game.fx.sparks(Vector3(boy.px, 0.9, boy.pz), 1, ["#ff8a7a", "#ffffff"], 2)


func strike(near: float, want: float) -> void:
	var fx: Fx = Game.fx
	var boy: Boy = Game.boy
	fx.kick(0.45)
	Sound.play("boom")
	if a.shape == "fan":
		if near > a.get("inner", 0.0) and near < a.reach and absf(Data.turn(yaw, want)) < a.angle: boy.hurt(a.dmg * strength, Vector2(px, pz), a.push)
		Sound.play("swing")
		slash()
		fx.word(a.word, joints.core, "#ffffff", 1.4)
	else:
		var spot: Vector2 = hit_at
		var here := Vector3(spot.x, 0, spot.y)
		var far := Vector2(boy.px, boy.pz).distance_to(spot)
		fx.puff(here, 14, a.radius * 0.5, 5)
		fx.ring(here, a.radius * 1.25, Color("fff0d0"))
		slash()
		fx.word_at(a.word, here + Vector3.UP * 1.4, "#ff7f1f", 1.5)
		if a.get("carry", false):
			_wreck.visible = false
			fx.star(here + Vector3.UP * 0.6, "heavy", 3.4)
			fx.sparks(here + Vector3.UP * 0.6, 22, ["#4f8f8b", "#3c4152", "#a9b4c0"], 8)
			fx.scrap(here + Vector3.UP * 0.6, int(d.wreckScrap))
		if far < a.radius + 0.2: boy.hurt(a.dmg * strength, spot if far > 0.3 else Vector2(px, pz), a.push)
	finish(a.rest)


# ---------- how it stands and moves ----------
func _rig(dt: float) -> void:
	_posture(dt)
	_walk_feet(dt)
	_legs()
	_crane(dt)
	_carry()


func _posture(dt: float) -> void: ## how high the deck is, and which way it leans
	var o: Dictionary = d.posture
	var to: Array = o.beaten if state in ["beaten", "held"] else o.fallen if phase > 2 else o.kneel if state == "down" else o.limp if phase == 2 else o.up
	var k := 7.0 if to[0] < hips_at - 0.02 else 2.4
	var way := -1.0 if gone.get("legL", false) and phase == 2 else 1.0
	hips_at = Data.damp(hips_at, to[0], k, dt) if dt else to[0]
	tilt = Vector2(Data.damp(tilt.x, to[1], k, dt), Data.damp(tilt.y, to[2] * way, k, dt))
	var h: Node3D = joints.hips
	if state == "drop": h.position.y = hips_at
	h.rotation = Vector3(tilt.x, 0, tilt.y + (sin(Game.time * 50.0) * 0.03 if state == "beaten" or bang else 0.0))
	if state == "down" and not landed and hips_at < to[0] + 0.25:
		landed = true
		var c := at("body")
		var here := Vector3(c.x, 0, c.y)
		Game.fx.puff(here, 16, 1.4, 6)
		Game.fx.ring(here, 5, Color("fff0d0"))
		Game.fx.kick(0.8)
		Sound.play("boom")
		Game.fx.word("ズズゥン", joints.core, "#ff7f1f", 1.9)


func _walk_feet(dt: float) -> void: ## a foot steps when the deck has moved too far away from it
	var v := (Vector2(px, pz) - _was) / dt if dt else Vector2.ZERO
	var speed := v.length()
	_was = Vector2(px, pz)
	var stamps: bool = a.get("foot", false)
	if stamps and hit_at != null and state == "windup" and not stamp:
		for f in feet:
			if gone.get(f.limb, false): continue
			if not stamp or Vector2(f.p.x, f.p.z).distance_to(hit_at) < Vector2(stamp.p.x, stamp.p.z).distance_to(hit_at): stamp = f
	var moving := feet.any(func(f: Foot) -> bool: return f.t < 1.0)
	var time := clampf(0.38 - speed * 0.025, 0.17, 0.38)
	var go := -1                 # feet move in pairs, and the pair that is furthest behind goes first
	var most := 0.7 + speed * 0.05
	for f in feet:
		f.to = _spot(f.home) + Vector3(v.x, 0, v.y) * time * 1.45
		if low(): f.to += Vector3(f.to.x - px, 0, f.to.z - pz) * 0.12
		f.off = Vector2(f.to.x - f.p.x, f.to.z - f.p.z).length()
		if not moving and f != stamp and not gone.get(f.limb, false) and f.off > most + 0.0001: # else rounding would decide between two that are equally far
			most = f.off
			go = int(f.d.pair)
	for f in feet:
		if gone.get(f.limb, false): continue
		if f == stamp and stamps:
			f.t = 1.0
			if hit_at == null:
				f.p.y = 0.0
				continue
			f.p.x = Data.damp(f.p.x, hit_at.x, 9, dt)
			f.p.z = Data.damp(f.p.z, hit_at.y, 9, dt)
			f.p.y = Data.damp(f.p.y, 2.3 * minf(1.0, t / a.windup * 2.2), 10, dt) if state == "windup" else lerpf(f.p.y, 0.0, minf(1.0, dt * 28.0))
			continue
		if f.t < 1.0:
			f.t = minf(1.0, f.t + dt / f.time)
			f.p = f.a.lerp(f.b, Data.ease_in_out(f.t))
			f.p.y += sin(f.t * PI) * 0.85
			if f.t == 1.0:
				Game.fx.puff(f.p, 5, 0.6, 2)
				Game.fx.kick(clampf(0.34 - Vector2(f.p.x - Game.boy.px, f.p.z - Game.boy.pz).length() * 0.02, 0.03, 0.2))
				Sound.play("step")
			continue
		f.p.y = Data.damp(f.p.y, _floor(f.p), 14, dt)
		if int(f.d.pair) == go and f.off > 0.5:
			f.a = f.p
			f.b = f.to
			f.b.y = _floor(f.b)
			f.t = 0.0
			f.time = time


func _legs() -> void: ## bends each knee so that the leg reaches from the deck to its foot
	var h: Node3D = joints.hips
	var l1: float = d.bones[0]
	var l2: float = d.bones[1]
	var c := cos(yaw)
	var s := sin(yaw)
	for f in feet:
		var top := h.quaternion * Vector3(f.hip.x, -0.2, f.hip.y) + h.position
		var up: Node3D = joints["up" + f.name]
		var way := signf(f.hip.x)
		up.position = top
		if gone.get(f.limb, false): # the stump
			up.quaternion = Quaternion(Vector3.DOWN, Vector3(way * 0.75, -0.5, 0.45).normalized())
			continue
		var x := f.p.x - px
		var z := f.p.z - pz
		var end := Vector3(x * c - z * s, f.p.y + d.ankle, x * s + z * c)
		var v := end - top
		var far := clampf(v.length(), 0.6, (l1 + l2) * 0.995)
		v = v.normalized()
		var along := (l1 * l1 - l2 * l2 + far * far) / (2.0 * far)
		var high := sqrt(maxf(0.0, l1 * l1 - along * along))
		var pole := Vector3(way * 1.1, 1.1, signf(f.hip.y) * 0.6)
		pole = (pole - v * pole.dot(v)).normalized()
		var knee := top + pole * high + v * along
		var lo: Node3D = joints["lo" + f.name]
		up.quaternion = Quaternion(Vector3.DOWN, (knee - top).normalized())
		lo.position = knee
		lo.quaternion = Quaternion(Vector3.DOWN, (end - knee).normalized())
		joints["foot" + f.name].position = Vector3(end.x, f.p.y, end.z)


func _hook_spot(q: Array, over: Variant) -> Array: ## turns a hook entry from the data into [angle, distance, height]
	if not q[0] is String: return [q[0] * (-1.0 if side == "R" else 1.0), q[1], q[2]]
	if over == null: return hook
	var to: Vector2 = over - Vector2(px, pz)
	return [Data.turn(yaw, atan2(to.x, to.y)), to.length(), q[1]]


func _crane(dt: float) -> void: ## the tip of the boom always hangs right above the magnet
	var h: Dictionary = d.hook
	var way: Dictionary = a.get("hook", {})
	if state == "windup" and hit_at != null: _mark = hit_at
	var want: Array = h.idle
	var idle := false
	var k: float = h.speed
	if state in ["beaten", "held"] or bang: want = h.beaten
	elif state == "down": want = h.down
	elif way and state == "windup":
		var u: float = t / (a.windup * fast)
		var step: Array = way.windup[-1]
		for w: Array in way.windup:
			if u < w[0]:
				step = w
				break
		want = _hook_spot(step[1], hit_at)
		k = 6.0
		_swing_from = hook.duplicate()
	elif way and state == "strike":
		var to := _hook_spot(way.strike, _mark)
		var u := Data.ease_in_out(clampf(t / float(way.get("swing", a.get("at", 0.15))), 0.0, 1.0))
		for i in 3: hook[i] = lerpf(_swing_from[i], to[i], u)
		want = []
	elif way and state == "recover" and t < rest_time * 0.7:
		want = _hook_spot(way.get("rest", way.strike), _mark)
		k = 14.0
	else: idle = true
	if idle and absf(hook[0]) > PI: hook[0] = Data.turn(0.0, hook[0])
	if want and dt:
		var to := want.duplicate()
		if state == "idle": to[0] += sin(Game.time * 1.3) * 0.12
		for i in 3: hook[i] = Data.damp(hook[i], to[i], k, dt)
	var hips: Node3D = joints.hips
	var x: float = sin(hook[0]) * hook[1]
	var z: float = cos(hook[0]) * hook[1]
	var base := hips.quaternion * Vector3(0, 0.95, -0.7) + hips.position
	var turned := atan2(x - base.x, z - base.z)
	var long := 6.2
	var rise := acos(clampf(Vector2(x - base.x, z - base.z).length() / long, 0.05, 0.97))
	joints.boom.position = base
	joints.boom.rotation = Vector3(-rise, turned, 0)
	var tip := base + Vector3(sin(turned) * cos(rise), sin(rise), cos(turned) * cos(rise)) * long
	var rope := Vector3(x, hook[2] + 0.72, z) - tip
	var far := maxf(0.01, rope.length())
	joints.cable.transform = Transform3D(Basis(Quaternion(Vector3.DOWN, rope / far)) * Basis.from_scale(Vector3(1, far, 1)), tip)
	if gone.get(_last(), false): return
	joints.magnet.position = Vector3(x, hook[2], z)
	joints.magnet.rotation.y = hook[0]
	magnet = _spot(Vector2(x, z)) + Vector3.UP * (hook[2] + py)


func _carry() -> void: ## the wreck: picked up by the magnet, then thrown at the marked spot
	if not a.get("carry", false): return
	if state == "windup":
		if t / (a.windup * fast) <= 0.4: return
		if not _wreck.visible:
			_wreck.visible = true
			_wreck.rotation = Vector3(0, randf() * 6.0, 0)
			Game.fx.puff(Vector3(magnet.x, 0, magnet.z), 8, 0.9, 3)
			Sound.play("clang")
		_wreck.position = magnet + Vector3.DOWN * 0.95
		_wreck.rotation.z = sin(Game.time * 9.0) * 0.12
		_throw_from = _wreck.position
	elif state == "strike" and hit_at != null and _wreck.visible:
		var u := clampf(t / a.at, 0.0, 1.0)
		_wreck.position = _throw_from.lerp(Vector3(hit_at.x, 0.5, hit_at.y), u) + Vector3.UP * sin(u * PI) * 2.2
		_wreck.rotation.x = u * 7.0
		_wreck.rotation.z = u * 3.0
