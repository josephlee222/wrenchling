class_name Boy
extends Node3D
## The boy: attacks, charging, finishers, dodging, tearing, getting hurt, and how he moves.
## A port of site/boy.js: same timing, same numbers.

const EDGE := 12.6               ## how far from the middle he can walk
const REACH := 3.9               ## how far away a loose limb can be, unless an arm reaches further

class Act: ## what he is doing right now
	var kind := ""
	var side := ""
	var step := 0
	var m: Dictionary = {}       ## the attack, from the data
	var keys: Array = []
	var t := 0.0
	var did := false
	var mult := 1.0
	var fin := false
	var speed := 1.0
	var vx := 0.0
	var vz := 0.0
	var from: Dictionary = {}
	var c: Dictionary = {}       ## how a charge works
	var full := false
	var dodge: Dictionary = {}
	var back := false
	var robot: Robot
	var part := ""
	var start := Vector2.ZERO
	var goal := Vector2.ZERO
	var ledge: Terrain.Ledge     ## the container he is pulled up to
	var up := 0.0
	var clean := false
	var numb := 0.0              ## seconds longer that a shock keeps him from acting
	var zip := Vector2.ZERO      ## how fast the magnet pulls him to a heavy robot, and until when
	var zip_until := 0.0

var px := 0.0
var py := 0.0
var pz := 5.0
var yaw := PI
var hp := 100.0
var combo := 0.0
var act: Act = null
var buffer := ""
var buffer_time := 0.0
var held := {"L": false, "R": false}
var press_time := {"L": -9.0, "R": -9.0}
var chain := {"L": null, "R": null, "H": null}
var safe := 0.0
var dodge_wait := 0.0
var extra := 0                   ## dodges he has left before he has to wait
var head_wait := 0.0
var calm := 0.0
var queue: Array = []
var run := 0.0
var step := 0.0
var perfect := false
var sharp := 0.0                 ## until when a tear is clean, after a last-moment dodge
var flash_time := 0.0
var blink := 2.0
var fit := {"head": 0.0, "eyes": 0.0, "ears": 0.0, "R": 0.0, "L": 0.0, "legs": 0.0} ## 1 when a new part starts to slide into place
var glad_until := 0.0
var mood := ""                   ## the face he makes in a scene of the story

var joints := {}
var rot := {}
var model: Node3D
var skin: Array[ShaderMaterial] = []
var _face: ShaderMaterial
var _faces := {}
var _mood := ""
var _head := ""


func setup(boy_model: Node3D) -> void:
	model = boy_model
	add_child(model)
	for n in ["hips", "torso", "head", "legL", "shinL", "legR", "shinR", "socketL", "socketR", "lamps", "bits_head", "bits_eyes", "bits_ears"]: joints[n] = model.find_child(n, true, false)
	for n in Data.JOINTS: rot[n] = Vector3.ZERO
	var own := {}
	for m: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		var mat: ShaderMaterial = m.mesh.surface_get_material(0)
		if mat.resource_name == "toon warm painted":
			if not own.has(mat): own[mat] = mat.duplicate()
			m.set_surface_override_material(0, own[mat])
		elif m.name == "face":
			_face = mat.duplicate()
			m.set_surface_override_material(0, _face)
	skin.assign(own.values())
	for k in ["calm", "shut", "grit", "hurt", "glad"]: _faces[k] = load("res://textures/face_%s.png" % k)
	for s in Data.slots: wear(s, Data.starter(s))


func wear(slot: String, part: String) -> void: ## shows one part in a place on his body and hides the others
	var node := func(n: String) -> Node3D: return model.find_child(n, true, false)
	match slot:
		"L", "R":
			for k in Data.arms: node.call("%s_arm%s" % [k, slot]).visible = k == part
			node.call("mount" + slot).visible = not Data.is_human(part) # the ring in his jacket that a robotic arm turns in
			for j in ["arm", "fore", "tip"]: joints[j + slot] = node.call("%s_%s%s" % [part, j, slot])
			if slot == "R":
				var tool_: bool = Data.arms[part].get("holdsTool", false)
				show_wrench("hand" if tool_ else "back")
		"legs":
			for k in Data.legs:
				for s in ["L", "R"]:
					node.call("%s_leg%s" % [k, s]).visible = k == part
					node.call("%s_shin%s" % [k, s]).visible = k == part
		_:
			for k in Data.lists[slot]:
				var o: Node3D = node.call(k)
				if o: o.visible = k == part # his own eyes are painted on
			if slot == "head":
				_head = part
				for s in ["eyes", "ears"]: _seat(s)


func show_wrench(where: String) -> void: ## in his "hand", on his "back", or nowhere
	for n in ["hand", "back"]: model.find_child("wrench_" + n, true, false).visible = n == where


func _seat(slot: String, off := Vector3.ZERO, size := Vector3.ONE) -> void: ## all heads have their eyes and ears in the same places (site/data/fit.js). 'mount' in data/rules.json can move them on a head that is different. off and size are while they slide in
	var m: Dictionary = Data.parts[_head].get("mount", {}).get(slot, {})
	var at: Array = m.get("at", [0, 0, 0])
	var by: Array = m.get("size", [1, 1, 1])
	joints["bits_" + slot].position = Vector3(at[0], at[1], at[2]) + off
	joints["bits_" + slot].scale = Vector3(by[0], by[1], by[2]) * size


# ---------- his parts ----------
func doing() -> String: return act.kind if act else ""
func arm(side: String) -> Dictionary: return Game.tuned(used_by(side))
func is_broken(side: String) -> bool: return not Game.works(side) and not Game.is_off(side) ## one that is switched off still punches like a human arm
func legs() -> Dictionary: return Data.parts[Data.starter("legs")] if Game.is_off("legs") else Game.tuned(Game.worn.legs) if Game.works("legs") else Data.broken_legs
func head_use() -> Variant: return Game.tuned(Game.worn.head).get("use") if Game.works("head") else null
func used_by(side: String) -> String: return Game.worn.head if side == "H" else Data.starter(side) if Game.is_off(side) else Game.worn[side]
func moves_of(side: String) -> String: return "broken" if is_broken(side) else Data.rules.plain[side] if Game.is_off(side) else Data.sided(arm(side).moves, side)


func gap_to(r: Robot, part: String) -> float: ## how far he is from the surface of a part
	var q := r.at(part)
	return Vector2(px - q.x, pz - q.y).length() - q.z


func face_to(r: Robot, part: String) -> float:
	var q := r.at(part)
	return atan2(q.x - px, q.y - pz)


func aim_at() -> Robot: ## what he is going for. Game.part says which part of it, if it is a robot
	if not Game.foe or not Game.foe.alive or (Game.part != "body" and Game.foe.gone.get(Game.part, false)):
		if not Game.foe or not Game.foe.alive:
			var near: Array = Game.robots.filter(func(r: Robot) -> bool: return r.ready_to_hit() and (not Game.yard or r.dist() < (16.0 if r.awake else 6.0)))
			near.sort_custom(func(x: Robot, y: Robot) -> bool: return x.dist() < y.dist())
			Game.foe = near[0] if near.size() else null
		Game.part = "body"
		Game.aimed = -9.0
	if Game.foe: Game.part = Game.foe.aim_part(Game.part)
	if Game.yard and not (Game.foe and (Game.foe.awake or Game.foe.dist() < 4.0)): # no fight going on: a gate or a crate right in front of him comes first
		var thing := Game.yard.thing_near()
		if thing: return thing
	return Game.foe


func free_yaw() -> float: ## with nothing to aim at, a click hits where he walks, or else where the player looks
	if not Game.hud.clicked: return yaw
	var way := move_dir()
	return atan2(way.x, way.y) if way.length_squared() > 0.05 else Game.view.yaw + PI


# ---------- buttons ----------
func press(side: String) -> void:
	if not Game.mode in ["fight", "won"]: return
	if side == "H":
		if head_use() and head_wait < 0.15:
			buffer = "H"; buffer_time = 0.3
		return
	held[side] = true
	press_time[side] = Game.clock
	var o := "R" if side == "L" else "L"
	if combo >= 100.0 and held[o] and Game.clock - press_time[o] < 0.28 and doing() != "tear" and Game.foe:
		finisher()
		return
	buffer = side
	buffer_time = 0.28


func release(side: String) -> void:
	held[side] = false


func finisher() -> void:
	combo = 0.0; queue = []; act = null; buffer = ""; safe = 9.0
	Game.hud.lines()
	Sound.play("full")
	Game.hints.both = true
	var worn := {}
	for s in ["L", "R"]:
		if not arm(s).get("starter", false): worn[used_by(s)] = true
	var names := worn.keys()
	names.sort()
	Game.hud.banner(Data.finishers.get(",".join(names), Data.finishers[""]))
	var order := ["R", "L"] if arm("L").get("last", false) and not arm("R").get("last", false) else ["L", "R"]
	for s in order:
		if is_broken(s): continue
		for f in Data.sided(arm(s).finisher, "L" if Game.is_off(s) else s): queue.append([moves_of(s), s, int(f[0]), f[1]])
	if queue.is_empty(): queue = [["broken", "L", 0, 1.0], ["broken", "R", 0, 1.0]]


func begin(kind: String, side: String, n: int, mult: float, fin := false) -> void:
	var list := Tuning.hits_of(kind, used_by(side))
	var x := Act.new()
	x.kind = kind; x.side = side; x.step = n % list.size(); x.m = list[x.step]
	x.keys = x.m["keys" + side]
	x.mult = mult; x.fin = fin; x.from = snap(); x.speed = 1.35 if fin else 1.0
	act = x
	var r := aim_at()
	if r:
		yaw = face_to(r, Game.part)
		var l := clampf(gap_to(r, Game.part) - x.m.reach * 0.72, 0.0, 6.0 if fin else x.m.lunge + 1.0)
		x.vx = sin(yaw) * l / (x.m.hit / x.speed)
		x.vz = cos(yaw) * l / (x.m.hit / x.speed)
	else:
		yaw = free_yaw()
		x.vx = sin(yaw) * x.m.lunge / x.m.hit * 0.5
		x.vz = cos(yaw) * x.m.lunge / x.m.hit * 0.5
	Sound.play(Data.style[kind].swing)


func snap() -> Dictionary: ## the pose he is in right now
	var o := {"hipY": joints.hips.position.y - 0.64}
	for n in Data.JOINTS: o[n] = [rot[n].x, rot[n].y, rot[n].z]
	return o


func start_attack(side: String) -> void:
	if side == "H":
		var u: Variant = head_use()
		if not u: return
		head_wait = u.wait
		safe = maxf(safe, u.safe)
		Game.hints[Game.worn.head] = true
		return begin(u.move, "H", 0, 1.0)
	var k := moves_of(side)
	if arm(side).has("charge") and not is_broken(side):
		act = Act.new()
		act.kind = "charge"; act.side = side; act.from = snap(); act.c = arm(side).charge
		var r := aim_at()
		yaw = face_to(r, Game.part) if r else free_yaw()
		Sound.play("charge")
		return
	var c: Variant = chain[side]
	begin(k, side, c.n + 1 if c and c.k == k and Game.time - c.t < 0.6 else 0, 1.0)


func land(x: Act) -> void: ## the moment an attack connects
	var m := x.m
	var by := used_by(x.side)
	var look: Dictionary = Data.style[x.kind]
	var ahead := Vector3(sin(yaw), 0, cos(yaw))
	var here := Vector3(px, 0, pz)
	var r := aim_at()
	var part: String = "body" if r is Thing else Game.part
	var fx: Fx = Game.fx
	var spin: bool = m.get("spin", false)
	var zap: bool = m.get("zap", false)
	var big: bool = m.get("big", false)
	if m.has("arc"): fx.slash(here + ahead * 0.5 + Vector3.UP, yaw, m.arc * (-1.0 if x.side == "L" else 1.0), Data.colour(look.trail), look.trailSize + (0.5 if spin else 0.0))
	var pull: bool = m.get("pull", false)
	var hand: Vector3 = joints["tip" + x.side].global_position if zap else Vector3.ZERO
	var in_reach := func(q: Robot, n: String) -> bool: return q.ready_to_hit() and gap_to(q, n) < m.reach + 0.5
	var slam: bool = m.get("slam", false)
	if slam:
		fx.ring(here + ahead * 1.3, 2.4 + x.mult * 1.2 + m.get("wide", 0.0), Color("ffd9a0"), 0.35)
		fx.puff(here + ahead * 1.3, 10, 0.8, 4 + x.mult)
	if r and not in_reach.call(r, part):
		r = null
		for q: Robot in Game.robots:
			if not r and in_reach.call(q, q.aim_part("body")): r = q
		if r: part = r.aim_part("body")
	if not r:
		if pull: fx.hookshot(joints["tip" + x.side], here + ahead * m.reach + Vector3.UP * 0.7)
		if zap:
			fx.arc(hand, here + ahead * 2.8 + Vector3.UP * 0.1, 0.05)
			Sound.play("zap")
		if slam:
			Sound.play("boom")
			fx.kick(0.2)
		if look.has("miss"): fx.word(look.miss, joints.head, "#ffffff", 1)
		return
	if r.gone.get(part, false): part = "body"
	var heavy: bool = slam or big
	var dmg: float = m.dmg * x.mult
	var u := {} if x.kind == "broken" else Setups.completed(r, part, by, x.step)
	if pull:
		fx.hookshot(joints["tip" + x.side], r.part_at(part))
		if u.has("fling"): Setups.fling(r, u.fling, by)
		else: _grab(x, r, part)
	if zap:
		fx.arc(hand, r.part_at(part), 0.2 if big else 0.1, 0.3 if big else 0.13)
		if big:
			for i in 2: fx.arc(hand, r.part_at(part), 0.06, 0.26, 0.7)
	var p := r.part_at(part).lerp(Vector3(px, 1.1, pz), 0.1 if zap or pull else 0.32)
	fx.star(p, look.get("star", "heavy" if heavy else "hit"), look.starSize * (2.2 if big else 1.0) + (1.0 if spin else 0.0) if look.has("starSize") else 2.6 + x.mult * 0.5 if heavy else 1.7)
	fx.sparks(p, 18 if heavy else 6, look.sparks, 7.0 if heavy else 4.5)
	if m.get("word", ""): fx.word_at(m.word, p, look.word, 1.1 + x.mult * 0.22 if heavy else 0.85)
	Sound.play(look.hit)
	if big: Sound.play("shock" if zap else "punch")
	Game.stop = m.stop * (0.7 + x.mult * 0.45 if slam else 1.0)
	fx.kick(m.shake * (0.5 + x.mult * 0.45 if slam else 1.0))
	if slam and x.mult > 1.8: Game.hud.lines()
	r.push_x += ahead.x * m.poise * 0.05 * x.mult
	r.push_z += ahead.z * m.poise * 0.05 * x.mult
	if slam:
		var wide: float = 1.6 + x.mult + m.get("wide", 0.0)
		for q: Robot in Game.robots:
			if not q.ready_to_hit() or (not q.d.get("giant", false) and q.dist() - q.d.radius >= wide): continue
			for n in ["body"] + q.limbs:
				if (q == r and n == part) or q.gone.get(n, false) or q.loose.get(n, 0.0) or (n != "body" and q.d.limbs[n].get("head", false)): continue
				if not q.shut(n) and gap_to(q, n) < wide: q.hit(n, dmg * 0.3, by, 0.0)
	var first := dmg
	if not u.is_empty():
		Setups.announce(u, r, part)
		var times: float = u.get("damage", 1.0)
		dmg *= u.get("body", times) if part == "body" else times
		if u.get("loosen", false) and part != "body":
			dmg = 0.0 if r.is_loose(part) else 10000.0
			r.clean = Game.time + Data.clean.shatter
		if u.get("ends", false): Setups.clear(u.when, r)
		if not x.fin: combo = minf(100.0, combo + u.gain)
		Game.hints["setup-" + u.when] = true
	r.hit(part, dmg, by, m.poise * x.mult)
	if m.has("cut"): Setups.cut_open(r, part, m.cut)
	if m.has("stun"):
		r.shock(m.stun)
		if m.has("chain"): _jump(r, m, first * m.pass, by)
	if not x.fin: combo = minf(100.0, combo + m.gain)


func climb(l: Terrain.Ledge, side: String) -> void: ## pulled up on a container by the Magnet arm
	var x := Act.new()
	x.kind = "climb"; x.side = side; x.ledge = l; x.from = snap()
	x.start = Vector2(px, pz)
	x.goal = l.outer(0.0, l.d / 2.0 - 0.9)
	x.up = py
	act = x
	held = {"L": false, "R": false}
	queue = []
	buffer = ""
	Game.hints.climb = true
	Sound.play("hum")


func _climbing(x: Act, base: Dictionary, dt: float) -> Dictionary:
	var u := clampf((x.t - 0.1) / 0.5, 0.0, 1.0)
	var k := Data.ease_in_out(u)
	var along := clampf(k * 1.5 - 0.5, 0.0, 1.0) * 0.75 + k * 0.25
	px = lerpf(x.start.x, x.goal.x, along)
	pz = lerpf(x.start.y, x.goal.y, along)
	py = lerpf(x.up, x.ledge.h + sin(u * PI) * 0.7, k)
	yaw += Data.turn(yaw, atan2(x.goal.x - x.start.x, x.goal.y - x.start.y)) * minf(1.0, dt * 14.0)
	var pose := Data.toward(Data.poses.climb if u < 0.75 else Data.poses.tuck, x.from, base, x.t / 0.1)
	if x.side == "L": pose.merge({"armL": Data.flip(pose.armR, -1), "foreL": pose.foreR, "armR": Data.flip(pose.armL, -1), "foreR": pose.foreL}, true)
	if u >= 1.0:
		act = null
		Game.yard.stand_on(x.ledge)
		Game.fx.puff(Vector3(px, py, pz), 8, 0.4, 3)
		Game.fx.kick(0.15)
		Sound.play("fit")
		Game.fx.word("スタッ", joints.hips, "#ffffff", 1.1)
	return pose


func _grab(x: Act, r: Robot, part: String) -> void: ## the Magnet arm: light robots come to him, and he flies to heavy ones
	if r is Thing: return r.pull(x)
	var q := r.at(part)
	var to := Vector2(q.x - px, q.y - pz)
	var far := to.length() if to.length() > 0.0 else 1.0
	var gap := far - q.z - 1.0
	var hold: float = x.m.get("hold", 0.0)
	r.pulled = Game.time + Data.pulled + hold
	if gap < 0.3: return
	Sound.play("hum")
	if r.d.get("giant", false) or r.d.radius > 1.2:
		x.zip = to / far * gap / 0.17
		x.zip_until = x.t + 0.17
	else:
		r.push_x = -to.x / far * gap * 6.0
		r.push_z = -to.y / far * gap * 6.0
		r.tug(hold)


func _jump(from: Robot, m: Dictionary, dmg: float, by: String) -> void: ## the shock leaps from robot to robot, always to the closest one left
	var left: Array = Game.robots.filter(func(q: Robot) -> bool: return q != from and q.ready_to_hit())
	while left.size():
		var next: Robot = left[0]
		for q: Robot in left:
			if q.gap_to(from) < next.gap_to(from): next = q
		if next.gap_to(from) > m.chain: return
		left.erase(next)
		var p := next.part_at("body")
		for i in 2: Game.fx.arc(from.part_at("body"), p, 0.09 if i else 0.22, 0.4, 0.5 + i * 0.3)
		Game.fx.star(p, "volt", 2.2)
		next.hit("body", dmg, by, 0.0)
		next.shock(m.stun)
		from = next


func dodge() -> void:
	var how: Dictionary = legs().dodge
	var again := dodge_wait > 0.0
	if again and (extra <= 0 or (doing() == "dodge" and act.t < 0.16)): return
	if doing() == "tear" or (act and act.fin) or queue.size() or not Game.mode in ["fight", "won"]: return
	var way := move_dir()
	if way.length_squared() < 0.05: way = Vector2(-sin(yaw), -cos(yaw))
	way = way.normalized()
	var x := Act.new()
	x.kind = "dodge"; x.dodge = how; x.vx = way.x * how.speed; x.vz = way.y * how.speed
	x.back = way.x * sin(yaw) + way.y * cos(yaw) < -0.4
	x.from = snap()
	act = x
	if not x.back: yaw = atan2(way.x, way.y)
	safe = how.safe; perfect = true; dodge_wait = how.wait; buffer = ""
	extra = extra - 1 if again else int(how.get("extra", 0))
	if again: Game.hints[Game.worn.legs] = true
	Sound.play("dodge")
	Game.fx.puff(Vector3(px, py, pz), 5, 0.2, 2)


func stomp(s: Dictionary) -> void: ## Breaker legs land hard
	var fx: Fx = Game.fx
	fx.ring(Vector3(px, 0, pz), s.radius * 1.2, Color("ffd9a0"), 0.35)
	fx.puff(Vector3(px, 0, pz), 9, 0.7, 4)
	fx.kick(0.22)
	Sound.play("punch")
	fx.word(s.word, joints.hips, "#ff9a3a", 1)
	for r: Robot in Game.robots:
		if not r.ready_to_hit() or gap_to(r, r.aim_part("body")) >= s.radius: continue
		var n := r.aim_part("body")
		var far := r.dist() if r.dist() > 0.0 else 1.0
		r.push_x += (r.px - px) / far * 3.0
		r.push_z += (r.pz - pz) / far * 3.0
		fx.star(r.part_at(n), "hit", 1.7)
		r.hit(n, s.dmg, Game.worn.legs, s.poise)
		combo = minf(100.0, combo + 6.0)
		Game.hints[Game.worn.legs] = true


func hurt(dmg: float, from: Vector2, push: float, numb := 0.0) -> void: ## from: where it hits him from. numb: extra seconds before he can act again
	if hp <= 0.0 or Game.mode != "fight" or py > 1.2: return
	if safe > 0.0:
		if doing() == "dodge" and perfect:
			perfect = false
			sharp = Game.time + Data.clean.dodge
			Game.slow = 0.25; Game.slow_time = 0.45
			combo = minf(100.0, combo + 22.0)
			Game.fx.word("ヒラリ", joints.head, "#8ffff0", 1.3)
			Game.hud.say("Perfect dodge!", 1.2)
		return
	var hyper: bool = doing() == "charge" and act.t > act.c.full
	var l := legs()
	if hyper: dmg *= 0.5
	dmg *= l.get("tough", 1.0)
	hp -= dmg
	calm = 0.0; flash_time = 0.12
	Sound.play("hurt")
	Game.fx.kick(0.5)
	Game.hud.ouch()
	Game.fx.star(Vector3(px, 1.1, pz), "hurt", 2.4)
	Game.stop = 0.07
	if numb: Game.fx.word("ビリビリ", joints.head, "#ffe14d", 1.2)
	else: Game.fx.word("ぐっ", joints.head, "#ff8a7a", 1)
	for s in Game.worn:
		var k: String = Game.worn[s]
		var p := Game.tuned(k)
		if p.get("starter", false) or Game.cond[k] <= 0.0 or Game.idle.has(k) or Game.trying: continue
		Game.cond[k] = maxf(0.0, Game.cond[k] - dmg * p.wear)
		if Game.cond[k] <= 0.0:
			Game.fx.word("バキン", joints[Data.slots[s].at], "#ff7f1f", 1.3)
			Game.hud.say("Your %s %s broke. Repair %s at the workbench." % [p.name, Data.slots[s].noun, Data.it_or_them(k)], 3)
			Game.hud.pads()
	if hp <= 0.0:
		hp = 0.0
		act = Act.new()
		act.kind = "ko"; act.from = snap()
		queue = []
		Game.slow = 0.3; Game.slow_time = 0.8
		Sound.play("lose")
		Game.mode = "ko"
		Game.end_time = 0.0
		return
	if l.get("steady", false) and not hyper:
		safe = 0.55
		Game.fx.word("ガシッ", joints.hips, "#ff9a3a", 1)
		return
	if not hyper:
		var away := Vector2(px, pz) - from
		away /= away.length() if away.length() > 0.0 else 1.0
		act = Act.new()
		act.kind = "hurt"; act.vx = away.x * 7.0 * push; act.vz = away.y * 7.0 * push; act.numb = numb; act.from = snap()
		queue = []
		safe = 0.75 + numb


# ---------- tearing ----------
func tear_reach() -> float:
	return ["L", "R"].reduce(func(far: float, s: String) -> float: return maxf(far, 0.0 if is_broken(s) else arm(s).get("tear", 0.0)), REACH)


func tearable() -> Array: ## [robot, limb] for the closest loose limb, or nothing
	if Game.mode != "fight" or hp <= 0.0 or py > 1.0: return []
	var best := []
	var least := INF
	for r: Robot in Game.robots:
		if not r.ready_to_hit() or r.air: continue
		for n in r.limbs:
			if not r.is_loose(n) or r.reach_to(n) >= tear_reach(): continue
			var far: float = r.joints[r.d.limbs[n].root].global_position.distance_to(Vector3(px, py, pz))
			if far < least:
				least = far
				best = [r, n]
	return best


func tear() -> void:
	var b := tearable()
	if b.is_empty() or doing() in ["tear", "hurt"]: return
	var r: Robot = b[0]
	var l: Dictionary = r.d.limbs[b[1]]
	var at: Array = l.get("tearAt", r.d.tearAt)
	var clean := Tuning.is_clean(r, b[1])
	r.cancel()
	r.enter("held")
	safe = 9.0
	queue = []
	var x := Act.new()
	x.kind = "tear"; x.clean = clean; x.robot = r; x.part = b[1]; x.start = Vector2(px, pz)
	var ahead := Vector2(sin(r.yaw), cos(r.yaw))
	var across: Vector2 = Vector2(cos(r.yaw), -sin(r.yaw)) * l.side
	x.goal = Vector2(r.px, r.pz) + across * at[0] + ahead * at[1]
	x.up = Data.at(at, 2)
	x.from = snap()
	act = x
	Sound.play("creak")
	Game.fx.word("ギギギ", r.joints[l.tip], "#ffc928", 1.2)


func snap_off(x: Act) -> void: ## the limb comes away
	var r := x.robot
	var limb := r.detach(x.part)
	var fx: Fx = Game.fx
	var p := limb.global_position
	r.flash.body = 0.15
	fx.star(p, "heavy", 5)
	fx.sparks(p, 34, ["#ffc928", "#ffffff", "#ff7f1f"], 8)
	fx.scrap(p, int(r.d.tornScrap))
	fx.kick(0.7)
	Game.hud.lines(); Game.hud.flash()
	Sound.play("snap")
	fx.word_at("バキッ！！", p, "#ffc928", 2)
	Game.stop = 0.16; Game.slow = 0.35; Game.slow_time = 0.4
	combo = minf(100.0, combo + 30.0)
	r.poise = 0.0
	if x.clean:
		fx.word_at("スパッ", p + Vector3.UP * 0.7, "#8ffff0", 1.7)
		fx.sparks(p, 20, ["#8ffff0", "#ffffff"], 7)
		Sound.play("full")
	var more := "" if r.d.limbs[x.part].get("last", false) else " Now the %s can't see you. It only hears you." if r.blind else " Now finish the %s."
	Game.hud.say(Tuning.take(r.d.limbs[x.part].drop, x.clean, more % r.d.name if more else ""), 5 if x.clean else 4)
	Game.hints.tear = true
	Game.save()


# ---------- moving ----------
func move_dir() -> Vector2: ## where the player wants to go, on the ground
	var v: Vector2 = Game.stick
	if v.length() > 1.0: v = v.normalized()
	var c := cos(Game.view.yaw)
	var s := sin(Game.view.yaw)
	return Vector2(v.x * c + v.y * s, -v.x * s + v.y * c)


func loco() -> Dictionary: ## standing and running poses
	var sp := minf(1.0, run / 5.4)
	var a := sin(step)
	var c := cos(step)
	var b := sin(Game.time * 3.0) * 0.03
	var near: bool = Game.foe != null and Game.foe.dist() < (9.0 if Game.foe.d.get("giant", false) else 7.0)
	var idle: Dictionary
	if near: idle = {"torso": [0.14 + b, -0.3, 0], "head": [-0.05, 0.3, 0], "armL": [-0.75, 0.15, 0.15], "foreL": [-1.35], "armR": [-0.4 + b, -0.2, -0.28], "foreR": [-0.75], "legL": [-0.42, 0.1, 0.08], "shinL": [0.45], "legR": [0.3, -0.1, -0.1], "shinR": [0.35], "hipY": -0.05 + b * 0.5}
	else: idle = {"torso": [0.03 + b, 0, 0], "armL": [-0.08, 0, 0.16], "foreL": [-0.3], "armR": [-0.12, 0, -0.18], "foreR": [-0.4], "legL": [-0.05, 0, 0.06], "shinL": [0.05], "legR": [0.05, 0, -0.06], "shinR": [0.05], "hipY": b * 0.3}
	var lean: float = legs().lean
	var sw := {"L": arm("L").get("swing", 1.0), "R": arm("R").get("swing", 1.0)}
	var go := {"torso": [0.38 * lean, a * 0.16, 0], "head": [-0.25, -a * 0.1, 0], "armL": [a * sw.L + 0.1, 0, 0.18], "foreL": [-1.1 * sw.L], "armR": [-a * sw.R + 0.1, 0, -0.18], "foreR": [-1.0 * sw.R], "legL": [-a * 1.05 - 0.15], "legR": [a * 1.05 - 0.15], "shinL": [maxf(0, c) * 1.4 + 0.15], "shinR": [maxf(0, -c) * 1.4 + 0.15], "hipY": absf(c) * 0.07 - 0.03}
	for s in ["L", "R"]:
		var o := 1.0 if s == "L" else -1.0
		var h: Variant = arm(s).get("idle")
		if h:
			idle["arm" + s] = [h.arm[0] + (b if h.get("breathes", false) else 0.0), h.arm[1] * o, h.arm[2] * o]
			idle["fore" + s] = h.fore
		h = arm(s).get("run")
		if h:
			go["arm" + s] = Data.flip(h.arm, o)
			go["fore" + s] = h.fore
	var out := {}
	for n in Data.JOINTS + ["hipY"]: out[n] = Data.mix(idle.get(n), go.get(n), sp, n)
	return out


func update(dt: float) -> void:
	safe = maxf(0.0, safe - dt)
	dodge_wait -= dt; head_wait -= dt; buffer_time -= dt; calm += dt; flash_time -= dt
	# a charge he is already holding starts as soon as it can
	if buffer_time <= 0.0 and not (buffer in ["L", "R"] and held[buffer] and arm(buffer).has("charge")): buffer = ""
	var live: bool = Game.mode in ["fight", "won"]
	var before := act
	var fx: Fx = Game.fx
	var vx := 0.0
	var vz := 0.0
	var pose := {}
	var spin := 0.0
	var roll := 0.0
	if live and hp > 0.0 and calm > 3.5: # human parts heal on their own
		var heals := 0.0
		for k in Game.parts_on(): heals += Game.tuned(k).get("heals", 0.0)
		hp = minf(100.0, hp + dt * heals * (3.0 if Game.yard and not Game.yard.hot else 1.0))

	# what to do next
	if live and hp > 0.0 and (not before or (before.m and before.t * before.speed >= before.m.go)):
		if before and before.m: chain[before.side] = {"k": before.kind, "n": before.step, "t": Game.time}
		if queue.size():
			var q: Array = queue.pop_front()
			begin(q[0], q[1], q[2], q[3], true)
		elif before and before.fin:
			if before.t * before.speed >= before.m.d:
				act = null
				safe = 0.3
		elif buffer:
			var s := buffer
			buffer = ""
			start_attack(s)
		else:
			for s in ["R", "L"]:
				if held[s] and Game.time > 0.0 and (not arm(s).has("charge") or is_broken(s)) and (not before or before.side == s):
					start_attack(s)
					break

	var x := act
	var base := loco()
	var way := move_dir()
	if x:
		x.t += dt
		if x.m:
			var t := x.t * x.speed
			if t < x.m.hit:
				vx = x.vx; vz = x.vz
			elif x.m.has("walk") and not x.fin:
				vx = way.x * x.m.walk; vz = way.y * x.m.walk
			if x.zip and x.t < x.zip_until:
				vx = x.zip.x; vz = x.zip.y
			if not x.did and t >= x.m.hit:
				x.did = true
				land(x)
			pose = Data.keyed(x.keys, t, x.from, base)
			if x.m.get("spin", false): spin = Data.ease_in_out(clampf(t / 0.3, 0.0, 1.0)) * TAU * (-1.0 if x.side == "L" else 1.0)
			if x == act and t >= x.m.d:
				chain[x.side] = {"k": x.kind, "n": x.step, "t": Game.time}
				act = null
				if x.fin: safe = 0.3
			if t > x.m.go and way.length_squared() > 0.1 and not x.fin and not held.get(x.side, false): act = null
		else:
			match x.kind:
				"charge":
					var c := clampf((x.t - x.c.min) / (x.c.full - x.c.min), 0.0, 1.0)
					pose = Data.toward(Data.charge[x.side], x.from, base, x.t / 0.16)
					pose.torso[2] += sin(Game.time * 70.0) * 0.025 * c
					vx = way.x * x.c.walk; vz = way.y * x.c.walk
					var r := aim_at()
					if r: yaw += Data.turn(yaw, face_to(r, Game.part)) * minf(1.0, dt * 12.0)
					if randf() < dt * 26.0 * c: fx.sparks(joints["tip" + x.side].global_position, 1, ["#ffc928", "#ffffff"], 2)
					if c >= 1.0 and not x.full:
						x.full = true
						Sound.play("full")
						fx.star(joints["tip" + x.side].global_position, "heavy", 1.3)
						fx.word("キュイン", joints["tip" + x.side], "#ffc928", 0.9)
					Game.hud.charge(x.side, c)
					if (not held[x.side] and x.t > x.c.min) or x.t > x.c.max:
						Game.hud.charge(x.side, 0.0)
						begin(moves_of(x.side), x.side, 0, 1.0 + c * x.c.power)
						if c > arm(x.side).get("lesson", {}).get("charge", 9.0): Game.hints[Game.worn[x.side]] = true
				"dodge":
					var u: float = x.t / x.dodge.time
					var f := 1.0 - u * 0.55
					vx = x.vx * f; vz = x.vz * f
					pose = Data.toward(Data.poses.tuck, x.from, base, x.t / 0.07)
					roll = Data.ease_in_out(clampf(u, 0.0, 1.0)) * TAU * (-1.0 if x.back else 1.0)
					if u >= 1.0:
						act = null
						if x.dodge.has("stomp"): stomp(x.dodge.stomp)
				"hurt":
					var u := minf(1.0, x.t / 0.42)
					vx = x.vx * (1.0 - u); vz = x.vz * (1.0 - u)
					pose = Data.toward(Data.poses.hurt, x.from, base, x.t / 0.07)
					if x.numb:
						pose.torso[2] += sin(Game.time * 80.0) * 0.09
						if randf() < dt * 26.0: fx.crackle(Vector3(px, 0.9, pz), 0.5)
					if x.t >= 0.42 + x.numb: act = null
				"tear": pose = _tearing(x, base, dt)
				"climb": pose = _climbing(x, base, dt)
				"ko": pose = Data.toward(Data.poses.down, x.from, base, x.t / 0.5)
	elif live and hp > 0.0 and way.length_squared() > 0.02:
		var s: float = legs().run
		vx = way.x * s; vz = way.y * s
		yaw += Data.turn(yaw, atan2(vx, vz)) * minf(1.0, dt * 14.0)
		Game.moved += dt
	elif Game.foe and live and hp > 0.0 and Game.foe.dist() < 7.0:
		yaw += Data.turn(yaw, face_to(Game.foe, Game.part)) * minf(1.0, dt * 8.0)

	run = Data.damp(run, 0.0 if x else Vector2(vx, vz).length(), 14, dt)
	var s0 := step
	step += dt * run * 2.5
	if run > 3.0 and floorf(s0 / PI) != floorf(step / PI):
		var f: Dictionary = legs().step
		fx.puff(Vector3(px, py, pz), int(f.dust), 0.1, 0.6)
		if f.shake: fx.kick(f.shake)
	px += vx * dt
	pz += vz * dt
	for r: Robot in Game.robots:
		if not r.ready_to_hit() or (x and x.kind == "tear"): continue
		for o: Vector3 in r.solids():
			var gap := Vector2(px - o.x, pz - o.y)
			var far := gap.length() if gap.length() > 0.0 else 1.0
			var room := o.z * (0.73 if doing() == "dodge" else 1.0)
			if far < room:
				px = o.x + gap.x / far * room
				pz = o.y + gap.y / far * room
	var out := Vector2(px, pz).length()
	if Game.yard: Game.yard.walk(dt)
	elif out > EDGE:
		px *= EDGE / out
		pz *= EDGE / out
	apply_pose(pose if pose else base, 60.0 if pose else 16.0, dt)
	joints.hips.rotation = Vector3(roll, spin, 0)
	place()


func _tearing(x: Act, base: Dictionary, dt: float) -> Dictionary:
	var r := x.robot
	var l: Dictionary = r.d.limbs[x.part]
	var u := Data.ease_in_out(clampf(x.t / 0.2, 0.0, 1.0))
	px = lerpf(x.start.x, x.goal.x, u)
	pz = lerpf(x.start.y, x.goal.y, u)
	var at: Vector3 = r.joints[l.root].global_position
	if not x.did: yaw += Data.turn(yaw, atan2(at.x - px, at.z - pz)) * minf(1.0, dt * 14.0)
	if x.up: # up on its chest to reach the head, and down again
		py = x.up * u + sin(u * PI) * 0.35 if x.t < 0.85 else x.up * (1.0 - Data.ease_in_out(clampf((x.t - 0.85) / 0.32, 0.0, 1.0)))
	var pose := {}
	if not x.did:
		pose = Data.toward(Data.poses.pullHigh if x.up else Data.poses.pullLow if l.get("leg", false) else Data.poses.pull, x.from, base, x.t / 0.16)
		pose.torso[0] -= clampf((x.t - 0.25) * 1.3, 0.0, 0.5)
		pose.torso[2] += sin(Game.time * 55.0) * 0.05
		if randf() < dt * 30.0: Game.fx.sparks(at, 1, ["#ffc928", "#ffffff"], 3.5)
		r.rot[l.root].z += l.side * dt * 0.7
		r.joints[l.root].rotation = r.rot[l.root]
		r.push_x = 0.0; r.push_z = 0.0
	if x.t > 0.8 and not x.did:
		x.did = true
		snap_off(x)
		x.from = snap()
	if x.did: pose = Data.toward(Data.poses.yank, x.from, base, (x.t - 0.8) / 0.08)
	if x.t > 1.35:
		act = null
		safe = 0.6
		if x.up: py = 0.0
		if l.get("last", false): safe = 3.0
		elif l.get("leg", false): r.fall(l)
		else: r.enter("stagger")
		if r.alive:
			Game.foe = r
			Game.part = "body"
			Game.aimed = -9.0
	return pose


func place() -> void:
	position = Vector3(px, py, pz)
	rotation.y = yaw


func apply_pose(pose: Dictionary, k: float, dt: float) -> void:
	for n in Data.JOINTS:
		var p: Variant = pose.get(n)
		var r: Vector3 = rot[n]
		rot[n] = Vector3(Data.damp(r.x, Data.at(p, 0), k, dt), Data.damp(r.y, Data.at(p, 1), k, dt), Data.damp(r.z, Data.at(p, 2), k, dt))
		joints[n].rotation = rot[n]
	joints.hips.position.y = Data.damp(joints.hips.position.y, 0.64 + pose.get("hipY", 0.0), k, dt)
	for s in fit: _slide_in(s, dt)
	for s in ["L", "R"]:
		if Game.mode != "talk" and arm(s).get("crackle", false) and not is_broken(s) and randf() < dt * 5.0: Game.fx.crackle(joints["tip" + s].global_position, 0.11, 0.014)
	blink -= dt
	var shut := blink < 0.0 or doing() in ["hurt", "ko"]
	if blink < -0.11: blink = randf_range(1.6, 4.6)
	joints.lamps.scale.y = 0.15 if shut else 1.0
	var now := ("shut" if shut and mood == "calm" else mood) if Game.mode == "talk" and mood else "hurt" if doing() in ["hurt", "ko"] else "grit" if act and doing() not in ["dodge", "climb"] else "shut" if shut else "glad" if Game.mode == "won" or (Game.mode == "bench" and Game.time < glad_until) else "calm"
	if now != _mood:
		_mood = now
		_face.set_shader_parameter("map", _faces[now])
	for m in skin: m.set_shader_parameter("flash", Color("ff5a4a") if flash_time > 0.0 else Color.BLACK)


func spot_of(slot: String) -> Vector3: ## where on his body a place for a part is
	var s: Dictionary = Data.slots[slot]
	var j: Node3D = joints[s.at]
	return j.to_global(Vector3(s.dot[0], s.dot[1], s.dot[2])) if s.has("dot") else j.global_position


func _slide_in(slot: String, dt: float) -> void: ## a new part slides into place and clicks
	if fit[slot] <= 0.0: return
	var s: Dictionary = Data.slots[slot]
	var small: bool = s.has("from") # eyes, ears and heads
	fit[slot] = maxf(0.0, fit[slot] - dt / (0.24 if small else 0.22))
	var u: float = fit[slot]
	var big := Vector3.ONE * (1.0 + sin(u * PI) * (0.12 if small else 0.22))
	if small:
		_seat(slot, Vector3(s.from[0], s.from[1], s.from[2]) * u * u, big)
	elif slot == "legs":
		for e in [["legL", 1.0], ["legR", -1.0]]:
			joints[e[0]].position.x = e[1] * (0.1 + u * u * 0.7)
			joints[e[0]].scale = big
	else:
		joints["socket" + slot].position.x = (1.0 if slot == "L" else -1.0) * (0.27 + u * u * 0.9)
		joints["socket" + slot].scale = big
	if u > 0.0: return
	var spot: Vector3 = joints["arm" + slot].global_position if slot in ["L", "R"] else spot_of(slot)
	Game.fx.kick(0.12)
	Sound.play("fit")
	Game.fx.star(spot, Data.parts[Game.worn[slot]].get("snap", "hit"), 0.8)
	Game.fx.word_at("カチッ", spot, "#ffffff", 1)
	Game.fx.sparks(spot, 10, ["#ffffff", "#ffc928"], 2.5)
